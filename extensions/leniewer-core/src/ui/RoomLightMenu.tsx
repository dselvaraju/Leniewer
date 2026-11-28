import React from 'react';
import { Button, Menu, MenuCheckItem, MenuContent, MenuLabel, MenuTrigger, Tip } from './components';
import { THEME_LABELS, THEME_NAMES, ThemeName } from './tokens';
import { getLeniewerTheme, setLeniewerTheme, subscribeLeniewerTheme } from './theme';

export function useLeniewerTheme(): ThemeName {
  const [theme, setTheme] = React.useState<ThemeName>(getLeniewerTheme());
  React.useEffect(() => {
    const off = subscribeLeniewerTheme(setTheme);
    return () => {
      off();
    };
  }, []);
  return theme;
}

/** Picks the interface brightness for the room: reading room, clinic or daylight. */
export function RoomLightMenu() {
  const theme = useLeniewerTheme();
  return (
    <Menu>
      <Tip content={`Room light: ${THEME_LABELS[theme].label}`}>
        <MenuTrigger asChild>
          <Button size="icon" icon={theme === 'daylight' ? 'sun' : theme === 'clinic' ? 'lamp' : 'moon'} aria-label="Room light" data-cy="lw-room-light" />
        </MenuTrigger>
      </Tip>
      <MenuContent align="end">
        <MenuLabel>Room light</MenuLabel>
        {THEME_NAMES.map(name => (
          <MenuCheckItem
            key={name}
            checked={theme === name}
            onSelect={() => setLeniewerTheme(name)}
            hint={THEME_LABELS[name].hint}
            data-cy={`lw-theme-${name}`}
          >
            {THEME_LABELS[name].label}
          </MenuCheckItem>
        ))}
      </MenuContent>
    </Menu>
  );
}
