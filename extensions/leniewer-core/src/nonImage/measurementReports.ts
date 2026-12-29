import { classes } from '@ohif/core';
import { fromInstance, isSamePatient } from '../worklist/patientMatch';

/**
 * Reports of measurements made elsewhere (DICOM SR), as the engine reads them:
 * each kept to its own lines, read once, and shown to be read. Nothing goes into
 * Findings from here: the engine's way of doing that changed values (a wide
 * ellipse, units) and cleared the findings there were.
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

/** Where a group of the report was measured: its images and its lines on them. */
function placeOf(item: any): string[] {
  const refs = list(item?.ReferencedSOPSequence).map(r => `${r.ReferencedSOPInstanceUID}:${r.ReferencedFrameNumber ?? 1}`);
  const line = item?.GraphicData ? [`${item.GraphicType} ${list(item.GraphicData).join(' ')}`] : [];
  return [...refs, ...line, ...list(item?.ContentSequence).flatMap(placeOf)];
}

/**
 * The engine merges the groups of a report that share a tracking UID, which put
 * a lesion's value from one line, or slice, on another. Groups measured in
 * different places are read apart; one without a place stays with the first. And one without a tracking UID or name no longer stops the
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
      const place = [...new Set(items.flatMap(placeOf))].sort().join();
      const uid = tracking?.UID ?? `leniewer-group-${n}`;
      if (!seen.get(uid)) seen.set(uid, place);
      const apart = !!place && seen.get(uid) !== place;
      if (tracking?.UID && !apart && items.some(i => codeOf(i) === '112039')) return group;
      const code = (CodeValue: string, CodeMeaning: string) => ({ CodeValue, CodingSchemeDesignator: 'DCM', CodeMeaning });
      const name = items.find(i => codeOf(i) === '112039') ?? { ValueType: 'TEXT', ConceptNameCodeSequence: code('112039', 'Tracking Identifier'), TextValue: '' };
      return {
        ...group,
        ContentSequence: [
          name,
          { ValueType: 'UIDREF', ConceptNameCodeSequence: code('112040', 'Tracking Unique Identifier'), UID: apart ? `${uid} at ${place}` : uid },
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

/**
 * Looking for a report's images, the engine stopped at the first image it has no
 * record of, such as those of a loaded segmentation, and the report was lost.
 */
export function installUnknownImages() {
  const provider: any = classes.MetadataProvider;
  if (own.has(provider)) return;
  own.add(provider);
  const ask = provider.getUIDsFromImageID;
  provider.getUIDsFromImageID = function (imageId: string) {
    return ask.call(this, imageId) ?? {};
  };
}

export function installMeasurementReports({ services }: any) {
  const { displaySetService } = services;
  const wrap = (sets: any[] = []) =>
    sets.filter(ds => isReport(ds) && !wrapped.has(ds)).forEach(ds => {
      wrapped.add(ds);
      const read = ds.load;
      // The engine takes a report over by itself when this says it can, and first clears the
      // findings there are, without asking. So it never says so, however the reading ends.
      Object.defineProperty(ds, 'isRehydratable', { get: () => false, set: () => {}, configurable: true, enumerable: true });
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

/** The measurements a pane shows: those on the series of the first one that has its image open. */
export function shownMeasurements(ds: any): any[] {
  const all: any[] = ds?.measurements ?? [];
  const first = all.find(m => m.displaySetInstanceUID);
  return first ? all.filter(m => m.displaySetInstanceUID === first.displaySetInstanceUID) : [];
}

/** What the reader has to know of a report that has been read: nothing to show, or not all of it. */
export function reportState(ds: any, displaySetService: any): { shown: boolean; empty: boolean; notes: string[] } {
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
  if (stranger) notes.push('This report is filed under another patient than the images it was measured on.');
  return { shown: placed.length > 0, empty: !all.length, notes };
}
