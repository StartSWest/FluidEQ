/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { type RefObject, useCallback, useEffect, useMemo, useRef } from 'react';
import {
  useLiveAudioCapture,
  useLiveAudioControl,
  useLiveAudioFrameListener,
  useLiveAudioFrames,
} from '../../audio/LiveAudioContext';
import { createChannelReader } from '../../audio/channelReader';
import useShownChannels from '../../audio/shownChannels';
import LiveFigure from '../../components/LiveFigure';
import { createSteadyReading } from '../../dsp/steadyReading';
import { useWornLooks } from '../../store/wornLooks';
import { useTranslation } from '../../utils/I18nContext';
import { useIsRootEuphoric } from '../../utils/euphoriaMode';
import writeLiveText from '../../utils/liveText';
import { useRainbowStops } from '../../utils/rainbowPalette';
import { readSurface, useLiveSurface } from '../../utils/theme';
import useSmoothFrames from '../../utils/useSmoothFrames';
import type { ILiveFrame } from '../liveFrameReader';
import { LEVEL_FLOOR_DB, type IOutputLevel } from '../outputLevel';
import {
  advanceRms,
  averageAmplitudeOf,
  createRmsFollower,
} from '../outputRms';
import { bodyStops } from './meterPaint';
import {
  FIELD_DIRECTIONS,
  createStereoField,
  levelFieldPower,
  readFieldPower,
} from './stereoField';
import { paintStereoField } from './stereoFieldPaint';
import { SurroundRing, SurroundSource } from './SurroundRing';
import { createSurroundField } from './surroundField';
import { paintSurroundField } from './surroundFieldPaint';
import '../../styles/StereoFieldMeter.scss';

/** The canvas's room round the face, as `StereoFieldMeter.scss` lays it. */
const MARGIN = 4;

/** What a figure prints while nothing is captured. */
const NO_READING = '–';
const WIDEST = ['-00.0', NO_READING];

/** The rings inside the rim, every twelve decibels, by their share of it. */
const RINGS = [
  { share: 0.25, says: '-36' },
  { share: 0.5, says: '-24' },
  { share: 0.75, says: '-12' },
] as const;

const SPOKES = [45, 90, 135] as const;

const arc = (share: number) => {
  const r = 100 * share;
  return `M${100 - r} 100A${r} ${r} 0 0 1 ${100 + r} 100`;
};

const spoke = (degrees: number, from: number) => {
  const turn = (degrees * Math.PI) / 180;
  const at = (share: number) =>
    `${(100 - Math.cos(turn) * 100 * share).toFixed(2)} ${(100 - Math.sin(turn) * 100 * share).toFixed(2)}`;
  return `M${at(from)}L${at(1)}`;
};

/** What does not move: the rim, its rings and where the middle is. */
const Face = () => (
  <svg
    className="stereo-field__face"
    viewBox="0 0 200 100"
    aria-hidden="true"
    focusable="false"
  >
    <path className="stereo-field__ground" d={`${arc(1)}Z`} />
    {RINGS.map(({ share }) => (
      <path key={share} className="stereo-field__ring" d={arc(share)} />
    ))}
    {SPOKES.map((degrees) => (
      <path
        key={degrees}
        className="stereo-field__ring"
        d={spoke(degrees, 0.25)}
      />
    ))}
    <path className="stereo-field__rim" d={`${arc(1)}Z`} />
  </svg>
);

const Channel = ({
  name,
  textRef,
}: {
  name: string;
  textRef: RefObject<HTMLSpanElement | null>;
}) => (
  <span className="stereo-field__channel">
    <span className="stereo-field__name">{name}</span>
    <LiveFigure
      className="stereo-field__figure"
      widest={WIDEST}
      textRef={textRef}
    >
      {NO_READING}
    </LiveFigure>
  </span>
);

/** One channel's RMS in figures, one every quarter of a second. */
const createChannelFigure = () => {
  const follower = createRmsFollower();
  const steady = createSteadyReading('mean');
  return (now: number, amplitude: number, elapsedMs: number) => {
    const db = advanceRms(follower, amplitude, elapsedMs);
    if (db <= LEVEL_FLOOR_DB) {
      steady.reset();
      return { isHeard: false, text: NO_READING };
    }
    return { isHeard: true, text: steady.sample(now, db)?.toFixed(1) };
  };
};

const averageOf = (
  fresh: ILiveFrame | undefined,
  levels: readonly IOutputLevel[],
  channel: number,
): number => {
  const averages = fresh?.channelAverages;
  if (averages?.length) {
    return averages[channel] ?? averages[0];
  }
  const level = levels[channel] ?? levels[0];
  return level ? averageAmplitudeOf(level) : 0;
};

/**
 * THE SECOND METER, at the foot of the sound panel (Ivan, 2026-12-24: "make
 * the default undressed window also show the second meter in the right below
 * the output, also Blued Steel"). It reads what the left column cannot: where
 * the sound stands between left and right, and how loud it is there
 * (`stereoField.ts`).
 *
 * Drawn as the column's meter is: from the capture at this very frame, at the
 * window's own pace, and not at all once the sound and its held line are gone.
 * What stands still is laid out by the page and takes its colours there.
 *
 * While 5.1 or 7.1 sounds, or the output is one, the half circle closes round
 * the listener and shows each speaker (`shownChannels.ts`); left and right stay
 * under it where they were, still what the output plays.
 */
