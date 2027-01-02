import { expect, test } from '@playwright/test';
import { between, forget, inForceFor, match, Matches } from '../../extensions/leniewer-core/src/scroll/matches';
import { NoStack, Plane, sliceAt, Stack, stackOf, Vec } from '../../extensions/leniewer-core/src/scroll/places';
import { Pane, partner, says, whyNot } from '../../extensions/leniewer-core/src/scroll/together';

const axial = (z: number, more: Partial<Plane> = {}): Plane => ({ frame: 'F', origin: [0, 0, z], row: [1, 0, 0], column: [0, 1, 0], size: [400, 400], ...more });
const range = (n: number, step = 1, from = 0) => Array.from({ length: n }, (_, i) => from + i * step);
const stack = (zs: number[], more: Partial<Plane> = {}, own = 'series') => stackOf(zs.map(z => axial(z, more)), own) as Stack;
/** A stack about the first axis, by an angle. */
const tilted = (zs: number[], degrees: number, frame = 'F') => {
  const a = (degrees * Math.PI) / 180;
  return stack(zs, { column: [0, Math.cos(a), Math.sin(a)], frame });
};
const pane = (id: string, s: Stack | NoStack, more: Partial<Pane> = {}): Pane => ({ id, studyUid: 'current', relation: 'current', twoPeople: false, stack: s, drawn: 0, ...more });
const prior = { studyUid: 'prior', relation: 'prior' } as const;

test('a series without places has none, and says why', () => {
  expect(stackOf([], 's')).toBe('noPosition');
  expect(stackOf([axial(0), undefined], 's')).toBe('noPosition');
  expect(stackOf([axial(0), axial(1, { origin: [0, 0, NaN] })], 's')).toBe('noPosition');
  // Phases, echoes, gates and time points lie at one place.
  expect(stackOf([axial(0), axial(1), axial(0)], 's')).toBe('samePlace');
  expect(stackOf([axial(0), axial(1, { column: [0, 0, 1] })], 's')).toBe('otherPlane');
  expect(stack([0, 1], { frame: undefined }).frame).toBe('series');
  expect((stackOf([axial(0), axial(1, { frame: 'G' })], 'series') as Stack).frame).toBe('series');
});

test('safety: the slice at a place is the nearest, and none past the end or in a gap', () => {
  const five = stack(range(10, 5));
  const at = (z: number) => sliceAt(five, [200, 200, z]);
  expect([0, 2.4, 2.6, 45, 47.5].map(at)).toEqual([0, 0, 1, 9, 9]);
  expect([-2.6, 47.6, 500].map(at)).toEqual([undefined, undefined, undefined]);
  // Four slices of 1 mm are missing after the tenth.
  const gap = stack([...range(10), ...range(10, 1, 14)]);
  expect([9, 9.5, 10, 13, 13.5, 14].map(z => sliceAt(gap, [0, 0, z]))).toEqual([9, 9, undefined, undefined, 10, 10]);
});

test('safety: two stacks of other steps, one filed the other way round, are at most half a step apart', () => {
  const one = pane('a', stack(range(200)));
  const five = pane('b', stack(range(40, 5, 1.3).reverse()), prior);
  for (let i = 2; i < 196; i++) {
    const to = partner(one, i, five, [])!;
    expect(to.by).toBe('position');
    expect(Math.abs((five.stack as Stack).middles[to.index!][2] - i)).toBeLessThanOrEqual(2.5);
  }
  // Filed with the normal turned round as well.
  const turned = pane('c', stack(range(200), { row: [-1, 0, 0] }), prior);
  expect(partner(one, 30, turned, [])!.index).toBe(30);
});

test('safety: the patient comes before anything else, also with one frame of reference', () => {
  const s = stack(range(10));
  const a = pane('a', s);
  expect(whyNot(a, pane('b', s, prior), [])).toBeUndefined();
  for (const relation of ['newer', 'same-day', 'undated'] as const) expect(whyNot(a, pane('b', s, { studyUid: 'x', relation }), [])).toBeUndefined();
  expect(whyNot(a, pane('b', s, { studyUid: 'x', relation: 'different' }), [])).toBe('different');
  expect(whyNot(a, pane('b', s, { studyUid: 'x', relation: 'unconfirmed' }), [])).toBe('unconfirmed');
  expect(whyNot(a, pane('b', s, { studyUid: 'x', relation: 'unknown' }), [])).toBe('unconfirmed');
  expect(whyNot(pane('a', s, { studyUid: 'x', relation: 'different' }), pane('b', s, { studyUid: 'y', relation: 'different' }), [])).toBe('different');
  // Two series of one prior that is not confirmed are still one study, but not if it names two people.
  const x = { studyUid: 'x', relation: 'unconfirmed' } as const;
  expect(whyNot(pane('a', s, x), pane('b', s, x), [])).toBeUndefined();
  expect(whyNot(pane('a', s, { twoPeople: true }), pane('b', s, { twoPeople: true }), [])).toBe('twoPeople');
  const matched = match([], { stack: s, index: 0 }, [{ stack: stack(range(10), { frame: 'G' }), index: 3 }]);
  expect(whyNot(a, pane('b', stack(range(10), { frame: 'G' }), { studyUid: 'x', relation: 'different' }), matched)).toBe('different');
});

