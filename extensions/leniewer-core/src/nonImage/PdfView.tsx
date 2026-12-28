import React, { useEffect, useRef, useState } from 'react';
import { Button } from '../ui';
import { openPdf, PdfContent } from './data/pdf';
import { cameOutBlank, isXfaOnly, prepareForm } from './data/pdfForm';
import { OpenProblem } from './data/problem';
import { keepNavigationKeys } from './scrollKeys';

const ZOOM = { min: 0.25, max: 5, step: 1.25 };
const MAX_CANVAS_PIXELS = 16_000_000;

/** One page: keeps its place in the document, and is drawn while it is near the visible part. */
function Page({ pdf, number, width, near, onFault, onFormMissing }) {
  const { doc, annotationMode } = pdf;
  const canvas = useRef<HTMLCanvasElement>(null);
  const [ratio, setRatio] = useState(1.294); // US Letter until the page says otherwise
  const [state, setState] = useState<'waiting' | 'drawn' | 'fault'>('waiting');
  const height = Math.round(width * ratio);

  useEffect(() => {
    if (!near) {
      setState('waiting');
      return;
    }
    let live = true;
    let task: any;
    (async () => {
      const page = await doc.getPage(number);
      if (!live) return;
      const base = page.getViewport({ scale: 1 });
      setRatio(base.height / base.width);
      const wanted = (width / base.width) * (window.devicePixelRatio || 1);
      const scale = Math.min(wanted, Math.sqrt(MAX_CANVAS_PIXELS / (base.width * base.height)));
      const viewport = page.getViewport({ scale });
      const form = prepareForm(doc, await page.getAnnotations());
      if (!live) return;
      // Drawn aside and copied in one go, so a page is never seen half drawn.
      const aside = document.createElement('canvas');
      aside.width = Math.ceil(viewport.width);
      aside.height = Math.ceil(viewport.height);
      const ink = aside.getContext('2d')!;
      task = page.render({ canvasContext: ink, viewport, annotationMode });
      await task.promise;
      const target = canvas.current;
      if (!live || !target) return;
      if (form.missing || form.drawn.some(f => cameOutBlank(ink, viewport, f))) onFormMissing();
      target.width = aside.width;
      target.height = aside.height;
      target.getContext('2d')!.drawImage(aside, 0, 0);
      setState('drawn');
    })().catch(() => {
      if (!live) return;
      setState('fault');
      onFault();
    });
    return () => {
      live = false;
      task?.cancel();
    };
  }, [doc, number, width, near]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="lw-pdf-page" style={{ width, height }} data-page={number} data-state={state} data-cy="lw-pdf-page">
      {near && <canvas ref={canvas} role="img" aria-label={`Page ${number}`} />}
      {state !== 'drawn' && (
        <span>{state === 'fault' ? `Page ${number} is damaged and cannot be shown` : `Loading page ${number}`}</span>
      )}
    </div>
  );
}

export function PdfView({ pdf, bytes, onProblem }: { pdf: PdfContent; bytes: Uint8Array; onProblem: (p: OpenProblem) => void }) {
  const [content, setContent] = useState(pdf);
  const [zoom, setZoom] = useState(1);
  const [fit, setFit] = useState(0);
  const [near, setNear] = useState<Set<number>>(new Set([1]));
  const [current, setCurrent] = useState(1);
  const [formMissing, setFormMissing] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const reopening = useRef(false);
  const total: number = content.doc.numPages;
  const width = Math.round(fit * zoom);

  useEffect(() => {
    const el = scroller.current!;
    const measure = () => setFit(Math.max(120, Math.min(1100, el.clientWidth - 32)));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // The document opened by the loader is closed by the loader; only a reopened one is closed here.
  useEffect(() => () => void (content !== pdf && content.dispose()), [content, pdf]);

  useEffect(() => {
    isXfaOnly(content.doc).then(xfa => xfa && setFormMissing(true), () => {});
  }, [content]);

  const findPages = () => {
    const el = scroller.current;
    if (!el) return;
    const box = el.getBoundingClientRect();
    const visible = new Set<number>();
    let at = 1;
    el.querySelectorAll<HTMLElement>('[data-page]').forEach(p => {
      const r = p.getBoundingClientRect();
      const n = Number(p.dataset.page);
      if (r.bottom > box.top - box.height && r.top < box.bottom + box.height) visible.add(n);
      if (r.top <= box.top + box.height / 2) at = n;
    });
    setCurrent(at);
    setNear(old => (old.size === visible.size && [...visible].every(n => old.has(n)) ? old : visible));
  };
  useEffect(findPages, [width, total, content]);

  const reopen = async () => {
    if (content.incomplete || reopening.current) return;
    reopening.current = true;
    try {
      const tolerant = await openPdf(bytes, true);
      if (scroller.current) setContent(tolerant);
      else tolerant.dispose();
    } catch (e) {
      onProblem(e as OpenProblem);
    }
  };

  /** Keeps the same part of the document in view when its size changes. */
  const zoomTo = (next: number) => {
    const z = Math.min(ZOOM.max, Math.max(ZOOM.min, next));
    const el = scroller.current!;
    const at = (el.scrollTop + el.clientHeight / 2) / el.scrollHeight;
    setZoom(z);
    requestAnimationFrame(() => {
      el.scrollTop = at * el.scrollHeight - el.clientHeight / 2;
    });
  };

  return (
    <div className="lw-item-body" data-cy="lw-pdf">
      <div className="lw-item-bar">
        <span className="lw-mono" data-cy="lw-pdf-position">
          Page {current} of {total}
        </span>
        <Button onClick={() => zoomTo(zoom / ZOOM.step)} aria-label="Zoom out" data-cy="lw-pdf-zoom-out">
          −
        </Button>
        <span className="lw-mono" data-cy="lw-pdf-zoom">
          {Math.round(zoom * 100)}%
        </span>
        <Button onClick={() => zoomTo(zoom * ZOOM.step)} aria-label="Zoom in" data-cy="lw-pdf-zoom-in">
          +
        </Button>
        <Button onClick={() => zoomTo(1)}>Fit width</Button>
        {content.incomplete && (
          <span className="lw-chip lw-chip--warning" data-cy="lw-pdf-incomplete">
            Part of this document is damaged. Text or pictures may be missing.
          </span>
        )}
        {formMissing && (
          <span className="lw-chip lw-chip--warning" data-cy="lw-pdf-incomplete">
            Some values in this form may not be shown. Check it in the system that made it.
          </span>
        )}
      </div>
      <div
        ref={scroller}
        className="lw-pdf-scroll"
        tabIndex={0}
        aria-label="Document pages"
        onScroll={findPages}
        onKeyDown={keepNavigationKeys}
      >
        {fit > 0 &&
          Array.from({ length: total }, (_, i) => (
            <Page
              key={i}
              pdf={content}
              number={i + 1}
              width={width}
              near={near.has(i + 1)}
              onFault={reopen}
              onFormMissing={() => setFormMissing(true)}
            />
          ))}
      </div>
    </div>
  );
}
