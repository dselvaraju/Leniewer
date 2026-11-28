import React from 'react';
import * as RadixTooltip from '@radix-ui/react-tooltip';
import * as RadixMenu from '@radix-ui/react-dropdown-menu';
import { Icon } from './icons';

/**
 * Leniewer's own interface components (Darkroom). Headless Radix primitives
 * for behaviour and accessibility, our own styles (lw-* classes in
 * componentCss.ts) for every pixel. Leniewer code uses these, never the
 * engine's component library.
 */

type ButtonVariant = 'ghost' | 'secondary' | 'primary';

export const Button = React.forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: ButtonVariant;
    size?: 'md' | 'lg' | 'icon';
    icon?: string;
    shortcut?: string;
  }
>(function Button({ variant = 'ghost', size = 'md', icon, shortcut, className, children, type = 'button', ...rest }, ref) {
  const cls = [
    'lw-btn',
    variant !== 'ghost' ? `lw-btn--${variant}` : '',
    size === 'lg' ? 'lw-btn--lg' : '',
    size === 'icon' ? 'lw-btn--icon' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');
  return (
    <button ref={ref} type={type} className={cls} {...rest}>
      {icon && <Icon name={icon} size={size === 'lg' ? 18 : 16} />}
      {children}
      {shortcut && <Kbd>{shortcut}</Kbd>}
    </button>
  );
});

export function Kbd({ children }: { children: React.ReactNode }) {
  return <kbd className="lw-kbd">{children}</kbd>;
}

/** Hover help with the action's name and key. */
export function Tip({
  content,
  side = 'bottom',
  children,
}: {
  content: React.ReactNode;
  side?: 'top' | 'bottom' | 'left' | 'right';
  children: React.ReactElement;
}) {
  return (
    <RadixTooltip.Provider delayDuration={400} skipDelayDuration={200}>
      <RadixTooltip.Root>
        <RadixTooltip.Trigger asChild>{children}</RadixTooltip.Trigger>
        <RadixTooltip.Portal>
          <RadixTooltip.Content side={side} sideOffset={6} className="lw-tooltip" data-cy="lw-tooltip">
            {content}
          </RadixTooltip.Content>
        </RadixTooltip.Portal>
      </RadixTooltip.Root>
    </RadixTooltip.Provider>
  );
}

export const Menu = RadixMenu.Root;
export const MenuTrigger = RadixMenu.Trigger;

export function MenuContent({
  children,
  align = 'start',
  ...rest
}: React.ComponentProps<typeof RadixMenu.Content>) {
  return (
    <RadixMenu.Portal>
      <RadixMenu.Content align={align} sideOffset={6} className="lw-menu" {...rest}>
        {children}
      </RadixMenu.Content>
    </RadixMenu.Portal>
  );
}

export function MenuItem({
  icon,
  hint,
  children,
  ...rest
}: React.ComponentProps<typeof RadixMenu.Item> & { icon?: string; hint?: React.ReactNode }) {
  return (
    <RadixMenu.Item className="lw-menu-item" {...rest}>
      {icon && <Icon name={icon} size={16} />}
      <span>{children}</span>
      {hint && <span className="lw-menu-hint">{hint}</span>}
    </RadixMenu.Item>
  );
}

export function MenuCheckItem({
  checked,
  hint,
  children,
  ...rest
}: React.ComponentProps<typeof RadixMenu.CheckboxItem> & { hint?: React.ReactNode }) {
  return (
    <RadixMenu.CheckboxItem className="lw-menu-item" checked={checked} {...rest}>
      <Icon name={checked ? 'check' : 'unknown'} size={16} style={checked ? undefined : { visibility: 'hidden' }} />
      <span>{children}</span>
      {hint && <span className="lw-menu-hint">{hint}</span>}
    </RadixMenu.CheckboxItem>
  );
}

export function MenuLabel({ children }: { children: React.ReactNode }) {
  return <RadixMenu.Label className="lw-menu-label">{children}</RadixMenu.Label>;
}

export function MenuSeparator() {
  return <RadixMenu.Separator className="lw-menu-sep" />;
}
