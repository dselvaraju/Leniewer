import { isVolumeSeries, VOLUME_SERIES } from '../toolbar/volumeTools';
import { studyOrder } from '../worklist/patientMatch';

/**
 * Attributes Leniewer's hanging protocols match on, normalised from the many
 * ways modalities record them (coded sequences, free-text descriptions,
 * vendor-specific values).
 */
const first = (v: any) => (Array.isArray(v) ? v[0] : v);
const instanceOf = (ds: any) => ds?.instance ?? ds?.instances?.[0] ?? ds?.images?.[0] ?? {};
const text = (ds: any) => `${ds?.SeriesDescription ?? ''} ${instanceOf(ds).SeriesDescription ?? ''}`.toUpperCase();

/** R or L for a breast image. */
export function breastLaterality(ds: any): 'R' | 'L' | undefined {
  const inst = instanceOf(ds);
  const coded =
    inst.ImageLaterality ??
    inst.Laterality ??
    inst.SharedFunctionalGroupsSequence?.[0]?.FrameAnatomySequence?.[0]?.FrameLaterality;
  const v = String(first(coded) ?? '').toUpperCase();
  if (v === 'R' || v === 'L') return v;
  const m = /(?:^|[^A-Z])(R|L)\s?-?(CC|MLO|ML|LM|XCCL|XCCM)\b|\b(RIGHT|LEFT)\b/.exec(text(ds));
  if (m) return (m[1] ?? m[3][0]) as 'R' | 'L';
  return undefined;
}

const VIEW_CODES: Record<string, 'CC' | 'MLO' | 'ML'> = {
  '399162004': 'CC', // cranio-caudal
  'R-10242': 'CC',
  '399368009': 'MLO', // medio-lateral oblique
  'R-10226': 'MLO',
  '399260004': 'ML', // medio-lateral
  'R-10224': 'ML',
};

/** CC, MLO or ML (exaggerated and other views fold into the nearest standard one). */
export function breastView(ds: any): 'CC' | 'MLO' | 'ML' | undefined {
  const inst = instanceOf(ds);
  const code = first(inst.ViewCodeSequence)?.CodeValue;
  if (code && VIEW_CODES[code]) return VIEW_CODES[code];
  const vp = String(first(inst.ViewPosition) ?? '').toUpperCase();
  const t = `${vp} ${text(ds)}`;
  if (/\bMLO\b/.test(t)) return 'MLO';
  if (/\b(XCCL|XCCM|CC)\b/.test(t)) return 'CC';
  if (/\b(ML|LM|LMO)\b/.test(t)) return 'ML';
  return undefined;
}

/** "RCC", "LMLO" … for mammography; undefined otherwise. */
export function breastImage(ds: any) {
  if ((ds?.Modality ?? instanceOf(ds).Modality) !== 'MG') return undefined;
  const lat = breastLaterality(ds);
  const view = breastView(ds);
  return lat && view ? `${lat}${view === 'ML' ? 'MLO' : view}` : undefined;
}

/** PA, AP or LAT for a projection radiograph. */
export function xrayView(ds: any): 'PA' | 'AP' | 'LAT' | undefined {
  const inst = instanceOf(ds);
  const vp = String(first(inst.ViewPosition) ?? '').toUpperCase();
  if (vp === 'PA' || vp === 'AP') return vp;
  if (['LL', 'RL', 'LAT', 'LATERAL'].includes(vp)) return 'LAT';
  const t = text(ds);
  if (/\bLAT(ERAL)?\b|\bLL\b|\bRL\b/.test(t)) return 'LAT';
  if (/\bPA\b|POSTERO/.test(t)) return 'PA';
  if (/\bAP\b|PORTABLE|ANTERO/.test(t)) return 'AP';
  return undefined;
}

export type MrSequence = 'T1C' | 'T1' | 'T2' | 'FLAIR' | 'DWI' | 'ADC' | 'SWI' | 'LOC' | 'OTHER';

/** Sequence family of an MR series, from its description (what every vendor fills in). */
export function mrSequence(ds: any): MrSequence | undefined {
  if ((ds?.Modality ?? instanceOf(ds).Modality) !== 'MR') return undefined;
  const t = text(ds);
  if (/LOC|SCOUT|SURVEY|3.?PLANE|CALIBRATION/.test(t)) return 'LOC';
  if (/ADC|APPARENT/.test(t)) return 'ADC';
  if (/DWI|DIFF|TRACE|B\s?1000/.test(t)) return 'DWI';
  if (/FLAIR/.test(t)) return 'FLAIR';
  if (/SWI|SWAN|SUSCEPT|T2\*/.test(t)) return 'SWI';
  if (/T1/.test(t) && /POST|\+C|GAD|GD|CONTRAST|\bC\+/.test(t)) return 'T1C';
  if (/T1|MPRAGE|SPGR|BRAVO/.test(t)) return 'T1';
  if (/T2/.test(t)) return 'T2';
  return 'OTHER';
}

/** Broad kind of a study, from its modalities: MG, XR (CR/DX), MR, CT, … */
export function studyKind(study: any): string | undefined {
  const raw = study?.ModalitiesInStudy ?? study?.series?.map((s: any) => s.Modality) ?? [];
  const mods = (Array.isArray(raw) ? raw : String(raw).split(/[\\,/]/)).map(m => String(m).toUpperCase());
  if (mods.includes('MG')) return 'MG';
  if (mods.includes('CR') || mods.includes('DX')) return 'XR';
  if (mods.includes('MR')) return 'MR';
  if (mods.includes('PT')) return 'PT';
  if (mods.includes('CT')) return 'CT';
  return mods[0];
}

export function registerLeniewerHpAttributes(hangingProtocolService: any) {
  const add = (id: string, name: string, fn: (x: any, options?: any) => unknown) =>
    hangingProtocolService.addCustomAttribute(id, name, fn);
  add('leniewerBreastImage', 'Breast laterality and view (RCC, LMLO …)', breastImage);
  add('leniewerXrayView', 'Radiograph view (PA, AP, LAT)', xrayView);
  add('leniewerMrSequence', 'MR sequence family', mrSequence);
  add('leniewerStudyOrder', 'Current study 0, confirmed priors 1, 2 …, others -1', (study, options) => studyOrder(study, options?.studies));
  add('leniewerHasPrior', 'A confirmed prior is open', (_, options) =>
    (options?.studies ?? []).some((s: any) => studyOrder(s, options.studies) > 0)
  );
  add(VOLUME_SERIES, 'The series to show as a volume', isVolumeSeries);
  add('leniewerStudyKind', 'Study kind (MG, XR, MR, CT …)', studyKind);
}
