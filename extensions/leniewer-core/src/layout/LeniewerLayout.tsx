import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { HangingProtocolService } from '@ohif/core';
import { preserveQueryParameters } from '@ohif/app';
import { useAppConfig } from '@state';

import { useStudyBanner } from './useStudyBanner';
import { CineBar } from './CineBar';
import { Dock } from './Dock';
import { ViewportMenu } from '../contextMenu/ViewportMenu';
import { Button, Icon, LoadingScreen, Tip } from '../ui';
import { FilmStrip } from './FilmStrip';
import { Grip } from './Grip';
import { IdentityCapsule } from './IdentityCapsule';
import { screen, toggleStrip, useScreen, useWindowWidth } from './screen';
import { CARD, cardWidth, STRIP, stripWidth } from './screenMath';
import { Inspector, useLeniewerPanels } from './Inspector';
import { CommandPalette } from './CommandPalette';
import { EmptySlots } from './EmptySlots';
import { identifiedReport } from '../nonImage/NonImageViewport';
import { ImageProblems } from '../nonImage/ImageProblems';
import { guardedScreen, guardedViewport } from '../errors/ScreenBoundary';
import { MissingStudies, StudyProblem, useOpenState } from '../errors/StudyProblems';
import { keyOf } from '../toolbar/labels';
import { noticeSlot } from '../errors/notices';
import { markOpened } from '../worklist/worklistStores';

/** The one pane that would take the film being dragged. */
function markDrop(at: Element | null) {
  const pane = at?.closest('[data-cy=viewport-grid] > *');
  document.querySelectorAll('[data-lw-drop]').forEach(el => el !== pane && el.removeAttribute('data-lw-drop'));
  pane?.setAttribute('data-lw-drop', '');
}

/**
 * Leniewer reading screen.
 *
 *   ┌ who it is      │ panes, to the very top                │ card ┐
 *   │ film strip     │                                       │      │
 *   │ messages       │                                       │      │
 *   └ label          │ one tool band                                ┘
 *
 * Nothing lies over an image. Every piece is Leniewer's own.
 */
