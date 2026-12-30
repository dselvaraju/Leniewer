const kept = new WeakSet<object>();

/**
 * The engine opens a series at its place, and puts the pane back at that place
 * when the first image has arrived. Whatever the reader did in between was undone.
 * The series already opened there, so only the zoom and position are put back.
 */
export function installKeepPlace(service: any): void {
  if (kept.has(service)) return;
  kept.add(service);
  const setPresentations = service.setPresentations.bind(service);
  service.setPresentations = (viewportId: string, presentations: any) => {
    const position = presentations?.positionPresentation;
    const imageId = position?.viewReference?.referencedImageId;
    const viewport = imageId && service.getCornerstoneViewport(viewportId);
    const isStack = viewport && typeof viewport.setBlendMode !== 'function';
    if (!isStack || !viewport.getImageIds?.()?.includes(imageId)) return setPresentations(viewportId, presentations);
    return setPresentations(viewportId, { ...presentations, positionPresentation: { ...position, viewReference: undefined } });
  };
}
