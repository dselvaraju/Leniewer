/** Leniewer's own keys, all of which the reader can change in Settings. */
const KEYS = [
  { commandName: 'leniewerToggleKeyImage', label: 'Key image', keys: 'k' },
  { commandName: 'leniewerToggleCornerText', label: 'Corner text', keys: 't' },
  { commandName: 'leniewerToggleStrip', label: 'Series, narrow or wide', keys: 's' },
  { commandName: 'leniewerToggleCard', label: 'Findings, key images and report', keys: 'p' },
  { commandName: 'leniewerToggleFocus', label: 'Focus view', keys: 'f' },
  { commandName: 'leniewerScrollTogether', label: 'Scroll panes together', keys: 'j' },
  { commandName: 'leniewerMatchSlices', label: 'Match slices', keys: 'm' },
  { commandName: 'leniewerScrollAlone', label: 'This pane scrolls alone', keys: 'shift+j' },
  { commandName: 'leniewerReviewReport', label: 'Review and finish report', keys: '' },
];

/**
 * A key the reader has given to a command of the engine stays with that
 * command. What is kept for our own (`own` names them as they are kept) is not
 * counted: it says where the reader has them, not that their usual key is taken.
 */
export function withoutTakenKeys<T extends { keys: string }>(ours: T[], preferred: Record<string, string | string[]>, own: string[] = []): T[] {
  const taken = new Set(Object.entries(preferred).filter(([name]) => !own.includes(name)).map(([, k]) => k).map(k => String(Array.isArray(k) ? k.join('+') : k).toLowerCase()));
  return ours.map(k => (taken.has(k.keys) ? { ...k, keys: '' } : k));
}

/** `nameOf`: under what name the engine keeps the reader's key for a command. */
export function leniewerHotkeys(nameOf: (def: { commandName: string }) => string) {
  let preferred = {};
  try {
    preferred = JSON.parse(localStorage.getItem('user-preferred-keys') ?? '{}') ?? {};
  } catch {
    // None kept on this workstation.
  }
  return withoutTakenKeys(KEYS, preferred, KEYS.map(nameOf)).map(k => ({ ...k, isEditable: true }));
}

const keysOf = (def: any) => String(Array.isArray(def.keys) ? def.keys.join('+') : (def.keys ?? '')).toLowerCase();

/** For each shortcut that shares its keys with others: the names of those others. */
export function sharedKeys(defs: Record<string, any>): Record<string, string[]> {
  const all = Object.entries(defs).filter(([, d]) => keysOf(d));
  return Object.fromEntries(
    all.flatMap(([id, d]) => {
      const others = all.filter(([other, o]) => other !== id && keysOf(o) === keysOf(d)).map(([, o]) => String(o.label));
      return others.length ? [[id, others]] : [];
    })
  );
}
