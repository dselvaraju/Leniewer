import React, { useEffect, useMemo, useState } from 'react';
import { useSystem, hotkeys as hotkeysModule } from '@ohif/core';
import {
  Button,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Switch,
} from '@ohif/ui-next';
import { ShortcutField } from './ShortcutField';
import i18n from '@ohif/i18n';
import pkg from '../../package.json';
import { LeniewerLogo } from '../branding/LeniewerLogo';
import { prefs, LeniewerPrefs, DateRangePref } from './prefs';

export type SettingsTab = 'general' | 'viewing' | 'shortcuts' | 'about';

const TABS: { id: SettingsTab; label: string }[] = [
  { id: 'general', label: 'General' },
  { id: 'viewing', label: 'Viewing' },
  { id: 'shortcuts', label: 'Keyboard shortcuts' },
  { id: 'about', label: 'About Leniewer' },
];

/** Inherited segmentation shortcuts that Leniewer does not expose yet. */
const HIDDEN_COMMANDS = new Set([
  'nextStage',
  'previousStage',
  'acceptPreview',
  'interpolateScrollForMarkerLabelmap',
  'increaseBrushSize',
  'decreaseBrushSize',
  'addNewSegment',
]);
const HIDDEN_LABELS = new Set(['Brush', 'Eraser']);

const RANGES: { id: DateRangePref | 'site'; label: string }[] = [
  { id: 'site', label: 'Site default' },
  { id: 'today', label: 'Today' },
  { id: '3d', label: 'Last 3 days' },
  { id: '7d', label: 'Last 7 days' },
  { id: '30d', label: 'Last 30 days' },
  { id: 'all', label: 'All dates' },
];

