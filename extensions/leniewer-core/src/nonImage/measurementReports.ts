import { fromInstance, isSamePatient } from '../worklist/patientMatch';

/**
 * Reports of measurements made elsewhere (DICOM SR), as the engine reads them:
 * each kept to its own lines, read once, and taken over as findings only by the
 * pane that still shows it.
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

/** Reads the report for the pane that shows it. */
export const readReport = async (ds: any): Promise<void> => {
  if (!ds.isLoaded) await ds.load({ forPane: true });
};

export function installMeasurementReports({ services, commandsManager }: any) {
  const { displaySetService, viewportGridService, cornerstoneViewportService } = services;
  const paneShows = (viewportId: string, uid: string) =>
    viewportGridService.getActiveViewportId() === viewportId && !!viewportGridService.getDisplaySetsUIDsForViewport(viewportId)?.includes(uid);

  const wrap = (sets: any[] = []) =>
    sets.filter(ds => isReport(ds) && !wrapped.has(ds)).forEach(ds => {
      wrapped.add(ds);
      const read = ds.load;
      let reading: Promise<unknown> | undefined;
      ds.load = async (...args: unknown[]) => {
        if (!ds.isLoaded) {
          // Every reading adds the lines again.
          reading ??= Promise.resolve(read.call(ds)).finally(() => (reading = undefined));
          await reading;
        }
        // Called without a word, it is the step that takes the report over as findings. That
        // step clears the findings there are, so it ends here if the reader has moved on; it
        // starts again when the report is back in the active pane.
        if (!args.length && !paneShows(viewportGridService.getActiveViewportId(), ds.displaySetInstanceUID)) await new Promise(() => {});
      };
    });
  wrap(displaySetService.getActiveDisplaySets());
  const { unsubscribe } = displaySetService.subscribe(displaySetService.EVENTS.DISPLAY_SETS_ADDED, (evt: any) => wrap(evt?.displaySetsAdded));

  const command = commandsManager.getCommand?.('hydrateSecondaryDisplaySet', 'CORNERSTONE');
  if (command && !wrapped.has(command)) {
    wrapped.add(command);
    const takeOver = command.commandFn;
    // The engine gave up without a word when the pane had not drawn the report's images yet.
    command.commandFn = async (options: any) => {
      const { displaySet, viewportId } = options;
      if (!isReport(displaySet)) return takeOver(options);
      while (paneShows(viewportId, displaySet.displaySetInstanceUID)) {
        if (cornerstoneViewportService.getCornerstoneViewport(viewportId)?.getCurrentImageId?.()) return takeOver(options);
        await new Promise(f => setTimeout(f, 50));
      }
      return { StudyInstanceUID: displaySet.StudyInstanceUID, SeriesInstanceUIDs: [] };
    };
  }
  return unsubscribe;
}

/** What the reader has to know of a report that has been read: nothing to show, or not all of it. */
export function reportState(ds: any, displaySetService: any): { shown: boolean; empty: boolean; notes: string[] } {
  const all: any[] = ds.measurements ?? [];
  const imagesOf = (m: any) => (m.displaySetInstanceUID ? displaySetService.getDisplaySetByUID(m.displaySetInstanceUID) : undefined);
  const placed = all.filter(imagesOf);
  // The engine opens a report at its first measurement.
  if (placed.length && !imagesOf(all[0])) ds.measurements = [...placed, ...all.filter(m => !imagesOf(m))];
  const notes: string[] = [];
  const left = all.length - placed.length;
  if (placed.length && left) notes.push(`${left} of ${all.length} measurements ${left === 1 ? 'is' : 'are'} not shown. The report names no image for ${left === 1 ? 'it' : 'them'}, or that image is not open.`);
  const images = placed.length ? imagesOf(placed[0]).instances?.[0] : undefined;
  const report = ds.instances?.[0] ?? ds.instance;
  if (images && images.StudyInstanceUID !== report.StudyInstanceUID && !isSamePatient(fromInstance(report), fromInstance(images))) {
    notes.push('This report is filed under another patient than the images it was measured on.');
  }
  return { shown: placed.length > 0, empty: !all.length, notes };
}
