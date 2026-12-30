/**
 * Leniewer hooks into parts of the pinned engine that are not a public
 * interface. After an engine upgrade a renamed one would switch a safeguard off
 * without a sound, so what is missing is named once, at the start.
 */
export const missingParts = (parts: Record<string, unknown>): string[] =>
  Object.keys(parts).filter(name => typeof parts[name] !== 'function');

const reported = new Set<string>();

export function reportMissingParts(parts: Record<string, unknown>): boolean {
  const missing = missingParts(parts).filter(name => !reported.has(name));
  missing.forEach(name => reported.add(name));
  if (missing.length) {
    console.error(`Leniewer: this engine version lacks ${missing.join(', ')}. The safeguards that use them are off.`);
  }
  return missingParts(parts).length === 0;
}

export const engineParts = ({ commandsManager, services, dataSource, cache }: any): Record<string, unknown> => ({
  'commandsManager.runCommand': commandsManager?.runCommand,
  'dataSource.retrieve.series.metadata': dataSource?.retrieve?.series?.metadata,
  'dataSource.deleteStudyMetadataPromise': dataSource?.deleteStudyMetadataPromise,
  'dataSource.query.instances.search': dataSource?.query?.instances?.search,
  'dataSource.query.studies.mapParams': dataSource?.query?.studies?.mapParams,
  'dataSource.query.studies.search': dataSource?.query?.studies?.search,
  'hangingProtocolService.run': services?.hangingProtocolService?.run,
  'hangingProtocolService.setProtocol': services?.hangingProtocolService?.setProtocol,
  'hangingProtocolService.addProtocol': services?.hangingProtocolService?.addProtocol,
  'hangingProtocolService.protocols': services?.hangingProtocolService?.protocols?.set,
  'hangingProtocolService.getProtocolById': services?.hangingProtocolService?.getProtocolById,
  'hangingProtocolService._matchImages': services?.hangingProtocolService?._matchImages,
  'viewportGridService.setLayout': services?.viewportGridService?.setLayout,
  'viewportGridService.set': services?.viewportGridService?.set,
  'viewportGridService.setDisplaySetsForViewports': services?.viewportGridService?.setDisplaySetsForViewports,
  'displaySetService.makeDisplaySets': services?.displaySetService?.makeDisplaySets,
  'uiNotificationService.show': services?.uiNotificationService?.show,
  'cache.getVolume': cache?.getVolume,
  'cache.getImageLoadObject': cache?.getImageLoadObject,
  'cache.removeImageLoadObject': cache?.removeImageLoadObject,
  'cache.getImageQuality': cache?.getImageQuality,
  'cache.setPartialImage': cache?.setPartialImage,
});
