import React from 'react';
import { useSystem, useToolbar } from '@ohif/core';
import { Icon, Menu, MenuContent, MenuItem, MenuTrigger, Tip } from '../ui';
import { LENIEWER_GROUPS } from './toolbarButtons';
import { SHORT_LABELS, SHORTCUTS } from './labels';
import { NOT_FOR_THIS_ITEM, toolApplies, useNonImageActive } from '../nonImage/active';
import { LayoutPicker } from './LayoutPicker';

const SIMPLE_TYPES = new Set(['ohif.toolButton']);

function LabelledButton({ id, icon, label, tooltip, isActive, disabled, disabledText, className, onPress }) {
  // OHIF toggles report state through a class: '!text-primary' when on.
  const toggled = typeof className === 'string' && className.includes('!text-primary');
  const shortcut = SHORTCUTS[id];
  const base = disabled && disabledText ? disabledText : tooltip || label;
  const shown = SHORT_LABELS[id] ?? label;
  return (
    <Tip
      content={
        <span className="flex items-center">
          {base}
          {shortcut && <kbd className="lw-kbd">{shortcut}</kbd>}
        </span>
      }
    >
      <button
        type="button"
        data-cy={id}
        data-tool={id}
        data-active={!!isActive}
        data-toggled={toggled}
        aria-pressed={!!isActive || toggled}
        aria-label={shown}
        disabled={disabled}
        onClick={onPress}
        className="lw-tool"
      >
        <Icon name={icon} />
        <span className="lw-tool-label">{shown}</span>
      </button>
    </Tip>
  );
}

/**
 * How many trailing tools each group folds into its "More" menu at a given
 * viewport width. Wide screens show everything; 1600 px and laptops keep the
 * most-used tools visible and fold the rest, so no group is ever cut off.
 */
export function foldCounts(width: number): Record<string, number> {
  // Measured with every group present (key image included): the full ribbon
  // needs about 1790 px, the middle band about 1560 px, the laptop band 1300 px.
  if (width >= 1840) return {};
  if (width >= 1600) return { 'leniewer.measure': 4, 'leniewer.annotate': 2 };
  return { 'leniewer.navigate': 2, 'leniewer.measure': 6, 'leniewer.image': 3, 'leniewer.annotate': 2 };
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
    <Menu>
      <MenuTrigger asChild>
        <button
          type="button"
          data-cy={`${groupId}.more`}
          data-active={!!active}
          aria-label={`More ${groupId.replace('leniewer.', '')} tools`}
          className="lw-tool"
        >
          <Icon name={active?.componentProps.icon ?? 'more'} />
          <span className="lw-tool-label">{shown}</span>
        </button>
      </MenuTrigger>
      <MenuContent>
        {items.map(it => (
          <MenuItem
            key={it.id}
            data-cy={`more-${it.id}`}
            disabled={it.componentProps.disabled}
            onSelect={() => onPick(it)}
            icon={it.componentProps.icon}
            hint={SHORTCUTS[it.id]}
          >
            {SHORT_LABELS[it.id] ?? it.componentProps.label}
          </MenuItem>
        ))}
      </MenuContent>
    </Menu>
  );
}

function Group({ id, label, fold = 0 }) {
  const { servicesManager } = useSystem();
  const { toolbarService } = servicesManager.services;
  const { toolbarButtons, onInteraction, isItemOpen, openItem, closeItem, isItemLocked, toggleLock } =
    useToolbar({ buttonSection: id });
  const nonImage = useNonImageActive(servicesManager);

  if (!toolbarButtons.length) return null;

  // On an ECG, PDF, video or message only a few buttons do anything.
  const defs = toolbarButtons
    .filter(Boolean)
    .map(d =>
      toolApplies(d.id, nonImage)
        ? d
        : {
            ...d,
            componentProps: { ...d.componentProps, disabled: true, disabledText: NOT_FOR_THIS_ITEM, isActive: false, className: '' },
          }
    );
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
          if (itemId === 'Layout') return <LayoutPicker key={itemId} />;
          // Other menus and pickers keep their own component (W/L presets).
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
      <div className="lw-group-label">{label}</div>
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
