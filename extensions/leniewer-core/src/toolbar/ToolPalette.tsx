import React from 'react';
import { useSystem, useToolbar } from '@ohif/core';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Icons,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@ohif/ui-next';
import { LENIEWER_GROUPS } from './toolbarButtons';

const SIMPLE_TYPES = new Set(['ohif.toolButton']);

/** Short, radiology-standard names for the ribbon (OHIF's are long or generic). */
const SHORT_LABELS: Record<string, string> = {
  WindowLevel: 'W/L',
  StackScroll: 'Scroll',
  'rotate-right': 'Rotate',
  flipHorizontal: 'Flip',
  invert: 'Invert',
  EllipticalROI: 'Ellipse',
  RectangleROI: 'Rectangle',
  CircleROI: 'Circle',
  PlanarFreehandROI: 'Freehand',
  Bidirectional: 'Long/short',
  CobbAngle: 'Cobb',
  ArrowAnnotate: 'Arrow',
  CalibrationLine: 'Calibrate',
  TagBrowser: 'DICOM tags',
  ImageSliceSync: 'Sync',
  ReferenceLines: 'Ref lines',
  ImageOverlayViewer: 'Overlays',
  Crosshairs: 'Crosshair',
  TrackballRotate: 'Rotate 3D',
};

/** Keyboard shortcuts shown in tooltips (OHIF default hotkeys). */
const SHORTCUTS: Record<string, string> = {
  Zoom: 'Z',
  'rotate-right': 'R',
  flipHorizontal: 'H',
  invert: 'I',
  Cine: 'C',
  Reset: 'Space',
};

function LabelledButton({ id, icon, label, tooltip, isActive, disabled, disabledText, className, onPress }) {
  // OHIF toggles report state through a class: '!text-primary' when on.
  const toggled = typeof className === 'string' && className.includes('!text-primary');
  const shortcut = SHORTCUTS[id];
  const base = disabled && disabledText ? disabledText : tooltip || label;
  const tip = shortcut ? `${base}  (${shortcut})` : base;
  const shown = SHORT_LABELS[id] ?? label;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          data-cy={id}
          data-tool={id}
          data-active={!!isActive}
          aria-pressed={!!isActive || toggled}
          aria-label={shown}
          disabled={disabled}
          onClick={onPress}
          className={[
            'flex h-[46px] min-w-[44px] flex-col items-center justify-center gap-0.5 rounded px-1 transition-colors',
            disabled
              ? 'cursor-not-allowed opacity-35'
              : isActive
                ? 'bg-primary text-primary-foreground'
                : toggled
                  ? 'bg-primary/15 text-primary'
                  : 'text-foreground/80 hover:bg-accent hover:text-foreground',
          ].join(' ')}
        >
          <Icons.ByName name={icon} className="h-5 w-5" />
          <span className="max-w-[60px] truncate text-[10px] leading-none">{shown}</span>
        </button>
      </TooltipTrigger>
      <TooltipContent side="bottom">{tip}</TooltipContent>
    </Tooltip>
  );
}

/**
 * How many trailing tools each group folds into its "More" menu at a given
 * viewport width. Wide screens show everything; 1600 px and laptops keep the
 * most-used tools visible and fold the rest, so no group is ever cut off.
 */
export function foldCounts(width: number): Record<string, number> {
  if (width >= 1800) return {};
  if (width >= 1500) return { 'leniewer.measure': 4 };
  return { 'leniewer.measure': 6, 'leniewer.image': 2, 'leniewer.annotate': 2 };
}

