import React, { useContext, useEffect, useState } from 'react';
import { Button, Icon, Kbd, ScanLine } from '../ui';
import { clock } from '../ui/dates';
import type { WorklistStudy } from './archiveSearch';
import { Marked } from './Marked';
import { ArchiveCheck, needsCheck, NO_NAME, otherNames, reasonText, RELATION_LABEL, StudyMatch, whoText } from './patientMatch';
import { instead, PicturesContext, Thumb, usePicture } from './StudyPicture';
import { withoutImages } from './studyPictures';
import { Modalities } from './StudyRows';
import type { WorklistSeries } from './useStudySearch';
import { ageAndSex, bornText, imagesText, inWords } from './words';

export type Matched = WorklistStudy & { match: StudyMatch };
const RELATION_ICON: Record<string, string> = { prior: 'prior', newer: 'newer', 'same-day': 'same-day', undated: 'undated', unconfirmed: 'warning', different: 'warning' };
const seriesName = (se: WorklistSeries) => se.description || `Series ${se.seriesNumber ?? ''}`.trim();

function BigPicture({ study, series, chosen }: { study: WorklistStudy; series: WorklistSeries[]; chosen: WorklistSeries | null }) {
  const pictures = useContext(PicturesContext);
  const empty = study.instances === 0;
  const none = empty ? '' : chosen ? undefined : withoutImages(study.modalities);
  const asked = none === undefined ? { study: study.studyInstanceUid, series: chosen?.seriesInstanceUid, size: 1024 } : null;
  const picture = usePicture(asked, true, true);
  // Choosing a study whose picture failed tries it once more, in its row too.
  const again = () => [160, 1024].forEach(size => asked && pictures?.retry({ ...asked, size }));
  useEffect(again, [study.studyInstanceUid]); // eslint-disable-line react-hooks/exhaustive-deps
  // The row's own picture until the large one is here: the same series of the same study.
  const small = usePicture(asked && { ...asked, size: 160 }, false);
  const shown = picture.kind === 'shown' ? picture : small.kind === 'shown' && picture.kind !== 'failed' ? small : null;
  const what = none ?? (picture.kind === 'none' ? picture.what : undefined);
  const [icon, word] = instead(what ?? '');
  const name = chosen ?? (shown && series.find(se => se.seriesInstanceUid === shown.series));
  return (
    <div className="lw-pv-picture lw-on-black" data-kind={what !== undefined ? 'none' : picture.kind} data-cy="lw-wl-picture">
      <div className="lw-pv-cap">
        <b>Preview</b>
        <span>Not for reading</span>
        {name && <span className="lw-pv-series"><bdi>{seriesName(name)}</bdi></span>}
      </div>
      {what !== undefined ? (
        <div className="lw-pv-say">
          <Icon name={icon} size={32} />
          <strong>This study has no images</strong>
          {!empty && <span>{word === 'No images' ? 'Open the study to see what it holds.' : `It has ${word === 'ECG' ? 'an ECG' : word === 'PDF' ? 'a PDF' : 'a report'}. Open the study to see it.`}</span>}
        </div>
      ) : shown ? (
        <img key={study.studyInstanceUid} src={shown.url} alt="" draggable={false} data-study={study.studyInstanceUid} />
      ) : picture.kind === 'failed' ? (
        <div className="lw-pv-say" role="alert">
          <Icon name="image-off" size={32} />
          <strong>The picture did not load</strong>
          <span>{picture.reason}</span>
          <Button variant="secondary" onClick={again}>Try again</Button>
        </div>
      ) : picture.kind === 'off' ? (
        <div className="lw-pv-say">
          <span>This archive sends no preview pictures. Open the study to see its images.</span>
        </div>
      ) : (
        <div className="lw-pv-say">
          <ScanLine label="Loading picture" />
          <span>Loading picture</span>
        </div>
      )}
    </div>
  );
}

/** Where the button is: the study that will open, and with which others. */
export function OpenButton({ label, waiting, disabled, onOpen }: { label: string; waiting: boolean; disabled: boolean; onOpen: () => void }) {
  return (
    <button type="button" className="lw-pv-open" disabled={disabled} onClick={onOpen} data-cy="leniewer-worklist-open">
      {waiting ? 'Searching' : label}
      <Icon name="arrow-right" size={18} />
    </button>
  );
}

