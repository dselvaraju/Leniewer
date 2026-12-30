import React, { useEffect, useReducer, useRef, useState, useSyncExternalStore } from 'react';
import { createRoot, Root } from 'react-dom/client';
import { Button, Dialog, Select, Switch } from '../ui';
import { seriesNotLoaded } from '../errors/studyLoad';
import { pictureState } from '../nonImage/imageState';
import { exportViewportImage } from './imageExport';
import { burnedInWarnings, canExportDicom, downloadBlob, exportDicomZip, instancesInScope, mixesPeople, TWO_PEOPLE_EXPORT } from './dicomExport';

/**
 * Export window: the image on screen (PNG/JPEG), or the original DICOM files
 * of the series or study as a .zip, de-identified by default.
 */
let open = false;
const listeners = new Set<() => void>();
const store = {
  subscribe: (l: () => void) => {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  },
  get: () => open,
  set: (v: boolean) => {
    open = v;
    listeners.forEach(l => l());
  },
};

function Row({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="lw-set-row">
      <div>
        <div className="lw-set-label">{label}</div>
        {hint && <div className="lw-set-hint">{hint}</div>}
      </div>
      <div className="lw-set-control">{children}</div>
    </div>
  );
}

function activeContext(servicesManager) {
  const { viewportGridService, cornerstoneViewportService, displaySetService } = servicesManager.services;
  const viewportId = viewportGridService.getActiveViewportId();
  const viewport = cornerstoneViewportService.getCornerstoneViewport(viewportId);
  const dsUid = viewportGridService.getDisplaySetsUIDsForViewport(viewportId)?.[0];
  const ds = dsUid ? displaySetService.getDisplaySetByUID(dsUid) : undefined;
  return { viewport, ds };
}

