import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { prefs } from '../settings/prefs';
import { utils } from '@ohif/core';
import { Button, RoomLightMenu, ScanLine, Tip } from '../ui';
import { useAppConfig } from '@state';

import { LeniewerLogo } from '../branding/LeniewerLogo';
import { DateRange, WorklistStudy, useStudyDetails, useStudySearch } from './useStudySearch';
import { LocalImportControls } from '../localImport/LocalImport';
import { pickRelevantPrior } from './relevantPrior';

const { formatDate } = utils;

const MODALITIES = ['CT', 'MR', 'CR', 'DX', 'US', 'MG', 'PT', 'NM', 'XA'];
const RANGES: { id: DateRange; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: '3d', label: '3 days' },
  { id: '7d', label: '7 days' },
  { id: '30d', label: '30 days' },
  { id: 'all', label: 'All' },
];

// Unicode-aware: keep letters from every script, so two different non-Latin
// names never both normalise to '' and look identical.
const normalizeName = (n: string) =>
  (n || '').normalize('NFKC').toUpperCase().replace(/[^\p{L}]/gu, '');

const fmtTime = (t: string) => (t && t.length >= 4 ? `${t.slice(0, 2)}:${t.slice(2, 4)}` : '');
const ageAt = (dob: string, at: string) => {
  if (!dob || dob.length < 8 || !at || at.length < 8) return '';
  let y = Number(at.slice(0, 4)) - Number(dob.slice(0, 4));
  if (at.slice(4, 8) < dob.slice(4, 8)) y -= 1;
  return y >= 0 ? `${y}Y` : '';
};

