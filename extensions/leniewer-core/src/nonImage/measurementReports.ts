import { annotation } from '@cornerstonejs/tools';
import { classes } from '@ohif/core';
import { imagePosition } from '../layout/imagePosition';
import { labelLines, numberLabels } from '../rendering/reportLabels';
import { fetchLines, linesOnly, readContent } from './reportContent';
import { within } from '../worklist/within';
import { fromInstance, isSamePatient } from '../worklist/patientMatch';

/**
 * Reports of measurements made elsewhere (DICOM SR), as the engine reads them:
 * each kept to its own lines, read once, and shown to be read. Nothing goes into
 * Findings from here: the engine's way of doing that changed values (a wide
 * ellipse, units) and cleared the findings there were.
 */

const own = new WeakSet<object>();

/** The engine draws no ellipse that lies at an angle. As a line around it, every ellipse is drawn. */
function drawable(coord: any) {
  const [ax, ay, bx, by, cx, cy, dx, dy, ...more] = Array.from(coord?.GraphicData ?? [], Number);
  if (coord?.GraphicType !== 'ELLIPSE' || coord.ValueType !== 'SCOORD' || more.length || !Number.isFinite(dy)) return coord;
  const GraphicData: number[] = [];
  for (let n = 0; n <= 72; n++) {
    const [cos, sin] = [Math.cos((n * Math.PI) / 36), Math.sin((n * Math.PI) / 36)];
    GraphicData.push((ax + bx) / 2 + ((bx - ax) / 2) * cos + ((dx - cx) / 2) * sin, (ay + by) / 2 + ((by - ay) / 2) * cos + ((dy - cy) / 2) * sin);
  }
  return { ...coord, GraphicType: 'POLYLINE', GraphicData };
}

/**
 * The engine finds a report's lines by tracking UID. Two reports that follow one
 * lesion share it, and each then showed the lines and values of both. The UID
 * the engine draws by becomes one of a kind; the report itself keeps its own.
 */
export function ownLines({ measurement }: { measurement: any }) {
  if (!own.has(measurement)) {
    own.add(measurement);
    measurement.TrackingUniqueIdentifier = `leniewer-${crypto.randomUUID()}`;
    measurement.coords = (measurement.coords ?? []).map(drawable);
  }
  // Without a place on an image the engine stopped, and the rest of the report was lost.
  return measurement.coords?.length ? measurement : { ...measurement, coords: [{}] };
}

