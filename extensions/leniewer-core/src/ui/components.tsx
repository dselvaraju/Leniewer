import React from 'react';
import * as RadixTooltip from '@radix-ui/react-tooltip';
import * as RadixMenu from '@radix-ui/react-dropdown-menu';
import * as RadixDialog from '@radix-ui/react-dialog';
import { Icon } from './icons';

/**
 * Leniewer's own interface components. Headless Radix primitives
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
      <RadixTooltip.Root open={content ? undefined : false}>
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
  side,
  ...rest
}: React.ComponentProps<typeof RadixMenu.Content>) {
  return (
    <RadixMenu.Portal>
      <RadixMenu.Content align={align} side={side} sideOffset={6} className="lw-menu" {...rest}>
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

/**
 * Modal dialog: title, optional description, body, and a close button. Esc and
 * a click outside close it; focus stays inside while it is open.
 */
export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  width = 640,
  className,
  children,
  ...rest
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: React.ReactNode;
  description?: React.ReactNode;
  width?: number;
  className?: string;
  children: React.ReactNode;
  'data-cy'?: string;
} & Pick<React.ComponentProps<typeof RadixDialog.Content>, 'onOpenAutoFocus' | 'onCloseAutoFocus' | 'onPointerDownOutside' | 'onKeyDown' | 'onKeyPress'>) {
  return (
    <RadixDialog.Root open={open} onOpenChange={onOpenChange}>
      <RadixDialog.Portal>
        {/* A press beside the dialog leaves the keyboard in it. */}
        <RadixDialog.Overlay className="lw-dialog-overlay" onMouseDown={e => e.preventDefault()} />
        <RadixDialog.Content
          className={['lw-dialog', className].filter(Boolean).join(' ')}
          style={{ width: `min(${width}px, calc(100vw - var(--lw-column, 0px) - 32px))` }}
          {...rest}
        >
          <div className="lw-dialog-head">
            <RadixDialog.Title className="lw-dialog-title" tabIndex={-1}>{title}</RadixDialog.Title>
            <RadixDialog.Close asChild>
              <Button size="icon" icon="close" aria-label="Close" data-cy="lw-dialog-close" />
            </RadixDialog.Close>
          </div>
          {description ? (
            <RadixDialog.Description className="lw-dialog-desc">{description}</RadixDialog.Description>
          ) : (
            <RadixDialog.Description className="lw-sr-only">{title}</RadixDialog.Description>
          )}
          {children}
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}

/** On/off switch. */
export function Switch({
  checked,
  onCheckedChange,
  className,
  ...rest
}: Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'onChange'> & {
  checked: boolean;
  onCheckedChange: (v: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      className={['lw-switch', className].filter(Boolean).join(' ')}
      onClick={() => onCheckedChange(!checked)}
      {...rest}
    >
      <span />
    </button>
  );
}

/** Drop-down choice. A native select, so keyboards and screen readers get the platform behaviour. */
export function Select({
  value,
  onValueChange,
  options,
  className,
  ...rest
}: Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'onChange'> & {
  value: string;
  onValueChange: (v: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <span className={['lw-select', className].filter(Boolean).join(' ')}>
      <select value={value} onChange={e => onValueChange(e.target.value)} {...rest}>
        {options.map(o => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <Icon name="chevron-down" size={14} />
    </span>
  );
}
