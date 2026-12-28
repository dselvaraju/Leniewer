import { OpenProblem } from './problem';

/** Video transfer syntaxes (DICOM PS3.5 section 8.2). `.1` endings are the fragmentable forms. */
const FORMATS: [RegExp, 'MPEG-2' | 'H.264' | 'H.265'][] = [
  [/^1\.2\.840\.10008\.1\.2\.4\.10[01](\.1)?$/, 'MPEG-2'],
  [/^1\.2\.840\.10008\.1\.2\.4\.10[2-6](\.1)?$/, 'H.264'],
  [/^1\.2\.840\.10008\.1\.2\.4\.10[78]$/, 'H.265'],
];

export const videoFormat = (transferSyntax?: string) => FORMATS.find(([re]) => re.test(transferSyntax ?? ''))?.[1];

export const cannotPlay = (format: string) =>
  `It is ${format} video, which this browser cannot play.`;

const text = (b: Uint8Array, at: number) => String.fromCharCode(...b.subarray(at, at + 4));

/** Top-level boxes of an MP4 file, with whether the last one is whole. */
export function mp4Boxes(b: Uint8Array): { types: string[]; whole: boolean } {
  const view = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const types: string[] = [];
  let at = 0;
  while (at + 8 <= b.length) {
    const type = text(b, at + 4);
    // DICOM pads the stream to even length; anything that is not a box name ends the list.
    if (!/^[\x20-\x7e]{4}$/.test(type)) break;
    let size = view.getUint32(at);
    if (size === 1 && at + 16 <= b.length) size = Number(view.getBigUint64(at + 8));
    if (size === 0) size = b.length - at; // runs to the end of the file
    if (size < 8) break;
    types.push(type);
    at += size;
  }
  return { types, whole: at <= b.length };
}

/** Throws when the stream is not something a video element can be given. */
export function checkVideoStream(b: Uint8Array, format: string | undefined): void {
  if (format === 'MPEG-2') throw new OpenProblem('unsupported', cannotPlay(format));
  if (b.length < 16) throw new OpenProblem('damaged', 'The file holds no video.');
  if (text(b, 4) !== 'ftyp') {
    throw new OpenProblem('unsupported', 'The video is packed in a way this browser cannot play.');
  }
  const { types, whole } = mp4Boxes(b);
  if (!whole || !types.includes('moov')) throw new OpenProblem('damaged', 'The video is cut short.');
}
