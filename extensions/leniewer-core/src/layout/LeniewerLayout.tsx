import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { HangingProtocolService } from '@ohif/core';
import { preserveQueryParameters } from '@ohif/app';
import { useAppConfig } from '@state';

import { LeniewerLogo } from '../branding/LeniewerLogo';
import { PatientBanner } from './PatientBanner';
import { StatusBar } from './StatusBar';
import { useStudyBanner } from './useStudyBanner';
import { ToolPalette } from '../toolbar/ToolPalette';
import { ViewportMenu } from '../contextMenu/ViewportMenu';
import { Button, Icon, LoadingScreen, LookSwitch, Tip } from '../ui';
import { SeriesTray } from './SeriesTray';
import { Inspector, useLeniewerPanels } from './Inspector';
import { CommandPalette } from './CommandPalette';
import { EmptySlots } from './EmptySlots';
import { identifiedReport } from '../nonImage/NonImageViewport';
import { ImageProblems } from '../nonImage/ImageProblems';
import { guardedScreen, guardedViewport } from '../errors/ScreenBoundary';
import { MissingStudies, StudyProblem, useOpenState } from '../errors/StudyProblems';
import { useNonImageActive } from '../nonImage/active';
import { markOpened } from '../worklist/worklistStores';
import { SettingsMenu } from '../settings/SettingsMenu';

const HEADER_H = 48;
const TOOLBAR_H = 66;
const STATUS_H = 24;
const TRAY_W = { min: 200, max: 420, compact: 92, initial: 248 };
const INSPECTOR_W = { min: 260, max: 520, initial: 320 };
const LAYOUT_KEY = 'leniewer.layout.v1';

type SideState = { trayW: number; trayCompact: boolean; inspectorW: number; inspectorOpen: boolean | null };

function readSides(): Partial<SideState> {
  try {
    return JSON.parse(window.localStorage.getItem(LAYOUT_KEY) ?? '{}');
  } catch {
    return {};
  }
}

/** Remembered per workstation: tray width and compact mode, inspector width and visibility. */
function useSides(inspectorDefaultOpen: boolean) {
  const [sides, setSides] = useState<SideState>(() => {
    const r = readSides();
    return {
      trayW: r.trayW ?? TRAY_W.initial,
      trayCompact: r.trayCompact ?? false,
      inspectorW: r.inspectorW ?? INSPECTOR_W.initial,
      inspectorOpen: r.inspectorOpen ?? null,
    };
  });
  useEffect(() => {
    try {
      window.localStorage.setItem(LAYOUT_KEY, JSON.stringify(sides));
    } catch {
      // Not remembered in private windows.
    }
  }, [sides]);
  const update = (patch: Partial<SideState>) => setSides(s => ({ ...s, ...patch }));
  return { ...sides, inspectorOpen: sides.inspectorOpen ?? inspectorDefaultOpen, update };
}

/** Drag handle on a side column's inner edge; keyboard arrows resize too. */
function Grip({ width, min, max, side, onChange, label }) {
  const [dragging, setDragging] = useState(false);
  const start = useRef<{ x: number; w: number } | null>(null);
  const clamp = (w: number) => Math.max(min, Math.min(max, w));
  return (
    <div
      className="lw-side-grip"
      role="separator"
      aria-orientation="vertical"
      aria-label={label}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={width}
      tabIndex={0}
      data-dragging={dragging}
      onPointerDown={e => {
        (e.target as HTMLElement).setPointerCapture(e.pointerId);
        start.current = { x: e.clientX, w: width };
        setDragging(true);
      }}
      onPointerMove={e => {
        if (!start.current) return;
        const dx = e.clientX - start.current.x;
        onChange(clamp(start.current.w + (side === 'left' ? dx : -dx)));
      }}
      onPointerUp={() => {
        start.current = null;
        setDragging(false);
        // Viewports re-measure on window resize.
        window.dispatchEvent(new Event('resize'));
      }}
      onKeyDown={e => {
        const step = e.shiftKey ? 40 : 10;
        const grow = side === 'left' ? 'ArrowRight' : 'ArrowLeft';
        const shrink = side === 'left' ? 'ArrowLeft' : 'ArrowRight';
        if (e.key === grow) onChange(clamp(width + step));
        else if (e.key === shrink) onChange(clamp(width - step));
      }}
    />
  );
}

