#!/usr/bin/env node
/**
 * The picture that chat apps show for a shared link to the hosted demo: the
 * built viewer itself, open on a public de-identified sample. It is made when
 * the site is built and never committed, like the sample it shows.
 *
 *   node scripts/link-preview.mjs demo-dist /Leniewer/
 *
 * Needs Chrome: CHROME_PATH, or the one installed on the machine.
 */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const [out, base = '/'] = process.argv.slice(2);
const dist = path.resolve(out);
const root = fileURLToPath(new URL('..', import.meta.url));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };

const server = http.createServer((req, res) => {
  const asked = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  let file = path.join(dist, asked.startsWith(base) ? asked.slice(base.length) : asked);
  if (!file.startsWith(dist)) return res.writeHead(403).end();
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  if (!fs.existsSync(file)) file = path.join(dist, 'index.html');
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] ?? 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise(done => server.listen(0, '127.0.0.1', done));

const launch = { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] };
const browser = await chromium.launch(process.env.CHROME_PATH ? { ...launch, executablePath: process.env.CHROME_PATH } : { ...launch, channel: 'chrome' });
try {
  const studies = JSON.parse(fs.readFileSync(path.join(dist, 'demo-studies.json'), 'utf8'));
  const study = studies.samples['chest-ct'] ?? studies.current;
  const page = await browser.newPage({ viewport: { width: 1280, height: 860 }, deviceScaleFactor: 1.5 });
  await page.goto(`http://127.0.0.1:${server.address().port}${base}reading?StudyInstanceUIDs=${study}`);
  const shown = () => page.waitForFunction(() => window.cornerstone?.getEnabledElements().some(e => e.viewport.getCornerstoneImage?.()), null, { timeout: 120_000 });
  await shown();
  // The heart, two thirds of the way down the chest. Asked until it stays there: the viewer may still be arranging the study.
  const there = () => page.evaluate(() => {
    const { viewport } = window.cornerstone.getEnabledElements()[0];
    const slice = Math.round(viewport.getImageIds().length * 0.69);
    if (viewport.getCurrentImageIdIndex() === slice && viewport.getCornerstoneImage()?.imageId === viewport.getImageIds()[slice]) return true;
    viewport.setImageIdIndex(slice);
    return false;
  });
  let steady = 0;
  for (let n = 0; n < 60 && steady < 4; n++) {
    await page.waitForTimeout(700);
    steady = (await there()) ? steady + 1 : 0;
  }
  if (steady < 4) throw new Error('The sample did not stay on its slice');
  const text = await page.locator('body').innerText();
  if (!/not cleared for diagnostic use/i.test(text) || /ohif/i.test(text)) throw new Error('The screen is not fit to be shown as a preview');
  const screen = (await page.screenshot()).toString('base64');
  const font = await page.evaluate(() => getComputedStyle(document.querySelector('.lw-dock-name')).fontFamily.replace(/"/g, "'"));

  const icon = fs.readFileSync(path.join(root, 'extensions/leniewer-core/src/branding/appShell.ts'), 'utf8').match(/ICON_SVG = `([^`]+)`/)[1];
  const card = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await card.setContent(`<body style="margin:0;width:1200px;height:630px;background:#0c1011;overflow:hidden;position:relative;font-family:${font},sans-serif">
    <div style="position:absolute;left:64px;top:142px;width:420px;color:#eef1f1">
      ${icon.replace('<svg ', '<svg width="92" height="92" ')}
      <div style="font-size:66px;font-weight:700;letter-spacing:-1.5px;margin-top:18px">Leniewer</div>
      <div style="font-size:27px;line-height:37px;color:#b9c2c2;margin-top:10px">Medical images,<br>read in your browser</div>
      <div style="font-size:19px;line-height:27px;color:#f0b35a;margin-top:30px">Early preview.<br>Not cleared for diagnostic use.</div>
    </div>
    <div style="position:absolute;left:500px;top:52px;width:840px;border-radius:16px;overflow:hidden;box-shadow:0 0 0 1px #2a3335,0 24px 80px #000"><img src="data:image/png;base64,${screen}" style="display:block;width:100%"></div>
  </body>`);
  await card.locator('img').evaluate(img => img.decode());
  // Chat apps leave out a picture that is too large.
  const picture = await card.screenshot({ path: path.join(dist, 'link-preview.jpg'), type: 'jpeg', quality: 86 });
  if (picture.length > 300_000) throw new Error(`The preview is ${picture.length} bytes; WhatsApp shows up to 300,000`);
  console.log(`Link preview made (${picture.length} bytes)`);
} finally {
  await browser.close();
  server.closeAllConnections();
  server.close();
}
