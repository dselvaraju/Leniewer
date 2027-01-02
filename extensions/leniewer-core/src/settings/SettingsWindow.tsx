import React, { useEffect, useMemo, useState } from 'react';
import { useSystem, hotkeys as hotkeysModule } from '@ohif/core';
import { Button, Select, Switch, THEME_LABELS, THEME_NAMES, ThemeName, getLeniewerTheme, setLeniewerTheme, themeFrom } from '../ui';
import { ShortcutField } from './ShortcutField';
import i18n from '@ohif/i18n';
import pkg from '../../package.json';
import { LeniewerLogo } from '../branding/LeniewerLogo';
import { prefs, LeniewerPrefs, DateRangePref } from './prefs';
import { sharedKeys } from '../toolbar/keys';
import { CHOICES, choose, PLACE_NAMES, ringChoices } from '../contextMenu/ringChoices';
import { noteCornerKey } from '../toolbar/labels';
import { getPerfSnapshot } from '../perf/perfTelemetry';

export type SettingsTab = 'general' | 'viewing' | 'shortcuts' | 'about';

const TABS: { id: SettingsTab; label: string }[] = [
  { id: 'general', label: 'General' },
  { id: 'viewing', label: 'Viewing' },
  { id: 'shortcuts', label: 'Keyboard shortcuts' },
  { id: 'about', label: 'About Leniewer' },
];

/** Inherited segmentation shortcuts that Leniewer does not expose yet. */
const NOT_OFFERED = new Set([
  'acceptPreview',
  'interpolateScrollForMarkerLabelmap',
  'increaseBrushSize',
  'decreaseBrushSize',
  'addNewSegment',
]);
const HIDDEN_LABELS = new Set(['Brush', 'Eraser']);
const offered = (d: any) => !NOT_OFFERED.has(d.commandName) && !HIDDEN_LABELS.has(d.label);
/** Offered with other tools, but not in this list; still named when another shortcut takes its key. */
const NOT_LISTED: Record<string, string> = { nextStage: 'Next arrangement', previousStage: 'Previous arrangement' };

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
    <div className="lw-set-row">
      <div>
        <div className="lw-set-label">{label}</div>
        {hint && <div className="lw-set-hint">{hint}</div>}
      </div>
      <div className="lw-set-control">{children}</div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="lw-set-section">
      <h3 className="lw-set-title">{title}</h3>
      {children}
    </section>
  );
}