function ExportWindow({ servicesManager, extensionManager, close }) {
  const { viewport, ds } = activeContext(servicesManager);
  // Images keep arriving, or failing, while this window is open.
  const [, look] = useReducer((n: number) => n + 1, 0);
  useEffect(() => {
    const timer = window.setInterval(look, 500);
    return () => window.clearInterval(timer);
  }, []);
  const picture = pictureState(viewport);
  const notify = (message: string, type = 'error') =>
    servicesManager.services.uiNotificationService?.show({ title: 'Export', message, type, duration: 4000 });

  const [format, setFormat] = useState<'png' | 'jpeg'>('png');
  const [annotations, setAnnotations] = useState(true);
  const [studyLabel, setStudyLabel] = useState(false);
  const [scale, setScale] = useState<'1' | '2'>('1');

  const [scope, setScope] = useState<'series' | 'study'>('series');
  const [deidentify, setDeidentify] = useState(true);
  const [keepDates, setKeepDates] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const abort = useRef<AbortController | null>(null);

  const studyUid: string | undefined = ds?.StudyInstanceUID;
  const target = studyUid
    ? { studyInstanceUid: studyUid, seriesInstanceUid: scope === 'series' ? ds?.SeriesInstanceUID : undefined }
    : undefined;
  const count = target ? instancesInScope(target).length : 0;
  const warnings = target ? burnedInWarnings(target) : [];
  const { failed: seriesFailed, loading: seriesLoading } = scope === 'study' && studyUid ? seriesNotLoaded(studyUid) : { failed: 0, loading: 0 };
  const mixed = !!target && mixesPeople(target, deidentify);
  const dicomAllowed = canExportDicom(extensionManager);

  const exportImage = async () => {
    try {
      const { blob, filename } = await exportViewportImage(viewport, {
        format,
        annotations,
        studyLabel,
        scale: scale === '2' ? 2 : 1,
      });
      downloadBlob(blob, filename);
      close();
    } catch (e) {
      notify(`Could not export the image: ${(e as Error).message}.`);
    }
  };

  const exportDicom = async () => {
    if (!target) return;
    abort.current = new AbortController();
    setProgress({ done: 0, total: count });
    try {
      const { blob, filename } = await exportDicomZip(
        { servicesManager, extensionManager },
        {
          ...target,
          deidentify,
          keepDates: deidentify && keepDates,
          signal: abort.current.signal,
          onProgress: (done, total) => setProgress({ done, total }),
        }
      );
      downloadBlob(blob, filename);
      close();
    } catch (e) {
      if ((e as Error).name !== 'AbortError') notify(`Could not export the files: ${(e as Error).message}.`);
    } finally {
      setProgress(null);
      abort.current = null;
    }
  };

  return (
    <div data-cy="lw-export">
      <section className="lw-set-section">
        <h3 className="lw-set-title">Image on screen</h3>
        <Row label="Format">
          <Select
            value={format}
            onValueChange={v => setFormat(v as 'png' | 'jpeg')}
            options={[
              { value: 'png', label: 'PNG (lossless)' },
              { value: 'jpeg', label: 'JPEG (smaller)' },
            ]}
            data-cy="lw-export-format"
          />
        </Row>
        <Row label="Size">
          <Select
            value={scale}
            onValueChange={v => setScale(v as '1' | '2')}
            options={[
              { value: '1', label: 'As on screen' },
              { value: '2', label: 'Double' },
            ]}
          />
        </Row>
        <Row label="Measurements and annotations">
          <Switch checked={annotations} onCheckedChange={setAnnotations} aria-label="Measurements and annotations" />
        </Row>
        <Row label="Patient and study label" hint="Off by default: exported images tend to travel.">
          <Switch checked={studyLabel} onCheckedChange={setStudyLabel} aria-label="Patient and study label" data-cy="lw-export-label" />
        </Row>
        {picture.warnings.length > 0 && (
          <p className="lw-set-hint" role="alert" style={{ color: 'var(--lw-warning)' }} data-cy="lw-export-incomplete">
            {picture.warnings.join(' ')} This warning is written on the exported picture.
          </p>
        )}
        <div className="lw-dialog-foot">
          <span className="lw-set-hint" data-cy="lw-export-refused">{picture.refuse}</span>
          <Button variant="primary" onClick={exportImage} disabled={!!picture.refuse || !!progress} data-cy="lw-export-image">
            Export image
          </Button>
        </div>
      </section>

      <section className="lw-set-section">
        <h3 className="lw-set-title">DICOM files</h3>
        {!dicomAllowed ? (
          <p className="lw-set-hint">This archive does not provide the original files.</p>
        ) : (
          <>
            <Row label="Export" hint={`${count} file${count === 1 ? '' : 's'}`}>
              <Select
                value={scope}
                onValueChange={v => setScope(v as 'series' | 'study')}
                options={[
                  { value: 'series', label: 'This series' },
                  { value: 'study', label: 'Whole study' },
                ]}
                data-cy="lw-export-scope"
              />
            </Row>
            <Row label="De-identify" hint="Removes names, IDs, institution and staff; new UIDs. Descriptions and comments are removed too.">
              <Switch checked={deidentify} onCheckedChange={setDeidentify} aria-label="De-identify" data-cy="lw-export-deidentify" />
            </Row>
            <Row label="Keep dates">
              <Switch
                checked={deidentify && keepDates}
                onCheckedChange={setKeepDates}
                disabled={!deidentify}
                aria-label="Keep dates"
              />
            </Row>
            {deidentify && warnings.length > 0 && (
              <p className="lw-set-hint" data-cy="lw-export-burned-in">
                May have patient details burned into the images, which de-identification does not remove:{' '}
                {warnings.join('; ')}.
              </p>
            )}
            {!deidentify && (
              <p className="lw-set-hint" data-cy="lw-export-identified">
                The files will contain patient information. Share them only where that is allowed.
              </p>
            )}
            <div className="lw-dialog-foot">
              <span className="lw-set-hint" data-cy="lw-export-progress">
                {progress
                  ? `Exporting ${progress.done} of ${progress.total}…`
                  : seriesFailed
                    ? `${seriesFailed} series of this study could not be loaded, so the whole study cannot be exported. Retry it first.`
                    : seriesLoading
                      ? 'This study is still loading. The whole study can be exported when every series is here.'
                      : mixed
                        ? `${TWO_PEOPLE_EXPORT}.`
                        : ''}
              </span>
              <div className="lw-row-gap">
                {progress && (
                  <Button variant="secondary" onClick={() => abort.current?.abort()}>
                    Cancel
                  </Button>
                )}
                <Button variant="primary" onClick={exportDicom} disabled={!count || !!progress || seriesFailed + seriesLoading > 0 || mixed} data-cy="lw-export-dicom">
                  Export DICOM
                </Button>
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  );
}

function ExportHost(props) {
  const isOpen = useSyncExternalStore(store.subscribe, store.get);
  return (
    <Dialog open={isOpen} onOpenChange={o => !o && store.set(false)} title="Export" width={620} data-cy="lw-export-dialog">
      {isOpen && <ExportWindow {...props} close={() => store.set(false)} />}
    </Dialog>
  );
}

let root: Root | undefined;

/** Opens the Export window (mounted once, on first use). */
export function openExportDialog({ servicesManager, extensionManager }) {
  if (!root) {
    const host = document.createElement('div');
    host.id = 'leniewer-export-host';
    document.body.appendChild(host);
    root = createRoot(host);
    root.render(<ExportHost servicesManager={servicesManager} extensionManager={extensionManager} />);
  }
  store.set(true);
}