const isReport = (ds: any) => ds?.Modality === 'SR' && ds.isImagingMeasurementReport && typeof ds.load === 'function';
const wrapped = new WeakSet<object>();
/** Values that stand in a part of the report that is not read here. */
const unreadValues = new WeakMap<object, { unread: number; remarks: number }>();
/** Reports whose lines the engine could not take: asking again gives the same. */
const undrawable = new WeakMap<object, { report: any; error: Error }>();
const refused = (ds: any) => (undrawable.get(ds)?.report === ds.instance ? undrawable.get(ds)?.error : undefined);
/** Reads the report; however many ask, it is read once, as every reading adds its lines again. */
export const readReport = async (ds: any): Promise<void> => {
  await ds.load();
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

export function installMeasurementReports({ services, extensionManager }: any) {
  const { displaySetService } = services;
  const wrap = (sets: any[] = []) =>
    sets.filter(ds => isReport(ds) && !wrapped.has(ds)).forEach(ds => {
      wrapped.add(ds);
      const read = ds.load;
      // The engine takes a report over by itself when this says it can, and first clears the
      // findings there are, without asking. So it never says so, however the reading ends.
      Object.defineProperty(ds, 'isRehydratable', { get: () => false, set: () => {}, configurable: true, enumerable: true });
      let reading: Promise<unknown> | undefined;
      const readOnce = async (): Promise<void> => {
        const stored = ds.instance;
        const { entries, unread, remarks } = readContent(stored);
        // Before the engine sees them: it takes a broken line, and then stops at it. If this fails, it can be tried again.
        const { StudyInstanceUID, SeriesInstanceUID, SOPInstanceUID } = stored;
        await fetchLines(entries, BulkDataURI => within(20_000, extensionManager.getDataSources()[0].retrieve.bulkDataURI({ BulkDataURI, StudyInstanceUID, SeriesInstanceUID, SOPInstanceUID })));
        // A newer report came into the series meanwhile.
        if (ds.instance !== stored) return readOnce();
        let done: Promise<unknown>;
        ds.instance = Object.create(stored, { ContentSequence: { value: linesOnly(entries), enumerable: true } });
        try {
          // The engine picks the content up at once, so the copy is needed for this call only.
          done = Promise.resolve(read.call(ds));
        } finally {
          ds.instance = stored;
        }
        unreadValues.set(ds, { unread, remarks });
        try {
          await done;
          if (ds.measurements?.length !== entries.length) throw new Error('Not every line of the report was read');
        } catch (e) {
          // Not read at all, such as for want of a connection: that can be tried again.
          if (!ds.isLoaded) throw e;
          // Lines the engine can't take. None are shown then, but what the report says still is.
          (ds.measurements ?? []).forEach((m: any) => annotation.state.removeAnnotation(m.TrackingUniqueIdentifier));
          ds.measurements = entries.map(({ labels, image, place, lines, missing }) => ({ labels, image, place, coords: [], loaded: true, missing: missing + lines.length }));
          undrawable.set(ds, { report: stored, error: e as Error });
          throw e;
        }
        // The lines are the engine's, the words are the report's. In place: the drawn lines hold the same list.
        entries.forEach(({ labels, image, place, missing }, n) => {
          const m = ds.measurements[n];
          m.labels.splice(0, m.labels.length, ...labels);
          m.image = image;
          m.place = place;
          m.missing = missing;
        });
      };
      ds.load = async () => {
        if (refused(ds)) throw refused(ds);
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

const imagesOf = (m: any, displaySetService: any) => (m.displaySetInstanceUID ? displaySetService.getDisplaySetByUID(m.displaySetInstanceUID) : undefined);

/** Where a value belongs that has no line drawn. */
function imageOnly({ image, place, missing }: any, displaySetService: any): string {
  const line = missing ? 'its line can’t be drawn' : 'no line given';
  if (!image) return place ?? (missing ? 'Its line can’t be drawn' : 'No place given');
  for (const ds of displaySetService.getActiveDisplaySets()) {
    const instance = ds.isDerivedDisplaySet ? undefined : ds.instances?.find((i: any) => i.SOPInstanceUID === image.uid);
    if (!instance) continue;
    const name = [ds.Modality, ds.SeriesDescription].filter(Boolean).join(' ') || 'a series';
    if (!image.frame && Number(instance.NumberOfFrames) > 1) return `All of ${name}, ${line}`;
    return `Image ${imagePosition(ds.instances, image.uid, image.frame ?? 1)} of ${name}${image.frames ? `, the first of ${image.frames} frames` : ''}, ${line}`;
  }
  return `Its image is not open, ${line}`;
}

/** Every measurement of a report, in words: what the picture can't show stands here all the same. */
export function reportValues(ds: any, displaySetService: any): { m: any; number: number; values: string[]; where: string; here: boolean }[] {
  const here = new Set(shownMeasurements(ds));
  return (ds.measurements ?? []).map((m: any, n: number) => {
    const images = imagesOf(m, displaySetService);
    const at = images && imagePosition(images.instances, m.ReferencedSOPInstanceUID, Number(m.frameNumber) || 1);
    const image = at ? `Image ${at}` : 'On these images';
    const where = !m.coords?.length
      ? imageOnly(m, displaySetService)
      : !images
        ? 'Its image is not open'
        : !here.has(m)
          ? `${image} of ${[images.Modality, images.SeriesDescription].filter(Boolean).join(' ') || 'another series'}`
          : m.coords.some((c: any) => c.GraphicType === 'MULTIPOINT')
            ? `${image}, its points carry no label`
            : m.image?.frames
              ? `${image}, the first of ${m.image.frames} frames`
              : image;
    return { m, number: n + 1, values: labelLines(m.labels), where: m.missing && m.coords?.length ? `${where}, not all its lines can be drawn` : where, here: here.has(m) };
  });
}

/** What the reader has to know of a report that has been read: nothing to show, or not all of it. */
export function reportState(ds: any, displaySetService: any): { shown: boolean; empty: boolean; noPlace: boolean; undrawn: boolean; notes: string[] } {
  const all: any[] = ds.measurements ?? [];
  const imageSet = (m: any) => imagesOf(m, displaySetService);
  const placed = all.filter(imageSet);
  // The engine opens a report at its first measurement.
  if (placed.length && !imageSet(all[0])) ds.measurements = [...placed, ...all.filter(m => !imageSet(m))];
  numberLabels(ds.measurements ?? []);
  const notes: string[] = [];
  const { unread = 0, remarks = 0 } = unreadValues.get(ds) ?? {};
  if (unread) notes.push(`This report holds ${unread} more ${unread === 1 ? 'value' : 'values'} in a part that Leniewer does not read.`);
  const older = (ds.instances?.length ?? 1) - 1;
  if (older > 0) notes.push(`This is the last of ${older + 1} reports in this series. The ${older === 1 ? 'other is' : 'others are'} not shown.`);
  if (remarks) notes.push(`This report also holds ${remarks} ${remarks === 1 ? 'remark' : 'remarks'} outside its measurements, not shown here.`);
  const left = all.length - shownMeasurements(ds).length;
  if (placed.length && left) {
    const one = left === 1;
    notes.push(`${left} of ${all.length} measurements ${one ? 'is' : 'are'} not shown here: ${one ? 'it is' : 'they are'} on another series, without a line, or the image is not open.`);
  }
  const report = ds.instances?.[0] ?? ds.instance;
  const stranger = placed.some(m => {
    const images = imageSet(m).instances?.[0];
    return images && images.StudyInstanceUID !== report.StudyInstanceUID && !isSamePatient(fromInstance(report), fromInstance(images));
  });
  if (stranger) notes.push('This report is filed under another patient than the images it was measured on.');
  return { shown: placed.length > 0, empty: !all.length, noPlace: all.every(m => !m.coords?.length), undrawn: !!refused(ds) || (all.length > 0 && all.every(m => !m.coords?.length) && all.some(m => m.missing)), notes };
}