export function StudyPreview({
  study, search, series, seriesCheck, matched, check, again, ticked, onTick, waiting, children,
}: {
  study: WorklistStudy;
  search: string;
  series: WorklistSeries[];
  seriesCheck: ArchiveCheck;
  matched: Matched[];
  check: ArchiveCheck;
  /** Asks for series and priors once more. */
  again: () => void;
  ticked: string[];
  onTick: (uid: string, on: boolean) => void;
  waiting: boolean;
  /** The open button. */
  children: React.ReactNode;
}) {
  const [picked, setPicked] = useState<{ study: string; series: string } | null>(null);
  const chosen = (picked?.study === study.studyInstanceUid && series.find(se => se.seriesInstanceUid === picked.series)) || null;
  const age = ageAndSex(study);
  return (
    <>
      <div className="lw-pv-scroll" data-lw-scroller aria-busy={waiting}>
        <BigPicture study={study} series={series} chosen={chosen} />
        <div className="lw-pv-who">
          <h2 className="lw-wl-preview-name"><Marked text={study.patientName || NO_NAME} search={search} byWord /></h2>
          {otherNames(study.study.name).map(n => <div key={n} className="lw-pv-line"><bdi>{n}</bdi></div>)}
          <div className="lw-pv-line lw-pv-ids">
            <span>{study.mrn ? <>ID <b className="lw-wl-id"><Marked text={study.mrn} search={search} /></b></> : 'No ID'}</span>
            <span>{study.patientBirthDate ? <>Born <b>{bornText(study).slice(5)}</b></> : 'No birth date'}</span>
            {age && <b>{age}</b>}
          </div>
          <div className="lw-pv-study">
            <Modalities value={study.modalities} all />
            <span data-blank={!study.description}><Marked text={study.description || 'No description'} search={search} /></span>
          </div>
          <div className="lw-pv-line lw-pv-ids">
            <span>{[study.date ? inWords(study.date) : 'No study date', clock(study.time)].filter(Boolean).join(', ')}</span>
            {study.accession && <span>Acc <span className="lw-wl-id"><Marked text={study.accession} search={search} /></span></span>}
            {study.referringPhysicianName && <bdi>{study.referringPhysicianName}</bdi>}
            {study.instances !== null && <span className="lw-pv-count">{imagesText(study.instances)}</span>}
          </div>
        </div>

        <section className="lw-pv-more">
          <h3>Series {seriesCheck === 'done' && <span>{series.length}</span>}</h3>
          {seriesCheck === 'searching' && <div className="lw-pv-note">Looking for series</div>}
          {seriesCheck === 'failed' && (
            <div className="lw-pv-note" role="alert" data-cy="lw-wl-series-failed">
              The series list could not be loaded <button type="button" className="lw-link" onClick={again}>Try again</button>
            </div>
          )}
          <div className="lw-pv-films">
            {series.map((se, i) => (
              <button
                key={se.seriesInstanceUid}
                type="button"
                className="lw-pv-film"
                aria-pressed={chosen === se}
                title="Show this series in the preview"
                onClick={() => setPicked(chosen === se ? null : { study: study.studyInstanceUid, series: se.seriesInstanceUid })}
                data-cy="lw-wl-series"
              >
                {i < 12 ? <Thumb study={study.studyInstanceUid} series={se.seriesInstanceUid} modalities={se.modality ?? ''} /> : <div className="lw-thumb"><span className="lw-thumb-letters">{se.modality}</span></div>}
                <span>
                  <bdi>{seriesName(se)}</bdi>
                  <small>{[se.modality, se.numSeriesInstances > 0 && imagesText(Number(se.numSeriesInstances))].filter(Boolean).join(', ')}</small>
                </span>
              </button>
            ))}
          </div>

          <h3>Other studies with this ID {check === 'done' && <span>{matched.length}</span>}</h3>
          {matched.length ? (
            <ul className="lw-wl-priors" data-cy="leniewer-worklist-priors">
              {matched.map(({ match, ...p }) => (
                <li key={p.studyInstanceUid} data-relation={match.relation}>
                  <label data-cy={needsCheck(match.relation) ? 'leniewer-prior-mismatch' : 'leniewer-prior-verified'}>
                    <input type="checkbox" checked={ticked.includes(p.studyInstanceUid)} onChange={e => onTick(p.studyInstanceUid, e.target.checked)} />
                    <span className="lw-wl-prior-study">
                      <b>{p.date ? inWords(p.date) : 'No date'}</b> <Modalities value={p.modalities} /> <bdi>{p.description}</bdi>
                    </span>
                    <span className="lw-rel" data-relation={match.relation} data-cy="lw-wl-relation">
                      <Icon name={RELATION_ICON[match.relation] ?? 'current'} size={14} />
                      {[RELATION_LABEL[match.relation], match.gap].filter(Boolean).join(', ')}
                    </span>
                    {reasonText(match) && (
                      <span className="lw-match-note" data-relation={match.relation} data-cy="lw-match-note">
                        {reasonText(match)}
                        {needsCheck(match.relation) && ` (${whoText(match, inWords)})`}
                      </span>
                    )}
                  </label>
                </li>
              ))}
            </ul>
          ) : (
            <div className="lw-pv-note" data-cy="lw-wl-no-others">
              {!study.mrn.trim() ? 'No patient ID, so priors cannot be looked for' : { searching: 'Looking for priors', failed: 'Could not check for priors', done: 'No other studies with this ID' }[check]}
            </div>
          )}
          {check === 'failed' && !!study.mrn.trim() && <button type="button" className="lw-link" onClick={again}>Try again</button>}
        </section>
      </div>
      <div className="lw-pv-go">
        {children}
        <span className="lw-pv-hint">
          {check === 'searching' ? 'Still looking for priors. Opening now leaves them out.' : <>or press <Kbd>Enter</Kbd></>}
        </span>
      </div>
    </>
  );
}
