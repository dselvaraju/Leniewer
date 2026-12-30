import React from 'react';
import { cleanText, plain, wordsOf } from './searchText';

/**
 * A value of the archive with the part that was searched for underlined, in its own direction of writing.
 * Names match word by word, everything else as a whole.
 */
export function Marked({ text, search, byWord = false }: { text: string; search: string; byWord?: boolean }) {
  const wanted = (byWord ? wordsOf(search) : [cleanText(search)]).map(plain).filter(Boolean);
  if (!wanted.length) return <bdi>{text}</bdi>;
  const letters = [...text];
  // Where each folded letter comes from: "ß" folds into two.
  const from: number[] = [];
  const folded = letters.map((l, i) => { const f = plain(l); for (let n = 0; n < f.length; n++) from.push(i); return f; }).join('');
  const hit = new Set<number>();
  wanted.forEach(w => {
    for (let at = folded.indexOf(w); at >= 0; at = folded.indexOf(w, at + 1)) for (let n = at; n < at + w.length; n++) hit.add(from[n]);
  });
  if (!hit.size) return <bdi>{text}</bdi>;
  const parts: { on: boolean; text: string }[] = [];
  letters.forEach((l, i) => {
    const on = hit.has(i);
    if (parts.at(-1)?.on === on) parts.at(-1)!.text += l;
    else parts.push({ on, text: l });
  });
  return <bdi>{parts.map((p, i) => (p.on ? <mark key={i} className="lw-wl-hit">{p.text}</mark> : <React.Fragment key={i}>{p.text}</React.Fragment>))}</bdi>;
}
