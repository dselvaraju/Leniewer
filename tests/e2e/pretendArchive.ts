import type { Page, Route } from '@playwright/test';
import { createRequire } from 'module';

const dcmjs = createRequire(new URL('../../ohif/package.json', `file://${__filename}`).pathname)('dcmjs');

const name = (v: any) => ({ Alphabetic: String(v?.Alphabetic ?? (Array.isArray(v) ? v[0]?.Alphabetic : v) ?? '') });
/** What dcmjs read, as DICOM JSON. */
const toJson = (tags: any): any =>
  Object.fromEntries(
    Object.entries<any>(tags).map(([tag, { vr, Value }]) => [
      tag,
      { vr, ...(Value?.length ? { Value: Value.map((v: any) => (vr === 'SQ' ? toJson(v) : vr === 'PN' ? name(v) : v)) } : {}) },
    ])
  );

function objectIn(body: Buffer) {
  const file = body.subarray(body.indexOf('DICM') - 128, body.lastIndexOf('\r\n--'));
  return toJson(dcmjs.data.DicomMessage.readFile(file.buffer.slice(file.byteOffset, file.byteOffset + file.length)).dict);
}

const uidIn = (url: string, level: 'studies' | 'series') => new RegExp(`${level}/([\\d.]+)`).exec(url)?.[1];
const first = (row: any, tag: string) => row[tag]?.Value?.[0];

/**
 * An archive that keeps what is stored for this test only and gives it back
 * with the study. Reports and key images that are really stored are not listed.
 */
export class PretendArchive {
  stored: any[] = [];
  /** Hands out series one by one. Set before the page is opened. */
  lazy = false;
  /** Series that are not listed any more. */
  gone = new Set<string>();
  /** Answers for the series of a stored object, in place of itself. */
  answer?: (route: Route, object: any) => Promise<unknown>;

  private of(url: string) {
    return this.stored.filter(s => first(s, '0020000D') === uidIn(url, 'studies'));
  }
  private listed = (row: any) => !['SR', 'KO'].includes(first(row, '00080060')) && !this.gone.has(first(row, '0020000E'));

  async on(page: Page) {
    if (this.lazy) {
      await page.route('**/app-config.js*', async r => {
        const response = await r.fetch();
        await r.fulfill({ response, body: `${await response.text()}\nwindow.config.dataSources[0].configuration.enableStudyLazyLoad = true;` });
      });
    }
    const withStored = async (r: Route) => {
      const response = await r.fetch();
      const rows: any[] = await response.json();
      await r.fulfill({ response, json: [...rows.filter(this.listed), ...this.of(r.request().url())] });
    };
    await page.route(u => /\/studies\/[\d.]+\/(metadata|series)$/.test(u.pathname), withStored);
    await page.route(u => /\/series\/[\d.]+\/metadata$/.test(u.pathname), async r => {
      const object = this.stored.find(s => first(s, '0020000E') === uidIn(r.request().url(), 'series'));
      if (!object) return r.fallback();
      await (this.answer?.(r, object) ?? r.fulfill({ json: [object] }));
    });
    await page.route(u => /\/studies(\/[\d.]+)?$/.test(u.pathname), async r => {
      if (r.request().method() !== 'POST') return r.fallback();
      this.stored.push(objectIn(r.request().postDataBuffer()!));
      await r.fulfill({ json: {} });
    });
    await page.addInitScript(() => ((window as any).__LENIEWER_NO_PRINT_DIALOG__ = true));
  }
}
