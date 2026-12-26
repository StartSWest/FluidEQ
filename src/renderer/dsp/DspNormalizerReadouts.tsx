/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The Normalizer page's live readings, each subscribed where it is drawn.
 *
 * The engine publishes these with every host frame, a hundred times a second.
 * Read once at the top of `DspNormalizerCard`, they re-rendered the whole
 * page on each frame — the mode switch, both dials and every label — to move
 * two bars and a handful of numbers. Here only the readings themselves redraw.
 */

import { type CSSProperties, useEffect, useRef, useState } from 'react';
import { ILibraryNormalizationAnalysis } from '../../common/library/types';
import LiveFigure from '../components/LiveFigure';
import { useTranslation } from '../utils/I18nContext';
import writeLiveText from '../utils/liveText';
import { startGraphLoop } from './graphLoop';
import {
  createMeterFall,
  createSteadyReading,
  type ISteadyReading,
} from './steadyReading';
import { readDspNormalizerMeter, useDspNormalizerMeterValue } from './store';

const LIVE_STATES = [
  'dsp.normalizer.off',
  'dsp.normalizer.livePeak',
  'dsp.normalizer.learning',
  'dsp.normalizer.holding',
  'dsp.normalizer.liveLeveling',
  'dsp.normalizer.liveLimited',
] as const;

const peakDb = (value: number) =>
  value > 0.000001 ? 20 * Math.log10(value) : -120;

/**
 * Where a bar's fill stands for a peak, on a track spanning -60 to +6 dBFS.
 *
 * Slid rather than sized: the fill keeps the track's whole width and is moved
 * left by what the peak falls short of, inside a track that clips it. A width
 * lays the meter's grid out, and the window up to its root with it; a
 * transform lays nothing out, and its transition can run off the main
 * thread. Slid rather than scaled because a scaled pill has its rounded end
 * squashed flat as the bar shortens — sliding keeps the end the shape it was.
 */
const fillAtDb = (db: number) =>
  `translateX(${Math.max(0, Math.min(100, ((db + 60) / 66) * 100)) - 100}%)`;

const meterFill = (value: number) => fillAtDb(peakDb(value));

const peakTextDb = (db: number) => `${Math.max(-120, db).toFixed(1)} dBFS`;

const peakText = (value: number) => peakTextDb(peakDb(value));

/** How fast a bar comes down once the sound has: a peak meter's fall. */
const BAR_FALL_DB_PER_SECOND = 26;

/** The scale under the bars: where each mark stands on the -60 to +6 track. */
const SCALE_DB = [-60, -48, -36, -24, -12, 0, 6] as const;

const scaleShare = (db: number) => (db + 60) / 66;
const scaleLeft = (db: number) => `${scaleShare(db) * 100}%`;

/** A bar's figure at its widest: a peak on the floor reads -120.0 dBFS. */
const PEAK_WIDEST = ['-000.0 dBFS'];

const analysisValue = (value: number | undefined, unit: string) =>
  value === undefined ? '—' : `${value.toFixed(1)} ${unit}`;

/** A full short-term window is required on both sides before comparing them. */
const liveLufs = (value: number | undefined) =>
  value === undefined || !Number.isFinite(value) || value <= -100
    ? '—'
    : analysisValue(value, 'LUFS');

/** What the engine's leveller is doing right now, under the FluidEQ Engine. */
export const DspNormalizerLiveState = () => {
  const { t } = useTranslation();
  const levelState = useDspNormalizerMeterValue((meter) => meter.levelState);
  return levelState === undefined ? null : (
    <>{t(LIVE_STATES[levelState] ?? 'dsp.normalizer.learning')}</>
  );
};

interface IDspNormalizerStatsProps {
  isLive: boolean;
  analysis: ILibraryNormalizationAnalysis | undefined;
}

type TMeter = ReturnType<typeof readDspNormalizerMeter>;

/** The four live figures: what each reads, how its quarter is said, its text. */
const LIVE_STATS: readonly {
  kind: 'peak' | 'mean';
  read: (meter: TMeter) => number | undefined;
  text: (value: number | undefined) => string;
}[] = [
  { kind: 'mean', read: (meter) => meter.inputLufs, text: liveLufs },
  { kind: 'mean', read: (meter) => meter.outputLufs, text: liveLufs },
  {
    kind: 'peak',
    read: (meter) => meter.inputTruePeakDb,
    text: (value) => analysisValue(value, 'dBTP'),
  },
  {
    kind: 'mean',
    read: (meter) => meter.appliedGainDb,
    text: (value) => analysisValue(value, 'dB'),
  },
];

/**
 * The gain applied to a Library file, which holds still for the whole song:
 * read as the text it is shown in, so a host frame that did not move it
 * renders nothing. Mounted only for a file; a live source's is written by the
 * readings' loop.
 */
const DspNormalizerFileGain = () => {
  const appliedGain = useDspNormalizerMeterValue((meter) =>
    analysisValue(meter.appliedGainDb, 'dB'),
  );
  return <dd>{appliedGain}</dd>;
};