function Row({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="border-border flex items-center justify-between gap-6 border-b py-3 last:border-b-0">
      <div>
        <div className="text-foreground text-[13px]">{label}</div>
        {hint && <div className="text-muted-foreground mt-0.5 text-[12px]">{hint}</div>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-5">
      <h3 className="text-muted-foreground mb-1 text-[10px] uppercase tracking-[0.14em]">{title}</h3>
      {children}
    </section>
  );
}

/**
 * Leniewer Settings: one window for workstation preferences, shortcuts and
 * product information. Replaces the inherited preferences and about dialogs.
 */
export function SettingsWindow({ hide, initialTab = 'general' }: { hide: () => void; initialTab?: SettingsTab }) {
  const { hotkeysManager, extensionManager } = useSystem();
  const [tab, setTab] = useState<SettingsTab>(initialTab);
  const [draft, setDraft] = useState<LeniewerPrefs>(prefs.get());
  const [language, setLanguage] = useState(i18n.currentLanguage().value);
  const [hotkeys, setHotkeys] = useState<Record<string, { keys: string; label: string }>>({
    ...(hotkeysManager.hotkeyDefinitions ?? {}),
  });
  const appConfig = (window as any).config ?? {};
  const regulatory = appConfig.leniewer?.regulatoryLabel ?? 'Not cleared for diagnostic use';
  const dataSource = extensionManager.getActiveDataSource?.()?.[0]?.getConfig?.();

  const sortedHotkeys = useMemo(
    () =>
      Object.entries(hotkeys)
        .filter(([, d]: [string, any]) => !HIDDEN_COMMANDS.has(d.commandName) && !HIDDEN_LABELS.has(d.label))
        .sort(([, a], [, b]) => String(a.label).localeCompare(String(b.label))),
    [hotkeys]
  );

  // However the window closes (Save, Cancel, Escape, ×), never leave key recording on.
  useEffect(
    () => () => {
      hotkeysModule.stopRecord?.();
      hotkeysModule.unpause?.();
    },
    []
  );

  const save = () => {
    prefs.replace(draft);
    hotkeysManager.setHotkeys(hotkeys);
    hotkeysModule.stopRecord?.();
    hotkeysModule.unpause?.();
    if (language !== i18n.currentLanguage().value) {
      i18n.changeLanguage(language);
      window.location.reload();
      return;
    }
    hide();
  };
  const cancel = () => {
    hotkeysModule.stopRecord?.();
    hotkeysModule.unpause?.();
    hide();
  };
  // Reset only the draft; nothing changes until Save.
  const reset = () => {
    setDraft(prefs.defaults());
    const defaults = {};
    (hotkeysManager.hotkeyDefaults ?? []).forEach(def => {
      defaults[hotkeysManager.generateHash(def)] = def;
    });
    if (Object.keys(defaults).length) setHotkeys(defaults);
  };

  return (
    <div className="flex h-[560px] w-[760px] max-w-full flex-col" data-cy="leniewer-settings">
      <div className="flex min-h-0 flex-1">
        <nav className="border-border flex w-48 shrink-0 flex-col gap-0.5 border-r pr-3" aria-label="Settings sections">
          {TABS.map(t => (
            <button
              key={t.id}
              type="button"
              data-cy={`settings-tab-${t.id}`}
              aria-current={tab === t.id}
              autoFocus={tab === t.id}
              onClick={() => setTab(t.id)}
              className={[
                'rounded border-0 px-3 py-2 text-left text-[13px] outline-none ring-0 focus:outline-none focus-visible:bg-accent',
                tab === t.id ? 'bg-primary/15 text-primary' : 'text-foreground hover:bg-accent',
              ].join(' ')}
            >
              {t.label}
            </button>
          ))}
        </nav>

        <div className="min-h-0 flex-1 overflow-y-auto pl-6 pr-2">
          {tab === 'general' && (
            <>
              <Section title="Worklist">
                <Row label="Date range when the worklist opens" hint="Per workstation. Site default comes from the server configuration.">
                  <Select
                    value={draft.worklistRange ?? 'site'}
                    onValueChange={v => setDraft(d => ({ ...d, worklistRange: v === 'site' ? undefined : (v as DateRangePref) }))}
                  >
                    <SelectTrigger className="w-44" aria-label="Worklist date range" data-cy="settings-worklist-range">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {RANGES.map(r => (
                        <SelectItem key={r.id} value={r.id}>
                          {r.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Row>
              </Section>
              <Section title="Language">
                <Row label="Interface language" hint="Changing the language reloads the viewer.">
                  <Select value={language} onValueChange={setLanguage}>
                    <SelectTrigger className="w-44" aria-label="Language">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {i18n.availableLanguages.map(l => (
                        <SelectItem key={l.value} value={l.value}>
                          {l.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Row>
              </Section>
            </>
          )}

          {tab === 'viewing' && (
            <Section title="Image display">
              <Row label="Corner text on images" hint="Patient identity, series, slice thickness, W/L and zoom in the image corners.">
                <Switch
                  data-cy="settings-corner-text"
                  checked={draft.cornerText}
                  onCheckedChange={v => setDraft(d => ({ ...d, cornerText: !!v }))}
                />
              </Row>
              <Row label="Tool names in the ribbon" hint="Turn off for an icon-only ribbon on small screens.">
                <Switch
                  data-cy="settings-ribbon-labels"
                  checked={draft.ribbonLabels}
                  onCheckedChange={v => setDraft(d => ({ ...d, ribbonLabels: !!v }))}
                />
              </Row>
            </Section>
          )}

          {tab === 'shortcuts' && (
            <Section title="Keyboard shortcuts">
              <p className="text-muted-foreground mb-3 text-[12px]">
                Click a shortcut and press the new key combination.
              </p>
              <div className="grid grid-cols-2 gap-x-8" data-cy="settings-shortcuts">
                {sortedHotkeys.map(([id, def]) => (
                  <ShortcutField
                    key={id}
                    label={def.label}
                    value={def.keys}
                    hotkeys={hotkeysModule}
                    onChange={keys => setHotkeys(h => ({ ...h, [id]: { ...h[id], keys } }))}
                  />
                ))}
              </div>
            </Section>
          )}

          {tab === 'about' && (
            <div data-cy="settings-about">
              <div className="mb-5 flex items-center gap-4">
                <LeniewerLogo />
                <span className="text-muted-foreground text-[13px]">Version {pkg.version}</span>
              </div>
              <div className="border-primary/40 bg-primary/10 text-foreground mb-5 rounded border px-3 py-2 text-[13px]">
                {regulatory}. Leniewer has not received FDA clearance or CE marking.
              </div>
              <Section title="This workstation">
                <Row label="Image archive">
                  <span className="text-muted-foreground text-[13px]">{dataSource?.friendlyName ?? 'Not connected'}</span>
                </Row>
                <Row label="Browser">
                  <span className="text-muted-foreground block max-w-[300px] truncate text-[12px]" title={navigator.userAgent}>
                    {navigator.userAgent}
                  </span>
                </Row>
              </Section>
              <Section title="Open-source components">
                <p className="text-muted-foreground text-[12px] leading-relaxed">
                  Leniewer uses open-source imaging components. Their licence texts are in{' '}
                  <a
                    className="text-primary underline-offset-2 hover:underline"
                    href={`${(window as any).PUBLIC_URL ?? '/'}THIRD_PARTY_NOTICES.txt`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    THIRD_PARTY_NOTICES
                  </a>
                  .
                </p>
              </Section>
            </div>
          )}
        </div>
      </div>

      <div className="border-border mt-4 flex items-center justify-between border-t pt-4">
        <Button variant="ghost" onClick={reset} data-cy="settings-reset">
          Reset to defaults
        </Button>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={cancel}>
            Cancel
          </Button>
          <Button onClick={save} data-cy="settings-save">
            Save
          </Button>
        </div>
      </div>
    </div>
  );
}
