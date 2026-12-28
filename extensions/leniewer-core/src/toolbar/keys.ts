/** Leniewer's own keys, all of which the reader can change in Settings. */
const KEYS = [
  { commandName: 'leniewerToggleKeyImage', label: 'Key image', keys: 'k' },
  { commandName: 'leniewerToggleCornerText', label: 'Corner text', keys: 't' },
  { commandName: 'leniewerToggleStrip', label: 'Series, narrow or wide', keys: 's' },
  { commandName: 'leniewerToggleCard', label: 'Findings, key images and report', keys: 'p' },
  { commandName: 'leniewerToggleFocus', label: 'Focus view', keys: 'f' },
];

/** A key the reader has given to another command stays with that command. */
export function withoutTakenKeys<T extends { keys: string }>(ours: T[], preferred: Record<string, string | string[]>): T[] {
  const taken = new Set(Object.values(preferred).map(k => String(Array.isArray(k) ? k.join('+') : k).toLowerCase()));
  return ours.map(k => (taken.has(k.keys) ? { ...k, keys: '' } : k));
}

export function leniewerHotkeys() {
  let preferred = {};
  try {
    preferred = JSON.parse(localStorage.getItem('user-preferred-keys') ?? '{}') ?? {};
  } catch {
    // None kept on this workstation.
  }
  return withoutTakenKeys(KEYS, preferred).map(k => ({ ...k, isEditable: true }));
}
