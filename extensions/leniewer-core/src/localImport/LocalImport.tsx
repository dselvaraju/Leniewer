import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Icon, Menu, MenuContent, MenuItem, MenuLabel, MenuTrigger, ScanLine, Tip, wearWorklistLook } from '../ui';
import { useAppConfig } from '@state';

import { LeniewerLogo } from '../branding/LeniewerLogo';
import { filesFromDrop, loadLocalFiles } from './loadLocalFiles';

/**
 * Open DICOM files from this computer without uploading them anywhere.
 * Files are read in the browser into the `dicomlocal` data source and opened
 * in the Reading view. Used by the worklist (menu + drop anywhere) and by
 * the `/local` page.
 */

type ImportState =
  | { kind: 'idle' }
  | { kind: 'reading'; done: number; total: number }
  | { kind: 'error'; message: string };

export function useLocalImport() {
  const navigate = useNavigate();
  const [state, setState] = useState<ImportState>({ kind: 'idle' });

  const importFiles = async (files: File[]) => {
    if (!files.length) return;
    setState({ kind: 'reading', done: 0, total: files.length });
    const result = await loadLocalFiles(files, (done, total) =>
      setState({ kind: 'reading', done, total })
    );
    if (!result.studyInstanceUIDs.length) {
      setState({
        kind: 'error',
        message: `No DICOM images found in ${files.length} file${files.length > 1 ? 's' : ''}.`,
      });
      return;
    }
    setState({ kind: 'idle' });
    // One entry for each study: a list in one entry is read as a single unknown study, and nothing opens.
    navigate(`/reading/dicomlocal?${new URLSearchParams(result.studyInstanceUIDs.map(uid => ['StudyInstanceUIDs', uid]))}`);
  };

  return { state, importFiles, clearError: () => setState({ kind: 'idle' }) };
}

/** Hidden pickers for files and folders, opened by the buttons. */
function Pickers({ fileRef, folderRef, onFiles }) {
  const take = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = [...(e.target.files || [])];
    e.target.value = '';
    onFiles(files);
  };
  return (
    <>
      <input ref={fileRef} type="file" multiple hidden onChange={take} data-cy="leniewer-local-files-input" />
      <input
        ref={folderRef}
        type="file"
        hidden
        onChange={take}
        // Non-standard but supported by every current browser.
        {...({ webkitdirectory: '', directory: '' } as any)}
      />
    </>
  );
}

function useWindowDrop(onFiles: (files: File[]) => void) {
  const [over, setOver] = useState(false);
  useEffect(() => {
    let depth = 0;
    const hasFiles = (e: DragEvent) => [...(e.dataTransfer?.types || [])].includes('Files');
    const enter = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      depth += 1;
      setOver(true);
    };
    const leave = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      depth = Math.max(0, depth - 1);
      if (!depth) setOver(false);
    };
    const overFn = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      e.dataTransfer!.dropEffect = 'copy';
    };
    const drop = async (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      depth = 0;
      setOver(false);
      onFiles(await filesFromDrop(e.dataTransfer!));
    };
    window.addEventListener('dragenter', enter);
    window.addEventListener('dragleave', leave);
    window.addEventListener('dragover', overFn);
    window.addEventListener('drop', drop);
    return () => {
      window.removeEventListener('dragenter', enter);
      window.removeEventListener('dragleave', leave);
      window.removeEventListener('dragover', overFn);
      window.removeEventListener('drop', drop);
    };
    // onFiles changes every render; the listener only needs the latest one.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return over;
}

const PRIVACY = 'Files stay on this computer. Nothing is uploaded.';

function StatusLine({ state, onDismiss }: { state: ImportState; onDismiss: () => void }) {
  if (state.kind === 'reading') {
    return (
      <div className="lw-local-status" role="status" data-cy="leniewer-local-progress">
        <ScanLine progress={state.total ? (100 * state.done) / state.total : null} label="Reading files" />
        Reading {state.done} of {state.total} files
      </div>
    );
  }
  if (state.kind === 'error') {
    return (
      <div className="lw-local-status lw-local-status--error" role="alert" data-cy="leniewer-local-error">
        <Icon name="warning" size={16} />
        {state.message}
        <Button size="icon" icon="close" aria-label="Dismiss" onClick={onDismiss} />
      </div>
    );
  }
  return null;
}

function DropOverlay() {
  return (
    <div className="lw-drop" data-cy="leniewer-local-drop-overlay">
      <Icon name="upload" size={32} />
      <strong>Drop DICOM files or folders to open them</strong>
      <span>{PRIVACY}</span>
    </div>
  );
}

