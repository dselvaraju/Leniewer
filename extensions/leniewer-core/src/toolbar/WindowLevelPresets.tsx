import React from 'react';
import { Icon, Menu, MenuContent, MenuItem, MenuLabel, MenuTrigger } from '../ui';
import { useSystem } from '@ohif/core';

/** Labelled W/L preset menu for the active viewport's modality. */
export default function WindowLevelPresets({ label = 'Presets', icon = 'tool-window-level', disabled = false }) {
  const { servicesManager, commandsManager } = useSystem();
  const { customizationService, viewportGridService, displaySetService } = servicesManager.services;
  const presets = customizationService.getCustomization('cornerstone.windowLevelPresets') ?? {};

  const modality = (() => {
    const id = viewportGridService.getActiveViewportId();
    const uid = viewportGridService.getDisplaySetsUIDsForViewport(id)?.[0];
    return uid ? displaySetService.getDisplaySetByUID(uid)?.Modality : undefined;
  })();
  const list = (modality && presets[modality]) || presets.CT || [];

  return (
    <Menu>
      <MenuTrigger asChild>
        <button type="button" className="lw-tool" disabled={disabled} data-cy="leniewer.wlPresets">
          <Icon name={icon === 'tool-window-level' ? 'presets' : icon} />
          <span className="lw-tool-label">{label}</span>
        </button>
      </MenuTrigger>
      <MenuContent>
        <MenuLabel>{modality ?? 'CT'} presets</MenuLabel>
        {list.map((p, i) => (
          <MenuItem
            key={p.id}
            onSelect={() => commandsManager.run('setWindowLevelPreset', { presetName: modality ?? 'CT', presetIndex: i })}
            hint={`W ${p.window} L ${p.level}${i < 9 ? `  ${i + 1}` : ''}`}
          >
            {p.description}
          </MenuItem>
        ))}
      </MenuContent>
    </Menu>
  );
}
