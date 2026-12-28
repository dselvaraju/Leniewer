import { expect, test } from '@playwright/test';
import { commandApplies } from '../../extensions/leniewer-core/src/nonImage/data/allowedCommands';
import { decodeGroup, parseDecimal, RawChannel, RawGroup } from '../../extensions/leniewer-core/src/nonImage/data/ecg';
import { ecgGutter, hiddenLeads } from '../../extensions/leniewer-core/src/nonImage/data/ecgLayout';
import { imageProblem, volumeState, volumeText } from '../../extensions/leniewer-core/src/nonImage/data/imageProblem';
import { fieldNeeds } from '../../extensions/leniewer-core/src/nonImage/data/pdfForm';
import { explainedElsewhere, markExplained, noticeText } from '../../extensions/leniewer-core/src/errors/noticeText';
import { shortModalities } from '../../extensions/leniewer-core/src/worklist/modalities';

/** The rules behind the fixes made after gate 4 of ECG, PDF and video. No browser, no archive. */
const ecg = (channel: Partial<RawChannel>, patch: Partial<RawGroup> = {}) =>
  decodeGroup({
    channelCount: 1,
    sampleCount: 2,
    frequency: 500,
    bitsAllocated: 16,
    interpretation: 'SS',
    littleEndian: true,
    data: Uint8Array.from([100, 0, 200, 0]),
    channels: [{ label: 'I', sensitivity: 0.01, unit: 'mV', unitScheme: 'UCUM', ...channel }],
    ...patch,
  });

test('a number that is there but cannot be read is not a number', () => {
  expect(['1.25', ' 2.5 ', '-3', '1e2', '+4'].map(parseDecimal)).toEqual([1.25, 2.5, -3, 100, 4]);
  for (const s of ['', ' ', '1,25', '1x', 'NaN', 'Infinity', '0x10']) expect(parseDecimal(s), s).toBeNaN();
});

test('only an absent correction counts as 1 and only an absent baseline as 0', () => {
  const absent = ecg({});
  expect(absent.calibrated).toBe(true);
  expect(absent.leads[0].values[0]).toBeCloseTo(1, 6);
  expect(ecg({ correction: 2, baseline: 0 }).leads[0].values[0]).toBeCloseTo(2, 6);
  for (const doubtful of [{ correction: NaN }, { correction: 0 }, { baseline: NaN }, { sensitivity: NaN }, { sensitivity: 0 }]) {
    expect(ecg(doubtful).calibrated, JSON.stringify(doubtful)).toBe(false);
  }
});

test('without a known time scale nothing is drawn', () => {
  for (const frequency of [undefined, NaN, 0, -500, Infinity]) expect(() => ecg({}, { frequency }), String(frequency)).toThrow();
});

test('skew is noticed when it is not zero, or cannot be read', () => {
  expect(ecg({}).skewed).toBe(false);
  expect(ecg({ timeSkew: 0, sampleSkew: 0 }).skewed).toBe(false);
  expect(ecg({ timeSkew: 0.002 }).skewed).toBe(true);
  expect(ecg({ sampleSkew: -1 }).skewed).toBe(true);
  expect(ecg({ timeSkew: NaN }).skewed).toBe(true);
});

test('names never leave the traces without room', () => {
  for (let width = 0; width <= 2000; width += 7) {
    for (const name of [1, 3, 25, 80]) {
      const gutter = ecgGutter(name, { width, height: 400 });
      if (gutter !== undefined) expect(width - gutter).toBeGreaterThanOrEqual(100);
    }
  }
  expect(ecgGutter(3, { width: 140, height: 400 })).toBeUndefined();
  expect(ecgGutter(3, { width: 800, height: 60 })).toBeUndefined();
  expect(ecgGutter(3, { width: 800, height: 400 })).toBe(48);
});

test('leads out of view are counted, cut ones included', () => {
  const rows = [0, 100, 200, 300].map(top => ({ top, height: 100 })) as any;
  expect(hiddenLeads(rows, { top: 0, height: 400 })).toEqual({ above: [], below: [] });
  expect(hiddenLeads(rows, { top: 0, height: 250 })).toEqual({ above: [], below: [2, 3] });
  expect(hiddenLeads(rows, { top: 50, height: 240 })).toEqual({ above: [0], below: [2, 3] });
});

test('an image is called damaged only when its data is at fault', () => {
  const kind = (e: unknown) => imageProblem(e).kind;
  for (const e of [new TypeError('Failed to fetch'), new TypeError('network error'), new Error("Couldn't retrieve /x got status 500"), new Error('request failed'), undefined, {}]) {
    expect(kind(e), String(e)).toBe('failed');
  }
  expect(kind(new Error('The pixel data is missing'))).toBe('damaged');
  expect(kind("Couldn't decode")).toBe('damaged');
  expect(kind({ error: new Error('invalid response - no boundary marker') })).toBe('damaged');
  expect(kind(new Error('No decoder for transfer syntax 1.2.3'))).toBe('unsupported');
});

