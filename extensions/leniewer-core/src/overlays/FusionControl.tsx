import React, { useEffect, useState } from 'react';
import { useSystem } from '@ohif/core';
import { Enums as csEnums, eventTarget } from '@cornerstonejs/core';
import { Menu, MenuContent, MenuLabel, MenuCheckItem, MenuSeparator, MenuTrigger, Tip } from '../ui';

/**
 * Fusion control (Darkroom): on a fused view (for example PET over CT) a corner
 * chip shows the overlay's modality and blend, "PT 50%". It opens a small
 * menu with an opacity slider and the overlay colour map. Replaces the
 * engine's colour-bar and opacity corner menus.
 *
 * Registered as the toolbar component `leniewer.fusionControl`.
 */

const COLORMAPS = [
  { name: 'hsv', label: 'Rainbow' },
  { name: 'hot_iron', label: 'Hot iron' },
  { name: 'Black-Body Radiation', label: 'Black body' },
  { name: 'Grayscale', label: 'Grayscale' },
];

type Layer = { volumeId: string; modality: string; base: string };

function findLayer(servicesManager, viewportId: string): Layer | null {
  const { viewportGridService, displaySetService, cornerstoneViewportService } = servicesManager.services;
  const uids: string[] = viewportGridService.getDisplaySetsUIDsForViewport(viewportId) ?? [];
  if (uids.length < 2) return null;
  const sets = uids.map(u => displaySetService.getDisplaySetByUID(u));
  const fg = sets.slice(1).find(d => d && !d.isOverlayDisplaySet && !['SEG', 'RTSTRUCT', 'SR'].includes(d.Modality));
  if (!fg) return null;
  const vp = cornerstoneViewportService.getCornerstoneViewport(viewportId);
  const actor = vp?.getActors?.().find(a => String(a.referencedId ?? a.uid).includes(fg.displaySetInstanceUID));
  if (!actor) return null;
  return { volumeId: actor.referencedId ?? actor.uid, modality: fg.Modality, base: sets[0]?.Modality ?? '' };
}

function readProps(vp, volumeId: string): { opacity: number; colormap: string | undefined } {
  try {
    const props = vp.getProperties(volumeId) ?? {};
    const op = props.colormap?.opacity;
    const opacity = typeof op === 'number' ? op : Array.isArray(op) ? (op[op.length - 1]?.opacity ?? 1) : 1;
    return { opacity, colormap: props.colormap?.name };
  } catch {
    return { opacity: 1, colormap: undefined };
  }
}

export default function FusionControl({ viewportId }: { viewportId: string }) {
  const { servicesManager } = useSystem();
  const [layer, setLayer] = useState<Layer | null>(null);
  const [opacity, setOpacity] = useState(1);
  const [colormap, setColormap] = useState<string | undefined>();

  useEffect(() => {
    const { cornerstoneViewportService, viewportGridService, displaySetService } = servicesManager.services;
    const sync = () => {
      const l = findLayer(servicesManager, viewportId);
      setLayer(l);
      const vp = cornerstoneViewportService.getCornerstoneViewport(viewportId);
      if (l && vp) {
        const p = readProps(vp, l.volumeId);
        setOpacity(p.opacity);
        setColormap(p.colormap);
      }
    };
    const subs = [
      viewportGridService.subscribe(viewportGridService.EVENTS.GRID_STATE_CHANGED, sync),
      displaySetService.subscribe(displaySetService.EVENTS.DISPLAY_SETS_CHANGED, sync),
      cornerstoneViewportService.subscribe?.(cornerstoneViewportService.EVENTS?.VIEWPORT_DATA_CHANGED, sync),
    ].filter(Boolean);
    eventTarget.addEventListener(csEnums.Events.VOLUME_LOADED, sync);
    sync();
    const t = window.setTimeout(sync, 1500);
    return () => {
      subs.forEach(s => s?.unsubscribe?.());
      eventTarget.removeEventListener(csEnums.Events.VOLUME_LOADED, sync);
      window.clearTimeout(t);
    };
  }, [servicesManager, viewportId]);

  if (!layer) return null;

  const apply = (next: { opacity?: number; colormap?: string }) => {
    const vp = servicesManager.services.cornerstoneViewportService.getCornerstoneViewport(viewportId);
    if (!vp) return;
    const name = next.colormap ?? colormap ?? 'hsv';
    const op = next.opacity ?? opacity;
    vp.setProperties({ colormap: { name, opacity: op } }, layer.volumeId);
    vp.render();
    setOpacity(op);
    setColormap(name);
  };

  const pct = Math.round(opacity * 100);
  return (
    <Menu>
      <Tip content={`${layer.modality} over ${layer.base}: blend and colour`}>
        <MenuTrigger asChild>
          <button type="button" className="lw-dsb lw-dsb-btn lw-fusion-chip" data-cy={`lw-fusion-${viewportId}`} aria-label="Fusion blend and colour">
            <span className="lw-dsb-tag">{layer.modality}</span>
            <span className="lw-mono">{pct}%</span>
          </button>
        </MenuTrigger>
      </Tip>
      <MenuContent align="end" data-cy="lw-fusion-menu">
        <MenuLabel>Blend</MenuLabel>
        <div className="lw-fusion-slider" onKeyDown={e => e.stopPropagation()}>
          <span>{layer.base}</span>
          <input
            type="range"
            min={0}
            max={100}
            step={1}
            value={pct}
            onChange={e => apply({ opacity: Number(e.target.value) / 100 })}
            aria-label={`${layer.modality} opacity`}
            data-cy="lw-fusion-opacity"
          />
          <span>{layer.modality}</span>
        </div>
        <MenuSeparator />
        <MenuLabel>Colour map</MenuLabel>
        {COLORMAPS.map(c => (
          <MenuCheckItem key={c.name} checked={colormap === c.name} onSelect={() => apply({ colormap: c.name })}>
            {c.label}
          </MenuCheckItem>
        ))}
      </MenuContent>
    </Menu>
  );
}