/** Opening files from the worklist: its menu, its progress, the card of an empty archive, and a drop anywhere. */
export function useWorklistFiles() {
  const { state, importFiles, clearError } = useLocalImport();
  const fileRef = useRef<HTMLInputElement>(null);
  const folderRef = useRef<HTMLInputElement>(null);
  const over = useWindowDrop(importFiles);
  const busy = state.kind === 'reading';
  const files = () => fileRef.current?.click();
  const folder = () => folderRef.current?.click();
  return {
    menu: (
      <Menu>
        <Tip content={`Open DICOM files from this computer. ${PRIVACY}`}>
          <MenuTrigger asChild>
            <Button icon="upload" disabled={busy} aria-label="Open files" data-cy="leniewer-local-open-files">
              <span className="lw-wl-wide">Open files</span>
            </Button>
          </MenuTrigger>
        </Tip>
        <MenuContent align="end">
          <MenuItem icon="document" onSelect={files}>Files</MenuItem>
          <MenuItem icon="folder" onSelect={folder}>Folder</MenuItem>
          <MenuLabel>{PRIVACY}</MenuLabel>
        </MenuContent>
      </Menu>
    ),
    status: <StatusLine state={state} onDismiss={clearError} />,
    first: (
      <div className="lw-wl-first" data-cy="lw-wl-first">
        <Icon name="upload" size={32} />
        <strong className="lw-wl-no-touch">Drop DICOM files or folders here</strong>
        <span>{PRIVACY}</span>
        <div>
          <Button variant="primary" size="lg" disabled={busy} onClick={files}>Choose files</Button>
          <Button variant="secondary" size="lg" disabled={busy} onClick={folder}>Choose folder</Button>
        </div>
      </div>
    ),
    /** Drawn once on the page. */
    host: (
      <>
        <Pickers fileRef={fileRef} folderRef={folderRef} onFiles={importFiles} />
        {over && <DropOverlay />}
      </>
    ),
  };
}

/** `/local`: a Leniewer page for opening local files (replaces the engine's stock page). */
export function LocalImportPage() {
  useEffect(wearWorklistLook, []);
  const [appConfig] = useAppConfig();
  const navigate = useNavigate();
  const { state, importFiles, clearError } = useLocalImport();
  const fileRef = useRef<HTMLInputElement>(null);
  const folderRef = useRef<HTMLInputElement>(null);
  const over = useWindowDrop(importFiles);
  const busy = state.kind === 'reading';

  useEffect(() => {
    document.body.classList.add('bg-background');
    return () => document.body.classList.remove('bg-background');
  }, []);

  return (
    <div className="bg-background text-foreground flex h-screen flex-col" data-cy="leniewer-local-page">
      <header className="bg-card border-border flex h-12 shrink-0 items-center gap-4 border-b px-3">
        <LeniewerLogo />
        <span className="bg-border h-6 w-px" />
        <h1 className="text-[15px] font-semibold">Open local files</h1>
        <div className="ml-auto">
          <Button icon="chevron-left" onClick={() => navigate('/')}>
            Worklist
          </Button>
        </div>
      </header>
      <div className="flex flex-1 items-center justify-center">
        <div className="border-border bg-card w-[520px] rounded-md border border-dashed p-10 text-center">
          <Icon name="upload" size={40} className="text-primary mx-auto mb-4" />
          <div className="text-[16px] font-semibold">Drop DICOM files or folders here</div>
          <div className="text-muted-foreground mt-2 text-[13px]">
            They open in the Reading view. {PRIVACY}
          </div>
          <Pickers fileRef={fileRef} folderRef={folderRef} onFiles={importFiles} />
          <div className="mt-6 flex justify-center gap-2">
            <Button variant="primary" size="lg" disabled={busy} onClick={() => fileRef.current?.click()}>
              Choose files
            </Button>
            <Button variant="secondary" size="lg" disabled={busy} onClick={() => folderRef.current?.click()}>
              Choose folder
            </Button>
          </div>
          <div className="mt-4 h-5">
            <StatusLine state={state} onDismiss={clearError} />
          </div>
        </div>
      </div>
      <div className="bg-card border-border text-muted-foreground flex h-6 shrink-0 items-center border-t px-3 text-[11px]">
        <span className="ml-auto text-[var(--lw-warning)]">
          {appConfig.leniewer?.regulatoryLabel ?? 'Not cleared for diagnostic use'}
        </span>
      </div>
      {over && <DropOverlay />}
    </div>
  );
}
