import { expect, test } from '@playwright/test';
import { PictureQueue, Shown } from '../../extensions/leniewer-core/src/ui/pictureQueue';

class Queue extends PictureQueue<string> {
  drawing = new Map<string, { done: (url: string) => void; fail: () => void; signal: AbortSignal }>();
  asked: string[] = [];
  constructor() {
    super(2, 3);
  }
  keyOf = (name: string) => name;
  protected draw(name: string, signal: AbortSignal) {
    this.asked.push(name);
    return new Promise<Shown>((resolve, reject) => this.drawing.set(name, { done: url => resolve({ kind: 'shown', url }), fail: () => reject(new Error()), signal }));
  }
  protected reasonOf() {
    return 'why';
  }
}
const soon = (ms = 0) => new Promise(resolve => setTimeout(resolve, ms));

test('two are drawn at once, and what nobody wants any more is not asked for', async () => {
  const q = new Queue();
  q.want('a');
  q.want('b');
  const release = q.want('c');
  q.want('d');
  expect(q.asked).toEqual(['a', 'b']);
  release();
  await soon(80);
  q.drawing.get('a')!.done('blob:a');
  await soon();
  expect(q.asked).toEqual(['a', 'b', 'd']);
  expect(q.get('a')).toEqual({ kind: 'shown', url: 'blob:a' });
  expect(q.most).toBe(2);
});

test('one that failed is asked for again only at a retry', async () => {
  const q = new Queue();
  q.want('a');
  q.drawing.get('a')!.fail();
  await soon();
  expect(q.get('a')).toEqual({ kind: 'failed', reason: 'why' });
  q.want('a');
  expect(q.asked).toEqual(['a']);
  q.retry('a');
  expect(q.asked).toEqual(['a', 'a']);
});

test('safety: closed, it has nothing, and an answer that comes late is thrown away', async () => {
  const q = new Queue();
  const gone: string[] = [];
  const revoke = URL.revokeObjectURL;
  URL.revokeObjectURL = url => void gone.push(url);
  try {
    q.want('a');
    q.want('b');
    q.want('c');
    q.drawing.get('a')!.done('blob:a');
    await soon();
    q.dispose();
    expect(q.drawing.get('b')!.signal.aborted).toBe(true);
    q.drawing.get('b')!.done('blob:b');
    await soon();
    expect(['a', 'b', 'c'].map(k => q.get(k).kind)).toEqual(['idle', 'idle', 'idle']);
    expect(gone).toEqual(['blob:a', 'blob:b']);
  } finally {
    URL.revokeObjectURL = revoke;
  }
});
