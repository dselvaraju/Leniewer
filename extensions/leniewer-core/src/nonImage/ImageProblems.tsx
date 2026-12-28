import React, { useEffect, useState } from 'react';
import { Enums, eventTarget } from '@cornerstonejs/core';
import { Button, darkroomVars, PALETTES } from '../ui';
import { imageProblem, VolumeCount, volumeState, volumeText } from './data/imageProblem';
import { OpenProblem } from './data/problem';
import { Identity, LoadingState, MessageState } from './MessageState';
import { adoptArrived, blankMissing, countVolume, forgetArrived, retryVolume, volumesOf } from './volumeGaps';

/**
 * Images that did not load. The engine leaves the viewport black, keeps the
 * previous slice on screen, or draws the gap in a volume as tissue. A single
 * image is covered by the same message as every other item that cannot be
 * shown; a view drawn from a volume says how much of it is missing.
 */
const failed = new Map<string, OpenProblem>();
/** Images asked for again, and when. */
const retrying = new Map<string, number>();
const RETRY_MS = 30_000;

type Notice = {
  viewportId: string;
  /** Changes when what is on screen should. */
  key: string;
  box: React.CSSProperties;
  instance: any;
  cover?: { name: string; problem?: OpenProblem };
  counts?: VolumeCount[];
  retry: () => void;
};

const pct = (v = 0) => `${v * 100}%`;

function stackNotice(viewport: any, ds: any): Pick<Notice, 'key' | 'cover' | 'retry'> | undefined {
  const imageIds: string[] = viewport.getImageIds?.() ?? [];
  // The image asked for, which is not the one on screen when it failed.
  const index: number = viewport.getTargetImageIdIndex?.() ?? viewport.getCurrentImageIdIndex?.() ?? 0;
  const imageId = imageIds[index];
  if (retrying.has(imageId) && Date.now() - retrying.get(imageId)! > RETRY_MS) {
    retrying.delete(imageId);
    failed.set(imageId, imageProblem('no answer'));
  }
  const problem = failed.get(imageId);
  if (!problem && !retrying.has(imageId)) return undefined;
  const name = imageIds.length > 1 ? `${ds.Modality} image ${index + 1} of ${imageIds.length}` : `${ds.Modality} image`;
  return {
    key: `${name} ${problem?.kind ?? 'loading'}`,
    cover: { name, problem },
    retry: () => {
      failed.delete(imageId);
      retrying.set(imageId, Date.now());
      viewport.setStack(imageIds, index).catch(() => {}); // a new failure is reported by the same event
    },
  };
}

function volumeNotice(volumes: any[]): Pick<Notice, 'key' | 'cover' | 'counts' | 'retry'> | undefined {
  const counts = volumes.map(v => countVolume(v, failed));
  const states = counts.map(volumeState);
  if (states.every(s => s === 'complete')) return undefined;
  const shown = counts.filter((_, i) => states[i] !== 'complete');
  return {
    key: shown.map(volumeText).join('|'),
    counts: shown,
    cover: states.every(s => s === 'empty')
      ? { name: `${counts.map(c => c.name).join(' and ')} images`, problem: new OpenProblem('failed', 'None of the images could be loaded.') }
      : undefined,
    retry: () =>
      volumes.forEach(v => {
        v.imageIds.forEach((id: string) => failed.delete(id));
        retryVolume(v);
      }),
  };
}

function findNotices(servicesManager: any): Notice[] {
  const { viewportGridService, cornerstoneViewportService, displaySetService } = servicesManager.services;
  const notices: Notice[] = [];
  const panes: any[] = [];
  viewportGridService.getState().viewports?.forEach((vp: any, viewportId: string) => {
    const ds = displaySetService.getDisplaySetByUID(vp?.displaySetInstanceUIDs?.[0] ?? '');
    const viewport = cornerstoneViewportService.getCornerstoneViewport(viewportId);
    if (ds && viewport && !ds.leniewerItem) panes.push({ vp, viewportId, ds, viewport, volumes: volumesOf(viewport) });
  });

  // Every volume first, so that panes sharing one are drawn from the same state.
  const all = new Set<any>(panes.flatMap(p => p.volumes));
  const changed = new Set([...all].filter(v => [adoptArrived(v), blankMissing(v, failed)].some(Boolean)));
  forgetArrived();

  panes.forEach(({ vp, viewportId, ds, viewport, volumes }) => {
    if (volumes.some((v: any) => changed.has(v))) viewport.render?.();
    const found = volumes.length
      ? volumeNotice(volumes)
      : typeof viewport.setStack === 'function'
        ? stackNotice(viewport, ds)
        : undefined;
    if (!found) return;
    const box = { left: pct(vp.x), top: pct(vp.y), width: pct(vp.width ?? 1), height: pct(vp.height ?? 1) };
    notices.push({
      ...found,
      viewportId,
      box,
      key: [viewportId, found.key, !!found.cover, ...Object.values(box)].join(' '),
      instance: ds.instances?.[0] ?? ds.instance ?? {},
    });
  });
  return notices;
}

