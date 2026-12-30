import React from 'react';
import { Icon, Tip } from '../ui';
import { clock } from '../ui/dates';
import type { WorklistStudy } from './archiveSearch';
import { Marked } from './Marked';
import { shortModalities } from './modalities';
import { NO_NAME } from './patientMatch';
import { Thumb } from './StudyPicture';
import { withoutImages } from './studyPictures';
import { ageAndSex, bornText, imagesText, inWords, modalitiesOf } from './words';
import type { SortBy } from './headline';

/** The study's modalities, three at most; the rest are counted, and named in the tooltip. */
export function Modalities({ value, all: every = false }: { value?: string; all?: boolean }) {
  const { shown, more, all } = shortModalities(value);
  if (!all.length) return null;
  const tags = (
    <span className="lw-wl-mods" data-cy="lw-modalities">
      {(every ? all : shown).map(m => (
        <span key={m} className="lw-wl-mod">{m}</span>
      ))}
      {!every && more > 0 && <span className="lw-wl-more">+{more}</span>}
    </span>
  );
  return more > 0 && !every ? <Tip content={all.join(', ')}>{tags}</Tip> : tags;
}

export type RowProps = {
  study: WorklistStudy;
  selected: boolean;
  opened: boolean;
  search: string;
  onPress: (s: WorklistStudy, e: React.MouseEvent) => void;
  onDouble: (s: WorklistStudy) => void;
  onMenu: (s: WorklistStudy, at: { x: number; y: number }) => void;
};

export const rowId = (uid: string) => `lw-row-${uid}`;

/** What a screen reader says for a row. */
function said(s: WorklistStudy, opened: boolean): string {
  return [
    s.patientName || NO_NAME,
    s.mrn ? `ID ${s.mrn}` : 'No ID',
    [bornText(s), ageAndSex(s).replace(/\u00a0Y/, ' years')].filter(Boolean).join(', '),
    s.description || 'No description',
    modalitiesOf(s).join(', '),
    [s.date ? inWords(s.date) : 'No study date', clock(s.time)].filter(Boolean).join(', '),
    s.instances !== null && imagesText(s.instances),
    opened ? 'Opened here' : 'Not yet opened here',
  ].filter(Boolean).join('. ');
}

const common = ({ study: s, selected, opened, onPress, onDouble, onMenu }: RowProps) => ({
  id: rowId(s.studyInstanceUid),
  'aria-selected': selected,
  'aria-label': said(s, opened),
  'data-opened': opened,
  'data-uid': s.studyInstanceUid,
  'data-cy': 'leniewer-worklist-row',
  onClick: (e: React.MouseEvent) => onPress(s, e),
  onDoubleClick: () => onDouble(s),
  onContextMenu: (e: React.MouseEvent) => {
    e.preventDefault();
    onMenu(s, { x: e.clientX, y: e.clientY });
  },
});

const Dot = () => <span className="lw-wl-dot" title="Not yet opened on this workstation" data-cy="lw-unread-dot" />;

export const StudyCard = React.memo(function StudyCard(props: RowProps) {
  const { study: s, opened, search } = props;
  const count = s.instances === null ? '' : withoutImages(s.modalities) && s.instances ? `${s.instances} ${s.instances === 1 ? 'item' : 'items'}` : imagesText(s.instances);
  return (
    <div role="option" className="lw-scard" {...common(props)}>
      <Thumb study={s.studyInstanceUid} modalities={s.modalities} empty={s.instances === 0} />
      <div className="lw-scard-who">
        <div className="lw-wl-patient" data-blank={!s.patientName}>
          {!opened && <Dot />}
          <span><Marked text={s.patientName || NO_NAME} search={search} byWord /></span>
        </div>
        <div className="lw-scard-line">{s.mrn ? <>ID <b className="lw-wl-id"><Marked text={s.mrn} search={search} /></b></> : 'No ID'}</div>
        <div className="lw-scard-line">{[bornText(s), ageAndSex(s)].filter(Boolean).join(', ')}</div>
      </div>
      <div className="lw-scard-study">
        <div className="lw-scard-desc" data-blank={!s.description}><Marked text={s.description || 'No description'} search={search} /></div>
        <Modalities value={s.modalities} />
        <div className="lw-scard-line lw-scard-acc">{s.accession ? <>Acc <span className="lw-wl-id"><Marked text={s.accession} search={search} /></span></> : 'No accession'}</div>
      </div>
      <div className="lw-scard-line lw-scard-more">
        {s.accession ? <>Acc <span className="lw-wl-id"><Marked text={s.accession} search={search} /></span></> : 'No accession'}
        {s.referringPhysicianName && <div><bdi>{s.referringPhysicianName}</bdi></div>}
      </div>
      <div className="lw-scard-end">
        <div>{s.date ? <b>{inWords(s.date)}</b> : 'No study date'} {clock(s.time)}</div>
        {count && <div className="lw-scard-count">{count}</div>}
        {opened && <div className="lw-scard-seen"><Icon name="check" size={14} />Opened here</div>}
      </div>
    </div>
  );
});

