import React, { useSyncExternalStore } from 'react';
import { Button, Dialog, Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger, Tip } from '../ui';
import { SettingsWindow, SettingsTab } from './SettingsWindow';

/** Which Settings tab is open, if any. Anything can open it: menu, palette, shortcut. */
let openTab: SettingsTab | null = null;
const listeners = new Set<() => void>();
const settingsStore = {
  subscribe: (l: () => void) => {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  },
  get: () => openTab,
  set: (t: SettingsTab | null) => {
    openTab = t;
    listeners.forEach(l => l());
  },
};

export function openSettings(tab: SettingsTab = 'general') {
  settingsStore.set(tab);
}

/** Opens the Leniewer Settings window on a given tab. */
export function useOpenSettings() {
  return openSettings;
}

/** The Settings window itself; mounted once, by the menu. */
function SettingsHost() {
  const tab = useSyncExternalStore(settingsStore.subscribe, settingsStore.get);
  return (
    <Dialog
      open={tab !== null}
      onOpenChange={o => !o && settingsStore.set(null)}
      title={tab === 'about' ? 'About Leniewer' : 'Settings'}
      width={820}
      data-cy="lw-settings-dialog"
    >
      {tab !== null && <SettingsWindow key={tab} hide={() => settingsStore.set(null)} initialTab={tab} />}
    </Dialog>
  );
}

/** Settings, Keyboard shortcuts and About. */
export function SettingsMenu({ side, ...rest }: { side?: 'top' | 'bottom' } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <>
      <Menu>
        <Tip content="Settings, shortcuts, about" side={side}>
          <MenuTrigger asChild>
            <Button size="icon" icon="options" aria-label="Settings, shortcuts, about" data-cy="leniewer-settings-menu" {...rest} />
          </MenuTrigger>
        </Tip>
        <MenuContent align="end" side={side}>
          <MenuItem icon="settings" data-cy="open-settings" onSelect={() => openSettings('general')}>
            Settings…
          </MenuItem>
          <MenuItem icon="keyboard" data-cy="open-shortcuts" onSelect={() => openSettings('shortcuts')}>
            Keyboard shortcuts
          </MenuItem>
          <MenuSeparator />
          <MenuItem icon="info" data-cy="open-about" onSelect={() => openSettings('about')}>
            About Leniewer
          </MenuItem>
        </MenuContent>
      </Menu>
      <SettingsHost />
    </>
  );
}
