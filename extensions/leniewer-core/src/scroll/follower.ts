import { Enums, utilities as csUtils } from '@cornerstonejs/core';
import { indexNow } from '../layout/railData';
import { cineStore } from '../overlays/cine';
import { currentStudyUid, matchOf, onGridChanged, onStudiesChanged } from '../overlays/useStudyRelation';
import { namesTwoPeople } from '../saving/whoseStudy';
import { activeProtocolId, isVolumeProtocol } from '../toolbar/volumeTools';
import type { Matches } from './matches';
import { readPane } from './readPane';
import { Pane, PaneSays, partner, says } from './together';

/** An image that takes longer than this is said to be waited for. */
const WAIT_MS = 500;

let services: any;
let on = false;
/** The study the switch was pressed in: it does not outlive it. */
let forStudy: string | undefined;
/** The pane last moved. */
let leadId = '';
let matches: Matches = [];
const alone = new Set<string>();
/** What each pane showed when it was last looked at, and which image it was sent to or taken to. */
const known = new Map<string, { series: string; index: number }>();
/** Since when a pane is waited for. */
const since = new Map<string, number>();
let timer = 0;
const people = new Map<string, Pick<Pane, 'relation' | 'twoPeople'>>();

let said = new Map<string, PaneSays>();
let count = 0;
let text = '';
let version = 0;
const listeners = new Set<() => void>();
const changed = () => {
  version += 1;
  listeners.forEach(l => l());
};

const viewportOf = (id: string) => services.cornerstoneViewportService.getCornerstoneViewport(id);
const planesOn = () => isVolumeProtocol(services.hangingProtocolService, activeProtocolId(services.hangingProtocolService));

const personOf = (studyUid: string) => {
  if (!people.has(studyUid)) people.set(studyUid, { relation: matchOf(services.displaySetService, studyUid).relation, twoPeople: namesTwoPeople(studyUid) });
  return people.get(studyUid)!;
};

/** The panes that hold a series of slices, as they are now. */
function panesNow(): (Pane & { series: string })[] {
  const { viewports } = services.viewportGridService.getState();
  return [...(viewports?.entries() ?? [])].flatMap(([id, vp]: [string, any]) => {
    const series = vp?.displaySetInstanceUIDs?.[0];
    const ds = series && services.displaySetService.getDisplaySetByUID(series);
    if (!ds) return [];
    try {
      const read = readPane(viewportOf(id), series);
      return read ? [{ id, series, studyUid: ds.StudyInstanceUID, ...personOf(ds.StudyInstanceUID), ...read, alone: alone.has(id) }] : [];
    } catch {
      return []; // between two series or layouts
    }
  });
}

function drive(panes: Pane[], only?: string) {
  const lead = panes.find(p => p.id === leadId);
  if (!lead || lead.cine) return;
  const index = indexNow(viewportOf(leadId));
  for (const p of panes) {
    if (p === lead || (only && p.id !== only)) continue;
    const to = partner(lead, index, p, matches)?.index;
    const viewport = viewportOf(p.id);
    if (to === undefined || !known.has(p.id) || to === indexNow(viewport)) continue;
    // Noted first: the pane tells of the move at once, and it is not the reader's.
    known.get(p.id)!.index = to;
    csUtils.jumpToSlice(viewport.element, { imageIndex: to, debounceLoading: true });
  }
}

/** Says anew what is true of the images drawn now. */
function speak(panes: Pane[]) {
  const now = performance.now();
  const next = says(panes, leadId, matches);
  window.clearTimeout(timer);
  for (const [id, s] of next) {
    if (s.state !== 'waiting') {
      since.delete(id);
      continue;
    }
    if (!since.has(id)) since.set(id, now);
    const left = since.get(id)! + WAIT_MS - now;
    if (left > 0) {
      next.delete(id);
      timer = window.setTimeout(() => look(), left + 1);
    }
  }
  publish(next, panes.length);
}

function publish(next: Map<string, PaneSays>, panes: number) {
  const nextText = JSON.stringify([on, panes, [...next], [...alone]]);
  if (nextText === text) return;
  [said, count, text] = [next, panes, nextText];
  changed();
}

function reset() {
  on = false;
  matches = [];
  leadId = '';
  [alone, known, since].forEach((kept: { clear(): void }) => kept.clear());
}

