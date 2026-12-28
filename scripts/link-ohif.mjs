#!/usr/bin/env node
/**
 * Wires Leniewer's own packages into the pinned OHIF submodule.
 *
 *  - symlinks extensions/* and modes/* into ohif/extensions and ohif/modes so
 *    they join the OHIF pnpm workspace
 *  - registers them in ohif/platform/app/pluginConfig.json
 *  - copies config/*.js app configs into ohif/platform/app/public/config
 *
 * Idempotent: safe to run after every `git submodule update`.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ohif = path.join(root, 'ohif');

if (!fs.existsSync(path.join(ohif, 'package.json'))) {
  console.error('ohif/ is empty. Run: git submodule update --init --depth 1 ohif');
  process.exit(1);
}

const kinds = [
  { dir: 'extensions', key: 'extensions' },
  { dir: 'modes', key: 'modes' },
];

const pluginConfigPath = path.join(ohif, 'platform/app/pluginConfig.json');
const pluginConfig = JSON.parse(fs.readFileSync(pluginConfigPath, 'utf8'));

for (const { dir, key } of kinds) {
  const srcDir = path.join(root, dir);
  for (const name of fs.readdirSync(srcDir)) {
    const pkgPath = path.join(srcDir, name, 'package.json');
    if (!fs.existsSync(pkgPath)) continue;
    const { name: packageName } = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));

    const linkPath = path.join(ohif, dir, name);
    const target = path.relative(path.dirname(linkPath), path.join(srcDir, name));
    if (!fs.existsSync(linkPath)) {
      fs.symlinkSync(target, linkPath, 'dir');
      console.log(`linked ${dir}/${name} -> ${target}`);
    }

    const list = pluginConfig[key];
    if (!list.some(entry => entry.packageName === packageName)) {
      // Leniewer modes go first so they lead the study list's mode buttons.
      key === 'modes' ? list.unshift({ packageName }) : list.push({ packageName });
      console.log(`registered ${packageName} in pluginConfig.${key}`);
    }
  }
}

// Only Leniewer workflows are offered in the worklist. OHIF's own modes stay
// installed as packages (we build on them) but are not registered as routes.
// Set LENIEWER_KEEP_OHIF_MODES=1 to keep them, e.g. to compare behaviour.
if (!process.env.LENIEWER_KEEP_OHIF_MODES) {
  const before = pluginConfig.modes.length;
  pluginConfig.modes = pluginConfig.modes.filter(m => m.packageName.startsWith('@leniewer/'));
  if (before !== pluginConfig.modes.length) {
    console.log(`unregistered ${before - pluginConfig.modes.length} OHIF modes from the worklist`);
  }
}

// Fonts and character maps PDF reports may rely on without embedding them.
for (const folder of ['cmaps', 'standard_fonts']) {
  const to = `/pdfjs/${folder}/`;
  if (!pluginConfig.public.some(entry => entry.to === to)) {
    pluginConfig.public.push({ directory: `./node_modules/pdfjs-dist/${folder}`, to });
  }
}

fs.writeFileSync(pluginConfigPath, JSON.stringify(pluginConfig, null, 2) + '\n');

const configSrc = path.join(root, 'config');
const configDest = path.join(ohif, 'platform/app/public/config');
for (const file of fs.readdirSync(configSrc).filter(f => f.endsWith('.js'))) {
  fs.copyFileSync(path.join(configSrc, file), path.join(configDest, file));
  console.log(`copied config/${file}`);
}

// Licence notices ship with every build and are linked from Settings > About.
fs.copyFileSync(
  path.join(root, 'THIRD_PARTY_NOTICES'),
  path.join(ohif, 'platform/app/public/THIRD_PARTY_NOTICES.txt')
);
console.log('copied THIRD_PARTY_NOTICES');
