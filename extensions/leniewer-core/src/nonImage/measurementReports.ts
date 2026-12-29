import { fromInstance, isSamePatient } from '../worklist/patientMatch';

/**
 * Reports of measurements made elsewhere (DICOM SR), as the engine reads them:
 * each kept to its own lines, read once, and added to Findings only when the
 * reader asks for it.
 */

const own = new WeakSet<object>();

/**
 * The engine finds a report's lines by tracking UID. Two reports that follow one
 * lesion share it, and each then showed the lines and values of both. The UID
 * the engine draws by becomes one of a kind; the report itself keeps its own.
 */
export function ownLines({ measurement }: { measurement: any }) {
  if (!own.has(measurement)) {
    own.add(measurement);
    measurement.TrackingUniqueIdentifier = `leniewer-${crypto.randomUUID()}`;
  }
  // Without a place on an image the engine stopped, and the rest of the report was lost.
  return measurement.coords?.length ? measurement : { ...measurement, coords: [{}] };
}

const isReport = (ds: any) => ds?.Modality === 'SR' && ds.isImagingMeasurementReport && typeof ds.load === 'function';
const wrapped = new WeakSet<object>();
const list = (v: any): any[] => (Array.isArray(v) ? v : v ? [v] : []);
const codeOf = (item: any) => item?.ConceptNameCodeSequence?.CodeValue ?? list(item?.ConceptNameCodeSequence)[0]?.CodeValue;

/** The images a group of the report points at. */
function imagesNamed(item: any): string[] {
  const refs = list(item?.ReferencedSOPSequence).map(r => `${r.ReferencedSOPInstanceUID}:${r.ReferencedFrameNumber ?? 1}`);
  return [...refs, ...list(item?.ContentSequence).flatMap(imagesNamed)];
}

/**
 * The engine merges the groups of a report that share a tracking UID, which put
 * a lesion's value from one slice on another. Groups on different images are
 * read apart, and one without a tracking UID or name no longer stops the
 * reading. The stored report is not touched: this is a copy for reading.
 */
export function separateGroups(content: any): any[] {
  const seen = new Map<string, string>();
  return list(content).map(part => {
    if (codeOf(part) !== '126010') return part;
    const groups = list(part.ContentSequence).map((group, n) => {
      if (codeOf(group) !== '125007') return group;
      const items = list(group.ContentSequence);
      const tracking = items.find(i => codeOf(i) === '112040');
      const images = [...new Set(items.flatMap(imagesNamed))].sort().join();
      const uid = tracking?.UID ?? `leniewer-group-${n}`;
      if (!seen.has(uid)) seen.set(uid, images);
      const apart = seen.get(uid) !== images;
      if (tracking?.UID && !apart && items.some(i => codeOf(i) === '112039')) return group;
      const code = (CodeValue: string, CodeMeaning: string) => ({ CodeValue, CodingSchemeDesignator: 'DCM', CodeMeaning });
      const name = items.find(i => codeOf(i) === '112039') ?? { ValueType: 'TEXT', ConceptNameCodeSequence: code('112039', 'Tracking Identifier'), TextValue: '' };
      return {
        ...group,
        ContentSequence: [
          name,
          { ValueType: 'UIDREF', ConceptNameCodeSequence: code('112040', 'Tracking Unique Identifier'), UID: apart ? `${uid} on ${images}` : uid },
          ...items.filter(i => i !== name && i !== tracking),
        ],
      };
    });
    return { ...part, ContentSequence: groups };
  });
}

/** Reads the report; however many ask, it is read once, as every reading adds its lines again. */
export const readReport = async (ds: any): Promise<void> => {
  if (!ds.isLoaded) await ds.load();
};