test('other planes, and every reason in its order', () => {
  const a = pane('a', stack(range(10)));
  expect(whyNot(a, pane('b', tilted(range(10), 9), prior), [])).toBeUndefined();
  expect(whyNot(a, pane('b', tilted(range(10), 12), prior), [])).toBe('otherPlane');
  expect(whyNot(a, pane('b', 'samePlace', prior), [])).toBe('samePlace');
  expect(whyNot(pane('a', 'noPosition'), pane('b', 'samePlace', { ...prior, cine: true }), [])).toBe('cine');
  expect(whyNot(a, pane('b', stack(range(10), { frame: 'G' }), prior), [])).toBe('notMatched');
  // Without a frame of reference a series has places of its own only.
  expect(whyNot(pane('a', stack(range(10), { frame: undefined }, 's1')), pane('b', stack(range(10), { frame: undefined }, 's2')), [])).toBe('notMatched');
});

test('safety: a match holds for the two frames and the plane it was made for', () => {
  const now = stack(range(100));
  const then = stack(range(50, 2, -500), { frame: 'G' });
  const thenBone = stack(range(100, 1, -500), { frame: 'G' });
  const m = match([], { stack: now, index: 49 }, [{ stack: then, index: 20 }]);
  const [a, b] = [pane('a', now), pane('b', then, prior)];
  expect(partner(a, 49, b, m)).toEqual({ index: 20, by: 'match' });
  expect(partner(a, 59, b, m)).toEqual({ index: 25, by: 'match' });
  expect(partner(b, 25, a, m)).toEqual({ index: 59, by: 'match' });
  // Another series of the same scan needs no new match.
  expect(partner(a, 59, pane('c', thenBone, prior), m)!.index).toBe(50);
  const side: Partial<Plane> = { row: [0, 1, 0], column: [0, 0, 1] };
  const sagittal = (frame: string) => stackOf(range(10).map(x => axial(0, { ...side, origin: [x, 0, 0], frame })), 's') as Stack;
  expect(between(m, sagittal('F'), sagittal('G'))).toBeUndefined();
  expect(between(m, now, stack(range(10), { frame: 'H' }))).toBeUndefined();
  expect(forget(m, [then])).toEqual([]);
});

test('safety: matching again leaves no older match that says otherwise', () => {
  const [f, g, h] = ['F', 'G', 'H'].map(frame => stack(range(100), { frame }));
  const where = (m: Matches, from: Stack, i: number, to: Stack) => partner(pane('a', from), i, pane('b', to, prior), m)?.index;
  let m = match([], { stack: f, index: 50 }, [{ stack: g, index: 40 }, { stack: h, index: 30 }, { stack: g, index: 1 }]);
  expect([where(m, f, 50, g), where(m, f, 50, h), where(m, g, 40, h)]).toEqual([40, 30, 30]);
  // With H out of sight, G alone is matched again: H stays with F, and agrees with G by way of F.
  m = match(m, { stack: f, index: 50 }, [{ stack: g, index: 45 }]);
  expect([where(m, f, 50, g), where(m, f, 50, h), where(m, g, 45, h)]).toEqual([45, 30, 30]);
  // From H, with F out of sight: G goes with H, and H with F.
  m = match(m, { stack: h, index: 30 }, [{ stack: g, index: 20 }]);
  expect([where(m, h, 30, g), where(m, f, 50, h), where(m, f, 50, g)]).toEqual([20, 30, 20]);
  expect(m).toHaveLength(1);
  // Two groups: a frame taken over leaves the other, which ends when one is left.
  const k = stack(range(100), { frame: 'K' });
  m = match(match([], { stack: f, index: 1 }, [{ stack: g, index: 2 }]), { stack: h, index: 1 }, [{ stack: k, index: 2 }]);
  expect(m).toHaveLength(2);
  m = match(m, { stack: f, index: 1 }, [{ stack: k, index: 9 }]);
  expect(m).toHaveLength(1);
  expect([where(m, f, 1, k), where(m, f, 1, g), where(m, h, 1, k)]).toEqual([9, 2, undefined]);
});

