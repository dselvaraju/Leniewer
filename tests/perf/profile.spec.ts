import { readFileSync } from 'node:fs';
import { chromium, test } from '@playwright/test';

/**
 * PERF_PROFILE=1: logs what the page and the graphics process spend their time
 * on up to the first image. CI runs it when the speed test fails there, since a
 * hosted runner can't be looked into. Asserts nothing.
 */
const { LENIEWER_CURRENT_STUDY: current, LENIEWER_PRIOR_STUDY: prior, PERF_PROFILE, PERF_BASELINE_URL } = process.env;
test.skip(!PERF_PROFILE || !current || !prior, 'Set PERF_PROFILE=1');

for (const url of [undefined, PERF_BASELINE_URL].filter((u, i) => i === 0 || u))
  test(`profile of ${url ? 'main' : 'this build'}`, async ({ launchOptions, baseURL }, info) => {
    const browser = await chromium.launch(launchOptions);
    const page = await browser.newPage({ baseURL: url ?? baseURL, viewport: { width: 1920, height: 1080 } });
    const path = info.outputPath('trace.json');
    await browser.startTracing(page, { path, categories: ['devtools.timeline', 'blink.user_timing', 'v8.execute', 'disabled-by-default-v8.cpu_profiler', 'gpu', 'viz', 'cc'] });
    await page.goto(`/reading?StudyInstanceUIDs=${current},${prior}`);
    await page.waitForFunction(() => (window as any).__LENIEWER_PERF__?.firstImageMs ?? null, null, { timeout: 60_000 });
    await browser.stopTracing();
    await browser.close();

    const events: any[] = JSON.parse(readFileSync(path, 'utf8')).traceEvents;
    const open = events.find(e => e.name === 'leniewer:study-open');
    const at = (ts: number) => Math.round((ts - open.ts) / 1000);
    const main = events.filter(e => e.pid === open.pid && e.tid === open.tid && e.ts > open.ts - 50_000);
    const slow = main.filter(e => e.ph === 'X' && e.dur > 12_000).sort((a, b) => a.ts - b.ts);
    console.log(slow.map(e => `${at(e.ts)}+${Math.round(e.dur / 1000)} ${e.name} ${JSON.stringify(e.args?.data ?? e.args?.beginData ?? {}).slice(0, 160)}`).join('\n'));
    const last = events.find(e => e.name === 'leniewer:first-image')?.ts ?? Infinity;
    const others = events.filter(e => e.ph === 'X' && e.dur > 12_000 && !(e.pid === open.pid && e.tid === open.tid) && e.ts > open.ts - 100_000 && e.ts < last).sort((a, b) => a.ts - b.ts);
    const threads = new Map(events.filter(e => e.name === 'thread_name').map(e => [`${e.pid}.${e.tid}`, e.args.name]));
    console.log(`Other threads until the first image at ${at(last)}:\n${others.slice(0, 60).map(e => `${at(e.ts)}+${Math.round(e.dur / 1000)} ${threads.get(`${e.pid}.${e.tid}`)} ${e.name}`).join('\n')}`);

    // Own time by function, from the samples.
    const nodes = new Map<number, any>();
    const own = new Map<string, number>();
    let clock = 0;
    for (const e of events.filter(x => x.pid === open.pid && /^Profile/.test(x.name)).sort((a, b) => a.ts - b.ts)) {
      if (e.name === 'Profile') { clock = e.args.data.startTime; continue; }
      const { cpuProfile, timeDeltas = [] } = e.args.data;
      cpuProfile?.nodes?.forEach((n: any) => nodes.set(n.id, n));
      (cpuProfile?.samples ?? []).forEach((id: number, i: number) => {
        clock += timeDeltas[i] ?? 0;
        if (clock < open.ts) return;
        const chain: string[] = [];
        for (let n = nodes.get(id); n && chain.length < 4; n = nodes.get(n.parent)) chain.push(`${n.callFrame.functionName || '?'}@${(n.callFrame.url ?? '').split('/').pop()?.slice(0, 12)}:${n.callFrame.columnNumber ?? ''}`);
        const key = chain.join(' < ');
        own.set(key, (own.get(key) ?? 0) + (timeDeltas[i] ?? 0));
      });
    }
    console.log([...own].sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, v]) => `${Math.round(v / 1000)} ms ${k}`).join('\n'));
  });