const Chip = ({ active, onClick, children }) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={active}
    className={`h-7 rounded-full border px-3 text-[12px] transition-colors ${
      active
        ? 'border-[var(--lw-iris)] bg-[var(--lw-iris-soft)] text-foreground'
        : 'border-border text-muted-foreground hover:text-foreground hover:bg-accent'
    }`}
  >
    {children}
  </button>
);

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
  const { studies, loading, error, refresh } = useStudySearch(dataSource, filters);

  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const selected = studies.find(s => s.studyInstanceUid === selectedUid) ?? null;
  const { series, priors } = useStudyDetails(dataSource, selected);
  const [priorUids, setPriorUids] = useState<string[]>([]);
  const searchRef = useRef<HTMLInputElement>(null);
  const rowRefs = useRef<Record<string, HTMLTableRowElement | null>>({});

  useEffect(() => {
    document.body.classList.add('bg-background', 'overflow-hidden');
    return () => document.body.classList.remove('bg-background', 'overflow-hidden');
  }, []);

  // A prior is only trusted as the same patient when MRN, name and birth date
  // all match. Mismatches are shown with a warning and never pre-selected.
  const isSamePatient = (p: WorklistStudy) =>
    !!selected &&
    normalizeName(selected.patientName) !== '' &&
    normalizeName(p.patientName) === normalizeName(selected.patientName) &&
    (p.patientBirthDate || '') === (selected.patientBirthDate || '');

  // Default: the most recent verified prior of the same modality pre-selected,
  // like a hanging protocol would.
  useEffect(() => {
    const relevant = pickRelevantPrior(selected, priors, isSamePatient);
    setPriorUids(relevant ? [relevant.studyInstanceUid] : []);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [priors]);

  // Keep the selection inside the current results. When a search or filter
  // drops the selected study, select the newest match instead of leaving the
  // study panel empty (and Enter doing nothing).
  useEffect(() => {
    if (!studies.length) return;
    if (!studies.some(s => s.studyInstanceUid === selectedUid)) {
      setSelectedUid(studies[0].studyInstanceUid);
    }
  }, [studies, selectedUid]);

  const open = (study: WorklistStudy | null, withPriors = priorUids) => {
    if (!study) return;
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
          setSelectedUid(next.studyInstanceUid);
          rowRefs.current[next.studyInstanceUid]?.scrollIntoView({ block: 'nearest' });
        }
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        open(selected);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const toggleModality = (m: string) =>
    setModalities(ms => (ms.includes(m) ? ms.filter(x => x !== m) : [...ms, m]));

  return (
    <div className="bg-background text-foreground flex h-screen flex-col" data-cy="leniewer-worklist">
      <header className="bg-card border-border flex h-12 shrink-0 items-center gap-4 border-b px-3">
        <LeniewerLogo />
        <span className="bg-border h-6 w-px" />
        <h1 className="text-[15px] font-semibold">Worklist</h1>
        <div className="relative ml-4 w-[440px]">
          <input
            ref={searchRef}
            value={text}
            onChange={e => setText(e.target.value)}
            placeholder="Search name, MRN or accession"
            className="bg-accent border-border focus:border-primary h-9 w-full rounded-lg border px-3 pr-10 text-[13px] outline-none"
            data-cy="leniewer-worklist-search"
          />
          <kbd className="lw-kbd pointer-events-none absolute right-2 top-1/2 -translate-y-1/2">/</kbd>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <LocalImportControls />
          <Tip content="Refresh the worklist">
            <Button size="icon" icon="refresh" aria-label="Refresh" onClick={refresh} />
          </Tip>
          <RoomLightMenu />
        </div>
      </header>
      {loading ? <ScanLine label="Searching the archive" /> : <div className="h-[2px]" />}

      <div className="border-border flex h-11 shrink-0 items-center gap-2 border-b px-3">
        {RANGES.map(r => (
          <Chip key={r.id} active={range === r.id} onClick={() => setRange(r.id)}>
            {r.label}
          </Chip>
        ))}
        <span className="bg-border mx-2 h-5 w-px" />
        {MODALITIES.map(m => (
          <Chip key={m} active={modalities.includes(m)} onClick={() => toggleModality(m)}>
            {m}
          </Chip>
        ))}
        <span className="text-muted-foreground ml-auto text-[12px]">
          {loading ? 'Searching…' : `${studies.length} studies`}
        </span>
      </div>

      <div className="flex min-h-0 flex-1">
        <div className="min-w-0 flex-1 overflow-auto">
          <table className="w-full border-collapse text-[13px]">
            <thead className="bg-card text-muted-foreground sticky top-0 z-10 text-left text-[12px]">
              <tr>
                {['Patient', 'MRN', 'DOB', 'Study date', 'Mod', 'Description', 'Accession', 'Referring', 'Images'].map(h => (
                  <th key={h} className="border-border border-b px-3 py-2 font-medium">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {studies.map(s => {
                const isSel = s.studyInstanceUid === selectedUid;
                return (
                  <tr
                    key={s.studyInstanceUid}
                    ref={el => (rowRefs.current[s.studyInstanceUid] = el)}
                    onClick={() => setSelectedUid(s.studyInstanceUid)}
                    onDoubleClick={() => open(s, [])}
                    className={`border-border cursor-pointer border-b ${
                      isSel ? 'bg-primary/15' : 'hover:bg-accent'
                    }`}
                    data-cy="leniewer-worklist-row"
                  >
                    <td className={`px-3 py-1.5 ${isSel ? 'border-primary border-l-2' : 'border-l-2 border-transparent'} font-medium`}>
                      {s.patientName || '—'}
                    </td>
                    <td className="lw-mono px-3 py-1.5 text-[12px]">{s.mrn}</td>
                    <td className="text-muted-foreground px-3 py-1.5 whitespace-nowrap">
                      {s.patientBirthDate ? `${formatDate(s.patientBirthDate)} (${ageAt(s.patientBirthDate, s.date)})` : ''}
                    </td>
                    <td className="px-3 py-1.5 whitespace-nowrap">
                      {formatDate(s.date)} <span className="text-muted-foreground">{fmtTime(s.time)}</span>
                    </td>
                    <td className="px-3 py-1.5">{s.modalities}</td>
                    <td className="px-3 py-1.5">{s.description}</td>
                    <td className="text-muted-foreground px-3 py-1.5">{s.accession}</td>
                    <td className="text-muted-foreground px-3 py-1.5">{s.referringPhysicianName}</td>
                    <td className="text-muted-foreground px-3 py-1.5 text-right">{s.instances || ''}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!loading && !studies.length && (
            <div className="text-muted-foreground p-8 text-center text-[13px]">
              {error ? `Archive search failed: ${error}` : 'No studies match these filters.'}
            </div>
          )}
        </div>

        <aside className="bg-card border-border flex w-[340px] shrink-0 flex-col border-l" data-cy="leniewer-worklist-preview">
          {selected ? (
            <>
              <div className="border-border border-b p-4">
                <div className="text-[15px] font-semibold">{selected.patientName}</div>
                <div className="text-muted-foreground mt-1 text-[12px]">
                  MRN {selected.mrn}
                  {selected.patientBirthDate && ` · DOB ${formatDate(selected.patientBirthDate)} (${ageAt(selected.patientBirthDate, selected.date)})`}
                </div>
                <div className="mt-3 text-[13px]">
                  {selected.modalities} · {selected.description}
                </div>
                <div className="text-muted-foreground text-[12px]">
                  {formatDate(selected.date)} {fmtTime(selected.time)} · Acc {selected.accession}
                </div>
              </div>

              <div className="min-h-0 flex-1 overflow-auto p-4">
                <div className="text-muted-foreground mb-2 text-[12px]">
                  Series ({series.length})
                </div>
                <ul className="mb-5 space-y-1">
                  {series.map(se => (
                    <li key={se.seriesInstanceUid} className="flex gap-2 text-[12px]">
                      <span className="text-muted-foreground w-6 text-right">{se.seriesNumber}</span>
                      <span className="w-8">{se.modality}</span>
                      <span className="flex-1 truncate">{se.description || 'Unnamed series'}</span>
                      <span className="text-muted-foreground">{se.numSeriesInstances}</span>
                    </li>
                  ))}
                </ul>

                <div className="text-muted-foreground mb-2 text-[12px]">
                  Priors to compare ({priors.length})
                </div>
                {priors.length ? (
                  <ul className="space-y-1" data-cy="leniewer-worklist-priors">
                    {priors.map(p => {
                      const verified = isSamePatient(p);
                      return (
                      <li key={p.studyInstanceUid}>
                        <label
                          className="hover:bg-accent flex cursor-pointer items-center gap-2 rounded-sm px-1 py-1 text-[12px]"
                          data-cy={verified ? 'leniewer-prior-verified' : 'leniewer-prior-mismatch'}
                        >
                          <input
                            type="checkbox"
                            className="accent-[hsl(var(--primary))]"
                            checked={priorUids.includes(p.studyInstanceUid)}
                            onChange={e =>
                              setPriorUids(u =>
                                e.target.checked ? [...u, p.studyInstanceUid] : u.filter(x => x !== p.studyInstanceUid)
                              )
                            }
                          />
                          <span className="w-24">{formatDate(p.date)}</span>
                          <span className="w-8">{p.modalities}</span>
                          <span className="flex-1 truncate">{p.description}</span>
                        </label>
                        {!verified && (
                          <div className="ml-7 text-[11px] text-[var(--lw-warning)]">
                            Same MRN, different name or birth date ({p.patientName || 'no name'}
                            {p.patientBirthDate ? `, ${formatDate(p.patientBirthDate)}` : ''}). Check before comparing.
                          </div>
                        )}
                      </li>
                      );
                    })}
                  </ul>
                ) : (
                  <div className="text-muted-foreground text-[12px]">No other studies for this patient.</div>
                )}
              </div>

              <div className="border-border border-t p-3">
                <Button
                  variant="primary"
                  size="lg"
                  className="w-full"
                  shortcut="Enter"
                  onClick={() => open(selected)}
                  data-cy="leniewer-worklist-open"
                >
                  Open{priorUids.length ? ` with ${priorUids.length} prior${priorUids.length > 1 ? 's' : ''}` : ''}
                </Button>
              </div>
            </>
          ) : (
            <div className="text-muted-foreground p-6 text-[13px]">Select a study to see its series and priors.</div>
          )}
        </aside>
      </div>

      <div className="bg-card border-border text-muted-foreground flex h-6 shrink-0 items-center gap-4 border-t px-3 text-[11px]">
        <span>
          <span className="mr-1 inline-block h-1.5 w-1.5 rounded-full bg-[var(--lw-ok)] align-middle" />
          {dataSourceName}
        </span>
        <span>/ search · ↑↓ select · Enter open · Esc clear</span>
        <span className="ml-auto text-[var(--lw-warning)]">
          {appConfig.leniewer?.regulatoryLabel ?? 'Not cleared for diagnostic use'}
        </span>
      </div>
    </div>
  );
}