export function ImageProblems({ servicesManager }: { servicesManager: any }) {
  const [notices, setNotices] = useState<Notice[]>([]);
  useEffect(() => {
    const update = () =>
      setNotices(old => {
        const next = findNotices(servicesManager);
        return old.length === next.length && old.every((n, i) => n.key === next[i].key) ? old : next;
      });
    const onFailed = (e: any) => {
      const { imageId, error } = e.detail ?? {};
      if (!imageId) return;
      retrying.delete(imageId);
      failed.set(imageId, imageProblem(error));
      update();
    };
    const onLoaded = (e: any) => {
      const imageId = e.detail?.image?.imageId;
      // Came by another route: the viewport that gave up on it has to be told.
      if (failed.delete(imageId)) redrawStacks(servicesManager, imageId);
      if (retrying.delete(imageId)) update();
    };
    eventTarget.addEventListener(Enums.Events.IMAGE_LOAD_FAILED, onFailed);
    eventTarget.addEventListener(Enums.Events.IMAGE_LOADED, onLoaded);
    // Scrolling, a new layout and a slice that is still missing raise no event of their own.
    const timer = window.setInterval(update, 250);
    return () => {
      eventTarget.removeEventListener(Enums.Events.IMAGE_LOAD_FAILED, onFailed);
      eventTarget.removeEventListener(Enums.Events.IMAGE_LOADED, onLoaded);
      window.clearInterval(timer);
      failed.clear();
      retrying.clear();
    };
  }, [servicesManager]);

  if (!notices.length) return null;
  const theme = darkroomVars(PALETTES.reading) as React.CSSProperties;
  return (
    <div className="lw-image-problems">
      {notices.map(({ viewportId, box, instance, cover, counts, retry }) =>
        cover ? (
          <div key={viewportId} className="lw-item" style={{ ...theme, ...box }}>
            <Identity instance={instance} servicesManager={servicesManager} />
            {cover.problem ? <MessageState name={cover.name} problem={cover.problem} onRetry={retry} /> : <LoadingState kind="image" />}
          </div>
        ) : (
          <VolumeNotice key={viewportId} style={{ ...theme, ...box }} counts={counts ?? []} onRetry={retry} />
        )
      )}
    </div>
  );
}

/** Over a view drawn from a volume, for as long as images are missing from it. */
function VolumeNotice({ style, counts, onRetry }: { style: React.CSSProperties; counts: VolumeCount[]; onRetry: () => void }) {
  const gaps = counts.some(c => volumeState(c) !== 'loading');
  return (
    <div className="lw-volume-notice" style={style}>
      <div
        role={gaps ? 'alert' : 'status'}
        data-cy={gaps ? 'lw-item-message' : 'lw-volume-loading'}
        data-kind={gaps ? 'failed' : undefined}
        data-partial={gaps || undefined}
      >
        <div>
          {counts.map((c, i) => (
            <div key={i}>{volumeText(c)}</div>
          ))}
          {gaps && <div>The gap is drawn as empty. Do not read or measure across it.</div>}
        </div>
        {gaps && (
          <Button variant="secondary" icon="refresh" onClick={onRetry} data-cy="lw-item-retry">
            Retry
          </Button>
        )}
      </div>
    </div>
  );
}

function redrawStacks(servicesManager: any, imageId: string) {
  const { viewportGridService, cornerstoneViewportService } = servicesManager.services;
  viewportGridService.getState().viewports?.forEach((_: any, viewportId: string) => {
    const viewport = cornerstoneViewportService.getCornerstoneViewport(viewportId);
    if (typeof viewport?.setStack !== 'function' || viewport.getAllVolumeIds) return;
    const imageIds: string[] = viewport.getImageIds?.() ?? [];
    const index = viewport.getTargetImageIdIndex?.() ?? 0;
    // After the image is in the cache, which this event comes before.
    if (imageIds[index] === imageId) window.setTimeout(() => viewport.setStack(imageIds, index).catch(() => {}), 0);
  });
}
