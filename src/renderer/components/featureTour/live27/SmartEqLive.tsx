/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { scaleLinear, scaleLog } from 'd3';
import { useState } from 'react';
import type {
  ISoundDraftCard,
  TSoundCard,
} from '../../../../common/soundChat/soundChat';
import { DSP_PRESETS } from '../../../../common/dsp/presets';
import type { TranslationKey } from '../../../../common/i18n';
import type {
  IDustReading,
  IDustSource,
  TDustCurve,
} from '../../../graph/dustSource';
import SmartEqDust from '../../../graph/SmartEqDust';
import MenuIcon from '../../../icons/MenuIcon';
import VoicingIcon from '../../../icons/VoicingIcon';
import SoundStepCard from '../../../soundChat/SoundStepCard';
import { useTranslation } from '../../../utils/I18nContext';
import RichPick from '../../../widgets/RichPick';
import useTourFrames from '../useTourFrames';
import '../../../styles/SoundCard.scss';
import '../../../styles/SoundChat.scss';
import '../../../styles/SmartEq.scss';

/**
 * Smart EQ making a whole preset for a made-up record: the points gathering
 * over a graph while it measures and closing into the preset's curve - the
 * graph's own drawing of it (`SmartEqDust`), handed a measurement made here
 * - then the style and the retouches, one pressed a moment later, and the
 * draft's card with each change and why (`SoundStepCard`). The controls and
 * the keys are `SmartEqPane`'s markup: that pane reads the listener's own
 * run, and a picture must never show it.
 */

const MINUS = String.fromCharCode(0x2212);
const SONG = 'Midnight Avenue';
const WIDTH = 480;
const HEIGHT = 190;
const LEVEL = 9;

const CYCLE = 13;
const MEASURED_AT = 3.4;
const HELD_AT = 4.2;
const RETOUCHED_AT = 8.6;

const xScale = scaleLog().domain([20, 20000]).range([0, WIDTH]);
const yScale = scaleLinear().domain([-LEVEL, LEVEL]).range([HEIGHT, 0]);

/** A hill of `gain` dB round `hz`, `wide` octaves to each side. */
const hill = (hz: number, at: number, gain: number, wide: number) =>
  gain * Math.exp(-((Math.log2(hz / at) / wide) ** 2));
const madeAt = (hz: number) =>
  hill(hz, 80, 3.2, 1.2) +
  hill(hz, 330, -2.6, 0.8) +
  hill(hz, 3200, -2.1, 0.7) +
  hill(hz, 11000, 2.8, 1);
/** The same with Warmer pressed: more low mids, less top. */
const warmerAt = (hz: number) =>
  madeAt(hz) + hill(hz, 200, 1.8, 1.4) - hill(hz, 9000, 2, 1.6);

const curveOf =
  (gainAt: (hz: number) => number): TDustCurve =>
  (frequencies, into) =>
    frequencies.forEach((hz, index) => {
      // eslint-disable-next-line no-param-reassign -- written into, as every dust curve is
      into[index] = gainAt(hz);
    });
const MADE = curveOf(madeAt);

