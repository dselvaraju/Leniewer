import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { matchStudies, needsCheck, NO_NAME, openLabel, rankPriors, reasonText, RELATION_LABEL, whoText } from './patientMatch';
import { useNavigate } from 'react-router-dom';
import { prefs } from '../settings/prefs';
import { utils } from '@ohif/core';
import { Button, Dialog, Icon, LookSwitch, ScanLine, Tip, wearWorklistLook } from '../ui';
import { SettingsMenu } from '../settings/SettingsMenu';
import { SavedList, deleteList, markOpened, saveList, useOpened, useSavedLists } from './worklistStores';
import { useAppConfig } from '@state';

import { LeniewerLogo } from '../branding/LeniewerLogo';
import { DateRange, WorklistStudy, useStudyDetails, useStudySearch } from './useStudySearch';
import { LocalImportControls } from '../localImport/LocalImport';
import { shortModalities } from './modalities';

const { formatDate } = utils;

const MODALITIES = ['CT', 'MR', 'CR', 'DX', 'US', 'MG', 'PT', 'NM', 'XA'];
const RANGES: { id: DateRange; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: '3d', label: '3 days' },
  { id: '7d', label: '7 days' },
  { id: '30d', label: '30 days' },
  { id: 'all', label: 'All' },
];

const fmtTime = (t: string) => (t && t.length >= 4 ? `${t.slice(0, 2)}:${t.slice(2, 4)}` : '');
const ageAt = (dob: string, at: string) => {
  if (!dob || dob.length < 8 || !at || at.length < 8) return '';
  let y = Number(at.slice(0, 4)) - Number(dob.slice(0, 4));
  if (at.slice(4, 8) < dob.slice(4, 8)) y -= 1;
  return y >= 0 ? `${y}Y` : '';
};

const Chip = ({ active, onClick, children }) => (
  <button type="button" onClick={onClick} aria-pressed={active} className="lw-filter">
    {children}
  </button>
);

/** The study's modalities on one line; the rest are counted, and named in the tooltip. */
function Modalities({ value }: { value?: string }) {
  const { shown, more, all } = shortModalities(value);
  const tag = (
    <span className="lw-wl-mod" data-cy="lw-modalities">
      {shown.join(' ')}
      {more > 0 && ` +${more}`}
    </span>
  );
  return more > 0 ? <Tip content={all.join(', ')}>{tag}</Tip> : tag;
}

type SortKey = 'date' | 'patient' | 'modality';
const COLUMNS: { label: string; sort?: SortKey; className?: string }[] = [
  { label: '', className: 'lw-wl-status-col' },
  { label: 'Patient', sort: 'patient' },
  { label: 'MRN' },
  { label: 'DOB' },
  { label: 'Study date', sort: 'date' },
  { label: 'Mod', sort: 'modality' },
  { label: 'Description', className: 'lw-wl-desc' },
  { label: 'Accession' },
  { label: 'Referring', className: 'lw-wl-opt' },
  { label: 'Images', className: 'lw-wl-num lw-wl-opt' },
];

function sortStudies(list: WorklistStudy[], key: SortKey, asc: boolean) {
  const val = (s: WorklistStudy) =>
    key === 'patient' ? (s.patientName || '').toUpperCase() : key === 'modality' ? s.modalities || '' : `${s.date}${s.time}`;
  const sorted = [...list].sort((a, b) => val(a).localeCompare(val(b)));
  return asc ? sorted : sorted.reverse();
}

/** ms in which a study that the list has just put there can't be opened. */
const UNSEEN = 400;

/**
 * Leniewer worklist: one search box, quick date ranges, modality chips, a dense
 * sortable-by-date table, and a study panel with series and priors to pick
 * before opening. Keyboard: / search, ↑↓ select, Enter open, Esc clear.
 */
