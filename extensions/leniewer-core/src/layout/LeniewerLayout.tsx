import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { HangingProtocolService } from '@ohif/core';
// Engine layout plumbing only (resizable panels, modal host); Phase 2 of the
// Darkroom plan replaces these with Leniewer's own series tray and inspector.
import { ResizableHandle, ResizablePanel, ResizablePanelGroup, useModal } from '@ohif/ui-next';
import { preserveQueryParameters } from '@ohif/app';
// Not part of extension-default's public index; pinned via the OHIF submodule.
import SidePanelWithServices from '@ohif/extension-default/src/Components/SidePanelWithServices';
import useResizablePanels from '@ohif/extension-default/src/ViewerLayout/ResizablePanelsHook';
import { useAppConfig } from '@state';

import { LeniewerLogo } from '../branding/LeniewerLogo';
import { PatientBanner } from './PatientBanner';
import { StatusBar } from './StatusBar';
import { useStudyBanner } from './useStudyBanner';
import { ToolPalette } from '../toolbar/ToolPalette';
import { ViewportMenu } from '../contextMenu/ViewportMenu';
import { Button, LoadingScreen, RoomLightMenu, Tip } from '../ui';

const HEADER_H = 48;
const TOOLBAR_H = 66;
const STATUS_H = 24;
const handleClass = 'bg-border w-px';

/**
 * Leniewer reading layout.
 *
 *   ┌ logo │ worklist │ patient + study banner ............ │ undo redo │ prefs ┐
 *   ├ Navigate │ Image │ Measure │ Annotate │ Views │ Compare (labelled ribbon) ┤
 *   │ series │                viewport grid                     │ panels │
 *   └ data source · load progress · timings ........... regulatory label ┘
 */
