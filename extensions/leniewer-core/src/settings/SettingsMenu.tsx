import React from 'react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Icons,
  useModal,
} from '@ohif/ui-next';
import { SettingsWindow, SettingsTab } from './SettingsWindow';

/** Opens the Leniewer Settings window on a given tab. */
export function useOpenSettings() {
  const { show } = useModal();
  return (initialTab: SettingsTab = 'general') =>
    show({
      title: initialTab === 'about' ? 'About Leniewer' : 'Settings',
      content: ({ hide }) => <SettingsWindow hide={hide} initialTab={initialTab} />,
      containerClassName: 'max-w-[820px] p-6',
    });
}

/** Header gear: Settings, Keyboard shortcuts, About. */
export function SettingsMenu() {
  const open = useOpenSettings();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Settings"
          data-cy="leniewer-settings-menu"
          className="text-foreground/90 hover:bg-accent flex h-9 w-9 items-center justify-center rounded"
        >
          <Icons.Settings />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem data-cy="open-settings" onSelect={() => open('general')}>
          Settings…
        </DropdownMenuItem>
        <DropdownMenuItem data-cy="open-shortcuts" onSelect={() => open('shortcuts')}>
          Keyboard shortcuts
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem data-cy="open-about" onSelect={() => open('about')}>
          About Leniewer
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
