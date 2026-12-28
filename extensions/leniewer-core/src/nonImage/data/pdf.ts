import { OpenProblem } from './problem';

export type PdfContent = {
  doc: any;
  /** How to draw pages so that prepared form values are included. */
  annotationMode: number;
  /** Opened tolerantly after a fault: parts of pages may be missing. */
  incomplete: boolean;
  dispose: () => void;
};

const asset = (path: string) =>
  new URL(`${(window as any).PUBLIC_URL || '/'}pdfjs/${path}/`, document.baseURI).href;

async function openWith(pdfjs: any, data: Uint8Array, stopAtErrors: boolean): Promise<PdfContent> {
  const port = new Worker(new URL('pdfjs-dist/legacy/build/pdf.worker.mjs', import.meta.url), { type: 'module' });
  const worker = new pdfjs.PDFWorker({ port });
  const task = pdfjs.getDocument({
    data: data.slice(), // the worker takes ownership of the buffer
    worker,
    stopAtErrors,
    isEvalSupported: false,
    enableXfa: false,
    verbosity: pdfjs.VerbosityLevel.ERRORS,
    // Fonts and character maps a report may rely on without embedding them.
    cMapUrl: asset('cmaps'),
    cMapPacked: true,
    standardFontDataUrl: asset('standard_fonts'),
  });
  const dispose = () => {
    task.destroy().catch(() => {}).finally(() => {
      worker.destroy();
      port.terminate();
    });
  };
  try {
    return { doc: await task.promise, annotationMode: pdfjs.AnnotationMode.ENABLE_STORAGE, incomplete: !stopAtErrors, dispose };
  } catch (e) {
    dispose();
    throw e;
  }
}

/**
 * Opens a PDF. Faults stop the drawing of a page; the view then opens the
 * document again with `tolerant`, and says that parts may be missing.
 */
export async function openPdf(data: Uint8Array, tolerant = false): Promise<PdfContent> {
  const head = String.fromCharCode(...data.subarray(0, 1024));
  if (!head.includes('%PDF-')) throw new OpenProblem('damaged', 'The document inside is not a readable PDF.');
  const pdfjs: any = await import('pdfjs-dist/legacy/build/pdf.mjs' as any);
  try {
    const content = await openWith(pdfjs, data, !tolerant);
    if (content.doc.numPages) return content;
    content.dispose();
  } catch (e) {
    if ((e as Error)?.name === 'PasswordException') {
      throw new OpenProblem('unsupported', 'The document is locked with a password.');
    }
  }
  if (!tolerant) return openPdf(data, true);
  throw new OpenProblem('damaged', 'The document cannot be read.');
}
