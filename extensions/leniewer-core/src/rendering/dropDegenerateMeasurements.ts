/**
 * Drops measurements that end up with no extent (every handle on the same
 * point, for example a Length started with a single click), so a "0 mm"
 * finding never reaches the inspector or a saved report.
 */
const MIN_EXTENT_MM = 0.01;

export function installDropDegenerateMeasurements({ servicesManager, extensionManager }) {
  try {
    const utilities = extensionManager.getModuleEntry('@ohif/extension-cornerstone.utilityModule.common');
    const { cornerstone, cornerstoneTools } = utilities.exports.getCornerstoneLibraries();
    const { measurementService } = servicesManager.services;
    const onCompleted = (evt: any) => {
      const annotation = evt?.detail?.annotation;
      const points: number[][] = annotation?.data?.handles?.points ?? [];
      // Text-only and single-point tools (probe, arrow text) are never degenerate.
      if (points.length < 2) return;
      const [x0, y0, z0] = points[0];
      const spread = Math.max(...points.map(([x, y, z]) => Math.hypot(x - x0, y - y0, z - z0)));
      if (spread >= MIN_EXTENT_MM) return;
      const uid = annotation.annotationUID;
      cornerstoneTools.annotation.state.removeAnnotation(uid);
      try {
        measurementService.remove(uid);
      } catch {
        // Not mapped to a measurement: removing the annotation is enough.
      }
      cornerstone.getRenderingEngines?.().forEach(re => re.render());
    };
    const target = cornerstone.eventTarget;
    const EVENT = cornerstoneTools.Enums.Events.ANNOTATION_COMPLETED;
    target.addEventListener(EVENT, onCompleted);
    return () => target.removeEventListener(EVENT, onCompleted);
  } catch {
    return () => {};
  }
}
