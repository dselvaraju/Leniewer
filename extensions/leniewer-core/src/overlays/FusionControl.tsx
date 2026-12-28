import React, { useEffect, useState } from 'react';
import { useSystem } from '@ohif/core';
import { Enums as csEnums, eventTarget } from '@cornerstonejs/core';
import { overlayColours, overlayWindow, setOverlayColours, setOverlayTop } from './petColours';
import { hasSuv, isUptake, uptakeText } from './windowText';
import { Menu, MenuContent, MenuLabel, MenuCheckItem, MenuSeparator, MenuTrigger, Tip } from '../ui';

/**
 * Fusion control: on a fused view (for example PET over CT) a corner
 * chip shows the overlay's modality and blend, "PT 50%". It opens a small
 * menu with an opacity slider and the overlay colour map. Replaces the
 * engine's colour-bar and opacity corner menus.
 * It stands in the corner text, under the relation tag (CornerText).
 */

const COLORMAPS = [
  { name: 'hot_iron', label: 'Blue to white' },
  { name: 'hsv', label: 'Rainbow' },
  { name: 'Black-Body Radiation', label: 'Black body' },
  { name: 'Grayscale', label: 'Grayscale' },
];

type Layer = { volumeId: string; modality: string; base: string; uptake: boolean; suv: boolean };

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
  return { volumeId: actor.referencedId ?? actor.uid, modality: fg.Modality, base: sets[0]?.Modality ?? '', uptake: isUptake(fg), suv: hasSuv(fg) };
}

export default function FusionControl({ viewportId }: { viewportId: string }) {
  const { servicesManager } = useSystem();
  const [layer, setLayer] = useState<Layer | null>(null);
  const [opacity, setOpacity] = useState(1);
  const [colormap, setColormap] = useState<string | undefined>();
  const [, redraw] = useState(0);

  useEffect(() => {
    const { cornerstoneViewportService, viewportGridService, displaySetService } = servicesManager.services;
    const sync = () => {
      const l = findLayer(servicesManager, viewportId);
      setLayer(l);
      const vp = cornerstoneViewportService.getCornerstoneViewport(viewportId);
      if (l && vp) {
        const colours = overlayColours(vp, l.volumeId);
        setOpacity(colours.opacity);
        setColormap(colours.name);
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

  const apply = (next: { opacity?: number; name?: string }) => {
    const vp = servicesManager.services.cornerstoneViewportService.getCornerstoneViewport(viewportId);
    if (!vp) return;
    setOverlayColours(vp, layer.volumeId, next);
    const colours = overlayColours(vp, layer.volumeId);
    setOpacity(colours.opacity);
    setColormap(colours.name);
  };

  const viewport = servicesManager.services.cornerstoneViewportService.getCornerstoneViewport(viewportId);
  const { now, opened } = layer.uptake && viewport ? overlayWindow(viewport, layer.volumeId) : { now: undefined, opened: undefined };
  const step = opened ? (opened.upper - opened.lower) / 10 : 0;
  const moveTop = (upper: number) => {
    setOverlayTop(viewport, layer.volumeId, upper);
    redraw(n => n + 1);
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
        {now && opened && step > 0 && (
          <>
            <MenuSeparator />
            <MenuLabel>{layer.modality} window</MenuLabel>
            <div className="lw-fusion-slider" onKeyDown={e => e.stopPropagation()}>
              <input
                type="range"
                min={opened.lower + step}
                max={opened.lower + 40 * step}
                step={step}
                value={now.upper}
                onChange={e => moveTop(Number(e.target.value))}
                aria-label={`Top of the ${layer.modality} window`}
                aria-valuetext={uptakeText(now, layer.suv)}
                data-cy="lw-fusion-top"
              />
              <span className="lw-mono">{uptakeText(now, layer.suv)}</span>
            </div>
          </>
        )}
        <MenuSeparator />
        <MenuLabel>Colour map</MenuLabel>
        {COLORMAPS.map(c => (
          <MenuCheckItem key={c.name} checked={colormap === c.name} onSelect={() => apply({ name: c.name })}>
            {c.label}
          </MenuCheckItem>
        ))}
      </MenuContent>
    </Menu>
  );
}
