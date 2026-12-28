import { frameOf, imageName, manyFrames } from '../keyImages/frames';
import { metaData } from '@cornerstonejs/core';
import { displayName, NO_NAME } from '../worklist/patientMatch';
import { isDrawn, pictureState, stackState } from '../nonImage/imageState';

/**
 * Exports what the active viewport shows as a PNG or JPEG: the rendered image,
 * optionally with the measurements and annotations drawn on it, and
 * optionally with a study label burned in. Patient details are left out
 * unless asked for, as exported images tend to travel (slides, e-mail).
 */
export interface ImageExportOptions {
  format: 'png' | 'jpeg';
  annotations: boolean;
  /** Burn in a label: patient name and ID, study date, series and image number. */
  studyLabel: boolean;
  /** Output scale relative to the on-screen size. */
  scale: 1 | 2;
}

function viewportElement(viewport: any): HTMLElement | undefined {
  return viewport?.element ?? undefined;
}

/** As thick as on screen (.svg-layer in componentCss), in the pixels of the screen. */
const EDGE = 1.25;

/** What is drawn on the image, over a black edge, so that it stays readable on white anatomy. */
function drawEdged(ctx: CanvasRenderingContext2D, img: CanvasImageSource, width: number, height: number, edge: number) {
  const shade = document.createElement('canvas');
  shade.width = width;
  shade.height = height;
  const s = shade.getContext('2d')!;
  s.drawImage(img, 0, 0, width, height);
  s.globalCompositeOperation = 'source-in';
  s.fillStyle = '#000';
  s.fillRect(0, 0, width, height);
  for (const x of [-edge, 0, edge]) for (const y of [-edge, 0, edge]) if (x || y) ctx.drawImage(shade, x, y);
  ctx.drawImage(img, 0, 0, width, height);
}

async function drawSvg(ctx: CanvasRenderingContext2D, svg: SVGSVGElement, width: number, height: number) {
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('width', String(svg.clientWidth));
  clone.setAttribute('height', String(svg.clientHeight));
  const data = new XMLSerializer().serializeToString(clone);
  const url = URL.createObjectURL(new Blob([data], { type: 'image/svg+xml' }));
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    drawEdged(ctx, img, width, height, (EDGE * width) / svg.clientWidth);
  } finally {
    URL.revokeObjectURL(url);
  }
}

function drawLabel(ctx: CanvasRenderingContext2D, imageId: string, scale: number) {
  const inst: any = metaData.get('instance', imageId) ?? {};
  const d = String(inst.StudyDate ?? '');
  const date = /^\d{8}$/.test(d) ? `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}` : '';
  const lines = [
    [displayName(inst.PatientName) || NO_NAME, inst.PatientID].filter(Boolean).join(' · '),
    [date, inst.Modality, inst.SeriesNumber !== undefined ? `Se ${inst.SeriesNumber}` : '', inst.InstanceNumber || manyFrames(inst) ? imageName({ instanceNumber: inst.InstanceNumber, imageIndex: 0, ...(manyFrames(inst) ? { frame: frameOf(imageId) ?? 1 } : {}) }) : '']
      .filter(Boolean)
      .join(' · '),
  ].filter(Boolean);
  const size = 13 * scale;
  ctx.font = `${size}px system-ui, sans-serif`;
  ctx.textBaseline = 'top';
  ctx.fillStyle = 'rgba(0,0,0,.55)';
  const w = Math.max(...lines.map(l => ctx.measureText(l).width)) + 16 * scale;
  ctx.fillRect(0, 0, w, lines.length * size * 1.4 + 10 * scale);
  ctx.fillStyle = '#fff';
  lines.forEach((l, i) => ctx.fillText(l, 8 * scale, 6 * scale + i * size * 1.4));
}

/** Written on the picture itself, because the picture travels without the viewer. */
function drawWarnings(ctx: CanvasRenderingContext2D, warnings: string[], scale: number) {
  const { width, height } = ctx.canvas;
  const pad = 8 * scale;
  const size = 13 * scale;
  ctx.font = `600 ${size}px system-ui, sans-serif`;
  const lines: string[] = [];
  for (const w of warnings) {
    let line = '';
    for (const word of w.split(' ')) {
      const longer = line ? `${line} ${word}` : word;
      if (line && ctx.measureText(longer).width > width - 2 * pad) {
        lines.push(line);
        line = word;
      } else line = longer;
    }
    lines.push(line);
  }
  const band = lines.length * size * 1.4 + 2 * pad;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, height - band, width, band);
  ctx.fillStyle = '#ffb547';
  ctx.textBaseline = 'top';
  lines.forEach((l, i) => ctx.fillText(l, pad, height - band + pad + i * size * 1.4));
}

const DRAW_WAIT_MS = 10_000;

/** The picture as it is now. Throws when it is not the image it would be named after. */
async function settledPicture(viewport: any) {
  for (const start = Date.now(); ; ) {
    const state = pictureState(viewport);
    if (state.refuse) throw new Error(state.refuse.replace(/\.$/, ''));
    if (isDrawn(viewport)) return state;
    if (Date.now() - start > DRAW_WAIT_MS) throw new Error('The image is not drawn yet. Try again in a moment');
    await new Promise(resolve => setTimeout(resolve, 50));
  }
}

export async function exportViewportImage(viewport: any, options: ImageExportOptions): Promise<{ blob: Blob; filename: string }> {
  const element = viewportElement(viewport);
  const source: HTMLCanvasElement | undefined = viewport?.canvas ?? element?.querySelector('canvas');
  if (!element || !source) throw new Error('Open an image first');
  // Nothing may be awaited between this check and copying the canvas.
  const { warnings } = await settledPicture(viewport);
  const imageId: string | undefined = stackState(viewport)?.imageId ?? viewport.getCurrentImageId?.();
  const picture = document.createElement('canvas');
  picture.width = source.width;
  picture.height = source.height;
  picture.getContext('2d')!.drawImage(source, 0, 0);
  const svg = options.annotations && (element.querySelector('svg.svg-layer') as SVGSVGElement | null);
  // CSS size of the image area; the canvas holds device pixels.
  const cssW = source.clientWidth;
  const cssH = source.clientHeight;
  const out = document.createElement('canvas');
  out.width = Math.round(cssW * options.scale * (source.width / cssW));
  out.height = Math.round(cssH * options.scale * (source.height / cssH));
  const ctx = out.getContext('2d')!;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, out.width, out.height);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(picture, 0, 0, out.width, out.height);
  if (svg) await drawSvg(ctx, svg, out.width, out.height);
  if (options.studyLabel && imageId) drawLabel(ctx, imageId, out.width / cssW);
  if (warnings.length) drawWarnings(ctx, warnings, out.width / cssW);

  const type = options.format === 'png' ? 'image/png' : 'image/jpeg';
  const blob = await new Promise<Blob>((resolve, reject) =>
    out.toBlob(b => (b ? resolve(b) : reject(new Error('Could not encode the image'))), type, 0.92)
  );
  const inst: any = (imageId && metaData.get('instance', imageId)) || {};
  // The study date only goes in the name when the image carries the study label anyway.
  const name = [inst.Modality, options.studyLabel ? inst.StudyDate : '', inst.SeriesNumber !== undefined ? `se${inst.SeriesNumber}` : '', inst.InstanceNumber ? `im${inst.InstanceNumber}` : '']
    .filter(Boolean)
    .join('_');
  return { blob, filename: `leniewer_${name || 'image'}.${options.format === 'png' ? 'png' : 'jpg'}` };
}