test('a volume says exactly how many images are missing', () => {
  const v = { name: 'CT', total: 40, have: 40, failed: 0, stalled: false, blanked: false };
  expect(volumeState(v)).toBe('complete');
  expect(volumeText({ ...v, have: 10 })).toBe('Loading CT: 30 of 40 images still to come');
  expect(volumeText({ ...v, have: 39, failed: 1 })).toBe('CT: 1 of 40 images is missing and could not be loaded.');
  expect(volumeText({ ...v, have: 30, failed: 4 })).toBe('CT: 4 of 40 images are missing and could not be loaded. 6 more still loading.');
  expect(volumeText({ ...v, have: 30, stalled: true })).toBe('CT: 10 of 40 images are missing and could not be loaded.');
  expect(volumeState({ ...v, have: 0, failed: 40 })).toBe('empty');
});

test('on an ECG, PDF, video or message only listed commands run', () => {
  for (const c of ['deleteMeasurement', 'removeMeasurement', 'undo', 'redo', 'nextStage', 'setToolActive', 'toggleHangingProtocol', 'some new command', '']) {
    expect(commandApplies(c, true), c).toBe(false);
    expect(commandApplies(c, false), c).toBe(true);
  }
  for (const c of ['setViewportGridLayout', 'incrementActiveViewport', 'leniewerOpenExport']) expect(commandApplies(c, true), c).toBe(true);
});

test('a form value is drawn, or the reader is told', () => {
  const f = { id: '1', subtype: 'Widget', fieldType: 'Tx', fieldValue: 'POSITIVE' };
  expect(fieldNeeds(f)).toBe('draw');
  expect(fieldNeeds({ ...f, hasAppearance: true, textContent: ['POSITIVE'] })).toBe('fine');
  expect(fieldNeeds({ ...f, hasAppearance: true })).toBe('draw'); // an empty picture
  expect(fieldNeeds({ ...f, defaultFieldValue: 'POSITIVE' })).toBe('tell');
  expect(fieldNeeds({ ...f, fieldFlags: 1 << 13 })).toBe('tell');
  expect(fieldNeeds({ ...f, hidden: true })).toBe('fine');
  expect(fieldNeeds({ ...f, fieldValue: ' ' })).toBe('fine');
  expect(fieldNeeds({ ...f, fieldType: 'Ch', fieldValue: ['A', 'B'] })).toBe('draw');
  const box = { id: '2', subtype: 'Widget', fieldType: 'Btn' };
  expect(fieldNeeds({ ...box, fieldValue: 'Yes' })).toBe('tell');
  expect(fieldNeeds({ ...box, fieldValue: 'Off' })).toBe('fine');
  expect(fieldNeeds({ ...box, fieldValue: 'Yes', exportValue: 'Yes', hasAppearance: true })).toBe('fine');
  expect(fieldNeeds({ id: '3', subtype: 'Link' })).toBe('fine');
});

test('notices never carry the words of the engine', () => {
  const own = { title: 'Report', message: 'Draft saved.', type: 'success' };
  expect(noticeText(own)).toEqual({ title: 'Report', message: 'Draft saved.' });
  expect(noticeText({ title: 'Report', message: 'Could not save the report: TypeError: x is undefined.', type: 'error' })).toEqual({
    title: 'Report',
    message: 'Could not save the report.',
  });
  for (const n of [
    { id: 'error-TypeError: x', title: 'Something went wrong.', message: 'Sorry, something went wrong there. Try again.', type: 'error' },
    { title: 'Cornerstone', message: 'WebGL context lost', type: 'error' },
    { title: 'Viewport Not Supported Yet', message: 'Cannot display SOPClassUID of 1.2.840.10008.5.1.4.1.1.66 yet', type: 'error' },
  ]) {
    const { title, message } = noticeText(n);
    expect(`${title} ${message}`).not.toMatch(/something went wrong|cornerstone|webgl|SOPClass|\d\.\d/i);
  }
  // Only a failed request that has its own message on screen needs no second one.
  const lost = new TypeError('Failed to fetch');
  expect(explainedElsewhere(lost)).toBe(false);
  markExplained(lost);
  expect(explainedElsewhere(lost)).toBe(true);
  expect(explainedElsewhere(new TypeError("Cannot read properties of undefined (reading 'loadStatus')"))).toBe(false);
});

test('modality tags: three at most, the rest counted', () => {
  expect(shortModalities('CT\\PT')).toEqual({ shown: ['CT', 'PT'], more: 0, all: ['CT', 'PT'] });
  expect(shortModalities('CT\\DOC\\ECG\\ES\\HD\\OT\\US')).toMatchObject({ shown: ['CT', 'DOC', 'ECG'], more: 4 });
  expect(shortModalities('RTSTRUCT\\RTPLAN\\RTDOSE')).toMatchObject({ shown: ['RTSTRUCT', 'RTPLAN'], more: 1 });
  expect(shortModalities(undefined)).toEqual({ shown: [], more: 0, all: [] });
});

test('the engine’s words for arrangements are not shown to a reader', () => {
  for (const message of ['The hanging protocol has no more applicable stages', 'The hanging protocol could not be applied.', 'Error while setting hotkeys']) {
    const said = noticeText({ title: 'Change Stage', message, type: 'info' });
    expect(`${said.title} ${said.message}`).not.toMatch(/hanging|protocol|stage|hotkey/i);
  }
});
