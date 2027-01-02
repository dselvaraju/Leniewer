import { DicomMetadataStore } from '@ohif/core';
import { drawImage } from '../rendering/drawImage';
import { reportContents } from './collect';
import { displayName, firstInstances, NO_NAME, peopleOf, savingCheck, uncheckedText } from '../worklist/patientMatch';
import { measurementText } from './reportSr';
import { reportStore } from './reportStore';
import { notOpenHere, otherReport, reportStatus, savedHere } from './reportSync';
import { notOpenText, otherReportText } from './status';
import { clock } from '../ui/dates';
import { seriesNotLoaded } from '../errors/studyLoad';

/**
 * Printable report (the browser's print dialog also saves it as PDF): patient
 * and study header, findings, measurements, impression and key images, with
 * the regulatory notice. Rendered in a hidden frame, so the viewer is untouched.
 */
const esc = (s: unknown) =>
  String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const date = (d?: string) => (d && /^\d{8}$/.test(d) ? `${d.slice(6, 8)}-${MONTHS[+d.slice(4, 6) - 1]}-${d.slice(0, 4)}` : '');
const name = (pn: unknown) => displayName(pn) || NO_NAME;
const paragraphs = (t: string) =>
  t.trim() ? t.trim().split(/\n{2,}/).map(p => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('') : '<p class="none">None recorded.</p>';

export async function buildReportHtml({ servicesManager }, studyUid: string, regulatoryLabel: string) {
  const study: any = DicomMetadataStore.getStudy(studyUid) ?? {};
  const inst: any = firstInstances(study)[0] ?? {};
  const people = peopleOf(study);
  const patient = people[0] ?? {};
  const [printedAs, ...others] = savingCheck(study, date).versions;
  const referrer = displayName(inst.ReferringPhysicianName);
  // All of one moment: whatever arrives while the pictures are drawn is not in this print.
  const report = reportStore.get(studyUid);
  const status = reportStatus(servicesManager.services, studyUid);
  const { measurements, keyImages } = reportContents(servicesManager.services, studyUid);
  const notOpen = notOpenHere(servicesManager.services, studyUid);
  const newer = otherReport(studyUid);
  const unread = uncheckedText(seriesNotLoaded(studyUid));
  const here = savedHere(studyUid);
  const thumbs = await Promise.all(keyImages.map(k => drawImage(k.imageId).then(canvas => canvas.toDataURL('image/png'), () => undefined)));
  const missing = notOpenText(notOpen, true);
  const savedLines = notOpen === 'unknown' ? [] : notOpen.lines;
  const statusText =
    status !== 'final' && status !== 'saved'
      ? 'Draft, not saved to the archive'
      : notOpen === 'unknown'
        ? 'Not checked against the saved report'
        : missing
          ? `Not the complete ${status === 'final' ? 'final' : 'preliminary'} report`
          : unread.length && !here
            ? 'Not checked against every series'
            : status === 'final'
              ? 'Final (not signed)'
              : 'Preliminary';

  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Report ${esc(name(patient.name))}</title>
<style>
  @page { margin: 16mm; }
  body { font: 11pt/1.5 system-ui, -apple-system, "Segoe UI", sans-serif; color: #111; margin: 0; overflow-wrap: anywhere; }
  header { border-bottom: 2px solid #111; padding-bottom: 8px; margin-bottom: 14px; }
  h1 { font-size: 16pt; margin: 0 0 6px; }
  h2 { font-size: 12pt; margin: 18px 0 6px; text-transform: uppercase; letter-spacing: .06em; }
  dl { display: grid; grid-template-columns: max-content 1fr max-content 1fr; gap: 2px 12px; margin: 0; }
  dt { color: #555; } dd { margin: 0; }
  ul { margin: 0; padding-left: 18px; }
  .none { color: #777; font-style: italic; }
  .status { float: right; font-weight: 600; }
  .images { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
  figure { margin: 0; break-inside: avoid; } figure img { width: 100%; background: #000; }
  figcaption { font-size: 9pt; color: #555; }
  footer { margin-top: 24px; border-top: 1px solid #999; padding-top: 6px; font-size: 9pt; color: #555; }
</style></head><body>
<header>
  <span class="status" data-cy="report-status">${esc(statusText)}</span>
  <h1>${esc(inst.StudyDescription || study.StudyDescription || 'Imaging report')}</h1>
  ${people.length > 1 ? `<p data-cy="report-two-people"><strong>More than one patient in this study: ${esc(people.map(p => [name(p.name), date(p.birthDate)].filter(Boolean).join(', ')).join('; '))}. Check whose report this is.</strong></p>` : ''}
  ${others.length ? `<p data-cy="report-details-differ"><strong>Patient details differ between series. Printed as: ${esc(printedAs)}. Other series say: ${esc(others.join('; '))}.</strong></p>` : ''}
  ${notOpen === 'unknown' ? '<p data-cy="report-not-open"><strong>The saved report was not read when this was printed. It may have measurements and key images that are not on this page.</strong></p>' : ''}
  ${newer ? `<p data-cy="report-newer"><strong>${esc(otherReportText(newer, (d, t) => [date(d), clock(t)].filter(Boolean).join(' ')))}</strong></p>` : ''}
  ${unread.length ? `<p data-cy="report-unread"><strong>${esc(unread.join(' '))} A saved report may be missing.</strong></p>` : ''}
  ${missing ? `<p data-cy="report-not-open"><strong>${esc(missing)}${savedLines.length ? ' The measurements are listed under "In the saved report".' : ''}</strong></p>` : ''}
  <dl>
    <dt>Patient</dt><dd>${esc(name(patient.name))}</dd>
    <dt>MRN</dt><dd>${esc(patient.mrn)}</dd>
    <dt>Birth date</dt><dd>${esc(date(patient.birthDate))}</dd>
    <dt>Sex</dt><dd>${esc(patient.sex)}</dd>
    <dt>Study date</dt><dd>${esc(date(inst.StudyDate))}</dd>
    <dt>Accession</dt><dd>${esc(inst.AccessionNumber)}</dd>
    <dt>Institution</dt><dd>${esc(inst.InstitutionName)}</dd>
    ${referrer ? `<dt>Referring</dt><dd>${esc(referrer)}</dd>` : ''}
  </dl>
</header>
<h2>Findings</h2>${paragraphs(report.findings)}
${measurements.length ? `<h2>Measurements</h2><ul>${measurements.map(m => `<li>${esc(measurementText(m))}</li>`).join('')}</ul>` : ''}
${savedLines.length ? `<h2>In the saved report</h2><p>Copied from the report in the archive.</p><ul data-cy="report-saved-lines">${savedLines.map(l => `<li>${esc(l)}</li>`).join('')}</ul>` : ''}
<h2>Impression</h2>${paragraphs(report.impression)}
${
  keyImages.length
    ? `<h2>Key images</h2><div class="images">${keyImages
        .map((k, i) => `<figure>${thumbs[i] ? `<img src="${thumbs[i]}" alt="">` : '<p class="none">This image could not be loaded and is not printed.</p>'}<figcaption>${esc(k.where)}</figcaption></figure>`)
        .join('')}</div>`
    : ''
}
<footer>${esc(regulatoryLabel)}. Printed ${esc(new Date().toLocaleString())} from Leniewer.</footer>
</body></html>`;
}

/** Opens the print dialog for the report, unless it is no longer `wanted` when the pictures are there. */
export async function printReport(ctx, studyUid: string, regulatoryLabel: string, wanted: () => boolean): Promise<boolean> {
  const html = await buildReportHtml(ctx, studyUid, regulatoryLabel);
  if (!wanted()) return false;
  document.getElementById('leniewer-report-print')?.remove();
  const frame = document.createElement('iframe');
  frame.id = 'leniewer-report-print';
  frame.setAttribute('aria-hidden', 'true');
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden';
  document.body.appendChild(frame);
  frame.contentDocument!.open();
  frame.contentDocument!.write(html);
  frame.contentDocument!.close();
  const win = frame.contentWindow!;
  win.addEventListener('afterprint', () => setTimeout(() => frame.remove(), 0), { once: true });
  // Let images decode before the dialog captures the page.
  await Promise.all([...frame.contentDocument!.images].map(img => img.decode?.().catch(() => undefined)));
  if (!(window as any).__LENIEWER_NO_PRINT_DIALOG__) win.print();
  return true;
}
