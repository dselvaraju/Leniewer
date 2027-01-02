export function getFindingActions({ servicesManager, commandsManager }) {
  return {
    /** Show a finding. The pane that shows it becomes the active one first, so that the next key works on what is looked at. */
    leniewerShowFinding: ({ uid }: { uid: string }) => {
      const { measurementService, viewportGridService, cornerstoneViewportService: panes } = servicesManager.services;
      const finding = measurementService.getMeasurement(uid);
      if (!finding) return;
      const active = viewportGridService.getActiveViewportId();
      // The engine's own two steps: a pane that can turn to it, else the one that it would load it into.
      const pane = panes.findNavigationCompatibleViewportId(active, finding.metadata) ?? panes.findUpdateableViewportConfiguration(active, finding)?.viewportId;
      if (pane && pane !== active) viewportGridService.setActiveViewportId(pane);
      commandsManager.run('jumpToMeasurement', { uid });
    },
  };
}