/** Peak, loudness and the gain applied: measured live, or from the analysis. */
export const DspNormalizerStats = ({
  isLive,
  analysis,
}: IDspNormalizerStatsProps) => {
  const { t } = useTranslation();
  // As the page opens; from then on each is written by the loop below, one
  // figure a quarter of a second (`steadyReading.ts`), never by a render.
  const [opening] = useState(() => {
    const meter = readDspNormalizerMeter();
    return LIVE_STATS.map(({ read, text }) => text(read(meter)));
  });
  const figures = useRef<(HTMLElement | null)[]>([]);
  useEffect(() => {
    if (!isLive) {
      return undefined;
    }
    const readings: ISteadyReading[] = LIVE_STATS.map(({ kind }) =>
      createSteadyReading(kind),
    );
    const loop = startGraphLoop(
      () => {
        const now = performance.now();
        const meter = readDspNormalizerMeter();
        LIVE_STATS.forEach(({ read, text }, at) => {
          const figure = readings[at].sample(now, read(meter));
          if (figure !== undefined) {
            writeLiveText(figures.current[at], text(figure));
          }
        });
      },
      { onEngineGone: () => readings.forEach((reading) => reading.reset()) },
    );
    return () => loop.stop();
  }, [isLive]);
  const liveStat = (at: number) => (
    <dd
      ref={(element) => {
        figures.current[at] = element;
      }}
    >
      {opening[at]}
    </dd>
  );
  return (
    <dl className={`dsp-normalizer-stats${isLive ? ' is-live' : ''}`}>
      {isLive && (
        <>
          <div>
            <dt>{t('dsp.normalizer.inputLoudness')}</dt>
            {liveStat(0)}
          </div>
          <div>
            <dt>{t('dsp.normalizer.outputLoudness')}</dt>
            {liveStat(1)}
          </div>
        </>
      )}
      <div>
        <dt>{t('dsp.normalizer.measuredPeak')}</dt>
        {isLive ? (
          liveStat(2)
        ) : (
          <dd>{analysisValue(analysis?.truePeakDbtp, 'dBTP')}</dd>
        )}
      </div>
      {!isLive && (
        <>
          <div>
            <dt>{t('dsp.normalizer.foregroundLoudness')}</dt>
            <dd>{analysisValue(analysis?.maxShortTermLufs, 'LUFS')}</dd>
          </div>
          <div>
            <dt>{t('dsp.normalizer.measuredLoudness')}</dt>
            <dd>{analysisValue(analysis?.integratedLufs, 'LUFS')}</dd>
          </div>
        </>
      )}
      <div>
        <dt>{t('dsp.normalizer.appliedGain')}</dt>
        {isLive ? liveStat(3) : <DspNormalizerFileGain />}
      </div>
    </dl>
  );
};

/**
 * The gain the engine is applying, beside the meter's title, written by a
 * loop of its own and never through React.
 */
const gainText = (meter: TMeter) => `${meter.appliedGainDb.toFixed(1)} dB`;

const DspNormalizerAppliedGain = () => {
  // The same figure as the readings' own, at the same pace: said from every
  // host frame here it stood a tenth off the one beside it.
  const figure = useRef<HTMLSpanElement>(null);
  const [opening] = useState(() => gainText(readDspNormalizerMeter()));
  useEffect(() => {
    const reading = createSteadyReading('mean');
    const loop = startGraphLoop(
      () => {
        const gain = reading.sample(
          performance.now(),
          readDspNormalizerMeter().appliedGainDb,
        );
        if (gain !== undefined) {
          writeLiveText(figure.current, `${gain.toFixed(1)} dB`);
        }
      },
      { onEngineGone: reading.reset },
    );
    return () => loop.stop();
  }, []);
  return (
    <span className="dsp-band-spec" ref={figure}>
      {opening}
    </span>
  );
};

/** Each channel's two bars, and which of the meter's peaks each one draws. */
const BARS = [
  { kind: 'before', label: 'dsp.normalizer.before' },
  { kind: 'after', label: 'dsp.normalizer.after' },
] as const;

/** A bar's peak, from the input's for Before and the output's for After. */
const barPeak = (
  kind: (typeof BARS)[number]['kind'],
  channelIndex: number,
): number => {
  const meter = readDspNormalizerMeter();
  return (kind === 'before' ? meter.inputPeaks : meter.outputPeaks)[
    channelIndex
  ];
};

/**
 * The before and after bars for both channels.
 *
 * Drawn by the rack's frame loop (`graphLoop.ts`), which reads the meter at
 * the display's rate while the engine publishes and stops when it does not.
 * The whole meter used to re-render with every host frame, a hundred times a
 * second, and set a width on each of its four bars and new text in each of
 * its four figures: every one a layout of the grid it stands in and of the
 * window above it. Now the loop slides each fill (`meterFill`) and writes
 * each figure into a box of its own (`LiveFigure`), and the 70 ms transition,
 * on the transform now, eases the fill exactly as it eased the width.
 */
