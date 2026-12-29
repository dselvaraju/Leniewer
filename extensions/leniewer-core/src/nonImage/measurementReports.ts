import { classes } from '@ohif/core';
import { imagePosition } from '../layout/imagePosition';
import { labelLines, numberLabels } from '../rendering/reportLabels';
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
const list = (v: any): any[] => (Array.isArray(v) ? v : v ? [v] : []);
const codeOf = (item: any) => item?.ConceptNameCodeSequence?.CodeValue ?? list(item?.ConceptNameCodeSequence)[0]?.CodeValue;

const SCOORD = new Set(['SCOORD', 'SCOORD3D']);
const isLine = (item: any) => SCOORD.has(item?.ValueType) && codeOf(item) !== 'TextPosition';
const code = (CodeValue: string, CodeMeaning: string) => ({ CodeValue, CodingSchemeDesignator: 'DCM', CodeMeaning });

/** The image under a line; for a line in space, its frame of reference. */
const imageUnder = (line: any): string => {
  const ref = list(line.ContentSequence).flatMap(i => list(i?.ReferencedSOPSequence))[0];
  return ref ? `${ref.ReferencedSOPInstanceUID}:${ref.ReferencedFrameNumber ?? 1}` : line.ValueType;
};

/** The engine reads a number 0 as no value; as text it is kept. */
const withZero = (item: any) => {
  const value = item.MeasuredValueSequence?.NumericValue ?? list(item.MeasuredValueSequence)[0]?.NumericValue;
  if (value !== 0) return item;
  const measured = list(item.MeasuredValueSequence)[0];
  return { ...item, MeasuredValueSequence: { NumericValue: '0', MeasurementUnitsCodeSequence: measured.MeasurementUnitsCodeSequence } };
};

/** One group of the report as the parts that lie on one image each; a value without a place goes with the only part there is, or stays apart. */
function partsOf(items: any[]): { line: boolean; items: any[] }[] {
  const values = items.filter(i => i?.ValueType === 'NUM').map(withZero);
  const lines = items.filter(isLine);
  if (lines.length) {
    // Lines of the group itself: its values belong to them as a whole and stand at the first.
    return lines.map((line, n) => ({ line: true, items: n ? [line] : [line, ...values] }));
  }
  const byImage = new Map<string, any[]>();
  const loose: any[] = [];
  for (const value of values) {
    const line = list(value.ContentSequence).find(isLine);
    if (!line) loose.push(value);
    else byImage.set(imageUnder(line), [...(byImage.get(imageUnder(line)) ?? []), value]);
  }
  const parts = [...byImage.values()].map(v => ({ line: true, items: v }));
  if (parts.length === 1) parts[0].items.push(...loose);
  else if (loose.length || !parts.length) parts.push({ line: false, items: loose });
  return parts;
}

/**
 * The engine merges the groups of a report that share a tracking UID, and puts
 * every line of a group on the image of its first. That showed a value on
 * another line, or on another slice. Here each part is read by itself. The
 * stored report is not touched: this is a copy for reading.
 */
export function separateGroups(content: any): any[] {
  return list(content).map(section => {
    if (codeOf(section) !== '126010') return section;
    const read: { uid?: string; line: boolean; items: any[]; group: any; others: any[] }[] = [];
    const rest: any[] = [];
    for (const group of list(section.ContentSequence)) {
      if (codeOf(group) !== '125007') {
        rest.push(group);
        continue;
      }
      const items = list(group.ContentSequence);
      const uid = items.find(i => codeOf(i) === '112040')?.UID;
      const others = items.filter(i => i?.ValueType !== 'NUM' && !isLine(i) && codeOf(i) !== '112040');
      if (!others.some(i => codeOf(i) === '112039')) others.unshift({ ValueType: 'TEXT', ConceptNameCodeSequence: code('112039', 'Tracking Identifier'), TextValue: '' });
      partsOf(items).forEach(part => read.push({ uid, group, others, ...part }));
    }
    // Values given in a group of their own go to the lesion's line, if it has exactly one.
    const kept = read.filter(part => {
      const lines = part.line || !part.uid ? [] : read.filter(r => r.line && r.uid === part.uid);
      if (lines.length === 1) lines[0].items.push(...part.items);
      return lines.length !== 1;
    });
    const groups = kept.map((part, n) => ({
      ...part.group,
      ContentSequence: [{ ValueType: 'UIDREF', ConceptNameCodeSequence: code('112040', 'Tracking Unique Identifier'), UID: `leniewer-part-${n}` }, ...part.others, ...part.items],
    }));
    return { ...section, ContentSequence: [...rest, ...groups] };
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

const imagesOf = (m: any, displaySetService: any) => (m.displaySetInstanceUID ? displaySetService.getDisplaySetByUID(m.displaySetInstanceUID) : undefined);

/** Every measurement of a report, in words: what the picture can't show stands here all the same. */
export function reportValues(ds: any, displaySetService: any): { m: any; number: number; values: string[]; where: string; here: boolean }[] {
  const here = new Set(shownMeasurements(ds));
  return (ds.measurements ?? []).map((m: any, n: number) => {
    const images = imagesOf(m, displaySetService);
    const at = images && imagePosition(images.instances, m.ReferencedSOPInstanceUID, Number(m.frameNumber) || 1);
    const image = at ? `Image ${at}` : 'On these images';
    const where = !m.coords?.length
      ? 'No place given'
      : !images
        ? 'Its image is not open'
        : !here.has(m)
          ? `${image} of ${[images.Modality, images.SeriesDescription].filter(Boolean).join(' ') || 'another series'}`
          : m.coords.some((c: any) => c.GraphicType === 'MULTIPOINT')
            ? `${image}, points not drawn`
            : image;
    return { m, number: n + 1, values: labelLines(m.labels), where, here: here.has(m) };
  });
}

/** What the reader has to know of a report that has been read: nothing to show, or not all of it. */
export function reportState(ds: any, displaySetService: any): { shown: boolean; empty: boolean; noPlace: boolean; notes: string[] } {
  const all: any[] = ds.measurements ?? [];
  const imageSet = (m: any) => imagesOf(m, displaySetService);
  const placed = all.filter(imageSet);
  // The engine opens a report at its first measurement.
  if (placed.length && !imageSet(all[0])) ds.measurements = [...placed, ...all.filter(m => !imageSet(m))];
  numberLabels(ds.measurements ?? []);
  const notes: string[] = [];
  const left = all.length - shownMeasurements(ds).length;
  if (placed.length && left) {
    const one = left === 1;
    notes.push(`${left} of ${all.length} measurements ${one ? 'is' : 'are'} not shown here: ${one ? 'it is' : 'they are'} on another series, or the image is not open or not named.`);
  }
  const report = ds.instances?.[0] ?? ds.instance;
  const stranger = placed.some(m => {
    const images = imageSet(m).instances?.[0];
    return images && images.StudyInstanceUID !== report.StudyInstanceUID && !isSamePatient(fromInstance(report), fromInstance(images));
  });
  if (stranger) notes.push('This report is filed under another patient than the images it was measured on.');
  return { shown: placed.length > 0, empty: !all.length, noPlace: all.every(m => !m.coords?.length), notes };
}