export default function LeniewerWorklist({ extensionManager }: withAppTypes) {
  const [appConfig] = useAppConfig();
  const navigate = useNavigate();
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

  const [text, setText] = useState('');
  const [modalities, setModalities] = useState<string[]>([]);
  const [range, setRange] = useState<DateRange>(
    prefs.get().worklistRange ?? appConfig.leniewer?.worklistDefaultRange ?? 'all'
  );
  const filters = useMemo(() => ({ text, modalities, range }), [text, modalities, range]);
  const { studies: found, loading, error, limited, failed, waiting, key: answered, refresh, hurry } = useStudySearch(dataSource, filters);
  const opened = useOpened();
  const savedLists = useSavedLists();
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [activeList, setActiveList] = useState<string | null>(null);
  const [sort, setSort] = useState<{ key: SortKey; asc: boolean }>({ key: 'date', asc: false });
  const [savingList, setSavingList] = useState(false);
  const [listName, setListName] = useState('');
  const studies = useMemo(
    () => sortStudies(unreadOnly ? found.filter(s => !opened[s.studyInstanceUid]) : found, sort.key, sort.asc),
    [found, unreadOnly, opened, sort]
  );
  const unreadCount = found.filter(s => !opened[s.studyInstanceUid]).length;

  const applyList = (l: SavedList | null) => {
    setActiveList(l?.id ?? null);
    setText(l?.text ?? '');
    setModalities(l?.modalities ?? []);
    setRange(l?.range ?? prefs.get().worklistRange ?? appConfig.leniewer?.worklistDefaultRange ?? 'all');
    setUnreadOnly(l?.unreadOnly ?? false);
  };
  const clearListIfEdited = () => setActiveList(null);

  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const selected = studies.find(s => s.studyInstanceUid === selectedUid) ?? null;
  const { series, seriesCheck, others, check } = useStudyDetails(dataSource, selected);
  const matched = useMemo(
    () => (selected ? others.map(o => ({ ...o, match: matchStudies(selected.study, o.study) })) : []),
    [selected, others]
  );
  const searchRef = useRef<HTMLInputElement>(null);
  const leaving = useRef(false);
  /** The last two clicks on rows: the row, the list it was in, and when. */
  const clicks = useRef<{ uid: string; list: unknown; at: number }[]>([]);
  const rowRefs = useRef<Record<string, HTMLTableRowElement | null>>({});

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
  const choose = (uid: string | null, at?: number) => {
    if (at === undefined ? uid !== selectedUid : at - listedAt.current < UNSEEN) {
      movedAt.current = performance.now();
      setSettled(false);
      setMoves(n => n + 1);
    }
    setSelectedUid(uid);
  };
  useEffect(() => {
    if (settled) return;
    const timer = window.setTimeout(() => setSettled(true), UNSEEN);
    return () => window.clearTimeout(timer);
  }, [settled, moves]);
  useLayoutEffect(() => {
    listedAt.current = performance.now();
  }, [studies]);

  // Keep the selection inside the current results. When a search or filter
  // drops the selected study, select the newest match instead of leaving the
  // study panel empty (and Enter doing nothing).
  useLayoutEffect(() => {
    if (!studies.length || leaving.current) return;
    if (!studies.some(s => s.studyInstanceUid === selectedUid)) choose(studies[0].studyInstanceUid);
  }, [studies, selectedUid]); // eslint-disable-line react-hooks/exhaustive-deps

  // The answer to a new search starts at its first study.
  useLayoutEffect(() => choose(studies[0]?.studyInstanceUid ?? null), [answered]); // eslint-disable-line react-hooks/exhaustive-deps

  const open = (study: WorklistStudy | null, withPriors = priorUids) => {
    // Until a search is answered, the studies listed are not what was asked for.
    if (waiting) return hurry();
    // One study is opened from here, and then the page changes.
    if (!study || leaving.current) return;
    // The time of the key or click itself: on a slow computer it can be handled much later.
    if ((window.event?.timeStamp ?? performance.now()) - movedAt.current < UNSEEN) return;
    leaving.current = true;
    markOpened([study.studyInstanceUid]);
    const uids = [study.studyInstanceUid, ...withPriors].join(',');
    navigate(`/reading?StudyInstanceUIDs=${uids}`);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const inSearch = document.activeElement === searchRef.current;
      // Keys typed into a control (chip, checkbox, button, menu) belong to that
      // control. Only the search box and the table itself drive the worklist.
      const target = e.target as HTMLElement | null;
      const inOtherControl =
        !inSearch &&
        !!target?.closest?.('button, a, input, select, textarea, label, [role="checkbox"], [role="menuitem"], [contenteditable="true"]');
      if (inOtherControl) {
        return;
      }
      if (e.key === '/' && !inSearch) {
        e.preventDefault();
        searchRef.current?.focus();
        return;
      }
      if (e.key === 'Escape' && inSearch) {
        setText('');
        searchRef.current?.blur();
        return;
      }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const i = studies.findIndex(s => s.studyInstanceUid === selectedUid);
        const next = studies.at(Math.min(studies.length - 1, Math.max(0, i + (e.key === 'ArrowDown' ? 1 : -1))));
        if (next) {
          choose(next.studyInstanceUid, e.timeStamp);
          rowRefs.current[next.studyInstanceUid]?.scrollIntoView({ block: 'nearest' });
        }
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        if (!e.repeat) open(selected);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const toggleModality = (m: string) => {
    clearListIfEdited();
    setModalities(ms => (ms.includes(m) ? ms.filter(x => x !== m) : [...ms, m]));
  };

  useEffect(wearWorklistLook, []);

  const builtIn = [
    { id: 'all', label: 'All studies', count: undefined as number | undefined, apply: () => applyList(null) },
  ];

  return (
    <div className="lw-wl" data-cy="leniewer-worklist">
      <header className="lw-wl-head">
        <LeniewerLogo />
        <span className="lw-vsep" />
        <h1 className="lw-wl-title">Worklist</h1>
        <div className="lw-wl-search">
          <Icon name="search" size={16} />
          <input
            ref={searchRef}
            value={text}
            onChange={e => {
              clearListIfEdited();
              setText(e.target.value);
            }}
            placeholder="Name, ID, accession or description"
            aria-label="Search by name, ID, accession or description"
            data-cy="leniewer-worklist-search"
          />
          <kbd className="lw-kbd">/</kbd>
        </div>
        <div className="lw-wl-head-end">
          <LocalImportControls />
          <Tip content="Refresh the worklist">
            <Button size="icon" icon="refresh" aria-label="Refresh" onClick={refresh} />
          </Tip>
          <LookSwitch />
          <SettingsMenu />
        </div>
      </header>
      {loading ? <ScanLine label="Searching the archive" /> : <div style={{ height: 2 }} />}

      <div className="lw-wl-main">
        {/* Lists: built-in views and the reader's saved filters */}
        <nav className="lw-wl-lists" aria-label="Worklists" data-cy="lw-worklists">
          <div className="lw-wl-lists-title">Lists</div>
          {builtIn.map(b => (
            <button
              key={b.id}
              type="button"
              className="lw-wl-list"
              aria-current={activeList === null && !unreadOnly && !text && !modalities.length}
              onClick={b.apply}
            >
              <Icon name="folder" size={16} />
              <span>{b.label}</span>
            </button>
          ))}
          <button
            type="button"
            className="lw-wl-list"
            aria-current={activeList === null && unreadOnly}
            onClick={() => {
              setActiveList(null);
              setUnreadOnly(u => !u);
            }}
            data-cy="lw-list-unread"
          >
            <span className="lw-wl-dot" />
            <span>Not yet opened</span>
            <span className="lw-mono lw-wl-count">{unreadCount}</span>
          </button>
          {savedLists.length > 0 && <div className="lw-wl-lists-title">Saved</div>}
          {savedLists.map(l => (
            <div key={l.id} className="lw-wl-list-row">
              <button
                type="button"
                className="lw-wl-list"
                aria-current={activeList === l.id}
                onClick={() => applyList(l)}
                data-cy="lw-saved-list"
              >
                <Icon name="history" size={16} />
                <span className="lw-truncate">{l.name}</span>
              </button>
              <Tip content="Delete this list">
                <button
                  type="button"
                  className="lw-btn lw-btn--icon lw-finding-act"
                  aria-label={`Delete list ${l.name}`}
                  onClick={() => {
                    deleteList(l.id);
                    if (activeList === l.id) setActiveList(null);
                  }}
                >
                  <Icon name="close" size={14} />
                </button>
              </Tip>
            </div>
          ))}
          <Button className="lw-wl-save" icon="check" onClick={() => setSavingList(true)} data-cy="lw-save-list">
            Save current filters
          </Button>
        </nav>

        <div className="lw-wl-center">
          <div className="lw-wl-filters">
            {RANGES.map(r => (
              <Chip
                key={r.id}
                active={range === r.id}
                onClick={() => {
                  clearListIfEdited();
                  setRange(r.id);
                }}
              >
                {r.label}
              </Chip>
            ))}
            <span className="lw-vsep" />
            {MODALITIES.map(m => (
              <Chip key={m} active={modalities.includes(m)} onClick={() => toggleModality(m)}>
                {m}
              </Chip>
            ))}
            <span className="lw-wl-total">
              {loading || waiting ? 'Searching…' : error ? 'Search failed' : `${studies.length} ${studies.length === 1 ? 'study' : 'studies'}`}
            </span>
          </div>

          {!waiting && (limited || failed.length > 0) && (
            <div className="lw-wl-note" role="status" data-cy="lw-wl-note">
              {failed.length > 0 && `The search by ${failed.join(' and ')} failed. A study may be missing. `}
              {limited && 'There may be more studies, and newer ones may be missing. Narrow the dates or the search.'}
            </div>
          )}
          <div className="lw-wl-table-wrap" aria-busy={waiting}>
            <table className="lw-wl-table">
              <thead>
                <tr>
                  {COLUMNS.map(c => (
                    <th key={c.label || 'status'} className={c.className} aria-sort={c.sort && sort.key === c.sort ? (sort.asc ? 'ascending' : 'descending') : undefined}>
                      {c.sort ? (
                        <button
                          type="button"
                          className="lw-wl-sort"
                          onClick={() => setSort(s => ({ key: c.sort!, asc: s.key === c.sort ? !s.asc : c.sort !== 'date' }))}
                        >
                          {c.label}
                          {sort.key === c.sort && <Icon name="chevron-down" size={12} className={sort.asc ? 'lw-flip-y' : undefined} />}
                        </button>
                      ) : (
                        c.label
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {studies.map(s => {
                  const isSel = s.studyInstanceUid === selectedUid;
                  const seen = !!opened[s.studyInstanceUid];
                  return (
                    <tr
                      key={s.studyInstanceUid}
                      ref={el => (rowRefs.current[s.studyInstanceUid] = el)}
                      onClick={e => {
                        clicks.current = [...clicks.current.slice(-1), { uid: s.studyInstanceUid, list: studies, at: e.timeStamp }];
                        choose(s.studyInstanceUid, e.timeStamp);
                      }}
                      // Both clicks on this study: the list may have changed under the pointer.
                      onDoubleClick={() =>
                        clicks.current.length === 2 &&
                        clicks.current.every(c => c.uid === s.studyInstanceUid && c.list === studies && c.at - listedAt.current >= UNSEEN) &&
                        open(s, [])
                      }
                      aria-selected={isSel}
                      data-opened={seen}
                      data-cy="leniewer-worklist-row"
                    >
                      <td className="lw-wl-status-col">
                        {!seen && (
                          <Tip content="Not yet opened on this workstation">
                            <span className="lw-wl-dot" data-cy="lw-unread-dot" />
                          </Tip>
                        )}
                      </td>
                      <td className="lw-wl-patient">{s.patientName || NO_NAME}</td>
                      <td className="lw-mono lw-nowrap">{s.mrn}</td>
                      <td className="lw-wl-dim lw-nowrap">
                        {s.patientBirthDate ? `${formatDate(s.patientBirthDate)} (${ageAt(s.patientBirthDate, s.date)})` : ''}
                      </td>
                      <td className="lw-nowrap">
                        {formatDate(s.date)} <span className="lw-wl-dim">{fmtTime(s.time)}</span>
                      </td>
                      <td>
                        <Modalities value={s.modalities} />
                      </td>
                      <td className="lw-wl-desc" title={s.description}>{s.description}</td>
                      <td className="lw-wl-dim lw-mono lw-nowrap">{s.accession}</td>
                      <td className="lw-wl-dim lw-wl-opt">{s.referringPhysicianName}</td>
                      <td className="lw-wl-dim lw-wl-num lw-mono lw-wl-opt">{s.instances || ''}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {!loading && !waiting && !studies.length && (
              <div className="lw-wl-empty">
                {error ? `Archive search failed: ${error}` : unreadOnly ? 'Every study here has been opened.' : 'No studies match these filters.'}
              </div>
            )}
          </div>
        </div>

        <aside className="lw-wl-preview" aria-busy={waiting} data-cy="leniewer-worklist-preview">
          {selected ? (
            <>
              <div className="lw-wl-preview-id">
                <div className="lw-wl-preview-name">{selected.patientName || NO_NAME}</div>
                <div className="lw-wl-dim">
                  MRN <span className="lw-mono">{selected.mrn}</span>
                  {selected.patientBirthDate && ` · DOB ${formatDate(selected.patientBirthDate)} (${ageAt(selected.patientBirthDate, selected.date)})`}
                </div>
                <div className="lw-wl-preview-study">
                  <Modalities value={selected.modalities} /> {selected.description}
                </div>
                <div className="lw-wl-dim">
                  {formatDate(selected.date)} {fmtTime(selected.time)} · Acc <span className="lw-mono">{selected.accession}</span>
                </div>
              </div>

              <div className="lw-wl-preview-body">
                <div className="lw-set-title">Series{seriesCheck === 'done' && ` (${series.length})`}</div>
                {seriesCheck === 'failed' && (
                  <div className="lw-wl-dim" role="alert" data-cy="lw-wl-series-failed">The series list could not be loaded</div>
                )}
                <ul className="lw-wl-series">
                  {series.map(se => (
                    <li key={se.seriesInstanceUid}>
                      <span className="lw-mono lw-wl-dim">{se.seriesNumber}</span>
                      <span className="lw-wl-mod">{se.modality}</span>
                      <span className="lw-truncate">{se.description || 'Unnamed series'}</span>
                      <span className="lw-mono lw-wl-dim">{se.numSeriesInstances}</span>
                    </li>
                  ))}
                </ul>

                <div className="lw-set-title">Other studies with this ID{check === 'done' && ` (${matched.length})`}</div>
                {matched.length ? (
                  <ul className="lw-wl-priors" data-cy="leniewer-worklist-priors">
                    {matched.map(({ match, ...p }) => (
                      <li key={p.studyInstanceUid} data-relation={match.relation}>
                        <label data-cy={needsCheck(match.relation) ? 'leniewer-prior-mismatch' : 'leniewer-prior-verified'}>
                          <input
                            type="checkbox"
                            checked={priorUids.includes(p.studyInstanceUid)}
                            onChange={e =>
                              setPriorUids(u =>
                                e.target.checked ? [...u, p.studyInstanceUid] : u.filter(x => x !== p.studyInstanceUid)
                              )
                            }
                          />
                          <span className="lw-nowrap">{p.date ? formatDate(p.date) : 'No date'}</span>
                          <Modalities value={p.modalities} />
                          <span className="lw-truncate">{p.description}</span>
                          <span className="lw-rel" data-relation={match.relation} data-cy="lw-wl-relation">{RELATION_LABEL[match.relation]}</span>
                        </label>
                        {reasonText(match) && (
                          <div className="lw-match-note lw-wl-mismatch" data-relation={match.relation} data-cy="lw-match-note">
                            {reasonText(match)}
                            {needsCheck(match.relation) && ` (${whoText(match, formatDate)})`}
                          </div>
                        )}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="lw-wl-dim" data-cy="lw-wl-no-others">
                    {{ searching: 'Looking for priors', failed: 'Could not check for priors', done: 'No other studies with this ID' }[check]}
                  </div>
                )}
              </div>

              <div className="lw-wl-preview-foot">
                <Button
                  variant="primary"
                  size="lg"
                  className="lw-w-full"
                  shortcut="Enter"
                  disabled={waiting || !settled}
                  onClick={() => open(selected)}
                  data-cy="leniewer-worklist-open"
                >
                  {waiting ? 'Searching' : openLabel(matched.filter(o => priorUids.includes(o.studyInstanceUid)).map(o => o.match.relation))}
                </Button>
              </div>
            </>
          ) : (
            <div className="lw-wl-empty">Select a study to see its series and priors.</div>
          )}
        </aside>
      </div>

      <footer className="lw-wl-foot">
        <span>
          <span className="lw-ok-dot" />
          {dataSourceName}
        </span>
        <span className="lw-wl-keys">/ search · ↑↓ select · Enter open · Esc clear</span>
        <span className="lw-wl-reg">{appConfig.leniewer?.regulatoryLabel ?? 'Not cleared for diagnostic use'}</span>
      </footer>

      <Dialog open={savingList} onOpenChange={setSavingList} title="Save these filters as a list" width={420} data-cy="lw-save-list-dialog">
        <form
          onSubmit={e => {
            e.preventDefault();
            const name = listName.trim();
            if (!name) return;
            const id = saveList({ name, text, modalities, range, unreadOnly });
            setActiveList(id);
            setListName('');
            setSavingList(false);
          }}
        >
          <p className="lw-set-hint lw-set-lead">
            {[RANGES.find(r => r.id === range)?.label, modalities.join(', ') || 'all modalities', text && `“${text}”`, unreadOnly && 'not yet opened']
              .filter(Boolean)
              .join(' · ')}
          </p>
          <input
            className="lw-input"
            autoFocus
            value={listName}
            onChange={e => setListName(e.target.value)}
            placeholder="List name, for example CT this week"
            aria-label="List name"
            data-cy="lw-list-name"
          />
          <div className="lw-dialog-foot">
            <span className="lw-set-hint">Saved on this workstation.</span>
            <Button variant="primary" type="submit" disabled={!listName.trim()} data-cy="lw-list-save">
              Save list
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
