import React, { useLayoutEffect, useSyncExternalStore } from 'react';
import { KeyImageBadge } from '../keyImages/KeyImageBadge';
import { PLANE_COLOURS } from '../ui/tokens';
import { clock, day } from '../ui/dates';
import { displayName, NO_NAME } from '../worklist/patientMatch';
import { FusionBadge } from './fusionBadge';
import { paneState, paneTextMoved } from './paneState';
import { planeOf } from './planes';
import { StudyTag } from './studyTag';
import { viewName } from './viewName';

export type Corner = 'tl' | 'tr' | 'bl' | 'br';

const num = (v: any) => (v === undefined || v === null || v === '' ? undefined : Number(v));

/** Everything a pane can say about its picture, by name. `null` when there is nothing to say. */
function partsOf(p: any, zoom?: number) {
  const r = p.referenceInstance ?? {};
  const kvp = num(r.KVP);
  const mas = num(r.Exposure) ?? num(r.XRayTubeCurrent);
  const st = num(r.SliceThickness);
  const { windowWidth, windowCenter } = p.voi ?? {};
  const total = p.imageSliceData?.numberOfSlices ?? 0;
  const text: Record<string, [string, React.ReactNode]> = {
    name: ['Patient name', displayName(r.PatientName) || NO_NAME],
    id: ['Patient ID', r.PatientID ? `ID ${r.PatientID}` : 'No ID'],
    date: ['Study date and time', [day(r.StudyDate), clock(r.StudyTime)].filter(Boolean).join(' ')],
    born: ['Birth date and sex', [r.PatientBirthDate ? `Born ${day(r.PatientBirthDate)}` : 'No birth date', r.PatientSex].filter(Boolean).join(', ')],
    place: ['Institution', r.InstitutionName],
    view: ['View', viewName(r)],
    series: ['Series', [r.Modality, r.SeriesNumber !== undefined && r.SeriesNumber !== null ? `Se ${r.SeriesNumber}` : ''].filter(Boolean).join(' ')],
    desc: ['Series description', r.SeriesDescription],
    thick: ['Slice thickness', st ? `ST ${st.toFixed(st < 1 ? 2 : 1)} mm` : ''],
    tech: ['Acquisition technique', [kvp ? `${kvp} kV` : '', mas ? `${mas} mAs` : ''].filter(Boolean).join(' ')],
    wl: ['Window width and level', typeof windowWidth === 'number' && typeof windowCenter === 'number' ? `W ${windowWidth.toFixed(0)} L ${windowCenter.toFixed(0)}` : ''],
    zoom: ['Zoom, 100% is the size of the stored image', zoom ? `Zoom ${zoom}%` : ''],
    n: ['Image number', total ? `${(p.imageSliceData?.imageIndex ?? 0) + 1} / ${total}` : ''],
  };
  return (name: string) => {
    if (name === 'tag') return <StudyTag key="tag" instance={p.referenceInstance} servicesManager={p.servicesManager} />;
    if (name === 'key') return <KeyImageBadge key="key" viewportId={p.viewportId} servicesManager={p.servicesManager} />;
    if (name === 'fused') return <FusionBadge key="fused" viewportId={p.viewportId} servicesManager={p.servicesManager} />;
    if (name === 'mini') {
      const line = [text.wl[1], zoom && `${zoom}%`, total && `${(p.imageSliceData?.imageIndex ?? 0) + 1}/${total}`].filter(Boolean).join(' ');
      return line ? <span key="mini" data-part="mini">{line}</span> : null;
    }
    if (name === 'plane') {
      const plane = planeOf(p.servicesManager.services.cornerstoneViewportService.getViewportInfo(p.viewportId)?.viewportOptions?.orientation);
      return plane ? <span key="plane" data-part="plane" style={{ color: PLANE_COLOURS[plane] }}>{plane[0].toUpperCase() + plane.slice(1)}</span> : null;
    }
    const [title, value] = text[name];
    return value ? <span key={name} data-part={name} title={title}>{value}</span> : null;
  };
}

/** What stands in each corner, top to bottom, for each kind of picture. */
const USUAL: Record<Corner, string[]> = {
  tl: ['plane', 'name', 'id', 'date', 'born', 'place'],
  tr: ['tag', 'key', 'fused', 'series', 'desc', 'thick', 'tech'],
  bl: ['wl', 'zoom', 'mini'],
  br: ['n'],
};
const LINES: Record<Corner, string[]> = {
  tl: ['tag', 'name', 'id', 'date', 'key', 'fused'],
  tr: [],
  bl: ['wl', 'zoom', 'series', 'desc', 'tech', 'n'],
  br: [],
};
const BREAST_WHO = ['tag', 'key', 'view', 'name', 'id', 'date'];
const BREAST_HOW = ['tech', 'wl', 'zoom'];
/** Mammograms: all of it away from the chest wall. */
const BREAST: Record<string, Partial<Record<Corner, string[]>>> = {
  left: { tl: BREAST_WHO, bl: BREAST_HOW },
  right: { tr: BREAST_WHO, br: BREAST_HOW },
  top: { tl: BREAST_WHO, tr: BREAST_HOW },
  bottom: { bl: BREAST_WHO, br: BREAST_HOW },
};

/** One corner of a pane. Identity stays on every pane, so a screenshot is never without it. */
export function CornerText({ at, ...p }: any) {
  const { zoom, air, place } = useSyncExternalStore(paneState.subscribe, () => paneState.get(p.viewportId));
  const inLines = place === 'lines';
  useLayoutEffect(() => {
    if (inLines) paneTextMoved(p.viewportId);
  });
  if (!p.referenceInstance) return null;
  const names = (air ? BREAST[air] : inLines ? LINES : USUAL)[at as Corner] ?? [];
  if (!names.length) return null;
  const several = (p.imageSliceData?.numberOfSlices ?? 0) > 1;
  const part = partsOf(p, zoom);
  return (
    <div className={`lw-corner lw-corner--${at}${inLines ? ' lw-corner--line' : ''}`}>
      {names.map(part)}
      {air && several && names === BREAST_HOW && part('n')}
    </div>
  );
}
