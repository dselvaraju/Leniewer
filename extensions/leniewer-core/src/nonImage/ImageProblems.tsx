import React, { useEffect, useState } from 'react';
import { Enums, eventTarget } from '@cornerstonejs/core';
import { markExplained } from '../errors/noticeText';
import { Button, lwVars, PANE_PALETTE } from '../ui';
import { gapText, imageProblem, VolumeCount, volumeState, volumeText } from './data/imageProblem';
import { OpenProblem } from './data/problem';
import { canDrawImages, noGraphics } from './graphics';
import { askAgain, failed, forgetImages, heardFrom, imageName, onlyWanted, stackProgress, stackState, stopWaiting } from './imageState';
import { Identity, LoadingState, MessageState } from './MessageState';
import { adoptArrived, blankMissing, countVolume, expectDrawn, forgetArrived, retryVolume, volumesOf } from './volumeGaps';

/**
 * Images that did not load, or have not come yet. The engine leaves the
 * viewport black, keeps the previous slice on screen, or draws the gap in a
 * volume as tissue. A single image is covered by the same message as every
 * other item that cannot be shown; a view drawn from a volume says how much of
 * it is missing.
 */
type Notice = {
  viewportId: string;
  /** Changes when what is on screen should. */
  key: string;
  box: React.CSSProperties;
  instance: any;
  cover?: { name: string; problem?: OpenProblem };
  counts?: VolumeCount[];
  retry?: () => void;
};

const pct = (v = 0) => `${v * 100}%`;

type Found = Pick<Notice, 'key' | 'cover' | 'counts' | 'retry'>;

function stackNotice(viewport: any, ds: any, wanted: Set<string>): Found | undefined {
  const stack = stackState(viewport);
  if (!stack) return undefined;
  wanted.add(stack.imageId);
  const progress = stackProgress(stack);
  if (!progress) return undefined;
  const name = imageName(stack.imageIds, stack.index, ds.Modality);
  const problem = progress === 'loading' ? undefined : progress;
  return { key: `${name} ${problem?.message ?? 'loading'}`, cover: { name, problem }, retry: () => askAgain(viewport, stack) };
}

function volumeNotice(volumes: any[]): Found | undefined {
  const counts = volumes.map(v => countVolume(v, failed));
  const states = counts.map(volumeState);
  if (states.every(s => s === 'complete')) return undefined;
  const shown = counts.filter((_, i) => states[i] !== 'complete');
  return {
    key: [...shown.map(volumeText), gapText(shown)].join('|'),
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
  const canDraw = canDrawImages();
  viewportGridService.getState().viewports?.forEach((vp: any, viewportId: string) => {
    const ds = displaySetService.getDisplaySetByUID(vp?.displaySetInstanceUIDs?.[0] ?? '');
    const viewport = cornerstoneViewportService.getCornerstoneViewport(viewportId);
    if (!ds || ds.leniewerItem || (canDraw && !viewport)) return;
    panes.push({ vp, viewportId, ds, viewport, volumes: canDraw ? volumesOf(viewport) : [] });
  });

  // Every volume first, so that panes sharing one are drawn from the same state.
  const all = new Set<any>(panes.flatMap(p => p.volumes));
  const adopted = new Map([...all].map(v => [v, adoptArrived(v)] as const));
  const changed = new Set([...all].filter(v => blankMissing(v, failed) || adopted.get(v)!.length > 0));
  forgetArrived();
  const wanted = new Set<string>();

  panes.forEach(({ vp, viewportId, ds, viewport, volumes }) => {
    if (volumes.some((v: any) => changed.has(v))) {
      expectDrawn(viewport, volumes.flatMap((v: any) => adopted.get(v) ?? []));
      viewport.render?.();
    }
    const found: Found | undefined = !canDraw
      ? { key: 'graphics', cover: { name: imageName([], 0, ds.Modality), problem: noGraphics() } }
      : volumes.length
        ? volumeNotice(volumes)
        : stackNotice(viewport, ds, wanted);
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
  onlyWanted(wanted);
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
      stopWaiting(imageId);
      failed.set(imageId, imageProblem(error));
      markExplained(error);
      update();
    };
    const onLoaded = (e: any) => {
      const imageId = e.detail?.image?.imageId;
      // Came by another route: the viewport that gave up on it has to be told.
      if (failed.delete(imageId)) redrawStacks(servicesManager, imageId);
    };
    const onProgress = (e: any) => heardFrom(e.detail?.imageId);
    eventTarget.addEventListener(Enums.Events.IMAGE_LOAD_FAILED, onFailed);
    eventTarget.addEventListener(Enums.Events.IMAGE_LOADED, onLoaded);
    eventTarget.addEventListener('cornerstoneimageloadprogress', onProgress);
    // Scrolling, a new layout and a slice that is still missing raise no event of their own.
    const timer = window.setInterval(update, 250);
    return () => {
      eventTarget.removeEventListener(Enums.Events.IMAGE_LOAD_FAILED, onFailed);
      eventTarget.removeEventListener(Enums.Events.IMAGE_LOADED, onLoaded);
      eventTarget.removeEventListener('cornerstoneimageloadprogress', onProgress);
      window.clearInterval(timer);
      forgetImages();
    };
  }, [servicesManager]);

  if (!notices.length) return null;
  const theme = lwVars(PANE_PALETTE) as React.CSSProperties;
  return (
    <div className="lw-image-problems" data-single={servicesManager.services.viewportGridService.getState().viewports?.size === 1}>
      {notices.map(({ viewportId, box, instance, cover, counts, retry }) =>
        cover ? (
          <div key={viewportId} className="lw-item" style={{ ...theme, ...box }}>
            <Identity instance={instance} servicesManager={servicesManager} />
            {cover.problem ? <MessageState name={cover.name} problem={cover.problem} onRetry={retry} /> : <LoadingState kind="image" name={cover.name} />}
          </div>
        ) : (
          <VolumeNotice key={viewportId} style={{ ...theme, ...box }} counts={counts ?? []} onRetry={retry} />
        )
      )}
    </div>
  );
}

/** Over a view drawn from a volume, for as long as images are missing from it. */
function VolumeNotice({ style, counts, onRetry }: { style: React.CSSProperties; counts: VolumeCount[]; onRetry?: () => void }) {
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
          {gaps && <div>{gapText(counts)}</div>}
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