const pathOf = (gainAt: (hz: number) => number) =>
  Array.from({ length: 131 }, (_, index) => {
    const x = (index / 130) * WIDTH;
    const y = yScale(gainAt(xScale.invert(x)));
    return `${index === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
  }).join(' ');
const MADE_PATH = pathOf(madeAt);
const WARMER_PATH = pathOf(warmerAt);

const RANGES = [60, 150, 400, 1000, 2500, 6000, 12000];

/** A measurement this drawing makes up, told to the dust as it changes. */
const createDust = () => {
  let reading: IDustReading = {
    phase: 'idle',
    ranges: [],
    holdId: 0,
    departId: 0,
  };
  const listeners = new Set<() => void>();
  const source: IDustSource = {
    read: () => reading,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
  return {
    source,
    say: (next: Partial<IDustReading>) => {
      reading = { ...reading, ...next };
      listeners.forEach((listener) => listener());
    },
    read: source.read,
  };
};

/** Where the run is `at` seconds into its turn. */
const momentAt = (at: number) => {
  if (at < MEASURED_AT) {
    return Math.round((at / MEASURED_AT) * 20) * 5;
  }
  if (at < HELD_AT) {
    return 'checking' as const;
  }
  return at < RETOUCHED_AT ? ('made' as const) : ('warmer' as const);
};

const RETOUCHES: readonly (readonly [
  TranslationKey,
  TranslationKey,
  TranslationKey,
])[] = [
  [
    'smartPreset.retouch.tone',
    'smartPreset.retouch.warmer',
    'smartPreset.retouch.brighter',
  ],
  [
    'smartPreset.retouch.bass',
    'smartPreset.retouch.lessBass',
    'smartPreset.retouch.moreBass',
  ],
  [
    'smartPreset.retouch.strength',
    'smartPreset.retouch.gentler',
    'smartPreset.retouch.stronger',
  ],
];

const nothing = () => undefined;

export default function SmartEqLive() {
  const { t } = useTranslation();
  const [dust] = useState(createDust);
  const [moment, setMoment] = useState<ReturnType<typeof momentAt>>('made');
  useTourFrames(
    (seconds) => {
      const at = seconds % CYCLE;
      const next = momentAt(at);
      setMoment((before) => (before === next ? before : next));
      const isHeld = at >= HELD_AT;
      const was = dust.read();
      if (isHeld) {
        // Never from a standing start: with Animations off this is the one
        // frame there is, and it is the preset's line alone.
        if (was.phase === 'listening') {
          dust.say({ phase: 'held', holdId: was.holdId + 1 });
        }
        return;
      }
      dust.say({
        phase: 'listening',
        curve: MADE,
        // The bass is heard first and the top last, each gathering slowly.
        ranges: RANGES.map((centreFrequency, index) => ({
          centreFrequency,
          confidence: Math.max(0, Math.min(1, (at - index * 0.28) / 2.4)),
        })),
      });
    },
    { fps: 10, still: RETOUCHED_AT - 1 },
  );

  const isMade = moment === 'made' || moment === 'warmer';
  let chip = t('smartPreset.graph.done');
  if (typeof moment === 'number') {
    chip = t('smartPreset.graph.measuring', { percent: String(moment) });
  } else if (moment === 'checking') {
    chip = t('smartPreset.graph.checking');
  }

  const draft: ISoundDraftCard = {
    card: 'draft',
    name: SONG,
    basis: 'measured',
    rows: [
      {
        what: t('dsp.curve.title'),
        detail: '80 Hz',
        from: '0.0',
        to: '+3.2',
        why: t('smartPreset.why.lack', { db: '3.4' }),
        down: false,
      },
      {
        what: t('dsp.curve.title'),
        detail: '330 Hz',
        from: '0.0',
        to: `${MINUS}2.6`,
        why: t('smartPreset.why.excess', { db: '2.9' }),
        down: true,
      },
      {
        what: t('dsp.exciter.title'),
        from: t('soundChat.row.on'),
        to: t('soundChat.row.off'),
        why: t('smartPreset.why.bright', { db: '2.2' }),
        down: true,
      },
    ],
    check: {
      title: SONG,
      truePeakDbtp: -1.2,
      crestDb: 11.4,
      againstBeforeLu: 0.2,
    },
    curveOnly: false,
  };
  const card: TSoundCard = draft;

  return (
    <div className="tour-live27-smart">
      <div className="tour-live27-smart__left">
        <div
          className="tour-live27-smart__graph"
          style={{ width: WIDTH, height: HEIGHT }}
        >
          <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} aria-hidden="true">
            {[-6, 0, 6].map((db) => (
              <g key={db}>
                <line x1={0} x2={WIDTH} y1={yScale(db)} y2={yScale(db)} />
                <text x={8} y={yScale(db) - 4}>
                  {db > 0 ? `+${db}` : `${db}`.replace('-', MINUS)} dB
                </text>
              </g>
            ))}
            {[50, 100, 200, 500, 1000, 2000, 5000, 10000].map((hz) => (
              <g key={hz}>
                <line x1={xScale(hz)} x2={xScale(hz)} y1={0} y2={HEIGHT} />
                <text x={xScale(hz) + 4} y={HEIGHT - 6}>
                  {hz >= 1000 ? `${hz / 1000}k` : hz}
                </text>
              </g>
            ))}
            <path
              className={`tour-live27-smart__line${isMade ? ' is-on' : ''}`}
              d={moment === 'warmer' ? WARMER_PATH : MADE_PATH}
            />
          </svg>
          <SmartEqDust
            xScale={xScale}
            yScale={yScale}
            width={WIDTH}
            height={HEIGHT}
            offsetLeft={0}
            offsetTop={0}
            plotLeft={0}
            plotRight={WIDTH}
            plotBottom={HEIGHT}
            source={dust.source}
          />
          <span className="tour-live27-smart__chip">
            <i aria-hidden="true" />
            {t('smartPreset.title')} · {chip}
          </span>
        </div>
        <div className="sound-card smart-eq__controls">
          <div className="smart-eq__row">
            <span className="smart-eq__label">
              {t('smartPreset.style.label')}
            </span>
            <RichPick
              entries={DSP_PRESETS.filter(({ id }) => id === 'rock').map(
                (preset) => ({
                  id: preset.id,
                  name: t(preset.labelKey as TranslationKey),
                  hint: '',
                  group: '',
                  icon: (
                    <VoicingIcon
                      profileId={preset.id}
                      className="rich-pick__glyph"
                    />
                  ),
                }),
              )}
              groupLabel={() => ''}
              activeId="rock"
              onPick={nothing}
              placeholder={t('smartPreset.style.none')}
              triggerAriaLabel={t('smartPreset.style.label')}
              triggerTitle={t('smartPreset.style.hint')}
              placeholderIcon={<VoicingIcon className="rich-pick__glyph" />}
              className="smart-eq__style"
            />
            <small>{t('smartPreset.style.fromTags')}</small>
          </div>
          {RETOUCHES.map(([label, ...options], row) => (
            <div key={label} className="smart-eq__row">
              <span className="smart-eq__label">{t(label)}</span>
              <div className="segmented">
                {options.map((option, at) => (
                  <button
                    key={option}
                    type="button"
                    className={`segmented__option${
                      moment === 'warmer' && row === 0 && at === 0
                        ? ' is-selected'
                        : ''
                    }`}
                  >
                    {t(option)}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className={`tour-live27-smart__draft${isMade ? ' is-on' : ''}`}>
        <SoundStepCard card={card} actions={false} />
        <div className="sound-card__actions">
          <div className="segmented">
            <button type="button" className="segmented__option">
              {t('soundChat.draft.hearBefore')}
            </button>
            <button type="button" className="segmented__option is-selected">
              {t('soundChat.draft.hearDraft')}
            </button>
          </div>
          <button type="button" className="button small">
            <MenuIcon name="save" />
            {t('soundChat.draft.keepSong')}
          </button>
        </div>
      </div>
    </div>
  );
}
