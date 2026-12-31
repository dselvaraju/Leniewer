import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useHref, useLocation, useNavigate } from 'react-router-dom';
import { useAppConfig } from '@state';
import { matchStudies, NO_NAME, openLabel, rankPriors } from './patientMatch';
import { prefs } from '../settings/prefs';
import { Button, Dialog, Icon, Kbd, LookSwitch, Menu, MenuContent, MenuItem, MenuLabel, MenuSeparator, MenuTrigger, ScanLine, Tip, wearWorklistLook } from '../ui';
import { SettingsMenu } from '../settings/SettingsMenu';
import { deleteList, markOpened, markUnopened, renameList, SavedList, saveList, setView, useOpened, useSavedLists, useView } from './worklistStores';
import { LeniewerLogo } from '../branding/LeniewerLogo';
import { useWorklistFiles } from '../localImport/LocalImport';
import { DateRange, useStudyDetails, useStudySearch, WorklistStudy } from './useStudySearch';
import { PicturesContext } from './StudyPicture';
import { StudyPictures } from './studyPictures';
import { RowProps, rowId, StudyCard, StudyTable } from './StudyRows';
import { OpenButton, StudyPreview } from './StudyPreview';
import { Group, SortMenu, WorklistFilters } from './WorklistFilters';
import { headline, SortBy, sortStudies } from './headline';
import { ageAndSex, bornText, rangeText } from './words';

/** ms in which a study that the list has just put there can't be opened. */
const UNSEEN = 400;

/** Calls once what is drawn now is on screen: a long list on a slow computer takes its time. */
function onceShown(then: () => void): () => void {
  let timer = 0;
  const frame = requestAnimationFrame(() => (timer = window.setTimeout(then)));
  return () => {
    cancelAnimationFrame(frame);
    window.clearTimeout(timer);
  };
}

/** How the list was left, for coming back from reading. In memory only: it holds what was searched for. */
type Left = { text: string; modalities: string[]; range: DateRange; unreadOnly: boolean; activeList: string | null; sort: SortBy; uid: string | null; scroll: number };
let left: Left | null = null;