const COLUMNS: { label: string; className?: string; sort?: [SortBy, SortBy] }[] = [
  { label: '', className: 'lw-col-dot' },
  { label: 'Patient', className: 'lw-col-patient', sort: ['name', 'name-down'] },
  { label: 'ID', className: 'lw-col-id' },
  { label: 'Born', className: 'lw-col-born' },
  { label: 'Study date', className: 'lw-col-date', sort: ['newest', 'oldest'] },
  { label: 'Modality', className: 'lw-col-mod', sort: ['modality', 'modality-down'] },
  { label: 'Description' },
  { label: 'Accession', className: 'lw-col-id' },
  { label: 'Referring', className: 'lw-col-ref' },
  { label: 'Images', className: 'lw-col-num' },
];

const TableRow = React.memo(function TableRow(props: RowProps) {
  const { study: s, opened, search } = props;
  return (
    <tr {...common(props)}>
      <td>{!opened && <Dot />}</td>
      <td className="lw-wl-patient" data-blank={!s.patientName}><Marked text={s.patientName || NO_NAME} search={search} byWord /></td>
      <td className="lw-wl-id">{s.mrn ? <Marked text={s.mrn} search={search} /> : 'No ID'}</td>
      <td>{s.patientBirthDate ? inWords(s.patientBirthDate) : 'No birth date'}<div className="lw-wl-dim">{ageAndSex(s)}</div></td>
      <td>{s.date ? inWords(s.date) : 'No date'}<div className="lw-wl-dim">{clock(s.time)}</div></td>
      <td><Modalities value={s.modalities} /></td>
      <td><Marked text={s.description} search={search} /></td>
      <td className="lw-wl-id"><Marked text={s.accession} search={search} /></td>
      <td><bdi>{s.referringPhysicianName}</bdi></td>
      <td className="lw-col-num">{s.instances ?? ''}</td>
    </tr>
  );
});

/** The compact view: every column, nothing shortened. */
export function StudyTable({ rows, sort, onSort }: { rows: RowProps[]; sort: SortBy; onSort: (s: SortBy) => void }) {
  return (
    <table className="lw-wl-table">
      <thead>
        <tr>
          {COLUMNS.map(c => {
            const on = c.sort?.includes(sort);
            const up = on && ['oldest', 'name', 'modality'].includes(sort);
            return (
              <th key={c.label || 'opened'} scope="col" className={c.className} aria-sort={on ? (up ? 'ascending' : 'descending') : undefined}>
                {c.sort ? (
                  <button type="button" className="lw-wl-sort" onClick={() => onSort(sort === c.sort![0] ? c.sort![1] : c.sort![0])}>
                    {c.label}
                    {on && <Icon name="chevron-down" size={12} className={up ? 'lw-flip-y' : undefined} />}
                  </button>
                ) : (
                  c.label || <span className="lw-sr-only">Not yet opened here</span>
                )}
              </th>
            );
          })}
        </tr>
      </thead>
      <tbody>{rows.map(r => <TableRow key={r.study.studyInstanceUid} {...r} />)}</tbody>
    </table>
  );
}