interface IDspNormalizerLiveMeterProps {
  /** The peak ceiling the stage holds, marked on every bar. */
  ceilingDbtp: number;
  /** The loudness it aims for, marked while its dial is in hand. */
  targetLufs: number;
}

export const DspNormalizerLiveMeter = ({
  ceilingDbtp,
  targetLufs,
}: IDspNormalizerLiveMeterProps) => {
  const { t } = useTranslation();
  // Four of each, channel by channel, Before before After.
  const fills = useRef<(HTMLSpanElement | null)[]>([]);
  const figures = useRef<(HTMLSpanElement | null)[]>([]);
  /**
   * The peaks as the meter opened on them, which is what it renders with.
   *
   * Placed there by React rather than by the loop's first frame so the bars
   * arrive where they belong: a fill put in place a frame after it was
   * inserted would slide there from empty. Handed the same values on every
   * render after, React never writes them back over the loop's.
   */
  const [opening] = useState(() =>
    (['L', 'R'] as const).flatMap((_channel, channelIndex) =>
      BARS.map(({ kind }) => barPeak(kind, channelIndex)),
    ),
  );
  useEffect(() => {
    // Each bar up at once and down at a meter's fall, and its figure the
    // highest peak of each quarter of a second: with every block's own peak
    // the bars shook and the digits could not be read.
    const falls = opening.map(() => createMeterFall(BAR_FALL_DB_PER_SECOND));
    const readings = opening.map(() => createSteadyReading('peak'));
    const loop = startGraphLoop(
      () => {
        const now = performance.now();
        (['L', 'R'] as const).forEach((_channel, channelIndex) => {
          BARS.forEach(({ kind }, barIndex) => {
            const at = channelIndex * BARS.length + barIndex;
            const db = peakDb(barPeak(kind, channelIndex));
            const shownDb = falls[at].step(now, db);
            const fill = fills.current[at];
            if (fill) {
              fill.style.transform = fillAtDb(shownDb);
              fill.classList.toggle('is-over', shownDb > 0);
            }
            const figure = readings[at].sample(now, db);
            if (figure !== undefined) {
              writeLiveText(figures.current[at], peakTextDb(figure));
            }
          });
        });
      },
      {
        onEngineGone: () => {
          falls.forEach((fall) => fall.reset());
          readings.forEach((reading) => reading.reset());
        },
      },
    );
    return () => loop.stop();
  }, [opening]);

  return (
    <section className="dsp-normalizer-live">
      <div className="dsp-band-head">
        <span className="dsp-band-title">{t('dsp.normalizer.liveMeter')}</span>
        <DspNormalizerAppliedGain />
      </div>
      <div
        className="dsp-normalizer-meter"
        aria-live="off"
        // Where the two settings stand along the bars, for the sheet that marks
        // them there (`_plainNormalizer.scss`).
        style={
          {
            '--normalizer-ceiling': scaleShare(ceilingDbtp),
            '--normalizer-target': scaleShare(targetLufs),
          } as CSSProperties
        }
      >
        {/* Each setting's figure over its mark, said while its dial is in
            hand; the line is kept at every moment, so nothing moves. */}
        <div className="dsp-normalizer-meter-marks" aria-hidden="true">
          <span className="is-ceiling">{ceilingDbtp.toFixed(1)} dBTP</span>
          <span className="is-target">{targetLufs.toFixed(1)} LUFS</span>
        </div>
        {(['L', 'R'] as const).map((channel, channelIndex) => (
          <div className="dsp-normalizer-meter-channel" key={channel}>
            <span className="dsp-normalizer-meter-channel-name">{channel}</span>
            {BARS.map(({ kind, label }, barIndex) => {
              const at = channelIndex * BARS.length + barIndex;
              const peak = opening[at];
              return (
                <div className="dsp-normalizer-meter-pair" key={kind}>
                  <span className="dsp-normalizer-meter-name">{t(label)}</span>
                  <span className="dsp-normalizer-meter-track">
                    <span
                      className={`dsp-normalizer-meter-fill is-${kind}${
                        peak > 1 ? ' is-over' : ''
                      }`}
                      style={{ transform: meterFill(peak) }}
                      ref={(element) => {
                        fills.current[at] = element;
                      }}
                    />
                    <span className="dsp-normalizer-meter-zero" />
                  </span>
                  <LiveFigure
                    className="dsp-normalizer-meter-value"
                    widest={PEAK_WIDEST}
                    textRef={(element) => {
                      figures.current[at] = element;
                    }}
                  >
                    {peakText(peak)}
                  </LiveFigure>
                </div>
              );
            })}
          </div>
        ))}
        {/* The track's own scale, under the bars it measures. Drawn where a
            page shows it (`_plainNormalizer.scss`). */}
        <div className="dsp-normalizer-meter-scale" aria-hidden="true">
          {SCALE_DB.map((db) => (
            <span key={db} style={{ left: scaleLeft(db) }}>
              {db > 0 ? `+${db}` : db}
            </span>
          ))}
        </div>
      </div>
      <p className="dsp-band-hint">{t('dsp.normalizer.liveMeterHint')}</p>
    </section>
  );
};