const StereoFieldMeter = () => {
  const { t } = useTranslation();
  const shown = useShownChannels();
  const surround = useMemo(
    () =>
      shown && {
        reader: createChannelReader(shown),
        field: createSurroundField(shown.names),
      },
    [shown],
  );
  const surroundRef = useRef(surround);
  surroundRef.current = surround;
  useLiveAudioCapture();
  const frames = useLiveAudioFrames();
  const { readFrame } = useLiveAudioControl();
  const readFrameRef = useRef(readFrame);
  readFrameRef.current = readFrame;
  // A theme's own inks where one is worn: a visualizer's rainbow came out olive
  // on Blued Steel. The column wears the theme's drawing there, not a rainbow.
  const isColourful = useIsRootEuphoric();
  const isRainbow = useWornLooks().theme === undefined && isColourful;
  const isRainbowRef = useRef(isRainbow);
  isRainbowRef.current = isRainbow;

  const fieldRef = useRef(createStereoField());
  const powerRef = useRef(new Float32Array(FIELD_DIRECTIONS));
  const readAtRef = useRef<number | undefined>(undefined);
  const figuresRef = useRef([createChannelFigure(), createChannelFigure()]);
  const leftRef = useRef<HTMLSpanElement>(null);
  const rightRef = useRef<HTMLSpanElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const boxRef = useRef({ width: 0, height: 0 });

  const drawFrame = useCallback(
    (elapsedMs: number): boolean => {
      const canvas = canvasRef.current;
      const context = canvas?.getContext('2d');
      const box = boxRef.current;
      const radius = box.width / 2 - MARGIN;
      if (!canvas || !context || radius <= 0) {
        return false;
      }
      const fresh = readFrameRef.current();
      const { outputLevels } = frames.read();
      const samples = fresh?.channelSamples;
      const round = surroundRef.current;
      let isMoving = false;
      if (round) {
        isMoving = round.field.advance(round.reader.read(elapsedMs), elapsedMs);
      } else if (samples?.length) {
        // The same block again, on a display faster than the sound's own.
        if (fresh?.audioMs !== readAtRef.current) {
          readAtRef.current = fresh?.audioMs;
          readFieldPower(
            samples[0],
            samples[1] ?? samples[0],
            powerRef.current,
          );
        }
      } else {
        readAtRef.current = undefined;
        levelFieldPower(outputLevels, powerRef.current);
      }
      if (!round) {
        isMoving = fieldRef.current.advance(powerRef.current, elapsedMs);
      }

      const now = performance.now();
      let isHeard = false;
      [leftRef, rightRef].forEach((text, channel) => {
        const figure = figuresRef.current[channel](
          now,
          averageOf(fresh, outputLevels, channel),
          elapsedMs,
        );
        isHeard ||= figure.isHeard;
        if (figure.text !== undefined) {
          writeLiveText(text.current, figure.text);
        }
      });

      const ratio = window.devicePixelRatio || 1;
      const width = Math.round(box.width * ratio);
      const height = Math.round(
        (round ? box.height : radius + MARGIN * 2) * ratio,
      );
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      const inks = {
        stops: bodyStops(isRainbowRef.current),
        isAcross: isRainbowRef.current,
        mark: readSurface('--accent-light', '#c8fff8'),
      };
      if (round) {
        paintSurroundField(
          context,
          round.field,
          { ...box, margin: MARGIN, ratio },
          inks,
        );
        round.reader.drawn(isMoving, isHeard, elapsedMs);
      } else {
        paintStereoField(
          context,
          fieldRef.current,
          { radius, margin: MARGIN, ratio },
          inks,
        );
      }
      return isMoving || isHeard;
    },
    [frames],
  );

  const kickFrames = useSmoothFrames(drawFrame, {
    isEnabled: true,
    target: canvasRef,
  });

  useLiveAudioFrameListener(kickFrames);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof ResizeObserver === 'undefined') {
      return undefined;
    }
    const observer = new ResizeObserver((entries) => {
      const box = entries[entries.length - 1]?.contentRect;
      if (box) {
        boxRef.current = { width: box.width, height: box.height };
        kickFrames();
      }
    });
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [kickFrames]);

  // Its colours, for a window that changes them while nothing plays.
  const accent = useLiveSurface('--accent', '');
  const light = useLiveSurface('--accent-light', '');
  const rainbow = useRainbowStops();
  useEffect(() => {
    kickFrames();
  }, [accent, isRainbow, kickFrames, light, rainbow, surround]);

  const label = t(shown ? 'graph.channels.aria' : 'graph.field.aria');
  return (
    <div
      className={`stereo-field${shown ? ' is-surround' : ''}`}
      role="img"
      aria-label={label}
      title={label}
    >
      <div className={shown ? 'surround-field' : 'stereo-field__dial'}>
        {shown ? <SurroundRing names={shown.names} /> : <Face />}
        <canvas
          ref={canvasRef}
          className="stereo-field__canvas"
          aria-hidden="true"
        />
      </div>
      {!shown && (
        <div className="stereo-field__scale" aria-hidden="true">
          {RINGS.map(({ share, says }) => (
            <span key={says} style={{ left: `${50 + share * 50}%` }}>
              {says}
            </span>
          ))}
          <span style={{ left: '100%' }}>0</span>
        </div>
      )}
      <div className="stereo-field__channels">
        <Channel name={t('graph.meter.left')} textRef={leftRef} />
        {shown && <SurroundSource shown={shown} />}
        <Channel name={t('graph.meter.right')} textRef={rightRef} />
      </div>
    </div>
  );
};

export default StereoFieldMeter;
