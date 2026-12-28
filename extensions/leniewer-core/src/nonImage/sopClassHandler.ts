import { utils } from '@ohif/core';
import { archiveAccess, peekTransferSyntax } from './data/archive';
import { describeItem, describeOther, ItemInfo, NON_IMAGE_SOP_CLASSES, videoCannotShow } from './classify';
import { canPlay, markCannotShow, NonImageDisplaySet } from './item';

const CORE = '@leniewer/extension-core';
export const NON_IMAGE_HANDLER = `${CORE}.sopClassHandlerModule.nonImage`;
export const CANNOT_SHOW_HANDLER = `${CORE}.sopClassHandlerModule.cannotShow`;
export const NON_IMAGE_VIEWPORT = `${CORE}.viewportModule.nonImage`;

function displaySet(instances: any[], item: ItemInfo, SOPClassHandlerId: string): NonImageDisplaySet {
  const [instance] = instances;
  return {
    displaySetInstanceUID: utils.guid(),
    SOPClassHandlerId,
    SOPClassUID: instance.SOPClassUID,
    SOPInstanceUID: instance.SOPInstanceUID,
    SeriesInstanceUID: instance.SeriesInstanceUID,
    StudyInstanceUID: instance.StudyInstanceUID,
    Modality: instance.Modality,
    SeriesDescription: instance.SeriesDescription ?? '',
    SeriesNumber: instance.SeriesNumber,
    SeriesDate: instance.SeriesDate,
    SeriesTime: instance.SeriesTime,
    label: instance.SeriesDescription || item.name,
    instances,
    instance,
    // No frames: images are hung first, and nothing tries to prefetch this as an image.
    numImageFrames: 0,
    numInstances: instances.length,
    isReconstructable: false,
    supportsWindowLevel: false,
    leniewerItem: item,
  };
}

/**
 * Display sets for everything that is not an image. `nonImage` takes ECG, PDF
 * and video ahead of the engine's handlers. `cannotShow` replaces the engine's
 * handler for unknown objects, whose display sets leave a blank viewport.
 */
export function getSopClassHandlerModule(managers: any) {
  const { displaySetService } = managers.servicesManager.services;
  displaySetService.setUnsuportedSOPClassHandler(CANNOT_SHOW_HANDLER);

  const learnVideoFormat = async (ds: NonImageDisplaySet) => {
    const { instance } = ds;
    if (instance.AvailableTransferSyntaxUID || instance.TransferSyntaxUID) return;
    const reason = videoCannotShow(await peekTransferSyntax(archiveAccess(managers), instance), canPlay);
    if (!reason) return;
    ds.leniewerItem.cannotShow = reason;
    markCannotShow(ds, reason);
  };

  return [
    {
      name: 'nonImage',
      // Video shares its SOP classes with ordinary images; describeItem tells them apart.
      sopClassUids: [...new Set([...NON_IMAGE_SOP_CLASSES, ...Object.values(utils.sopClassDictionary as Record<string, string>)])],
      getDisplaySetsFromSeries: (instances: any[]) =>
        instances.flatMap(instance => {
          const item = describeItem(instance, canPlay);
          if (!item) return [];
          const ds = displaySet([instance], item, NON_IMAGE_HANDLER);
          if (item.kind === 'video') void learnVideoFormat(ds);
          return [ds];
        }),
    },
    {
      name: 'cannotShow',
      sopClassUids: [],
      getDisplaySetsFromSeries: (instances: any[]) =>
        instances.length ? [displaySet(instances, describeOther(instances[0]), CANNOT_SHOW_HANDLER)] : [],
    },
  ];
}
