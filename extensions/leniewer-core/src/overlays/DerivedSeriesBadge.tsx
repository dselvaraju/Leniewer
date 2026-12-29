import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useSystem } from '@ohif/core';
import { segmentation as cstSegmentation } from '@cornerstonejs/tools';
import { Icon, Tip } from '../ui';
import { shownMeasurements } from '../nonImage/measurementReports';
import { useChipSlot } from './chipSlot';

/**
 * Derived-series badge: the viewport corner control for
 * segmentations, RT structure sets and structured reports. It replaces the
 * engine's load badge and navigation arrows with one Leniewer chip:
 *
 *   SEG  [Load]               before the overlay is loaded
 *   SEG  ‹ Liver 2/5 ›        once loaded: step through segments by name
 *   SR   ‹ 3/7 ›              structured report: step through its findings
 *
 * Registered as the toolbar component `leniewer.derivedBadge`.
 */

const NAMES: Record<string, string> = { SEG: 'Segmentation', RTSTRUCT: 'RT structures', SR: 'Structured report' };
const SHORT: Record<string, string> = { SEG: 'SEG', RTSTRUCT: 'RT', SR: 'SR' };

type State = {
  ds: any | null;
  modality: string | null;
  hydrated: boolean;
  segmentationId: string | null;
  repType: string | null;
  visible: boolean;
  segments: { index: number; label: string }[];
  activeSegment: number | null;
};

const EMPTY: State = { ds: null, modality: null, hydrated: false, segmentationId: null, repType: null, visible: true, segments: [], activeSegment: null };

function readState(servicesManager, viewportId: string): State {
  const { viewportGridService, displaySetService, segmentationService } = servicesManager.services;
  const uids: string[] = viewportGridService.getDisplaySetsUIDsForViewport(viewportId) ?? [];
  const sets = uids.map(u => displaySetService.getDisplaySetByUID(u)).filter(Boolean);
  const ds = sets.find(d => d.isOverlayDisplaySet || ['SEG', 'RTSTRUCT', 'SR'].includes(d.Modality)) ?? null;

  // Segmentations shown in this viewport (labelmap or contour, not surface).
  let segmentationId: string | null = null;
  let segments: State['segments'] = [];
  let activeSegment: number | null = null;
  let repType: string | null = null;
  let visible = true;
  try {
    const reps = (segmentationService.getSegmentationRepresentations?.(viewportId) ?? []).filter(r => r?.type !== 'Surface');
    const rep = reps.find(r => r.active) ?? reps[0];
    if (rep) {
      segmentationId = rep.segmentationId;
      repType = rep.type ?? null;
      // Same rule as the engine's toggle: visible while no segment is hidden.
      try {
        visible = cstSegmentation.config.visibility.getHiddenSegmentIndices(viewportId, { segmentationId: rep.segmentationId, type: rep.type }).size === 0;
      } catch {
        visible = rep.visible !== false;
      }
      const seg = segmentationService.getSegmentation(rep.segmentationId);
      segments = Object.values(seg?.segments ?? {})
        .filter(Boolean)
        .map((s: any) => ({ index: s.segmentIndex, label: s.label || `Segment ${s.segmentIndex}` }));
      activeSegment = segmentationService.getActiveSegment?.(viewportId)?.segmentIndex ?? null;
    }
  } catch {
    // Segmentation service not ready yet.
  }

  if (!ds && !segmentationId) return EMPTY;
  return {
    ds,
    modality: ds?.Modality ?? 'SEG',
    hydrated: !ds || !!ds.isHydrated,
    segmentationId,
    repType,
    visible,
    segments,
    activeSegment,
  };
}

