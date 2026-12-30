import React, { useRef, useState } from 'react';
import { Button } from '../ui';
import { OpenProblem } from './data/problem';

/** 75.2 -> "1:15.2" */
export function clock(seconds: number): string {
  const tenths = Math.floor(seconds * 10 + 1e-6);
  const s = Math.floor(tenths / 10);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}.${tenths % 10}`;
}

export function VideoView({ url, duration, onProblem }: { url: string; duration: number; onProblem: (p: OpenProblem) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const toggle = () => {
    const v = video.current!;
    if (v.paused) v.play().catch(() => {}); // a decoding fault arrives through onError
    else v.pause();
  };
  return (
    <div className="lw-item-body" data-cy="lw-video">
      <video
        ref={video}
        src={url}
        preload="auto"
        playsInline
        onClick={toggle}
        onTimeUpdate={e => setTime(e.currentTarget.currentTime)}
        onSeeked={e => setTime(e.currentTarget.currentTime)}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onError={() => onProblem(new OpenProblem('damaged', 'The video stops being readable part of the way through.'))}
      />
      <div className="lw-item-bar">
        <Button onClick={toggle} data-cy="lw-video-play">
          {playing ? 'Pause' : 'Play'}
        </Button>
        <input
          type="range"
          min={0}
          max={duration}
          step={0.01}
          value={time}
          aria-label="Position in the video"
          aria-valuetext={`${clock(time)} of ${clock(duration)}`}
          data-cy="lw-video-seek"
          onKeyDown={e => e.stopPropagation()}
          onChange={e => {
            const t = Number(e.target.value);
            video.current!.currentTime = t;
            setTime(t);
          }}
        />
        <span className="lw-mono" data-cy="lw-video-time">
          {clock(time)} / {clock(duration)}
        </span>
      </div>
    </div>
  );
}