export function installMeasurementReports({ services }: any) {
  const { displaySetService } = services;
  const wrap = (sets: any[] = []) =>
    sets.filter(ds => isReport(ds) && !wrapped.has(ds)).forEach(ds => {
      wrapped.add(ds);
      const read = ds.load;
      let reading: Promise<unknown> | undefined;
      const readOnce = async () => {
        const stored = ds.instance;
        let done: Promise<unknown>;
        ds.instance = Object.create(stored, { ContentSequence: { value: separateGroups(stored.ContentSequence), enumerable: true } });
        try {
          // The engine picks the content up at once, so the copy is needed for this call only.
          done = Promise.resolve(read.call(ds));
        } finally {
          ds.instance = stored;
        }
        await done;
        // The engine takes such a report over by itself, and first clears the findings there
        // are, without asking. Here the reader decides (addToFindings).
        ds.canBeFindings = ds.isRehydratable === true;
        ds.isRehydratable = false;
      };
      ds.load = async () => {
        if (ds.isLoaded && !reading) return;
        reading ??= readOnce().finally(() => (reading = undefined));
        await reading;
      };
    });
  wrap(displaySetService.getActiveDisplaySets());
  const { unsubscribe } = displaySetService.subscribe(displaySetService.EVENTS.DISPLAY_SETS_ADDED, (evt: any) => wrap(evt?.displaySetsAdded));
  return unsubscribe;
}

const added = new WeakMap<object, string[]>();

/** Whether what was added from this report is still in Findings. */
export const inFindings = (ds: any, measurementService: any): boolean => !!added.get(ds)?.some(uid => measurementService.getMeasurement(uid));

/** Adds the report's measurements to the findings there are. Nothing is replaced. */
export function addToFindings(ds: any, { servicesManager, commandsManager }: any): number {
  const { measurementService } = servicesManager.services;
  if (inFindings(ds, measurementService)) return 0;
  const before = new Set(measurementService.getMeasurements().map((m: any) => m.uid));
  const result = commandsManager.runCommand('hydrateStructuredReport', { displaySetInstanceUID: ds.displaySetInstanceUID });
  // For the engine it is not taken over, or it would read the report again later.
  ds.isHydrated = false;
  const uids = measurementService.getMeasurements().map((m: any) => m.uid).filter((uid: string) => !before.has(uid));
  added.set(ds, uids);
  if (result?.SeriesInstanceUIDs?.length) commandsManager.runCommand('restoreTrackedSeries', result);
  return uids.length;
}

/** The measurements a pane shows: those on the series of the first one that has its image open. */
export function shownMeasurements(ds: any): any[] {
  const all: any[] = ds?.measurements ?? [];
  const first = all.find(m => m.displaySetInstanceUID);
  return first ? all.filter(m => m.displaySetInstanceUID === first.displaySetInstanceUID) : [];
}

/** What the reader has to know of a report that has been read: nothing to show, or not all of it. */
export function reportState(ds: any, displaySetService: any): { shown: boolean; empty: boolean; canAdd: boolean; notes: string[] } {
  const all: any[] = ds.measurements ?? [];
  const imagesOf = (m: any) => (m.displaySetInstanceUID ? displaySetService.getDisplaySetByUID(m.displaySetInstanceUID) : undefined);
  const placed = all.filter(imagesOf);
  // The engine opens a report at its first measurement.
  if (placed.length && !imagesOf(all[0])) ds.measurements = [...placed, ...all.filter(m => !imagesOf(m))];
  const notes: string[] = [];
  const left = all.length - shownMeasurements(ds).length;
  if (placed.length && left) {
    const one = left === 1;
    notes.push(`${left} of ${all.length} measurements ${one ? 'is' : 'are'} not shown here: ${one ? 'it is' : 'they are'} on another series, or the image is not open or not named.`);
  }
  const report = ds.instances?.[0] ?? ds.instance;
  const stranger = placed.some(m => {
    const images = imagesOf(m).instances?.[0];
    return images && images.StudyInstanceUID !== report.StudyInstanceUID && !isSamePatient(fromInstance(report), fromInstance(images));
  });
  if (stranger) notes.push('This report is filed under another patient than the images it was measured on, so it can’t be added to Findings.');
  return { shown: placed.length > 0, empty: !all.length, canAdd: !!ds.canBeFindings && placed.length > 0 && !stranger, notes };
}
