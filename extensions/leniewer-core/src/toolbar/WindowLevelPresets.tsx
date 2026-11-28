import React from 'react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
  Icons,
} from '@ohif/ui-next';
import { useSystem } from '@ohif/core';

/** Labelled W/L preset menu for the active viewport's modality. */
export default function WindowLevelPresets({ label = 'Presets', icon = 'tool-window-level' }) {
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
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="text-foreground/80 hover:bg-accent hover:text-foreground flex h-[46px] min-w-[44px] flex-col items-center justify-center gap-0.5 rounded px-1"
          data-cy="leniewer.wlPresets"
        >
          <Icons.ByName name={icon} className="h-5 w-5" />
          <span className="text-[10px] leading-none">{label} ▾</span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        <DropdownMenuLabel>{modality ?? 'CT'} presets</DropdownMenuLabel>
        {list.map((p, i) => (
          <DropdownMenuItem
            key={p.id}
            onSelect={() => commandsManager.run('setWindowLevelPreset', { presetName: modality ?? 'CT', presetIndex: i })}
          >
            <span className="w-28">{p.description}</span>
            <span className="text-muted-foreground ml-auto text-[11px]">
              W {p.window} / L {p.level}
              {i < 9 ? `   ${i + 1}` : ''}
            </span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
