import { metaData } from '@cornerstonejs/core';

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
    ctx.drawImage(img, 0, 0, width, height);
  } finally {
    URL.revokeObjectURL(url);
  }
}

const personName = (pn: any) => {
  const raw = typeof pn === 'string' ? pn : (pn?.Alphabetic ?? pn?.[0]?.Alphabetic ?? '');
  return String(raw).split('^').filter(Boolean).join(', ');
};

function drawLabel(ctx: CanvasRenderingContext2D, imageId: string, scale: number) {
  const inst: any = metaData.get('instance', imageId) ?? {};
  const d = String(inst.StudyDate ?? '');
  const date = /^\d{8}$/.test(d) ? `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}` : '';
  const lines = [
    [personName(inst.PatientName), inst.PatientID].filter(Boolean).join(' · '),
    [date, inst.Modality, inst.SeriesNumber !== undefined ? `Se ${inst.SeriesNumber}` : '', inst.InstanceNumber ? `Im ${inst.InstanceNumber}` : '']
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

export async function exportViewportImage(viewport: any, options: ImageExportOptions): Promise<{ blob: Blob; filename: string }> {
  const element = viewportElement(viewport);
  const source: HTMLCanvasElement | undefined = viewport?.canvas ?? element?.querySelector('canvas');
  if (!element || !source) throw new Error('Open an image first');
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
  ctx.drawImage(source, 0, 0, out.width, out.height);
  if (options.annotations) {
    const svg = element.querySelector('svg.svg-layer') as SVGSVGElement | null;
    if (svg) await drawSvg(ctx, svg, out.width, out.height);
  }
  const imageId: string | undefined = viewport.getCurrentImageId?.();
  if (options.studyLabel && imageId) drawLabel(ctx, imageId, out.width / cssW);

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
