#!/usr/bin/env node
/**
 * The page the engine builds carries its own name and icons until the viewer's
 * code has started, and link previews never get further. This puts Leniewer's
 * in the built files, so nothing under ohif/ changes.
 *
 *   node scripts/brand-dist.mjs [built folder]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.resolve(process.argv[2] ?? path.join(root, 'ohif/platform/app/dist'));

// One icon, kept where the running viewer has it.
const shell = fs.readFileSync(path.join(root, 'extensions/leniewer-core/src/branding/appShell.ts'), 'utf8');
const icon = shell.match(/ICON_SVG = `([^`]+)`/)?.[1];
if (!icon) throw new Error('No icon found in branding/appShell.ts');
fs.writeFileSync(path.join(dist, 'leniewer-icon.svg'), icon);

const indexFile = path.join(dist, 'index.html');
let html = fs.readFileSync(indexFile, 'utf8');
const base = html.match(/href="([^"]*)manifest\.json"/)?.[1] ?? html.match(/href="([^"]*)leniewer-icon\.svg"/)?.[1] ?? '/';
html = html
  .replace(/<link\b[^>]*\brel="(?:[^"]*\bicon\b[^"]*|apple-touch-[^"]*|yandex-[^"]*)"[^>]*>/g, '')
  .replace(/<meta\b[^>]*\bname="(?:msapplication-[^"]*|description)"[^>]*>/g, '')
  .replace(/(<meta\b[^>]*\bname="(?:application-name|apple-mobile-web-app-title)"[^>]*\bcontent=")[^"]*/g, '$1Leniewer')
  .replace(
    /<title>[^<]*<\/title>/,
    `<title>Leniewer</title><meta name="description" content="Leniewer medical image viewer. Not cleared for diagnostic use."><link rel="icon" type="image/svg+xml" href="${base}leniewer-icon.svg">`
  );
for (const part of ['<title>Leniewer</title>', 'content="Leniewer medical image viewer.', `href="${base}leniewer-icon.svg"`]) {
  if (!html.includes(part)) throw new Error(`Not in index.html: ${part}`);
}
if (/\b(favicon|apple-touch|mstile)/.test(html)) throw new Error("The engine's icons are still in index.html");
if (/\bOHIF Viewer\b|@ohif\/app"/.test(html)) throw new Error('The engine is still named in index.html');
fs.writeFileSync(indexFile, html);

fs.writeFileSync(
  path.join(dist, 'manifest.json'),
  JSON.stringify({
    name: 'Leniewer',
    short_name: 'Leniewer',
    description: 'Leniewer medical image viewer',
    display: 'standalone',
    start_url: base,
    background_color: '#000000',
    theme_color: '#131718',
    icons: [{ src: `${base}leniewer-icon.svg`, sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
  }, null, 2) + '\n'
);
console.log(`Leniewer's name and icon are in ${path.relative(root, dist)}`);
