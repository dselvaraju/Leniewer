import { presetKeyOf } from './labels';

export type Preset = { id: string; name: string; detail: string; key: string; apply: () => void };

/** PET windows from 0 up. Width and level are those DICOM gives for "from 0 to top". */
export const PET_PRESETS = [3, 4, 5, 7, 10, 15].map(top => ({
  id: `pt-suv-${top}`,
  description: `SUV 0 to ${top}`,
  window: String(top + 1),
  level: String((top + 1) / 2),
}));

/** Window presets for the picture in the active pane, each with the key that applies it, if there is one. */
export function windowPresets({ servicesManager, commandsManager, hotkeysManager }: any): { modality: string; list: Preset[] } {
  const { customizationService, viewportGridService, displaySetService } = servicesManager.services;
  const all = customizationService.getCustomization('cornerstone.windowLevelPresets') ?? {};
  const viewportId = viewportGridService.getActiveViewportId();
  const uid = viewportId && viewportGridService.getDisplaySetsUIDsForViewport(viewportId)?.[0];
  const modality = (uid && displaySetService.getDisplaySetByUID(uid)?.Modality) || 'CT';
  return {
    modality,
    list: (all[modality] ?? []).map((p: any, i: number) => ({
      id: `preset-${p.id}`,
      name: p.description,
      detail: `W ${p.window} L ${p.level}`,
      key: presetKeyOf(hotkeysManager, i),
      apply: () => commandsManager.run('setWindowLevelPreset', { presetName: modality, presetIndex: i }),
    })),
  };
}

export const LAYOUTS: { rows: number; cols: number; name: string }[] = [
  { rows: 1, cols: 1, name: 'Single' },
  { rows: 1, cols: 2, name: 'Side by side' },
  { rows: 2, cols: 1, name: 'Stacked' },
  { rows: 2, cols: 2, name: 'Four up' },
];
