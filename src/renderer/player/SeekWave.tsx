/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  memo,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
} from 'react';
import {
  loudestOf,
  songWaveBars,
  type ISongWave,
  type ISongWaveLane,
} from '../../common/library/songWave';
import formatDuration from '../library/player/formatDuration';

export interface ISeekWaveProps {
  /** The song's wave, once it is read; the line alone until then. */
  wave: ISongWave | undefined;
  durationMs: number;
  /** Where the line's thumb stands. */
  positionMs: number;
  /** The song's line: the range input that is dragged, stepped and read out. */
  children: ReactNode;
  /** Shown with the time while the pointer is on the wave, over it. */
  above?: ReactNode;
}

/** A bar and the gap after it, in the window's pixels. */
const BAR = 2;
const STEP = 3;

interface IBox {
  width: number;
  height: number;
}

/** The two outlines of a lane in a box: to its peaks, and to its RMS. */
const outlinesOf = (
  wave: ISongWave,
  lane: ISongWaveLane,
  loudest: number,
  durationMs: number,
  { width, height }: IBox,
): { peaks: string; body: string } => {
  // On whole pixels of the screen, not of the window: at 125 % a two-pixel
  // bar falls between them, and every other one came out a smear.
  const ratio = window.devicePixelRatio || 1;
  const snap = (value: number) => Math.round(value * ratio) / ratio;
  const step = Math.max(2, Math.round(STEP * ratio)) / ratio;
  const bar = Math.max(1, Math.round(BAR * ratio)) / ratio;
  const count = Math.floor((width + step - bar) / step);
  if (count < 1 || height < 2 || !(durationMs > 0)) {
    return { peaks: '', body: '' };
  }
  const middle = height / 2;
  const outline = (shares: readonly number[]) =>
    shares
      .map((share, index) => {
        // Never less than a pixel either side: silence is a thread, not a gap.
        const top = snap(middle - Math.max(1, share * middle));
        return `M${index * step} ${top}h${bar}V${height - top}h${-bar}z`;
      })
      .join('');
  const bars = songWaveBars(wave, lane, count, durationMs, loudest);
  return {
    peaks: outline(bars.map(({ peak }) => peak)),
    body: outline(bars.map(({ rms }) => rms)),
  };
};

/**
 * One lane, filled to its RMS and paler to its peaks: what is to come, and
 * over it what was heard, uncovered as far as the song has got.
 *
 * Its shape is drawn once a song and a size. The song playing on moves one
 * number of the style above it, so nothing here is worked out again as it does.
 */
const WaveLane = memo(function WaveLane({
  wave,
  lane,
  loudest,
  durationMs,
}: {
  wave: ISongWave;
  lane: ISongWaveLane;
  loudest: number;
  durationMs: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [box, setBox] = useState<IBox>({ width: 0, height: 0 });
  useEffect(() => {
    const element = ref.current;
    if (!element) {
      return undefined;
    }
    const observer = new ResizeObserver(() => {
      setBox({ width: element.clientWidth, height: element.clientHeight });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const { peaks, body } = useMemo(
    () => outlinesOf(wave, lane, loudest, durationMs, box),
    [wave, lane, loudest, durationMs, box],
  );
  const both = (
    <>
      <span
        className="seek-wave__peaks"
        style={{ clipPath: `path('${peaks}')` }}
      />
      <span
        className="seek-wave__body"
        style={{ clipPath: `path('${body}')` }}
      />
    </>
  );
  return (
    <span className="seek-wave__lane" ref={ref}>
      {both}
      <span className="seek-wave__heard">{both}</span>
    </span>
  );
});

/**
 * Each channel of a song that has more than the two the player plays, by name:
 * what the centre does, and what only the surrounds have.
 *
 * Over the bar, under the pointer, and not in it: six lanes in the height of
 * the one there would be six stripes with no room for whose they are.
 */
export const SeekWaveChannels = ({
  wave,
  durationMs,
}: {
  wave: ISongWave;
  durationMs: number;
}) => {
  // Against the loudest of them all, so that how loud each is beside the
  // others is what the lanes show.
  const loudest = useMemo(() => loudestOf(wave.channels), [wave]);
  return (
    <span className="seek-wave__channels">
      {wave.channels.map((lane, index) => (
        <span
          className="seek-wave__channel"
          // eslint-disable-next-line react/no-array-index-key -- a file's channels are a fixed list, and two of them may share a name
          key={index}
        >
          <WaveLane
            wave={wave}
            lane={lane}
            loudest={loudest}
            durationMs={durationMs}
          />
          <b>{lane.name}</b>
        </span>
      ))}
    </span>
  );
};

/**
 * The song's wave behind its line, for a song whose file can be read.
 *
 * THE LINE STAYS AND IS WHAT IS USED: the range input is on top, over the
 * whole of the wave, with its track taken off and its thumb thinned to the
 * playhead. A click, a drag, the arrow keys and a screen reader find exactly
 * what they always did. The wave is a picture, and hidden from the last two.
 *
 * NOTHING MOVES WHEN IT ARRIVES. The box is the wave's from the start and the
 * line stands in the middle of it; the wave opens out of the line, in place.
 */
const SeekWave = ({
  wave,
  durationMs,
  positionMs,
  children,
  above,
}: ISeekWaveProps) => {
  /** Where the pointer is along the song, 0 to 1; nothing when it is away. */
  const [near, setNear] = useState<number>();
  const loudest = useMemo(() => (wave ? loudestOf([wave.heard]) : 0), [wave]);
  const follow = (event: PointerEvent<HTMLSpanElement>) => {
    const { left, width } = event.currentTarget.getBoundingClientRect();
    setNear(
      width > 0
        ? Math.min(1, Math.max(0, (event.clientX - left) / width))
        : undefined,
    );
  };
  const heard = durationMs > 0 ? Math.min(1, positionMs / durationMs) : 0;
  const isDrawn = wave !== undefined && durationMs > 0;

  return (
    <span
      className={`seek-wave${isDrawn ? ' is-drawn' : ''}`}
      style={
        {
          '--seek-heard': `${heard * 100}%`,
          '--seek-near': `${(near ?? 0) * 100}%`,
          '--seek-share': near ?? 0,
        } as CSSProperties
      }
      onPointerMove={isDrawn ? follow : undefined}
      onPointerLeave={() => setNear(undefined)}
    >
      {isDrawn && (
        <span className="seek-wave__picture" aria-hidden="true">
          <WaveLane
            wave={wave}
            lane={wave.heard}
            loudest={loudest}
            durationMs={durationMs}
          />
        </span>
      )}
      {children}
      {isDrawn && near !== undefined && (
        <span className="seek-wave__near" aria-hidden="true">
          <span className="seek-wave__hand" />
          <span className="seek-wave__over">
            {above}
            <span className="seek-wave__time">
              {formatDuration(near * durationMs)}
            </span>
          </span>
        </span>
      )}
    </span>
  );
};

export default SeekWave;
