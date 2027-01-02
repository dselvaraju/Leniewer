import { expect, test } from '@playwright/test';
import { choose, Draft, merge, NOTHING, shownIn, soundDraft, textsIn, together, write } from '../../extensions/leniewer-core/src/report/drafts';

const text = (findings: string, impression = '') => ({ findings, impression });
const all = (d: Draft) => d.versions.map(v => v.findings);

test('a text written with knowledge of the other replaces it, in any order', () => {
  const a = write(NOTHING, 'a', text('one'), 1);
  const b = write(a, 'b', text('one two'), 2);
  expect(all(merge(a, b))).toEqual(['one two']);
  expect(all(merge(b, a))).toEqual(['one two']);
  const again = write(b, 'a', text('one two three'), 3);
  expect(all(merge(merge(b, again), a))).toEqual(['one two three']);
});

test('safety: texts written without knowing of each other both stay, and every window finds the same', () => {
  const base = write(NOTHING, 'a', text('base'), 1);
  const a = write(write(base, 'a', text('a1'), 2), 'a', text('a2'), 5);
  const b = write(base, 'b', text('b1'), 3);
  const ab = merge(a, b);
  expect(all(ab)).toEqual(['b1', 'a2']);
  expect(JSON.stringify(merge(b, a))).toBe(JSON.stringify(ab));
  expect(merge(ab, ab)).toEqual(ab);
  expect(merge(ab, a)).toEqual(ab);
  expect(shownIn(ab, 'a')!.findings).toBe('a2');
  expect(shownIn(ab, 'b')!.findings).toBe('b1');
  expect(shownIn(ab, 'later')!.findings).toBe('a2');

  // A choice made in one window holds in the other, which had seen both.
  const chosen = choose(ab, 'b', text('b1'), 6);
  expect(all(merge(ab, chosen))).toEqual(['b1']);
  expect(merge(ab, chosen).versions[0].aside).toEqual([text('a2')]);
  // But not over what was typed meanwhile.
  expect(all(merge(write(a, 'a', text('a3'), 7), chosen))).toEqual(['b1', 'a3']);
});

test('the same words twice are one text, and the later report counts', () => {
  const a = { ...write(NOTHING, 'a', text('same'), 1), saved: { n: 1, srUid: 'x', at: 9, final: false, text: '' } };
  const b = { ...write(NOTHING, 'b', text('same'), 2), saved: { n: 2, srUid: 'y', at: 2, final: true, text: '' } };
  expect(all(merge(a, b))).toEqual(['same']);
  expect(merge(a, b).saved!.srUid).toBe('y');
  expect(merge(merge(a, b), a)).toEqual(merge(a, b));
});

test('the same report saved here and read there is settled the same way from both sides', () => {
  const saved = { n: 1, srUid: 'x', at: 9, final: false, text: '' };
  const [a, b] = [{ ...NOTHING, saved }, { ...NOTHING, saved: { ...saved, images: ['i#'] } }];
  expect(JSON.stringify(merge(a, b))).toBe(JSON.stringify(merge(b, a)));
  expect(merge(a, b).saved!.images).toEqual(['i#']);
});

test('safety: whatever a choice is made of, every other text is put aside, and two that say the same keep both', () => {
  const ab = merge(write(NOTHING, 'a', text('a1'), 1), write(NOTHING, 'b', text('b1'), 2));
  const both = choose(ab, 'a', text('a1 b1'), 3, ab.versions);
  expect(both.versions[0].aside).toBeUndefined();
  const back = choose(merge(choose(ab, 'a', text('a1'), 3), write(ab, 'b', text('b2'), 4)), 'a', text('old'), 5, [text('b1')]);
  expect(back.versions[0].aside).toEqual([text('a1'), text('b2')]);
  // Both windows take the same words, each with another text put aside.
  const [x, y] = [choose(write(NOTHING, 'a', text('x'), 1), 'a', text('same'), 2), choose(write(NOTHING, 'b', text('y'), 1), 'b', text('same'), 3)];
  expect(textsIn(merge(x, y)).map(v => v.aside)).toEqual([[text('x'), text('y')]]);
  expect(JSON.stringify(merge(x, y))).toBe(JSON.stringify(merge(y, x)));
  expect(merge(merge(x, y), x)).toEqual(merge(x, y));
});

