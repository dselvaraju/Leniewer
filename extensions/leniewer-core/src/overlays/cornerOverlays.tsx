import { fusionBadgeItem } from './fusionBadge';
import { keyImageBadgeItem } from '../keyImages/KeyImageBadge';
import { studyTagItem, studyTagLeftItem } from './studyTag';

/**
 * Four-corner viewport annotation in the style of diagnostic workstations:
 * identity top-left, series and acquisition top-right, display state
 * bottom-left, position bottom-right. Identity stays burned into every
 * viewport so screenshots and exports are never anonymous by accident.
 */
const item = (id: string, title: string, contentF: (p: any) => any, label = '') => ({
  id,
  inheritsFrom: 'ohif.overlayItem',
  title,
  label,
  condition: (p: any) => {
    try {
      const v = contentF(p);
      return v !== undefined && v !== null && v !== '';
    } catch {
      return false;
    }
  },
  contentF,
});

const ri = (p: any) => p.referenceInstance ?? {};
const num = (v: any) => (v === undefined || v === null || v === '' ? undefined : Number(v));
const fmtTime = (t?: string) => (t && t.length >= 4 ? `${t.slice(0, 2)}:${t.slice(2, 4)}` : '');

export const leniewerOverlayCustomizations = {
  'viewportOverlay.topLeft': {
    $set: [
      studyTagLeftItem,
      item('lnw-patient', 'Patient name', p => {
        const pn = ri(p).PatientName;
        const s = typeof pn === 'string' ? pn : pn?.Alphabetic ?? pn?.[0]?.Alphabetic;
        return s ? s.replace(/\^+/g, ', ').replace(/, $/, '') : undefined;
      }),
      item('lnw-mrn', 'Patient ID', p => ri(p).PatientID, 'ID'),
      item('lnw-dob-sex', 'Birth date and sex', p => {
        const r = ri(p);
        const dob = r.PatientBirthDate ? p.formatters.formatDate(r.PatientBirthDate) : '';
        return [dob, r.PatientSex].filter(Boolean).join(' · ') || undefined;
      }),
      item('lnw-study', 'Study date and time', p => {
        const r = ri(p);
        if (!r.StudyDate) return undefined;
        return `${p.formatters.formatDate(r.StudyDate)} ${fmtTime(r.StudyTime)}`.trim();
      }),
      item('lnw-institution', 'Institution', p => ri(p).InstitutionName),
    ],
  },
  'viewportOverlay.topRight': {
    $set: [
      studyTagItem,
      keyImageBadgeItem,
      fusionBadgeItem,
      item('lnw-series', 'Series', p => {
        const r = ri(p);
        const parts = [r.Modality, r.SeriesNumber !== undefined ? `Se ${r.SeriesNumber}` : ''].filter(Boolean);
        return parts.join(' ') || undefined;
      }),
      item('lnw-series-desc', 'Series description', p => ri(p).SeriesDescription),
      item('lnw-thickness', 'Slice thickness', p => {
        const st = num(ri(p).SliceThickness);
        return st ? `ST ${st.toFixed(st < 1 ? 2 : 1)} mm` : undefined;
      }),
      item('lnw-technique', 'Acquisition technique', p => {
        const r = ri(p);
        const kvp = num(r.KVP);
        const mas = num(r.Exposure) ?? num(r.XRayTubeCurrent);
        return [kvp ? `${kvp} kV` : '', mas ? `${mas} mAs` : ''].filter(Boolean).join(' ') || undefined;
      }),
    ],
  },
  'viewportOverlay.bottomLeft': {
    $set: [
      { id: 'WindowLevel', inheritsFrom: 'ohif.overlayItem.windowLevel', title: 'Window / level' },
      // Zoom is always shown: readers check it before measuring by eye.
      { id: 'ZoomLevel', inheritsFrom: 'ohif.overlayItem.zoomLevel', title: 'Zoom' },
    ],
  },
  'viewportOverlay.bottomRight': {
    $set: [{ id: 'InstanceNumber', inheritsFrom: 'ohif.overlayItem.instanceNumber', title: 'Image number' }],
  },
};
