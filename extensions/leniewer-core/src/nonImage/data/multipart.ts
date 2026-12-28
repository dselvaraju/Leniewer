import { OpenProblem } from './problem';

const incomplete = () => new OpenProblem('failed', 'Only part of the file arrived from the archive.');
const latin1 = (b: Uint8Array) => Array.from(b, c => String.fromCharCode(c)).join('');

function indexOf(bytes: Uint8Array, needle: string, from: number): number {
  const n = Uint8Array.from(needle, c => c.charCodeAt(0));
  for (let i = bytes.indexOf(n[0], from); i >= 0 && i + n.length <= bytes.length; i = bytes.indexOf(n[0], i + 1)) {
    let k = 1;
    while (k < n.length && bytes[i + k] === n[k]) k++;
    if (k === n.length) return i;
  }
  return -1;
}

/**
 * The first part of a multipart/related reply, without its headers and
 * delimiters. A reply that is not multipart is returned as it is. Throws when
 * the part is not whole: a cut-off reply must never pass for the file.
 */
export function unpackMultipart(bytes: Uint8Array, contentType: string | null): Uint8Array {
  if (!/^\s*multipart\//i.test(contentType ?? '')) return bytes;
  const m = /boundary=(?:"([^"]+)"|([^;\s]+))/i.exec(contentType!);
  if (!m) throw new OpenProblem('failed', 'The archive sent a reply that could not be read.');
  const delimiter = `--${m[1] ?? m[2]}`;
  const start = indexOf(bytes, delimiter, 0);
  const headEnd = start < 0 ? -1 : indexOf(bytes, '\r\n\r\n', start);
  if (headEnd < 0) throw incomplete();
  const body = headEnd + 4;
  // Trust Content-Length only when the delimiter really follows it.
  const length = /^content-length:\s*(\d+)/im.exec(latin1(bytes.subarray(start, headEnd)));
  if (length) {
    const end = body + Number(length[1]);
    if (indexOf(bytes.subarray(end, end + delimiter.length + 2), `\r\n${delimiter}`, 0) === 0) {
      return bytes.subarray(body, end);
    }
  }
  const end = indexOf(bytes, `\r\n${delimiter}`, body);
  if (end < 0) throw incomplete();
  return bytes.subarray(body, end);
}