test('both together: each field for itself, equal ones once', () => {
  expect(together([text('mine', 'same'), text('theirs', 'same')])).toEqual(text('mine\n\nFrom the other window:\ntheirs', 'same'));
  expect(together([text('', 'x'), text('theirs')])).toEqual(text('theirs', 'x'));
});

test('safety: random work in three windows, news late or never in between: no text goes that nobody replaced', () => {
  let seed = 7;
  const random = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
  for (let run = 0; run < 200; run++) {
    const windows = ['a', 'b', 'c'];
    const own: Record<string, Draft> = { a: NOTHING, b: NOTHING, c: NOTHING };
    // Who has seen what, by the words: a text holds all those it was written over.
    for (let step = 0; step < 12; step++) {
      const w = windows[random(3)];
      if (random(2)) own[w] = merge(own[w], own[windows[random(3)]]);
      else own[w] = write(own[w], w, text(`${shownIn(own[w], w)?.findings ?? ''} ${w}${step}`), step);
    }
    const end = windows.map(w => own[w]).reduce(merge);
    const words = all(end).join(' ');
    for (const w of windows) for (const t of all(own[w])) for (const word of t.trim().split(' ')) expect(words).toContain(word);
    expect(JSON.stringify([...windows].reverse().map(w => own[w]).reduce(merge))).toBe(JSON.stringify(end));
  }
});

test('safety: a text put aside stays when a window that missed it types the same words, and types on', () => {
  const a = choose(merge(write(NOTHING, 'a', text('T'), 1), write(NOTHING, 'c', text('put aside'), 2)), 'a', text('T'), 3);
  // b knows nothing of it. What it stores meets a's text, but while it types it keeps its own draft.
  const b1 = write(NOTHING, 'b', text('T'), 4);
  const stored = merge(b1, a);
  expect(textsIn(stored)).toHaveLength(1);
  expect(shownIn(stored, 'b')!.aside).toEqual([text('put aside')]);
  const after = merge(write(b1, 'b', text('T and on'), 5), stored);
  expect(textsIn(after).flatMap(v => [v.findings, ...(v.aside ?? []).map(t => t.findings)])).toContain('put aside');
  // Had it seen the other, its next text takes over what is aside.
  expect(textsIn(write(stored, 'b', text('T and on'), 5)).map(v => [v.findings, v.aside])).toEqual([['T and on', [text('put aside')]]]);
});

test('a damaged draft opens with what is whole in it', () => {
  for (const bad of [null, 5, 'x', undefined]) expect(soundDraft(bad)).toBeUndefined();
  for (const bad of [{}, [], { versions: [null, {}, 3] }, { versions: {}, seen: 4, saved: {} }]) expect(soundDraft(bad)).toEqual(NOTHING);
  const v = { ...text('kept'), window: 'a', n: 2, at: 1 };
  // An early build kept one text aside, not a list.
  expect(soundDraft({ versions: [{ ...v, aside: text('old') }] })).toEqual({ versions: [{ ...v, aside: [text('old')] }], seen: { a: 2 } });
  // Words that can be read are never dropped, whatever else is damaged.
  const torn = soundDraft({ versions: [{ ...text('one'), window: 4, n: 'x' }, { ...text('two'), window: 'a', n: null, at: 9 }, { findings: 3 }, { findings: 'three', window: 'c', n: 1, at: 10 }] })!;
  expect(all(torn)).toEqual(['one', 'two', 'three']);
  expect(torn.versions[2].impression).toBe('');
  expect(textsIn(merge(torn, write(torn, 'b', text('new'), 20))).map(t => t.findings).sort()).toEqual(expect.arrayContaining(['new']));
  const whole = choose(merge(write(NOTHING, 'a', text('x'), 1), write(NOTHING, 'b', text('y'), 2)), 'a', text('x'), 3);
  expect(JSON.stringify(soundDraft(JSON.parse(JSON.stringify(whole))))).toBe(JSON.stringify(whole));
});