test('safety: a pane says together only for the images drawn', () => {
  const s = stack(range(10));
  const both = (lead: Partial<Pane>, other: Partial<Pane>, m: Matches = []) => {
    const out = says([pane('a', s, lead), pane('b', s, { ...prior, ...other })], 'a', m);
    return [out.get('a'), out.get('b')];
  };
  expect(both({ drawn: 3 }, { drawn: 3 })).toEqual([{ state: 'position' }, { state: 'position' }]);
  expect(both({ drawn: 3 }, { drawn: 2 })).toEqual([undefined, { state: 'waiting' }]);
  expect(both({ drawn: 3 }, { drawn: undefined })[1]).toEqual({ state: 'waiting' });
  expect(both({ drawn: undefined }, { drawn: 3 })[1]).toEqual({ state: 'waiting' });
  expect(both({ drawn: 9 }, { drawn: 4, stack: stack(range(5)) })).toEqual([undefined, { state: 'noSlice' }]);
  expect(both({ drawn: 3 }, { drawn: 3, relation: 'different' })).toEqual([{ state: 'alone' }, { state: 'alone', why: 'different' }]);
  expect(both({ drawn: 3 }, { drawn: 3, alone: true })).toEqual([{ state: 'alone' }, { state: 'off' }]);
  expect(both({ drawn: 3, alone: true }, { drawn: 3 })).toEqual([{ state: 'off' }, { state: 'alone' }]);
  const then = stack(range(10), { frame: 'G' });
  const m = match([], { stack: s, index: 3 }, [{ stack: then, index: 5 }]);
  expect(both({ drawn: 4 }, { drawn: 6, stack: then }, m)).toEqual([{ state: 'match' }, { state: 'match' }]);
  expect(both({ drawn: 4 }, { drawn: 6, stack: then })[1]).toEqual({ state: 'alone', why: 'notMatched' });
});

test('the middle counts for slices that lie at a small angle', () => {
  const a = pane('a', stack(range(100)));
  const b = pane('b', tilted(range(100), 5), prior);
  const i = partner(a, 50, b, [])!.index!;
  const middle = (p: Pane, n: number) => (p.stack as Stack).middles[n] as Vec;
  expect(Math.abs(middle(b, i)[2] - middle(a, 50)[2])).toBeLessThan(0.6);
});

test('safety: the slices matched stay a pair, also when the scans are at an angle and lie apart, whichever pane leads', () => {
  for (const degrees of [-9, -5, 0, 3, 8]) {
    for (const aside of [-90, -30, 0, 60]) {
      const a = (degrees * Math.PI) / 180;
      const now = stack(range(60, 3));
      const turned = stackOf(range(60).map(i => axial(0, { frame: 'G', origin: [aside, aside - Math.sin(a) * i * 3, 700 + Math.cos(a) * i * 3], column: [0, Math.cos(a), Math.sin(a)] })), 's') as Stack;
      const m = match([], { stack: now, index: 31 }, [{ stack: turned, index: 20 }]);
      const [p, q] = [pane('a', now), pane('b', turned, prior)];
      expect(partner(p, 31, q, m)!.index).toBe(20);
      expect(partner(q, 20, p, m)!.index).toBe(31);
      // And so in steps of ten on either side.
      for (const by of [-10, 10]) expect(Math.abs(partner(p, 31 + by, q, m)!.index! - (20 + by))).toBeLessThanOrEqual(1);
    }
  }
});

test('safety: the words of a match are those of the match in force between the series shown', () => {
  const [f, g, h] = ['F', 'G', 'H'].map(frame => stack(range(100), { frame }));
  const words = (m: Matches, ...s: Stack[]) => inForceFor(m, s).map(x => x.words);
  let m = match([], { stack: f, index: 1 }, [{ stack: g, index: 2 }, { stack: h, index: 3 }], 'one');
  expect([words(m, f, g), words(m, g, h), words(m, f), words(m, f, stack([0, 1], { frame: 'K' }))]).toEqual([['one'], ['one'], [], []]);
  m = forget(m, [h]);
  expect(words(m, f, g)).toEqual([undefined]);
  expect(words(m, f, h)).toEqual([]);
});

test('a pane that has its image waits for the other pane, and says so', () => {
  const s = stack(range(10));
  const out = says([pane('a', s, { drawn: 3, at: 7 }), pane('b', s, { ...prior, drawn: 7, at: 7 })], 'a', []);
  expect(out.get('b')).toEqual({ state: 'otherWaits' });
  expect(says([pane('a', s, { drawn: 7, at: 7 }), pane('b', s, { ...prior, drawn: 3, at: 7 })], 'a', []).get('b')).toEqual({ state: 'waiting' });
});