export default function DerivedSeriesBadge({ viewportId }: { viewportId: string }) {
  const { servicesManager, commandsManager } = useSystem();
  const [state, setState] = useState<State>(() => readState(servicesManager, viewportId));
  const [srIndex, setSrIndex] = useState(-1);
  const slot = useChipSlot(viewportId);

  useEffect(() => {
    const { segmentationService, displaySetService, viewportGridService } = servicesManager.services;
    const update = () => setState(readState(servicesManager, viewportId));
    const subs: { unsubscribe: () => void }[] = [];
    const on = (svc, names: string[]) =>
      names.forEach(n => {
        const ev = svc?.EVENTS?.[n];
        if (ev) subs.push(svc.subscribe(ev, update));
      });
    on(segmentationService, [
      'SEGMENTATION_ADDED',
      'SEGMENTATION_MODIFIED',
      'SEGMENTATION_REMOVED',
      'SEGMENTATION_REPRESENTATION_MODIFIED',
      'SEGMENTATION_REPRESENTATION_REMOVED',
      'SEGMENTATION_LOADING_COMPLETE',
    ]);
    on(displaySetService, ['DISPLAY_SETS_CHANGED', 'DISPLAY_SET_SERIES_METADATA_INVALIDATED']);
    on(viewportGridService, ['GRID_STATE_CHANGED', 'VIEWPORTS_READY']);
    update();
    return () => subs.forEach(s => s.unsubscribe());
  }, [servicesManager, viewportId]);

  const { ds, modality, hydrated, segmentationId, repType, visible, segments, activeSegment } = state;
  if (!modality) return null;

  const load = () => commandsManager.runCommand('hydrateSecondaryDisplaySet', { displaySet: ds, viewportId });

  const stepSegment = (dir: number) => {
    const { segmentationService } = servicesManager.services;
    if (!segmentationId || !segments.length) return;
    const at = Math.max(
      0,
      segments.findIndex(s => s.index === activeSegment)
    );
    const next = segments[(at + dir + segments.length) % segments.length];
    segmentationService.setActiveSegment(segmentationId, next.index);
    segmentationService.jumpToSegmentNext?.(segmentationId, next.index, undefined, dir);
    setState(s => ({ ...s, activeSegment: next.index }));
  };

  const toggleVisible = () => {
    if (!segmentationId || !repType) return;
    servicesManager.services.segmentationService.toggleSegmentationRepresentationVisibility(viewportId, {
      segmentationId,
      type: repType,
    });
    // Re-read rather than flip: the toggle's own event may already have updated the state.
    setState(readState(servicesManager, viewportId));
  };

  const srMeasurements: any[] = modality === 'SR' ? shownMeasurements(ds) : [];
  const stepSr = (dir: number) => {
    if (!srMeasurements.length) return;
    const next = (srIndex + dir + srMeasurements.length) % srMeasurements.length;
    setSrIndex(next);
    const vp = servicesManager.services.cornerstoneViewportService.getCornerstoneViewport(viewportId);
    vp?.setViewReference?.({ referencedImageId: srMeasurements[next].imageId });
  };

  const name = NAMES[modality] ?? modality;
  const canLoad = !hydrated && modality !== 'SR';
  const segNav = hydrated && segments.length > 0;
  const srNav = modality === 'SR' && srMeasurements.length > 0;
  const current = segments.find(s => s.index === activeSegment);

  let label: React.ReactNode = null;
  let step: ((dir: number) => void) | null = null;
  if (segNav) {
    const pos = current ? segments.indexOf(current) + 1 : 0;
    label = (
      <>
        <span className="lw-truncate">{current?.label ?? `${segments.length} segments`}</span>
        {pos > 0 && <span className="lw-mono lw-dsb-dim">{`${pos}/${segments.length}`}</span>}
      </>
    );
    step = stepSegment;
  } else if (srNav) {
    label = <span className="lw-mono">{srIndex >= 0 ? `${srIndex + 1}/${srMeasurements.length}` : `${srMeasurements.length} measurement${srMeasurements.length === 1 ? '' : 's'}`}</span>;
    step = stepSr;
  }

  const tip = canLoad
    ? `${name} not loaded yet. Load it to show it over the image.`
    : segNav
      ? `${name}: step through segments`
      : srNav
        ? `${name}: step through its measurements`
        : name;

  const chip = (
    <div className="lw-dsb" data-cy={`lw-derived-badge-${viewportId}`} data-modality={modality} data-loaded={hydrated}>
      <Tip content={tip}>
        <span className="lw-dsb-tag">{SHORT[modality] ?? modality}</span>
      </Tip>
      {canLoad && (
        <button type="button" className="lw-dsb-btn lw-dsb-load" onClick={load} data-cy="lw-derived-load">
          Load
        </button>
      )}
      {step && (
        <>
          <button type="button" className="lw-dsb-btn" aria-label="Previous" onClick={() => step!(-1)} data-cy="lw-derived-prev">
            <Icon name="chevron-left" size={14} />
          </button>
          <span className="lw-dsb-label">{label}</span>
          <button type="button" className="lw-dsb-btn" aria-label="Next" onClick={() => step!(1)} data-cy="lw-derived-next">
            <Icon name="chevron-right" size={14} />
          </button>
        </>
      )}
      {segNav && (
        <Tip content={visible ? `Hide the ${name.toLowerCase()}` : `Show the ${name.toLowerCase()}`}>
          <button
            type="button"
            className="lw-dsb-btn"
            aria-label={visible ? 'Hide overlay' : 'Show overlay'}
            aria-pressed={!visible}
            onClick={toggleVisible}
            data-cy="lw-derived-visibility"
          >
            <Icon name={visible ? 'eye' : 'eye-off'} size={14} />
          </button>
        </Tip>
      )}
    </div>
  );
  return slot ? createPortal(chip, slot) : chip;
}