function LeniewerLayout({
  extensionManager,
  servicesManager,
  commandsManager,
  hotkeysManager,
  viewports,
  ViewportGridComp,
}: withAppTypes) {
  const [appConfig] = useAppConfig();
  const navigate = useNavigate();
  const { panelService, hangingProtocolService, customizationService } = servicesManager.services;
  const banner = useStudyBanner(servicesManager);

  const [loading, setLoading] = useState(true);
  const openState = useOpenState(loading);
  const arrangement = useScreen();
  const width = useWindowWidth();
  const strip = stripWidth(arrangement, width);
  const wide = strip !== STRIP.narrow;
  const cardW = cardWidth(arrangement, width);
  const leniewerPanels = useLeniewerPanels(servicesManager);
  const openCard = (cardTab: string) => screen.set({ card: true, cardTab });
  // Snaps between narrow and wide; the wide strip can be drawn wider.
  const resizeStrip = (w: number, byKey?: boolean) =>
    byKey
      ? screen.set(wide && w < STRIP.min ? { strip: 'narrow' } : { strip: 'wide', stripW: Math.max(STRIP.min, w) })
      : screen.set(w < 200 ? { strip: 'narrow' } : { strip: 'wide', stripW: Math.max(STRIP.min, w) });

  // Viewports re-measure when a side column opens, closes or changes width.
  useEffect(() => {
    const t = window.setTimeout(() => window.dispatchEvent(new Event('resize')), 0);
    return () => window.clearTimeout(t);
  }, [strip, cardW, arrangement.card]);

  // Anything that activates a Leniewer panel (for example the key image tool)
  // opens the inspector on that tab.
  useEffect(() => {
    const { unsubscribe } = panelService.subscribe(panelService.EVENTS.ACTIVATE_PANEL, ({ panelId }) => {
      if (typeof panelId === 'string' && panelId.startsWith('@leniewer/')) {
        openCard(panelId);
      }
    });
    return unsubscribe;
  }, [panelService]);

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

  const canGoBack = appConfig.showStudyList || appConfig.leniewer?.worklist;

  return (
    <div className="lw-shell" data-cy="leniewer-layout">
      <div className="lw-left" style={{ width: strip }} data-wide={wide}>
        <div className="lw-left-main">
          <IdentityCapsule banner={banner} opening={openState === 'opening'} onWorklist={canGoBack ? goToWorklist : undefined} hotkeysManager={hotkeysManager} />
          <FilmStrip
            servicesManager={servicesManager}
            commandsManager={commandsManager}
            extensionManager={extensionManager}
            hotkeysManager={hotkeysManager}
            wide={wide}
            opening={openState === 'opening'}
          />
          <div className="lw-notice-slot" ref={noticeSlot} />
        </div>
        <div className="lw-reg" data-cy="leniewer-regulatory-label">{appConfig.leniewer?.regulatoryLabel ?? 'Not cleared for diagnostic use'}</div>
        <Grip width={strip} min={STRIP.narrow} max={STRIP.max} side="left" label="Series, narrow or wide" onChange={resizeStrip} onPress={toggleStrip} cy="lw-tray-toggle" />
      </div>
      <div className="lw-main">
      {openState === 'open' && <MissingStudies extensionManager={extensionManager} servicesManager={servicesManager} />}
      {/* Workspace */}
      <div className="relative flex min-h-0 w-full flex-1 flex-row overflow-hidden">
        {openState === 'opening' && <LoadingScreen />}
        <StudyProblem state={openState} onWorklist={goToWorklist} />
        <div
          tabIndex={-1}
          className="lw-panes relative flex h-full min-w-0 flex-1 items-center justify-center overflow-hidden"
          onDragOverCapture={e => markDrop(e.target as Element)}
          onDragLeave={e => !e.currentTarget.contains(e.relatedTarget as Node) && markDrop(null)}
          onDropCapture={() => markDrop(null)}
        >
          <ViewportGridComp
            servicesManager={servicesManager}
            viewportComponents={viewportComponents}
            commandsManager={commandsManager}
          />
          <EmptySlots servicesManager={servicesManager} />
          <ImageProblems servicesManager={servicesManager} />
        </div>
        {arrangement.card ? (
          <div className="lw-side lw-side--right" style={{ width: cardW }}>
            <Grip
              width={cardW}
              min={CARD.min}
              max={CARD.max}
              side="right"
              label="Resize inspector"
              onChange={w => screen.set({ cardW: w })}
            />
            <Inspector
              servicesManager={servicesManager}
              commandsManager={commandsManager}
              extensionManager={extensionManager}
              tab={arrangement.cardTab}
              setTab={openCard}
              onClose={() => screen.set({ card: false })}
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
                    onClick={() => openCard(t.id)}
                  >
                    <Icon name={t.icon} size={18} />
                  </Button>
                </Tip>
              )
            )}
          </nav>
        )}
      </div>

      <CineBar servicesManager={servicesManager} />
      <footer className="lw-band">
        <Dock />
      </footer>
      </div>

      <ViewportMenu />
      <CommandPalette
        servicesManager={servicesManager}
        hotkeysManager={hotkeysManager}
        commandsManager={commandsManager}
        extras={[
          {
            id: 'leniewer.strip',
            group: 'Workspace',
            label: wide ? 'Narrow series list' : 'Wide series list',
            icon: 'panel-left',
            hint: keyOf(hotkeysManager, 'leniewer.strip'),
            keywords: 'series tray thumbnails collapse expand',
            run: toggleStrip,
          },
          {
            id: 'inspector',
            group: 'Workspace',
            label: arrangement.card ? 'Hide inspector' : 'Show findings',
            icon: 'panel-right',
            keywords: 'inspector findings measurements panel',
            run: () => screen.set({ card: !arrangement.card }),
          },
          ...(canGoBack
            ? [{ id: 'worklist', group: 'Workspace', label: 'Back to the worklist', icon: 'chevron-left', run: () => goToWorklist() }]
            : []),
        ]}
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
