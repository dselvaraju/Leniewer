import React from 'react';
import { Button, Tip } from './components';
import { THEME_LABELS, ThemeName } from './tokens';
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

/** Tide or Studio: one press changes the look, and the workstation remembers it. */
export function LookSwitch({ side, ...rest }: { side?: 'top' | 'bottom' } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const theme = useLeniewerTheme();
  const other: ThemeName = theme === 'tide' ? 'studio' : 'tide';
  return (
    <Tip content={`Look: ${THEME_LABELS[theme].label}. Change to ${THEME_LABELS[other].label}`} side={side}>
      <Button
        size="icon"
        icon="look"
        {...rest}
        aria-label={`Change to ${THEME_LABELS[other].label}, ${THEME_LABELS[other].hint.toLowerCase()}`}
        data-cy="lw-room-light"
        onClick={() => setLeniewerTheme(other)}
      />
    </Tip>
  );
}