/** How the study that is open came in. */
function LoadTimes() {
  const [perf, setPerf] = useState(getPerfSnapshot());
  useEffect(() => {
    const id = window.setInterval(() => setPerf(getPerfSnapshot()), 500);
    return () => window.clearInterval(id);
  }, []);
  if (perf.modeEnteredAt === null) return null;
  return (
    <Row label="Study that is open">
      <span className="lw-set-hint" data-cy="settings-load-times">
        {perf.imagesLoaded} images loaded{perf.firstImageMs !== null && `. First image after ${perf.firstImageMs} ms`}
      </span>
    </Row>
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
  const [room, setRoom] = useState<ThemeName>(getLeniewerTheme());
  const [hotkeys, setHotkeys] = useState<Record<string, { keys: string; label: string }>>({
    ...(hotkeysManager.hotkeyDefinitions ?? {}),
  });
  const appConfig = (window as any).config ?? {};
  const regulatory = appConfig.leniewer?.regulatoryLabel ?? 'Not cleared for diagnostic use';
  const dataSource = extensionManager.getActiveDataSource?.()?.[0]?.getConfig?.();

  const sortedHotkeys = useMemo(
    () =>
      Object.entries(hotkeys)
        .filter(([, d]: [string, any]) => offered(d) && !NOT_LISTED[d.commandName])
        .sort(([, a], [, b]) => String(a.label).localeCompare(String(b.label))),
    [hotkeys]
  );

  const shared = useMemo(
    () => sharedKeys(Object.fromEntries(Object.entries(hotkeys).filter(([, d]) => offered(d)).map(([id, d]: [string, any]) => [id, { ...d, label: NOT_LISTED[d.commandName] ?? d.label }]))),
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
    if (room !== getLeniewerTheme()) setLeniewerTheme(room);
    hotkeysManager.setHotkeys(hotkeys);
    // The engine lets go of a changed key without asking who else has it, so all are taken up again.
    Object.values(hotkeysManager.hotkeyDefinitions).forEach((d: any) => hotkeysManager._bindHotkeys(d.commandName, d.commandOptions, d.context, d.keys));
    noteCornerKey(hotkeysManager);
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
    setRoom(themeFrom((window as any).config?.leniewer?.theme) ?? 'tide');
    const defaults = {};
    (hotkeysManager.hotkeyDefaults ?? []).forEach(def => {
      defaults[hotkeysManager.generateHash(def)] = def;
    });
    if (Object.keys(defaults).length) setHotkeys(defaults);
  };

  return (
    <div className="lw-settings" data-cy="leniewer-settings">
      <div className="lw-settings-main">
        <nav className="lw-settings-nav" aria-label="Settings sections">
          {TABS.map(t => (
            <button
              key={t.id}
              type="button"
              data-cy={`settings-tab-${t.id}`}
              aria-current={tab === t.id}
              autoFocus={tab === t.id}
              onClick={() => setTab(t.id)}
              className="lw-settings-tab"
            >
              {t.label}
            </button>
          ))}
        </nav>

        <div className="lw-settings-body">
          {tab === 'general' && (
            <>
              <Section title="Look">
                <Row label="Interface look" hint="Tide is dark, for reading. Studio is light, for bright offices. Images always stay on black.">
                  <Select
                    value={room}
                    onValueChange={v => setRoom(v as ThemeName)}
                    options={THEME_NAMES.map(n => ({ value: n, label: THEME_LABELS[n].label }))}
                    aria-label="Look"
                    data-cy="settings-room-light"
                  />
                </Row>
              </Section>
              <Section title="Worklist">
                <Row label="Date range when the worklist opens" hint="Per workstation. Site default comes from the server configuration.">
                  <Select
                    value={draft.worklistRange ?? 'site'}
                    onValueChange={v => setDraft(d => ({ ...d, worklistRange: v === 'site' ? undefined : (v as DateRangePref) }))}
                    options={RANGES.map(r => ({ value: r.id, label: r.label }))}
                    aria-label="Worklist date range"
                    data-cy="settings-worklist-range"
                  />
                </Row>
              </Section>
              <Section title="Language">
                <Row label="Interface language" hint="Changing the language reloads the viewer.">
                  <Select
                    value={language}
                    onValueChange={setLanguage}
                    options={i18n.availableLanguages.map(l => ({ value: l.value, label: l.label }))}
                    aria-label="Language"
                  />
                </Row>
              </Section>
            </>
          )}

          {tab === 'viewing' && (
            <>
            <Section title="Image display">
              <Row label="Corner text on images" hint="Patient identity, series, slice thickness, W/L and zoom in the image corners.">
                <Switch
                  data-cy="settings-corner-text"
                  checked={draft.cornerText}
                  onCheckedChange={v => setDraft(d => ({ ...d, cornerText: !!v }))}
                  aria-label="Corner text on images"
                />
              </Row>
              <Row label="Tool names under the icons" hint="Turn off for smaller buttons. The names then show when you point at them.">
                <Switch
                  data-cy="settings-ribbon-labels"
                  checked={draft.ribbonLabels}
                  onCheckedChange={v => setDraft(d => ({ ...d, ribbonLabels: !!v }))}
                  aria-label="Tool names under the icons"
                />
              </Row>
            </Section>
            <Section title="Tool ring">
              <p className="lw-set-hint">Right-click an image to open it.</p>
              <div className="lw-set-ring">
                {ringChoices(draft.ring).map((id, i, six) => (
                  <label key={PLACE_NAMES[i]}>
                    <span className="lw-set-label">{PLACE_NAMES[i]}</span>
                    <Select value={id} onValueChange={v => setDraft(d => ({ ...d, ring: choose(six, i, v) }))} options={CHOICES} data-cy={`settings-ring-${i}`} />
                  </label>
                ))}
              </div>
            </Section>
            </>
          )}

          {tab === 'shortcuts' && (
            <Section title="Keyboard shortcuts">
              <p className="lw-set-hint lw-set-lead">
                Click a shortcut and press the new key combination.
              </p>
              <div className="lw-shortcuts" data-cy="settings-shortcuts">
                {sortedHotkeys.map(([id, def]) => (
                  <ShortcutField
                    key={id}
                    label={def.label}
                    value={def.keys}
                    hotkeys={hotkeysModule}
                    sharedWith={shared[id]}
                    onChange={keys => setHotkeys(h => ({ ...h, [id]: { ...h[id], keys } }))}
                  />
                ))}
              </div>
            </Section>
          )}

          {tab === 'about' && (
            <div data-cy="settings-about">
              <div className="lw-about-id">
                <LeniewerLogo />
                <span className="lw-mono lw-set-hint">Version {pkg.version}</span>
              </div>
              <div className="lw-about-reg" data-cy="settings-regulatory">
                {regulatory}. Leniewer has not received FDA clearance or CE marking.
              </div>
              <Section title="This workstation">
                <Row label="Image archive">
                  <span className="lw-set-hint">{dataSource?.friendlyName ?? extensionManager.activeDataSourceName ?? 'Not connected'}</span>
                </Row>
                <LoadTimes />
                <Row label="Browser">
                  <span className="lw-set-hint lw-truncate" style={{ display: 'block', maxWidth: 300 }} title={navigator.userAgent}>
                    {navigator.userAgent}
                  </span>
                </Row>
              </Section>
              <Section title="Open-source components">
                <p className="lw-set-hint">
                  Leniewer uses open-source imaging components. Their licence texts are in{' '}
                  <a
                    className="lw-link"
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

      <div className="lw-dialog-foot">
        <Button onClick={reset} data-cy="settings-reset">
          Reset to defaults
        </Button>
        <div className="lw-row-gap">
          <Button variant="secondary" onClick={cancel}>
            Cancel
          </Button>
          <Button variant="primary" onClick={save} data-cy="settings-save">
            Save
          </Button>
        </div>
      </div>
    </div>
  );
}
