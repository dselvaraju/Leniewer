#!/usr/bin/env node
/**
 * Product rule guard: Leniewer must never look like OHIF.
 *
 * Fails when Leniewer code (extensions/, modes/) imports the engine's UI
 * component libraries (@ohif/ui-next, @ohif/ui) for anything visible: icons,
 * buttons, menus, dialogs, loading indicators. Leniewer components live in
 * extensions/leniewer-core/src/ui (the Darkroom UI kit).
 *
 * There are no exceptions: since Darkroom phase 2 the reading layout, series
 * tray, inspector, layout picker, dialogs and menus are all Leniewer's own.
 * ALLOWED stays as the one place to record a reviewed, temporary exception.
 *
 *   node scripts/check-no-ohif-ui.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// Engine component libraries, plus extension-default's own panel and layout
// components (the study browser, side panels, the stock viewer layout).
const BANNED_PACKAGES = [
  '@ohif/ui-next',
  '@ohif/ui',
  '@ohif/extension-default/src/Components',
  '@ohif/extension-default/src/ViewerLayout',
];

// file (relative to repo root) -> { names: [...], why: '...' } it may import from @ohif/ui-next
const ALLOWED = {};

// Strings and colours that identify OHIF on screen.
const BANNED_TEXT = [
  { re: /\bOHIF\b(?! ?(?:v3|engine|submodule))/, what: 'the word OHIF in user-facing text' },
  { re: /#5acce6|hsl\(\s*19[01] (?:74|80)%/i, what: "OHIF's cyan accent" },
  { re: /LoadingOHIFMark|Icons\.ByName|<Icons\./, what: "OHIF's icons" },
];

function* walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name === 'node_modules' || e.name === 'dist' || e.name.startsWith('.')) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* walk(p);
    else if (/\.(tsx?|jsx?|css)$/.test(e.name)) yield p;
  }
}

const problems = [];
const importRe = /import\s+(?:type\s+)?([\s\S]*?)\s+from\s+['"]([^'"]+)['"]/g;

for (const base of ['extensions', 'modes']) {
  for (const file of walk(path.join(root, base))) {
    const rel = path.relative(root, file).split(path.sep).join('/');
    const src = fs.readFileSync(file, 'utf8');

    for (const m of src.matchAll(importRe)) {
      const [, clause, from] = m;
      const pkg = BANNED_PACKAGES.find(p => from === p || from.startsWith(`${p}/`));
      if (!pkg) continue;
      const names = (clause.match(/\{([\s\S]*)\}/)?.[1] ?? clause)
        .split(',')
        .map(s => s.trim().split(/\s+as\s+/)[0])
        .filter(Boolean);
      const allowed = ALLOWED[rel]?.names ?? [];
      const bad = names.filter(n => !allowed.includes(n));
      if (bad.length || from !== '@ohif/ui-next') {
        problems.push(`${rel}: imports ${bad.join(', ') || clause.trim()} from ${from}. Use extensions/leniewer-core/src/ui instead.`);
      }
    }

    // Comments may name the engine; only code and strings count.
    const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
    for (const { re, what } of BANNED_TEXT) {
      const lines = code.split('\n');
      lines.forEach((line, i) => {
        if (re.test(line) && !/@ohif\/|ohif\./.test(line)) problems.push(`${rel}:${i + 1}: ${what}: ${line.trim().slice(0, 100)}`);
      });
    }
  }
}

if (problems.length) {
  console.error(`Leniewer must never look like OHIF. ${problems.length} problem(s):\n`);
  for (const p of problems) console.error(`  ${p}`);
  process.exit(1);
}
console.log('No OHIF UI in Leniewer code.');