/** Looks at every pane: who moved, who came, who went. */
function look() {
  if (on && currentStudyUid() !== forStudy) reset();
  if (!on || planesOn()) {
    known.clear();
    return publish(new Map(), 0);
  }
  const panes = panesNow();
  const ids = new Set(panes.map(p => p.id));
  [...known.keys()].filter(id => !ids.has(id)).forEach(id => known.delete(id));
  const came: string[] = [];
  let moved = false;
  for (const p of panes) {
    // Before its first picture a pane may still be on its way to where the engine left the series.
    if (p.drawn === undefined && known.get(p.id)?.series !== p.series) continue;
    const index = indexNow(viewportOf(p.id));
    const before = known.get(p.id);
    if (before?.series !== p.series) {
      known.set(p.id, { series: p.series, index });
      came.push(p.id);
    } else if (before!.index !== index) {
      before!.index = index;
      if (!p.cine && !p.alone) [leadId, moved] = [p.id, true];
    }
  }
  const active = services.viewportGridService.getActiveViewportId();
  if (!known.has(leadId) || (came.includes(leadId) && !moved)) {
    // The pane that led has another series: it comes to the others, as any that joins.
    const old = [...known.keys()].filter(id => !came.includes(id));
    leadId = old.includes(active) ? active : (old[0] ?? (known.has(active) ? active : (came[0] ?? '')));
  }
  if (moved) drive(panes);
  else came.filter(id => id !== leadId).forEach(id => drive(panes, id));
  speak(moved || came.length ? panesNow() : panes);
}

/** The panes come to one of them. */
function gather(to: string) {
  leadId = to;
  look();
  drive(panesNow());
  speak(panesNow());
}

export const scrollTogether = {
  on: () => on,
  isPlanes: () => !!services && planesOn(),
  saysOf: (viewportId: string) => said.get(viewportId),
  says: () => [...said.values()],
  panes: () => count,
  isAlone: (viewportId: string) => alone.has(viewportId),
  toggle() {
    if (planesOn()) return;
    if (on) {
      on = false;
      known.clear();
      since.clear();
      return look();
    }
    on = true;
    forStudy = currentStudyUid();
    known.clear();
    gather(services.viewportGridService.getActiveViewportId());
  },
  /** Takes a pane out of it, or back in: then it comes to the others. */
  toggleAlone(viewportId: string) {
    if (!on) return;
    if (!alone.delete(viewportId)) {
      alone.add(viewportId);
      if (viewportId === leadId) leadId = panesNow().find(p => !p.alone)?.id ?? viewportId;
      return look();
    }
    if (alone.has(leadId)) leadId = panesNow().find(p => !p.alone && p.id !== viewportId)?.id ?? viewportId;
    look();
    drive(panesNow(), viewportId);
    speak(panesNow());
  },
  subscribe(l: () => void) {
    listeners.add(l);
    return () => void listeners.delete(l);
  },
  getVersion: () => version,
};

/** Follows every pane: where it is going, and what it has drawn. */
export function installScrollTogether({ servicesManager }: any): () => void {
  ({ services } = servicesManager);
  const { displaySetService, viewportGridService, cornerstoneViewportService } = services;
  const onPane = () => on && look();
  const E = Enums.Events;
  const events = [E.STACK_VIEWPORT_SCROLL, E.STACK_NEW_IMAGE, E.VOLUME_NEW_IMAGE, E.IMAGE_RENDERED];
  events.forEach(name => document.addEventListener(name, onPane, true));
  const playing = new Set<string>();
  const stopCine = cineStore.subscribe(() => {
    if (!on) return;
    // When cine stops in a pane, the others come to it.
    const stopped = [...playing].filter(id => !cineStore.get(id)?.isPlaying);
    playing.clear();
    for (const id of viewportGridService.getState().viewports.keys()) if (cineStore.get(id)?.isPlaying) playing.add(id);
    const last = stopped.find(id => known.has(id) && !alone.has(id));
    if (last) gather(last);
    else look();
  });
  const stopStudies = onStudiesChanged(displaySetService, () => {
    people.clear();
    onPane();
  });
  const stopGrid = onGridChanged(viewportGridService, onPane);
  const sub = cornerstoneViewportService.subscribe(cornerstoneViewportService.EVENTS.VIEWPORT_DATA_CHANGED, onPane);
  return () => {
    events.forEach(name => document.removeEventListener(name, onPane, true));
    [stopCine, stopStudies, stopGrid].forEach(stop => stop());
    sub.unsubscribe();
    window.clearTimeout(timer);
    reset();
    publish(new Map(), 0);
  };
}
