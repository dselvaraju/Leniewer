import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { HangingProtocolService } from '@ohif/core';
import { preserveQueryParameters } from '@ohif/app';
import { useAppConfig } from '@state';

import { useStudyBanner } from './useStudyBanner';
import { CineBar } from './CineBar';
import { Dock } from './Dock';
import { ReportReview } from '../report/ReportReview';
import { useLeaving } from '../report/useLeaving';
import { ImageMenus } from '../contextMenu/ImageMenus';
import { LoadingScreen } from '../ui';
import { FilmStrip } from './FilmStrip';
import { Grip } from './Grip';
import { IdentityCapsule } from './IdentityCapsule';
import { currentPrior } from './currentPrior';
import { scrollTogether } from '../scroll/follower';
import { SameIdSearch } from '../worklist/sameIdStudies';
import { MatchBar } from '../scroll/MatchBar';
import { TogetherAloud } from '../scroll/PaneLink';
import { PLANES_ON } from '../scroll/words';
import { focusPanes } from './focus';
import { IdentityLine } from './IdentityLine';
import { installRegionKeys } from './regions';
import { openCardOn, screen, toggleCard, toggleFocus, toggleStrip, useScreen, useView, useWindowWidth, viewNow } from './screen';
import { CARD, cardWidth, SMALL_UNDER, STRIP, stripWidth } from './screenMath';
import { FindingsCard, FindingsPill, PanelButtons } from './FindingsCard';
import { CommandPalette } from './CommandPalette';
import { EmptySlots } from './EmptySlots';
import { SliceRails } from './SliceRail';
import { identifiedReport } from '../nonImage/NonImageViewport';
import { ImageProblems } from '../nonImage/ImageProblems';
import { guardedScreen, guardedViewport } from '../errors/ScreenBoundary';
import { MissingStudies, StudyProblem, useOpenState } from '../errors/StudyProblems';
import { keyOf, noteCornerKey } from '../toolbar/labels';
import { prefs } from '../settings/prefs';
import { noticeSlot } from '../errors/notices';
import { markOpened } from '../worklist/worklistStores';

