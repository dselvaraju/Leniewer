/** One set of values of a drawing: those worked out on one image or volume. */
export type Target = { id: string; series?: string; modality?: string };

/**
 * Whose values to give. First the image it was drawn on, else its series. Over
 * a PET fused with a CT each has values of its own: one set per modality.
 */
export function chooseTargets(targets: Target[], drawnOn: { imageId?: string; series?: string }): string[] {
  const rank = (t: Target) => (t.id === `imageId:${drawnOn.imageId}` ? 0 : drawnOn.series && t.series === drawnOn.series ? 1 : 2);
  const [first, ...rest] = [...targets].sort((a, b) => rank(a) - rank(b));
  if (!first) return [];
  const chosen = [first];
  for (const t of rest) if (t.modality && !chosen.some(c => !c.modality || c.modality === t.modality)) chosen.push(t);
  return chosen.map(t => t.id);
}

const clean = (s: unknown) => String(s ?? '').replace(/\s+/g, ' ').trim();

/** Every line once: area and length are the same on a CT and on the PET over it. */
export const mergeLines = (sets: (string[] | undefined)[]): string[] => [...new Set(sets.flatMap(lines => lines ?? []).map(clean).filter(Boolean))];