function useWindowSize() {
  const [size, setSize] = useState({ width: window.innerWidth });
  useEffect(() => {
    const on = () => setSize({ width: window.innerWidth });
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return size;
}

function useWidth(): [React.RefCallback<HTMLElement>, number] {
  const [width, setWidth] = useState(() => (window.innerWidth < 1000 ? window.innerWidth - 32 : window.innerWidth * 0.62 - 52));
  const watch = useRef<ResizeObserver>();
  const ref = useCallback((el: HTMLElement | null) => {
    watch.current?.disconnect();
    if (!el) return;
    setWidth(el.clientWidth);
    watch.current = new ResizeObserver(() => setWidth(el.clientWidth));
    watch.current.observe(el);
  }, []);
  return [ref, width];
}

/**
 * Leniewer worklist: a sentence that says what is listed, a card for each study with its own picture, and a
 * large preview with one button. docs/features/worklist.md
 */
export default function LeniewerWorklist({ extensionManager, servicesManager }: withAppTypes) {
  const [appConfig] = useAppConfig();
  const navigate = useNavigate();
  const location = useLocation();
  const readingHref = useHref('/reading');
  const [dataSource, setDataSource] = useState<any>(null);
  // Data sources must be initialised (auth headers, clients) before querying,
  // the same way OHIF's DataSourceWrapper does for its study list.
  useEffect(() => {
    const ds = extensionManager.getActiveDataSource()?.[0];
    if (!ds) return;
    let cancelled = false;
    Promise.resolve(
      ds.initialize?.({ params: {}, query: new URLSearchParams(window.location.search) })
    ).then(() => !cancelled && setDataSource(ds));
    return () => {
      cancelled = true;
    };
  }, [extensionManager]);
  const dataSourceName = dataSource?.getConfig?.()?.friendlyName ?? 'Archive';

  const siteRange = (): DateRange => prefs.get().worklistRange ?? appConfig.leniewer?.worklistDefaultRange ?? 'all';
  const back = useRef(left);
  const [text, setText] = useState(back.current?.text ?? '');
  const [modalities, setModalities] = useState<string[]>(back.current?.modalities ?? []);
  const [range, setRange] = useState<DateRange>(back.current?.range ?? siteRange());
  const filters = useMemo(() => ({ text, modalities, range }), [text, modalities, range]);
  const { studies: found, loading, error, limited, failed, waiting, key: answered, refresh, hurry } = useStudySearch(dataSource, filters);
  const opened = useOpened();
  const savedLists = useSavedLists();
  const view = useView();
  const [unreadOnly, setUnreadOnly] = useState(back.current?.unreadOnly ?? false);
  const [activeList, setActiveList] = useState<string | null>(back.current?.activeList ?? null);
  const [sort, setSort] = useState<SortBy>(back.current?.sort ?? 'newest');
  const [naming, setNaming] = useState<{ rename?: SavedList; name: string } | null>(null);
  const [deleted, setDeleted] = useState<{ name: string; undo: () => void } | null>(null);
  const [menu, setMenu] = useState<{ study: WorklistStudy; x: number; y: number } | null>(null);
  const studies = useMemo(
    () => sortStudies(unreadOnly ? found.filter(s => !opened[s.studyInstanceUid]) : found, sort),
    [found, unreadOnly, opened, sort]
  );
  /** Which row is whose. A refresh that brings the same again moves nothing. */
  const order = useMemo(() => JSON.stringify(studies.map(s => [s.studyInstanceUid, s.patientName, s.mrn])), [studies]);
  const unopened = useMemo(() => found.filter(s => !opened[s.studyInstanceUid]).length, [found, opened]);

  const applyList = (l: SavedList | null) => {
    setActiveList(l?.id ?? null);
    setText(l?.text ?? '');
    setModalities(l?.modalities ?? []);
    setRange(l?.range ?? siteRange());
    setUnreadOnly(l?.unreadOnly ?? false);
  };
  /** A filter changed by hand leaves the saved list; the list itself stays as it was saved. */
  const edit = (change: () => void) => {
    setActiveList(null);
    change();
  };

  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const selected = studies.find(s => s.studyInstanceUid === selectedUid) ?? null;
  const { series, seriesCheck, others, check, again } = useStudyDetails(dataSource, selected);
  const matched = useMemo(
    () => (selected ? others.map(o => ({ ...o, match: matchStudies(selected.study, o.study) })) : []),
    [selected, others]
  );
  const searchRef = useRef<HTMLInputElement>(null);
  const rowsRef = useRef<HTMLDivElement>(null);
  const leaving = useRef(false);
  /** The last two clicks on rows: the row, the list it was in, and when. */
  const clicks = useRef<{ uid: string; list: unknown; at: number }[]>([]);

  const files = useWorklistFiles();
  const { width: windowWidth } = useWindowSize();
  const [listRef, listWidth] = useWidth();
  /** The preview is a page of its own. */
  const paged = windowWidth < 1000;
  const compact = view === 'compact' && !paged;
  /** The compact table takes the width; the preview folds to a bar, and opens over it. */
  const folded = compact && windowWidth < 1340;
  const [unfolded, setUnfolded] = useState(false);

  const pictures = useMemo(() => {
    const root = dataSource?.getConfig?.()?.wadoRoot;
    return new StudyPictures({ root, headers: () => servicesManager?.services.userAuthenticationService?.getAuthorizationHeader?.() ?? {} });
  }, [dataSource]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => pictures.dispose(), [pictures]);

  useEffect(() => {
    document.body.classList.add('bg-background', 'overflow-hidden');
    return () => document.body.classList.remove('bg-background', 'overflow-hidden');
  }, []);

  // One prior at most is ticked by itself; everything else is the reader's choice, for this study only.
  const suggested = useMemo(() => {
    const ranked = selected ? rankPriors(selected.study, matched.map(o => ({ ...o.study, uid: o.studyInstanceUid, relation: o.match.relation })), o => o.relation) : [];
    return ranked.slice(0, 1).map(o => o.uid);
  }, [selected, matched]);
  // Ticks stay when a refresh finds the same studies, matched the same way.
  const offered = JSON.stringify([selected?.study, selectedUid, matched.map(o => [o.studyInstanceUid, o.match.relation, o.study])]);
  const [ticked, setTicked] = useState<{ offered: string; uids: string[] }>();
  const priorUids = ticked?.offered === offered ? ticked.uids : suggested;
  const setPriorUids = (change: (uids: string[]) => string[]) => setTicked({ offered, uids: change(priorUids) });

  // A study chosen by the list, not by the reader, can't be opened before it could be seen:
  // an Enter or a click on its way was meant for the one before. The same goes for a row that the
  // reader chose just after the rows had changed: it may not be the one aimed at.
  const movedAt = useRef(-UNSEEN);
  const [settled, setSettled] = useState(true);
  const [moves, setMoves] = useState(0);
  const listedAt = useRef(-UNSEEN);
  const settle = () => {
    // Until it is on screen, and from then on for a moment.
    movedAt.current = Infinity;
    setSettled(false);
    setMoves(n => n + 1);
  };
  const choose = (uid: string | null, at?: number) => {
    if (at === undefined ? uid !== selectedUid : at - listedAt.current < UNSEEN) {
      settle();
    }
    setSelectedUid(uid);
  };
  useLayoutEffect(() => {
    if (settled) return;
    let timer = 0;
    const cancel = onceShown(() => {
      movedAt.current = performance.now();
      timer = window.setTimeout(() => setSettled(true), UNSEEN);
    });
    return () => {
      cancel();
      window.clearTimeout(timer);
    };
  }, [settled, moves]);
  // Whose the rows are and where they stand, scrolling aside: a line that comes or goes above them,
  // or a longer description, puts another study under the pointer as surely as a new list does.
  const places = useRef<{ order: string; tops: number[] }>({ order: '', tops: [] });
  const stopPlacing = useRef(() => {});
  const sizes = useRef<ResizeObserver>();
  const sized = useRef(new Set<Element>());
  const looks = useRef(new Map<Element, { scroll: number; height: number; content: number }>());
  const place = (scrolling = false) => {
    const scroller = rowsRef.current;
    const list = scroller?.parentElement;
    if (!scroller || !list) return;
    // When the list or its content changes size, the browser may scroll by itself, back or forth:
    // every row moves though none has another place in the list. The reader's scrolling changes no size.
    let resized = false;
    let shifted = false;
    for (const el of [scroller, list]) {
      const was = looks.current.get(el);
      const is = { scroll: el.scrollTop, height: el.clientHeight, content: el.scrollHeight };
      const other = !was || Math.abs(is.height - was.height) > 1 || Math.abs(is.content - was.content) > 1;
      resized ||= other;
      shifted ||= !!was && other && is.scroll !== was.scroll;
      looks.current.set(el, other || !was ? is : { ...was, scroll: is.scroll });
    }
    if (scrolling && !resized) return;
    // Any of these can change size without a new drawing: a font that arrives, the window.
    const parts = new Set<Element>([list, ...list.children, ...scroller.children, ...scroller.querySelectorAll('[data-uid]')]);
    for (const el of sized.current) if (!parts.has(el)) sizes.current?.unobserve(el);
    for (const el of parts) if (!sized.current.has(el)) sizes.current?.observe(el);
    sized.current = parts;
    const scrolled = scroller.scrollTop + list.scrollTop;
    const tops = [...scroller.querySelectorAll('[data-uid]')].map(r => r.getBoundingClientRect().top + scrolled);
    // Not exactly the same: on a scaled display a scrolled row stands a hair off.
    const same = places.current.order === order && tops.length === places.current.tops.length && tops.every((t, i) => Math.abs(t - places.current.tops[i]) <= 1);
    if (same && !shifted) return;
    places.current = { order, tops };
    listedAt.current = Infinity;
    stopPlacing.current();
    stopPlacing.current = onceShown(() => (listedAt.current = performance.now()));
  };
  const placing = useRef(place);
  placing.current = place;
  useLayoutEffect(() => {
    const again = () => placing.current();
    const scrolled = () => placing.current(true);
    const list = rowsRef.current?.parentElement;
    sizes.current = new ResizeObserver(again);
    sized.current = new Set();
    // Scroll events don't bubble; this hears both the list's and the rows'.
    list?.addEventListener('scroll', scrolled, { capture: true, passive: true });
    return () => {
      sizes.current?.disconnect();
      list?.removeEventListener('scroll', scrolled, { capture: true });
      stopPlacing.current();
    };
  }, []);
  useLayoutEffect(() => place());

  // Keep the selection inside the current results. When a search or filter
  // drops the selected study, select the newest match instead of leaving the
  // study panel empty (and Enter doing nothing).
  useLayoutEffect(() => {
    if (!studies.length || leaving.current) return;
    if (!studies.some(s => s.studyInstanceUid === selectedUid)) choose(studies[0].studyInstanceUid);
  }, [studies, selectedUid]); // eslint-disable-line react-hooks/exhaustive-deps

  // The answer to a new search starts at its first study; back from reading, at the one that was left.
  useLayoutEffect(() => {
    const was = back.current?.uid;
    const there = !!answered && studies.some(s => s.studyInstanceUid === was);
    choose((there ? was : studies[0]?.studyInstanceUid) ?? null);
    if (!answered) return;
    if (there && rowsRef.current) {
      rowsRef.current.scrollTop = back.current!.scroll;
      rowsRef.current.focus({ preventScroll: true });
    }
    back.current = null;
  }, [answered]); // eslint-disable-line react-hooks/exhaustive-deps

  const now = { text, modalities, range, unreadOnly, activeList, sort, uid: selectedUid };
  const latest = useRef(now);
  latest.current = now;
  useEffect(() => {
    const scroller = rowsRef.current;
    let scroll = 0;
    const on = () => (scroll = scroller?.scrollTop ?? 0);
    scroller?.addEventListener('scroll', on, { passive: true });
    return () => {
      scroller?.removeEventListener('scroll', on);
      left = { ...latest.current, scroll };
    };
  }, []);

  /** Whether a key or click meant what is on screen now. */
  const seen = () => (window.event?.timeStamp ?? performance.now()) - movedAt.current >= UNSEEN;

  const open = (study: WorklistStudy | null, withPriors = priorUids, inNewTab = false) => {
    // Until a search is answered, the studies listed are not what was asked for.
    if (waiting) return hurry();
    // One study is opened from here, and then the page changes.
    if (!study || leaving.current) return;
    // The time of the key or click itself: on a slow computer it can be handled much later.
    if (!seen()) return;
    const uids = [study.studyInstanceUid, ...withPriors].join(',');
    if (inNewTab) {
      window.open(`${readingHref}?StudyInstanceUIDs=${uids}`, '_blank', 'noopener');
      return markOpened([study.studyInstanceUid]);
    }
    leaving.current = true;
    pictures.stop();
    markOpened([study.studyInstanceUid]);
    navigate(`/reading?StudyInstanceUIDs=${uids}`);
  };

  /** On a narrow window the preview is a page: the browser's own back returns to the list. */
  const page = paged && !!selectedUid && (location.state as any)?.preview === selectedUid && !!selected;
  const wasPage = useRef(false);
  useLayoutEffect(() => {
    if (page) settle();
    else if (wasPage.current && document.activeElement === document.body) rowsRef.current?.focus({ preventScroll: true });
    wasPage.current = page;
  }, [page]); // eslint-disable-line react-hooks/exhaustive-deps
  const showPage = (uid: string) => {
    settle();
    navigate(location.pathname + location.search, { state: { preview: uid } });
  };

  const onPress = (s: WorklistStudy, e: React.MouseEvent) => {
    const early = e.timeStamp - listedAt.current < UNSEEN;
    clicks.current = [...clicks.current.slice(-1), { uid: s.studyInstanceUid, list: order, at: e.timeStamp }];
    choose(s.studyInstanceUid, e.timeStamp);
    if (e.ctrlKey || e.metaKey) return early ? undefined : open(s, [], true);
    if (paged) showPage(s.studyInstanceUid);
  };
  // Both clicks on this study: the list may have changed under the pointer.
  const onDouble = (s: WorklistStudy) =>
    clicks.current.length === 2 &&
    clicks.current.every(c => c.uid === s.studyInstanceUid && c.list === order && c.at - listedAt.current >= UNSEEN) &&
    open(s, []);
  // Like a click: not on a row that has just come to be there.
  const onMenu = (s: WorklistStudy, at: { x: number; y: number }) =>
    !waiting && seen() && (window.event?.timeStamp ?? performance.now()) - listedAt.current >= UNSEEN && setMenu({ study: s, ...at });
  // The rows are drawn once; what they call is always of now.
  const calls = useRef({ onPress, onDouble, onMenu });
  calls.current = { onPress, onDouble, onMenu };
  const rowCalls = useMemo(
    () => ({
      // Rows that moved just now, and were not measured yet, are measured before a press counts.
      onPress: (s: WorklistStudy, e: React.MouseEvent) => (placing.current(), calls.current.onPress(s, e)),
      onDouble: (s: WorklistStudy) => void (placing.current(), calls.current.onDouble(s)),
      onMenu: (s: WorklistStudy, at: { x: number; y: number }) => void (placing.current(), calls.current.onMenu(s, at)),
    }),
    []
  );

  const reveal = (uid: string) => document.getElementById(rowId(uid))?.scrollIntoView({ block: 'nearest' });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest?.('[role="dialog"], [role="menu"]')) return;
      const inSearch = document.activeElement === searchRef.current;
      if (e.key === 'F6') {
        e.preventDefault();
        const stops = [searchRef.current, rowsRef.current, document.querySelector<HTMLElement>('.lw-wl-preview .lw-pv-open')].filter(Boolean) as HTMLElement[];
        const at = stops.findIndex(s => s === document.activeElement || s.parentElement?.contains(document.activeElement));
        return stops[(at + (e.shiftKey ? -1 : 1) + stops.length) % stops.length]?.focus();
      }
      if (page) {
        if (e.key === 'Escape') navigate(-1);
        else if (e.key === 'Enter' && !e.repeat && !target?.closest?.('button, a, input, label')) open(selected);
        return;
      }
      const inPreview = !!target?.closest?.('.lw-wl-preview');
      const inField = !inSearch && !!target?.closest?.('input, select, textarea, [contenteditable="true"]');
      const inControl = inField || (!inSearch && !!target?.closest?.('button, a, label, [role="checkbox"]'));
      const move = { ArrowDown: 1, ArrowUp: -1, PageDown: 8, PageUp: -8, Home: -Infinity, End: Infinity }[e.key];
      // From a filter, up and down go on to the rows; in the preview they scroll it.
      if (move !== undefined && !inPreview && !inField && (Math.abs(move) === 1 || !inSearch) && !target?.closest?.('[aria-haspopup]')) {
        e.preventDefault();
        const i = studies.findIndex(s => s.studyInstanceUid === selectedUid);
        const next = studies[Math.min(studies.length - 1, Math.max(0, i + move))];
        if (next) {
          choose(next.studyInstanceUid, e.timeStamp);
          reveal(next.studyInstanceUid);
          if (inControl) rowsRef.current?.focus({ preventScroll: true });
        }
        return;
      }
      if (e.key === 'Escape') {
        if (unfolded) return setUnfolded(false);
        if (!inSearch) return;
        if (text) edit(() => setText(''));
        else searchRef.current?.blur();
        return;
      }
      // Keys typed into a control (chip, checkbox, button, menu) belong to that control.
      if (inControl) return;
      if (e.key === 'Enter') {
        e.preventDefault();
        if (!e.repeat) open(selected, priorUids, e.ctrlKey || e.metaKey);
        return;
      }
      if (inSearch || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === '/') {
        e.preventDefault();
        searchRef.current?.focus();
      } else if (e.key.toLowerCase() === 'v' && !paged) {
        setView(compact ? 'cards' : 'compact');
      } else if ((e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10')) && selected) {
        e.preventDefault();
        const box = document.getElementById(rowId(selected.studyInstanceUid))?.getBoundingClientRect();
        if (box) onMenu(selected, { x: box.left + 90, y: box.top + 40 });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  useLayoutEffect(() => {
    if (selectedUid) reveal(selectedUid);
  }, [compact]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!deleted) return;
    const timer = window.setTimeout(() => setDeleted(null), 6000);
    return () => window.clearTimeout(timer);
  }, [deleted]);

  useEffect(wearWorklistLook, []);

  const plain = !text.trim() && !modalities.length && JSON.stringify(range) === JSON.stringify(siteRange());
  const asked = [text.trim() && `“${text.trim()}”`, range !== 'all' && rangeText(range), modalities.join(' or ')].filter(Boolean).join(', ');
  const words = headline({ searching: waiting, error, found: found.length, unopened, unopenedOnly: unreadOnly, limited, failed, archive: dataSourceName, asked });
  const empty = !waiting && !error && !failed.length && !found.length && !asked;
  const label = openLabel(matched.filter(o => priorUids.includes(o.studyInstanceUid)).map(o => o.match.relation));
  const regulatory = appConfig.leniewer?.regulatoryLabel ?? 'Not cleared for diagnostic use';
  const button = <OpenButton label={label} waiting={waiting} disabled={waiting || !settled} onOpen={() => open(selected)} />;
  const rows: RowProps[] = studies.map(s => ({ study: s, selected: s.studyInstanceUid === selectedUid, opened: !!opened[s.studyInstanceUid], search: waiting ? '' : text, ...rowCalls }));
  const listing = {
    tabIndex: 0,
    'aria-label': 'Studies',
    'aria-busy': waiting,
    'aria-activedescendant': selected ? rowId(selected.studyInstanceUid) : undefined,
    'data-lw-scroller': true,
  };
  const preview = selected && (
    <StudyPreview
      study={selected}
      search={waiting ? '' : text}
      series={series}
      seriesCheck={seriesCheck}
      matched={matched}
      check={check}
      again={again}
      ticked={priorUids}
      onTick={(uid, on) => setPriorUids(u => (on ? [...u, uid] : u.filter(x => x !== uid)))}
      waiting={waiting}
    >
      {button}
    </StudyPreview>
  );

  return (
    <PicturesContext.Provider value={pictures}>
      <div className="lw-wl" data-view={compact ? 'compact' : 'cards'} data-paged={paged} data-page={page} data-cy="leniewer-worklist">
        <main className="lw-wl-list" ref={listRef} data-narrow={listWidth < 720} data-wide={listWidth >= 1000} hidden={page}>
          <div className="lw-wl-bar">
            <LeniewerLogo />
            <div className="lw-wl-search">
              <Icon name="search" size={18} />
              <input
                ref={searchRef}
                value={text}
                onChange={e => edit(() => setText(e.target.value))}
                placeholder="Name, ID, accession or description"
                aria-label="Search by name, ID, accession or description"
                autoComplete="off"
                spellCheck={false}
                data-cy="leniewer-worklist-search"
              />
              <Kbd>/</Kbd>
            </div>
            <div className="lw-wl-acts">
              {files.menu}
              <Tip content="Refresh the worklist">
                <Button size="icon" icon="refresh" aria-label="Refresh" onClick={refresh} />
              </Tip>
              <LookSwitch />
              <SettingsMenu />
            </div>
          </div>

          <div className="lw-wl-head">
            <div>
              <h1>
                <span className="lw-wl-total">{words.first}</span>
                <small data-warn={words.warn} data-cy={words.warn ? 'lw-wl-note' : 'lw-wl-second'} title={words.count !== undefined ? 'On this workstation' : undefined}>
                  {words.warn && <Icon name="warning" size={16} />}
                  {words.count !== undefined && <b>{words.count} </b>}
                  {words.second}
                </small>
              </h1>
              {words.action && (
                <button
                  type="button"
                  className="lw-link"
                  onClick={() => (words.action === 'again' ? refresh() : words.action === 'all' ? edit(() => setUnreadOnly(false)) : edit(() => { setText(''); setModalities([]); setRange('all'); }))}
                  data-cy="lw-wl-action"
                >
                  {{ again: 'Try again', all: 'Show all', clear: 'Clear search and filters' }[words.action]}
                </button>
              )}
              <span className="lw-sr-only" role="status">{waiting ? '' : `${words.first}. ${words.count ?? ''} ${words.second}`}</span>
            </div>
            <div className="lw-wl-head-end">
              <SortMenu sort={sort} onSort={setSort} />
              {!paged && (
                <Group className="lw-seg" role="group" aria-label="View">
                  <button type="button" aria-pressed={!compact} aria-label="Cards" title="Cards (V)" onClick={() => setView('cards')}><Icon name="cards" size={18} /></button>
                  <button type="button" aria-pressed={compact} aria-label="Compact table" title="Compact table (V)" onClick={() => setView('compact')} data-cy="lw-view-compact"><Icon name="rows" size={18} /></button>
                </Group>
              )}
            </div>
          </div>
          <div className="lw-wl-scan">{loading && <ScanLine label="Searching the archive" />}</div>
          {files.status}

          <WorklistFilters
            width={listWidth}
            lists={savedLists}
            active={activeList}
            unopenedOnly={unreadOnly}
            unopened={unopened}
            plain={plain}
            deleted={deleted && { name: deleted.name, undo: () => { deleted.undo(); setDeleted(null); } }}
            onAll={() => applyList(null)}
            onUnopened={() => edit(() => setUnreadOnly(u => !u))}
            onList={applyList}
            onSave={() => setNaming({ name: '' })}
            onRename={l => setNaming({ rename: l, name: l.name })}
            onDelete={l => {
              setDeleted({ name: l.name, undo: deleteList(l.id) });
              if (activeList === l.id) setActiveList(null);
            }}
            range={range}
            onRange={r => edit(() => setRange(r))}
            modalities={modalities}
            onModalities={m => edit(() => setModalities(m))}
          />

          {empty && files.first}
          <div className="lw-wl-rows" ref={rowsRef} hidden={empty} {...listing} role={compact ? 'group' : 'listbox'}>
            {compact ? <StudyTable rows={rows} sort={sort} onSort={setSort} /> : rows.map(r => <StudyCard key={r.study.studyInstanceUid} {...r} />)}
          </div>
          {folded && selected && (
            <div className="lw-wl-fold" aria-busy={waiting}>
              <div>
                <b><bdi>{selected.patientName || NO_NAME}</bdi></b>
                <span>ID <span className="lw-wl-id">{selected.mrn || 'none'}</span>, {bornText(selected)}{ageAndSex(selected) && `, ${ageAndSex(selected)}`}</span>
              </div>
              <Button variant="secondary" onClick={() => setUnfolded(true)} aria-expanded={unfolded} data-cy="lw-wl-unfold">Preview</Button>
              {!unfolded && button}
            </div>
          )}
        </main>

        {!empty && (paged ? page : !folded || unfolded) && (
          <aside className="lw-wl-preview" aria-label={selected ? `Preview of ${selected.patientName || NO_NAME}` : 'Preview'} aria-busy={waiting} data-over={folded} data-cy="leniewer-worklist-preview">
            {page && <button type="button" className="lw-pv-back" onClick={() => navigate(-1)} data-cy="lw-wl-back"><Icon name="chevron-left" size={18} />{words.first}</button>}
            {folded && <Button className="lw-pv-close" size="icon" icon="close" aria-label="Close the preview" onClick={() => setUnfolded(false)} />}
            {preview || <div className="lw-pv-note lw-pv-nothing">{waiting ? 'Searching' : 'Choose a study to see its picture, series and priors.'}</div>}
          </aside>
        )}

        <footer className="lw-wl-foot">
          <span className="lw-wl-reg">{regulatory}</span>
          <span className="lw-wl-source">{dataSourceName}</span>
          <span className="lw-wl-keys"><Kbd>↑</Kbd><Kbd>↓</Kbd> choose <Kbd>Enter</Kbd> open <Kbd>/</Kbd> search <Kbd>V</Kbd> view</span>
        </footer>
        {files.host}

        <Menu open={!!menu} onOpenChange={o => !o && setMenu(null)}>
          <MenuTrigger asChild><span className="lw-wl-point" style={{ left: menu?.x ?? 0, top: menu?.y ?? 0 }} /></MenuTrigger>
          <MenuContent onCloseAutoFocus={e => { e.preventDefault(); rowsRef.current?.focus({ preventScroll: true }); }} data-cy="lw-row-menu">
            {menu && (
              <>
                <MenuLabel><bdi>{menu.study.patientName || NO_NAME}</bdi>, ID {menu.study.mrn || 'none'}</MenuLabel>
                {menu.study === selected && priorUids.length > 0 && <MenuItem icon="arrow-right" onSelect={() => open(menu.study)}>{label}</MenuItem>}
                <MenuItem icon="arrow-right" onSelect={() => open(menu.study, [])}>{menu.study === selected && priorUids.length ? 'Open without priors' : 'Open'}</MenuItem>
                <MenuItem icon="layout" onSelect={() => open(menu.study, [], true)}>Open in new tab</MenuItem>
                <MenuSeparator />
                <MenuItem icon="search" disabled={!menu.study.mrn} onSelect={() => edit(() => { setText(menu.study.mrn); setModalities([]); setRange('all'); setUnreadOnly(false); })}>Show only this ID</MenuItem>
                <MenuItem icon="eye-off" disabled={!opened[menu.study.studyInstanceUid]} onSelect={() => markUnopened(menu.study.studyInstanceUid)}>Mark as not yet opened</MenuItem>
              </>
            )}
          </MenuContent>
        </Menu>

        <Dialog open={!!naming} onOpenChange={o => !o && setNaming(null)} title={naming?.rename ? 'Rename this list' : 'Save these filters as a list'} width={420} data-cy="lw-save-list-dialog">
          <form
            onSubmit={e => {
              e.preventDefault();
              const name = naming?.name.trim();
              if (!name) return;
              if (naming!.rename) renameList(naming!.rename.id, name);
              else setActiveList(saveList({ name, text, modalities, range, unreadOnly }));
              setNaming(null);
            }}
          >
            {!naming?.rename && (
              <p className="lw-set-hint lw-set-lead">
                {[text.trim() && `“${text.trim()}”`, rangeText(range), modalities.join(', ') || 'any modality', unreadOnly && 'not yet opened here'].filter(Boolean).join(', ')}
              </p>
            )}
            <input
              className="lw-input"
              autoFocus
              value={naming?.name ?? ''}
              onChange={e => setNaming(n => n && { ...n, name: e.target.value })}
              placeholder="List name, for example CT this week"
              aria-label="List name"
              data-cy="lw-list-name"
            />
            <div className="lw-dialog-foot">
              <span className="lw-set-hint">Saved on this workstation.</span>
              <Button variant="primary" type="submit" disabled={!naming?.name.trim()} data-cy="lw-list-save">
                {naming?.rename ? 'Rename' : 'Save list'}
              </Button>
            </div>
          </form>
        </Dialog>
      </div>
    </PicturesContext.Provider>
  );
}