/** Enter and Space on a button press it; the engine binds them to the image and would take them away. */
const pressesButton = (e: React.KeyboardEvent) =>
  (e.key === 'Enter' || e.key === ' ') && (e.target as HTMLElement).closest('button, a, input, select, textarea') && e.stopPropagation();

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
 * In the focus view only the line that says whose
 * images these are stays. Nothing lies over an image. Every piece is Leniewer's own.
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
  const { focus, drawer } = useView();
  const small = width < SMALL_UNDER;
  // The capsule becomes a line: in the focus view, and where there is no room for a column.
  const inLine = focus || small;
  const showStrip = !focus && (!small || drawer === 'strip');
  const showCard = !focus && (small ? drawer === 'card' : arrangement.card);
  // Snaps between narrow and wide; the wide strip can be drawn wider.
  const resizeStrip = (w: number, byKey?: boolean) =>
    byKey
      ? screen.set(wide && w < STRIP.min ? { strip: 'narrow' } : { strip: 'wide', stripW: Math.max(STRIP.min, w) })
      : screen.set(w < 200 ? { strip: 'narrow' } : { strip: 'wide', stripW: Math.max(STRIP.min, w) });

  // Viewports re-measure when a side column opens, closes or changes width.
  useEffect(() => {
    const t = window.setTimeout(() => window.dispatchEvent(new Event('resize')), 0);
    return () => window.clearTimeout(t);
  }, [strip, cardW, showStrip, showCard, inLine]);

  // Dialogs keep to the right of the column and below the line (.lw-dialog): neither is ever covered.
  useEffect(() => {
    document.body.style.setProperty('--lw-column', `${inLine ? 0 : strip}px`);
    return () => void document.body.style.removeProperty('--lw-column');
  }, [inLine, strip]);

  // The keys are known after the first drawing, and can be changed in Settings.
  useEffect(() => noteCornerKey(hotkeysManager));
  useEffect(() => {
    const stop = prefs.subscribe(() => noteCornerKey(hotkeysManager));
    return () => void stop();
  }, [hotkeysManager]);

  // Anything that activates a Leniewer panel (for example the key image tool)
  // opens the inspector on that tab.
  useEffect(() => {
    const { unsubscribe } = panelService.subscribe(panelService.EVENTS.ACTIVATE_PANEL, ({ panelId }) => {
      if (typeof panelId === 'string' && panelId.startsWith('@leniewer/')) {
        openCardOn(panelId);
      }
    });
    return unsubscribe;
  }, [panelService]);

  // F6 moves between the parts. The focus view ends with the study.
  useEffect(() => {
    const stop = installRegionKeys();
    return () => {
      stop();
      viewNow.set({ focus: false, drawer: null });
    };
  }, []);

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

  const toWorklist = () => {
    const query = new URLSearchParams();
    preserveQueryParameters(query, customizationService);
    navigate({ pathname: '/', search: decodeURIComponent(query.toString()) });
  };

  const { leave: goToWorklist, question: leavingQuestion } = useLeaving(servicesManager.services, toWorklist);

  const showPanels = () => {
    toggleFocus();
    focusPanes();
  };
  const regulatoryLabel = appConfig.leniewer?.regulatoryLabel ?? 'Not cleared for diagnostic use';
  const filmStrip = (
    <FilmStrip
      servicesManager={servicesManager}
      commandsManager={commandsManager}
      extensionManager={extensionManager}
      hotkeysManager={hotkeysManager}
      wide={!small && wide}
      opening={openState === 'opening'}
    />
  );
  const canGoBack = appConfig.showStudyList || appConfig.leniewer?.worklist;

  return (
    <div className="lw-shell" data-cy="leniewer-layout" onKeyDown={pressesButton} onKeyPress={pressesButton}>
      {!inLine && (
        <div className="lw-left" style={{ width: strip }} data-wide={wide}>
          <div className="lw-left-main">
            <IdentityCapsule banner={banner} opening={openState === 'opening'} onWorklist={canGoBack ? goToWorklist : undefined} hotkeysManager={hotkeysManager} />
            {filmStrip}
            <div className="lw-notice-slot" ref={noticeSlot} />
          </div>
          <div className="lw-reg" data-cy="leniewer-regulatory-label">{regulatoryLabel}</div>
          <Grip width={strip} min={STRIP.narrow} max={STRIP.max} side="left" label="Series, narrow or wide" onChange={resizeStrip} onPress={toggleStrip} cy="lw-tray-toggle" />
        </div>
      )}
      <div className="lw-main">
      {inLine && (
        <IdentityLine
          banner={banner}
          opening={openState === 'opening'}
          regulatoryLabel={regulatoryLabel}
          hint={keyOf(hotkeysManager, 'leniewer.focus')}
          onWorklist={!focus && canGoBack ? goToWorklist : undefined}
          onShowPanels={focus ? showPanels : undefined}
          onWarning={() => viewNow.set({ focus: false, drawer: 'strip' })}
        />
      )}
      {openState === 'open' && <MissingStudies extensionManager={extensionManager} servicesManager={servicesManager} />}
      {/* Workspace */}
      <div className="relative flex min-h-0 w-full flex-1 flex-row overflow-hidden">
        {openState === 'opening' && <LoadingScreen />}
        <StudyProblem state={openState} onWorklist={goToWorklist} />
        {small && showStrip && <div className="lw-left lw-left--drawer">{filmStrip}</div>}
        <div
          tabIndex={-1}
          data-region="panes"
          // A press on an image gives it the keyboard, wherever that was before.
          onPointerDownCapture={e => {
            if (e.currentTarget !== document.activeElement && !(e.target as Element).closest('button, input, textarea, select, a, [role=slider]')) focusPanes();
          }}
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
          <SliceRails servicesManager={servicesManager} hotkeysManager={hotkeysManager} />
        </div>
        {showCard && (
          <div className="lw-card-col" style={{ width: cardW }}>
            <Grip width={cardW} min={CARD.min} max={CARD.max} side="right" label="Width of the findings card" onChange={w => screen.set({ cardW: w })} />
            <FindingsCard
              servicesManager={servicesManager}
              commandsManager={commandsManager}
              extensionManager={extensionManager}
              hotkeysManager={hotkeysManager}
              tab={arrangement.cardTab}
              setTab={openCardOn}
              onClose={toggleCard}
            />
          </div>
        )}
      </div>

      <MatchBar hotkeysManager={hotkeysManager} />
      <TogetherAloud />
      <SameIdSearch servicesManager={servicesManager} extensionManager={extensionManager} />
      {!focus && <CineBar servicesManager={servicesManager} />}
      {!focus && (
        <footer className="lw-band">
          <Dock panels={small ? <PanelButtons servicesManager={servicesManager} hotkeysManager={hotkeysManager} drawer={drawer} /> : undefined} />
          {!small && !arrangement.card && <FindingsPill servicesManager={servicesManager} hint={keyOf(hotkeysManager, 'leniewer.card')} onOpen={toggleCard} />}
        </footer>
      )}
      </div>

      <ImageMenus />
      <ReportReview onWorklist={canGoBack ? goToWorklist : undefined} />
      {leavingQuestion}
      <CommandPalette
        servicesManager={servicesManager}
        hotkeysManager={hotkeysManager}
        commandsManager={commandsManager}
        extras={[
          {
            id: 'leniewer.strip',
            group: 'Workspace',
            label: small ? 'Series list' : wide ? 'Narrow series list' : 'Wide series list',
            icon: 'panel-left',
            hint: keyOf(hotkeysManager, 'leniewer.strip'),
            keywords: 'series tray thumbnails collapse expand',
            run: toggleStrip,
          },
          {
            id: 'leniewer.card',
            group: 'Workspace',
            label: showCard ? 'Close findings, key images and report' : 'Findings, key images and report',
            icon: 'panel-right',
            hint: keyOf(hotkeysManager, 'leniewer.card'),
            keywords: 'findings measurements key images report panel card',
            run: toggleCard,
          },
          {
            id: 'leniewer.focus',
            group: 'Workspace',
            label: focus ? 'Show panels' : 'Focus view',
            icon: 'focus',
            hint: keyOf(hotkeysManager, 'leniewer.focus'),
            keywords: 'focus full screen hide panels images only',
            run: toggleFocus,
          },
          {
            id: 'leniewer.currentPrior',
            group: 'Compare',
            label: 'Current beside prior',
            icon: 'prior',
            keywords: 'compare previous study side by side old',
            off: () => currentPrior(servicesManager.services).off,
            run: () => commandsManager.run('leniewerCurrentPrior'),
          },
          {
            id: 'leniewer.scrollTogether',
            group: 'Compare',
            label: 'Scroll together',
            icon: 'link',
            hint: keyOf(hotkeysManager, 'leniewer.scrollTogether'),
            keywords: 'sync synchronize link panes series slices follow',
            off: () => (scrollTogether.isPlanes() ? PLANES_ON : undefined),
            run: () => commandsManager.run('leniewerScrollTogether'),
          },
          {
            id: 'leniewer.matchSlices',
            group: 'Compare',
            label: 'Match slices',
            icon: 'link',
            hint: keyOf(hotkeysManager, 'leniewer.matchSlices'),
            keywords: 'sync manual offset align panes scroll together prior',
            off: () => (scrollTogether.isPlanes() ? PLANES_ON : undefined),
            run: () => scrollTogether.openMatching(),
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
