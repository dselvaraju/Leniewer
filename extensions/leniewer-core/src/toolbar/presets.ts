import { presetKeyOf } from './labels';

export type Preset = { id: string; name: string; detail: string; key: string; apply: () => void };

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
