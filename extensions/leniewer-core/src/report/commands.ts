import { saveReport } from './reportSync';
import { printReport } from './printReport';
import { reportStore } from './reportStore';

/** The current (first) study of the session: the one being reported. */
function currentStudy(servicesManager): string | undefined {
  const params = new URLSearchParams(window.location.search);
  const fromUrl = (params.get('StudyInstanceUIDs') ?? params.get('studyInstanceUIDs') ?? '').split(',')[0];
  return fromUrl || servicesManager.services.displaySetService.getActiveDisplaySets()[0]?.StudyInstanceUID;
}

const regulatoryLabel = () => (window as any).config?.leniewer?.regulatoryLabel ?? 'Not cleared for diagnostic use';

export function getReportActions({ servicesManager, extensionManager }) {
  // allowDuplicates: the engine drops the same words for 30 s, and every attempt gets its answer.
  const notify = (message: string, type = 'info') =>
    servicesManager.services.uiNotificationService?.show({ title: 'Report', message, type, duration: 3000, allowDuplicates: true });

  return {
    /** Save the report to the archive as a DICOM SR, preliminary or final. */
    leniewerSaveReport: async ({ final = false }: { final?: boolean } = {}) => {
      const studyUid = currentStudy(servicesManager);
      if (!studyUid) return;
      if (reportStore.saving(studyUid)) return notify('The report is already being saved.');
      try {
        await saveReport({ servicesManager, extensionManager }, studyUid, final);
        // No success toast: the panel's status line says it, and a toast would
        // cover the panel's own buttons.
      } catch (e) {
        notify(`Could not save the report: ${(e as Error)?.message ?? 'the archive refused it'}.`, 'error');
      }
    },
    /** Print the report, or save it as PDF from the print dialog. */
    leniewerPrintReport: async () => {
      const studyUid = currentStudy(servicesManager);
      if (!studyUid) return;
      await printReport({ servicesManager }, studyUid, regulatoryLabel());
    },
  };
}