/** Off while an ECG, PDF, video or message is active: they change images in other viewports. */
function UndoRedo({ servicesManager, commandsManager }) {
  const off = useNonImageActive(servicesManager);
  return (
    <>
      <Tip content={<>Undo<kbd className="lw-kbd">Ctrl Z</kbd></>}>
        <Button size="icon" icon="undo" aria-label="Undo" disabled={off} onClick={() => commandsManager.run('undo')} />
      </Tip>
      <Tip content={<>Redo<kbd className="lw-kbd">Ctrl Y</kbd></>}>
        <Button size="icon" icon="redo" aria-label="Redo" disabled={off} onClick={() => commandsManager.run('redo')} />
      </Tip>
    </>
  );
}

/**
 * Leniewer reading layout.
 *
 *   ┌ logo │ worklist │ patient + study banner ...... │ undo redo │ ⌘K │ room │ settings ┐
 *   ├ Navigate │ Image │ Measure │ Annotate │ Views │ Compare (labelled ribbon)         ┤
 *   │ series tray │               viewport grid                  │ inspector (findings) │
 *   └ data source · load progress · timings ................... regulatory label ┘
 *
 * Every piece is Leniewer's own: no engine panels, strips or modals.
 */
function LeniewerLayout({
  extensionManager,
  servicesManager,
  commandsManager,
  viewports,
  ViewportGridComp,
  rightPanelClosed = true,
}: withAppTypes) {
  const [appConfig] = useAppConfig();
  const navigate = useNavigate();
  const { panelService, hangingProtocolService, customizationService } = servicesManager.services;
  const banner = useStudyBanner(servicesManager);

  const [loading, setLoading] = useState(true);
  const openState = useOpenState(loading);
  const sides = useSides(!rightPanelClosed);
  const [inspectorTab, setInspectorTab] = useState('findings');
  const leniewerPanels = useLeniewerPanels(servicesManager);
  const trayWidth = sides.trayCompact ? TRAY_W.compact : sides.trayW;

  // Viewports re-measure when a side column opens, closes or changes mode.
  useEffect(() => {
    const t = window.setTimeout(() => window.dispatchEvent(new Event('resize')), 0);
    return () => window.clearTimeout(t);
  }, [sides.trayCompact, sides.inspectorOpen]);

  // Anything that activates a Leniewer panel (for example the key image tool)
  // opens the inspector on that tab.
  useEffect(() => {
    const { unsubscribe } = panelService.subscribe(panelService.EVENTS.ACTIVATE_PANEL, ({ panelId }) => {
      if (typeof panelId === 'string' && panelId.startsWith('@leniewer/')) {
        setInspectorTab(panelId);
        sides.update({ inspectorOpen: true });
      }
    });
    return unsubscribe;
  }, [panelService]); // eslint-disable-line react-hooks/exhaustive-deps

  // The worklist shows studies opened on this workstation as read.
  useEffect(() => {
    const uid = new URLSearchParams(window.location.search).get('StudyInstanceUIDs')?.split(',')[0];
    if (uid) markOpened([uid]);
  }, []);

  // Then every image keeps its name and ID, also with corner text off.
  const severalPeople = banner.mixedPatients || banner.unconfirmedPatient || banner.twoPeople;
  useEffect(() => {
    document.body.classList.toggle('lw-several-people', severalPeople);
    return () => document.body.classList.remove('lw-several-people');
  }, [severalPeople]);

  useEffect(() => {
    document.body.classList.add('bg-background', 'overflow-hidden');
    return () => document.body.classList.remove('bg-background', 'overflow-hidden');
  }, []);

  useEffect(() => {
    const { unsubscribe } = hangingProtocolService.subscribe(
      HangingProtocolService.EVENTS.PROTOCOL_CHANGED,
      () => setLoading(false)
    );
    return unsubscribe;
  }, [hangingProtocolService]);

  const viewportComponents = viewports.map(vc => {
    const entry = extensionManager.getModuleEntry(vc.namespace);
    if (!entry?.component) {
      throw new Error(`Viewport ${vc.namespace} is not registered by any loaded extension`);
    }
    return {
      component: guardedViewport(vc.namespace.includes('cornerstone-dicom-sr') ? identifiedReport(entry.component, servicesManager) : entry.component),
      isReferenceViewable: entry.isReferenceViewable,
      displaySetsToDisplay: vc.displaySetsToDisplay,
    };
  });

  const goToWorklist = () => {
    const query = new URLSearchParams();
    preserveQueryParameters(query, customizationService);
    navigate({ pathname: '/', search: decodeURIComponent(query.toString()) });
  };


  const dataSource = extensionManager.getActiveDataSource()?.[0];
  // Some sources (local files) have no getConfig(); fall back to the active
  // source's configured name, never to the default archive's.
  const activeSourceName = extensionManager.activeDataSourceName;
  const dataSourceName =
    dataSource?.getConfig?.()?.friendlyName ??
    appConfig.dataSources?.find(ds => ds.sourceName === activeSourceName)?.configuration?.friendlyName ??
    activeSourceName ??
    'Archive';

  return (
    <div className="bg-background flex h-screen flex-col" data-cy="leniewer-layout">
      {/* Header: identity first */}
      <header
        className="bg-card border-border flex shrink-0 items-center gap-4 border-b px-3"
        style={{ minHeight: HEADER_H }}
      >
        <LeniewerLogo />
        {(appConfig.showStudyList || appConfig.leniewer?.worklist) && (
          <Tip content={<>Back to the worklist</>}>
            <Button icon="chevron-left" onClick={goToWorklist} data-cy="leniewer-back-to-worklist">
              Worklist
            </Button>
          </Tip>
        )}
        <span className="bg-border h-6 w-px" />
        <div className="min-w-0 flex-1">
          <PatientBanner banner={banner} opening={openState === 'opening'} />
        </div>
        <UndoRedo servicesManager={servicesManager} commandsManager={commandsManager} />
        <Tip content={<>Search tools and commands<kbd className="lw-kbd">Ctrl K</kbd></>}>
          <Button
            size="icon"
            icon="search"
            aria-label="Search tools and commands"
            data-cy="lw-open-command-palette"
            onClick={() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true }))}
          />
        </Tip>
        <LookSwitch />
        <SettingsMenu />
      </header>

      {/* Tool ribbon: every tool labelled, grouped by task */}
      <div
        className="bg-card border-border flex shrink-0 items-center border-b px-1"
        style={{ height: TOOLBAR_H }}
        data-cy="leniewer-toolbar"
      >
        <ToolPalette />
      </div>

      {openState === 'open' && <MissingStudies extensionManager={extensionManager} servicesManager={servicesManager} />}

      {/* Workspace */}
      <div className="relative flex min-h-0 w-full flex-1 flex-row overflow-hidden">
        {openState === 'opening' && <LoadingScreen />}
        <StudyProblem state={openState} onWorklist={goToWorklist} />
        <div className="lw-side lw-side--left" style={{ width: trayWidth }}>
          <SeriesTray
            servicesManager={servicesManager}
            commandsManager={commandsManager}
            extensionManager={extensionManager}
            compact={sides.trayCompact}
            onToggleCompact={() => sides.update({ trayCompact: !sides.trayCompact })}
          />
          {!sides.trayCompact && (
            <Grip
              width={sides.trayW}
              min={TRAY_W.min}
              max={TRAY_W.max}
              side="left"
              label="Resize series tray"
              onChange={w => sides.update({ trayW: w })}
            />
          )}
        </div>
        <div
          className="lw-panes relative flex h-full min-w-0 flex-1 items-center justify-center overflow-hidden"
        >
          <ViewportGridComp
            servicesManager={servicesManager}
            viewportComponents={viewportComponents}
            commandsManager={commandsManager}
          />
          <EmptySlots servicesManager={servicesManager} />
          <ImageProblems servicesManager={servicesManager} />
        </div>
        {sides.inspectorOpen ? (
          <div className="lw-side lw-side--right" style={{ width: sides.inspectorW }}>
            <Grip
              width={sides.inspectorW}
              min={INSPECTOR_W.min}
              max={INSPECTOR_W.max}
              side="right"
              label="Resize inspector"
              onChange={w => sides.update({ inspectorW: w })}
            />
            <Inspector
              servicesManager={servicesManager}
              commandsManager={commandsManager}
              extensionManager={extensionManager}
              tab={inspectorTab}
              setTab={setInspectorTab}
              onClose={() => sides.update({ inspectorOpen: false })}
            />
          </div>
        ) : (
          <nav className="lw-rail" aria-label="Inspector" data-cy="lw-inspector-rail">
            {[{ id: 'findings', icon: 'findings', label: 'Findings' }, ...leniewerPanels.map(p => ({ id: p.id, icon: p.iconName, label: p.label || p.iconLabel || p.name }))].map(
              t => (
                <Tip key={t.id} content={t.label} side="left">
                  <Button
                    size="icon"
                    aria-label={`Open ${t.label}`}
                    data-cy={t.id === 'findings' ? 'lw-rail-findings' : `${t.id.split('.').pop()}-btn`}
                    onClick={() => {
                      setInspectorTab(t.id);
                      sides.update({ inspectorOpen: true });
                    }}
                  >
                    <Icon name={t.icon} size={18} />
                  </Button>
                </Tip>
              )
            )}
          </nav>
        )}
      </div>

      <ViewportMenu />
      <CommandPalette
        servicesManager={servicesManager}
        commandsManager={commandsManager}
        extras={[
          {
            id: 'tray',
            group: 'Workspace',
            label: sides.trayCompact ? 'Show series names' : 'Series thumbnails only',
            icon: 'panel-left',
            keywords: 'series tray thumbnails collapse expand',
            run: () => sides.update({ trayCompact: !sides.trayCompact }),
          },
          {
            id: 'inspector',
            group: 'Workspace',
            label: sides.inspectorOpen ? 'Hide inspector' : 'Show findings',
            icon: 'panel-right',
            keywords: 'inspector findings measurements panel',
            run: () => sides.update({ inspectorOpen: !sides.inspectorOpen }),
          },
          ...(appConfig.showStudyList || appConfig.leniewer?.worklist
            ? [{ id: 'worklist', group: 'Workspace', label: 'Back to the worklist', icon: 'chevron-left', run: () => goToWorklist() }]
            : []),
        ]}
      />
      <StatusBar
        dataSourceName={dataSourceName}
        regulatoryLabel={appConfig.leniewer?.regulatoryLabel ?? 'Not cleared for diagnostic use'}
      />
    </div>
  );
}

export default function getLayoutTemplateModule({ servicesManager, extensionManager, commandsManager, hotkeysManager }) {
  const Guarded = guardedScreen(LeniewerLayout);
  function LeniewerLayoutWithServices(props) {
    return <Guarded {...{ servicesManager, extensionManager, commandsManager, hotkeysManager }} {...props} />;
  }
  return [{ name: 'leniewerLayout', id: 'leniewerLayout', component: LeniewerLayoutWithServices }];
}