function LeniewerLayout({
  extensionManager,
  servicesManager,
  commandsManager,
  viewports,
  ViewportGridComp,
  leftPanelClosed = false,
  rightPanelClosed = true,
  leftPanelResizable = true,
  rightPanelResizable = true,
  leftPanelInitialExpandedWidth,
  rightPanelInitialExpandedWidth,
  leftPanelMinimumExpandedWidth,
  rightPanelMinimumExpandedWidth,
}: withAppTypes) {
  const [appConfig] = useAppConfig();
  const navigate = useNavigate();
  const { show } = useModal();
  const { panelService, hangingProtocolService, customizationService } = servicesManager.services;
  const banner = useStudyBanner(servicesManager);

  const [loading, setLoading] = useState(true);
  const hasPanels = useCallback(side => !!panelService.getPanels(side).length, [panelService]);
  const [hasLeftPanels, setHasLeftPanels] = useState(hasPanels('left'));
  const [hasRightPanels, setHasRightPanels] = useState(hasPanels('right'));
  const [leftClosed, setLeftClosed] = useState(leftPanelClosed);
  const [rightClosed, setRightClosed] = useState(rightPanelClosed);

  const [
    leftPanelProps,
    rightPanelProps,
    resizablePanelGroupProps,
    resizableLeftPanelProps,
    resizableViewportGridPanelProps,
    resizableRightPanelProps,
    onHandleDragging,
  ] = useResizablePanels(
    leftPanelClosed,
    setLeftClosed,
    rightPanelClosed,
    setRightClosed,
    hasLeftPanels,
    hasRightPanels,
    leftPanelInitialExpandedWidth,
    rightPanelInitialExpandedWidth,
    leftPanelMinimumExpandedWidth,
    rightPanelMinimumExpandedWidth
  );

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

  useEffect(() => {
    const { unsubscribe } = panelService.subscribe(panelService.EVENTS.PANELS_CHANGED, ({ options }) => {
      setHasLeftPanels(hasPanels('left'));
      setHasRightPanels(hasPanels('right'));
      if (options?.leftPanelClosed !== undefined) setLeftClosed(options.leftPanelClosed);
      if (options?.rightPanelClosed !== undefined) setRightClosed(options.rightPanelClosed);
    });
    return unsubscribe;
  }, [panelService, hasPanels]);

  const viewportComponents = viewports.map(vc => {
    const entry = extensionManager.getModuleEntry(vc.namespace);
    if (!entry?.component) {
      throw new Error(`Viewport ${vc.namespace} is not registered by any loaded extension`);
    }
    return {
      component: entry.component,
      isReferenceViewable: entry.isReferenceViewable,
      displaySetsToDisplay: vc.displaySetsToDisplay,
    };
  });

  const goToWorklist = () => {
    const query = new URLSearchParams();
    preserveQueryParameters(query, customizationService);
    navigate({ pathname: '/', search: decodeURIComponent(query.toString()) });
  };

  const openPreferences = () => {
    const Prefs = customizationService.getCustomization('ohif.userPreferencesModal');
    show({ content: Prefs, title: 'Preferences', containerClassName: 'flex max-w-4xl p-6 flex-col' });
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
        style={{ height: HEADER_H }}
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
          <PatientBanner banner={banner} />
        </div>
        <Tip content={<>Undo<kbd className="lw-kbd">Ctrl Z</kbd></>}>
          <Button size="icon" icon="undo" aria-label="Undo" onClick={() => commandsManager.run('undo')} />
        </Tip>
        <Tip content={<>Redo<kbd className="lw-kbd">Ctrl Y</kbd></>}>
          <Button size="icon" icon="redo" aria-label="Redo" onClick={() => commandsManager.run('redo')} />
        </Tip>
        <RoomLightMenu />
        <Tip content="Preferences">
          <Button size="icon" icon="settings" aria-label="Preferences" onClick={openPreferences} />
        </Tip>
      </header>

      {/* Tool ribbon: every tool labelled, grouped by task */}
      <div
        className="bg-card border-border flex shrink-0 items-center border-b px-1"
        style={{ height: TOOLBAR_H }}
        data-cy="leniewer-toolbar"
      >
        <ToolPalette />
      </div>

      {/* Workspace */}
      <div
        className="relative flex w-full flex-row overflow-hidden"
        style={{ height: `calc(100vh - ${HEADER_H + TOOLBAR_H + STATUS_H}px)` }}
      >
        {loading && <LoadingScreen />}
        <ResizablePanelGroup {...resizablePanelGroupProps}>
          {hasLeftPanels && (
            <>
              <ResizablePanel {...resizableLeftPanelProps}>
                <SidePanelWithServices side="left" isExpanded={!leftClosed} servicesManager={servicesManager} {...leftPanelProps} />
              </ResizablePanel>
              <ResizableHandle onDragging={onHandleDragging} disabled={!leftPanelResizable} className={handleClass} />
            </>
          )}
          <ResizablePanel {...resizableViewportGridPanelProps}>
            <div
              className="bg-background relative flex h-full flex-1 items-center justify-center overflow-hidden"
              onMouseEnter={() => (document.activeElement as HTMLElement)?.blur()}
            >
              <ViewportGridComp
                servicesManager={servicesManager}
                viewportComponents={viewportComponents}
                commandsManager={commandsManager}
              />
            </div>
          </ResizablePanel>
          {hasRightPanels && (
            <>
              <ResizableHandle onDragging={onHandleDragging} disabled={!rightPanelResizable} className={handleClass} />
              <ResizablePanel {...resizableRightPanelProps}>
                <SidePanelWithServices side="right" isExpanded={!rightClosed} servicesManager={servicesManager} {...rightPanelProps} />
              </ResizablePanel>
            </>
          )}
        </ResizablePanelGroup>
      </div>

      <ViewportMenu />
      <StatusBar
        dataSourceName={dataSourceName}
        regulatoryLabel={appConfig.leniewer?.regulatoryLabel ?? 'Not cleared for diagnostic use'}
      />
    </div>
  );
}

export default function getLayoutTemplateModule({ servicesManager, extensionManager, commandsManager, hotkeysManager }) {
  function LeniewerLayoutWithServices(props) {
    return LeniewerLayout({ servicesManager, extensionManager, commandsManager, hotkeysManager, ...props });
  }
  return [{ name: 'leniewerLayout', id: 'leniewerLayout', component: LeniewerLayoutWithServices }];
}
