import React, { useLayoutEffect, useSyncExternalStore } from 'react';
import { KeyImageBadge } from '../keyImages/KeyImageBadge';
import { PLANE_COLOURS } from '../ui/tokens';
import { Words } from '../ui/Words';
import { chipSlot } from './chipSlot';
import { FusionBadge } from './fusionBadge';
import FusionControl from './FusionControl';
import { PaneState, paneState, paneTextMoved } from './paneState';
import { headerTexts } from './paneTexts';
import { Plane, planeOf } from './planes';
import { windowText } from './windowText';
import { StudyTag } from './studyTag';
import { TogetherText } from '../scroll/PaneLink';
import { isVolumeProtocol } from '../toolbar/volumeTools';

export type Corner = 'tl' | 'tr' | 'bl' | 'br';

/** What a pane shows is planes through a volume, a volume seen from outside, or images as they came. */
function kindOf(p: any): string | undefined {
  const { orientation, viewportType } = p.servicesManager.services.cornerstoneViewportService.getViewportInfo(p.viewportId)?.viewportOptions ?? {};
  if (viewportType === 'stack') return undefined;
  return viewportType === 'volume3d' ? '3D' : planeOf(orientation);
}

/** Everything a pane can say about its picture, by name. `null` when there is nothing to say. */
function partsOf(p: any, kind: string | undefined, { zoom, index, count }: PaneState) {
  // The engine's own number is wrong after a slab, and is not told again.
  const total = count ?? p.imageSliceData?.numberOfSlices ?? 0;
  const number = (index ?? p.imageSliceData?.imageIndex ?? 0) + 1;
  const text: Record<string, [string, React.ReactNode]> = {
    ...headerTexts(p.referenceInstance ?? {}),
    wl: ['Window width and level', windowText(p)],
    zoom: ['Zoom, 100% is the size of the stored image', zoom ? `Zoom ${zoom}%` : ''],
    n: ['Image number', total ? `${number} / ${total}` : ''],
  };
  return (name: string) => {
    if (name === 'tag') return <StudyTag key="tag" instance={p.referenceInstance} servicesManager={p.servicesManager} />;
    if (name === 'key') return <KeyImageBadge key="key" viewportId={p.viewportId} servicesManager={p.servicesManager} />;
    if (name === 'fused') return <FusionBadge key="fused" viewportId={p.viewportId} servicesManager={p.servicesManager} />;
    if (name === 'together') return <TogetherText key="together" viewportId={p.viewportId} />;
    if (name === 'mini') {
      const line = [text.wl[1], zoom && `${zoom}%`, total && `${number}/${total}`].filter(Boolean).join(/^W/.test(text.wl[1]) ? ' ' : ' · ');
      return line ? <span key="mini" data-part="mini">{line}</span> : null;
    }
    if (name === 'chips') {
      return (
        <span key="chips" className="lw-chips">
          <FusionControl viewportId={p.viewportId} />
          <span ref={chipSlot(p.viewportId)} />
        </span>
      );
    }
    if (name === 'plane') {
      return kind ? <span key="plane" data-part="plane" style={{ color: PLANE_COLOURS[kind as Plane] }}>{kind[0].toUpperCase() + kind.slice(1)}</span> : null;
    }
    const [title, value] = text[name];
    return value ? <span key={name} data-part={name} title={title}>{name === 'desc' ? <Words text={String(value)} /> : value}</span> : null;
  };
}

/** What stands in each corner, top to bottom, for each kind of picture. */
const USUAL: Record<Corner, string[]> = {
  tl: ['plane', 'name', 'id', 'date', 'born', 'place'],
  tr: ['tag', 'chips', 'key', 'fused', 'series', 'desc', 'thick', 'tech'],
  bl: ['wl', 'zoom', 'mini'],
  br: ['together', 'n'],
};
const LINES: Record<Corner, string[]> = {
  tl: ['tag', 'name', 'id', 'date', 'key', 'chips', 'fused'],
  tr: [],
  bl: ['wl', 'zoom', 'mini', 'series', 'desc', 'tech', 'together', 'n'],
  br: [],
};
/** A volume seen from outside: whose it is, as beside every image. */
const SOLID: Record<Corner, string[]> = { tl: ['plane', 'name', 'id', 'date'], tr: ['tag', 'chips', 'series', 'desc'], bl: [], br: [] };
const BREAST_WHO = ['tag', 'chips', 'key', 'view', 'name', 'id', 'date'];
const BREAST_HOW = ['tech', 'wl', 'zoom', 'mini'];
/** Mammograms: all of it away from the chest wall. */
const BREAST: Record<string, Partial<Record<Corner, string[]>>> = {
  left: { tl: BREAST_WHO, bl: BREAST_HOW },
  right: { tr: BREAST_WHO, br: BREAST_HOW },
  top: { tl: BREAST_WHO, tr: BREAST_HOW },
  bottom: { bl: BREAST_WHO, br: BREAST_HOW },
};

/** One corner of a pane. Identity stays on every pane, so a screenshot is never without it. */
export function CornerText({ at, ...p }: any) {
  const state = useSyncExternalStore(paneState.subscribe, () => paneState.get(p.viewportId));
  const { air, place } = state;
  const inLines = place === 'lines';
  const { hangingProtocolService } = p.servicesManager.services;
  useLayoutEffect(() => {
    if (inLines) paneTextMoved(p.viewportId);
  });
  if (!p.referenceInstance) return null;
  const kind = kindOf(p);
  const names = (kind === '3D' ? SOLID : air ? BREAST[air] : inLines ? LINES : USUAL)[at as Corner] ?? [];
  if (!names.length) return null;
  // Several views of one series: what they share is said by the largest.
  const views = kind && isVolumeProtocol(hangingProtocolService, hangingProtocolService.getState().protocolId);
  const several = (state.count ?? p.imageSliceData?.numberOfSlices ?? 0) > 1;
  const part = partsOf(p, kind, state);
  return (
    <div className={`lw-corner lw-corner--${at}${inLines ? ' lw-corner--line' : ''}${views ? ' lw-corner--plane' : ''}`}>
      {names.map(part)}
      {air && several && names === BREAST_HOW && part('n')}
    </div>
  );
}