function useWindowWidth() {
  const [w, setW] = React.useState(() => window.innerWidth);
  React.useEffect(() => {
    const on = () => setW(window.innerWidth);
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return w;
}

function MoreMenu({ groupId, items, onPick }) {
  const active = items.find(it => it.componentProps.isActive);
  const shown = active ? (SHORT_LABELS[active.id] ?? active.componentProps.label) : 'More';
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          data-cy={`${groupId}.more`}
          data-active={!!active}
          aria-label={`More ${groupId.replace('leniewer.', '')} tools`}
          className={[
            'flex h-[46px] min-w-[44px] flex-col items-center justify-center gap-0.5 rounded px-1 transition-colors',
            active ? 'bg-primary text-primary-foreground' : 'text-foreground/80 hover:bg-accent hover:text-foreground',
          ].join(' ')}
        >
          <Icons.ByName name={active?.componentProps.icon ?? 'tool-more-menu'} className="h-5 w-5" />
          <span className="max-w-[60px] truncate text-[10px] leading-none">{shown} ▾</span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        {items.map(it => (
          <DropdownMenuItem
            key={it.id}
            data-cy={`more-${it.id}`}
            disabled={it.componentProps.disabled}
            onSelect={() => onPick(it)}
          >
            <Icons.ByName name={it.componentProps.icon} className="mr-2 h-4 w-4" />
            <span>{SHORT_LABELS[it.id] ?? it.componentProps.label}</span>
            {SHORTCUTS[it.id] && (
              <span className="text-muted-foreground ml-auto pl-4 text-[11px]">{SHORTCUTS[it.id]}</span>
            )}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function Group({ id, label, fold = 0 }) {
  const { servicesManager } = useSystem();
  const { toolbarService } = servicesManager.services;
  const { toolbarButtons, onInteraction, isItemOpen, openItem, closeItem, isItemLocked, toggleLock } =
    useToolbar({ buttonSection: id });

  if (!toolbarButtons.length) return null;

  const defs = toolbarButtons.filter(Boolean);
  // Only plain tool buttons can fold; menus and pickers always stay visible.
  const folded =
    fold > 0
      ? defs.slice(-fold).filter(d => SIMPLE_TYPES.has(toolbarService.getButton(d.id)?.uiType))
      : [];
  const visible = defs.filter(d => !folded.includes(d));

  return (
    <div className="border-border flex shrink-0 flex-col border-r px-1 last:border-r-0" data-cy={`group-${id}`}>
      <div className="flex items-center gap-0.5">
        {visible.map(def => {
          const { id: itemId, Component, componentProps } = def;
          const uiType = toolbarService.getButton(itemId)?.uiType;
          if (SIMPLE_TYPES.has(uiType)) {
            return (
              <LabelledButton
                key={itemId}
                {...componentProps}
                id={itemId}
                onPress={() => onInteraction({ itemId, commands: componentProps.commands })}
              />
            );
          }
          // Menus and pickers keep their own component (layout grid, presets).
          return (
            <div key={itemId} className="flex h-[46px] items-center">
              <Component
                id={itemId}
                {...componentProps}
                isOpen={isItemOpen(itemId)}
                isLocked={isItemLocked(itemId)}
                onOpen={() => openItem(itemId)}
                onClose={() => closeItem(itemId)}
                onToggleLock={() => toggleLock(itemId)}
                onInteraction={args => onInteraction({ ...args, itemId })}
              />
            </div>
          );
        })}
        {folded.length > 0 && (
          <MoreMenu
            groupId={id}
            items={folded}
            onPick={it => onInteraction({ itemId: it.id, commands: it.componentProps.commands })}
          />
        )}
      </div>
      <div className="text-muted-foreground pt-0.5 text-center text-[9px] uppercase tracking-[0.12em]">{label}</div>
    </div>
  );
}

/**
 * Labelled, grouped tool ribbon. Every tool is one click away with a visible
 * name, instead of hidden behind "more tools" menus.
 */
export function ToolPalette() {
  const folds = foldCounts(useWindowWidth());
  return (
    <div className="flex min-w-0 items-stretch overflow-x-auto" data-cy="leniewer-tool-palette">
      {LENIEWER_GROUPS.map(g => (
        <Group key={g.id} id={g.id} label={g.label} fold={folds[g.id] ?? 0} />
      ))}
    </div>
  );
}
