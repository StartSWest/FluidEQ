/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { ISoundDraftCard } from '../../../../common/soundChat/soundChat';
import SmartEqControls from '../../../help/live/smartEqControls';
import MenuIcon from '../../../icons/MenuIcon';
import SoundStepCard from '../../../soundChat/SoundStepCard';
import { useTranslation } from '../../../utils/I18nContext';
import type { IWalkDrawingProps } from '../walk/WalkFigure';
import type { IWalkShot } from '../walk/walkShots';
import useSmartDust, { SMART_MADE, type TSmartMoment } from './smartMade';
import { MINUS, TUNE_ARTIST, TUNE_MEASURE, TUNE_SONG } from './tuneSong';
import TourDraftKeys from './window/TourDraftKeys';
import TourLibraryPage from './window/TourLibraryPage';
import TourMenuAt from './window/TourMenuAt';
import TourPane, { TourPaneKey } from './window/TourPane';
import TourSongMenu from './window/TourSongMenu';
import { TRANSPORT_HEIGHT } from './window/TourTransport';
import { TOUR_WINDOW } from './window/TourWindow';

/**
 * Smart EQ, walked in the Library (`soundChat/SmartEqPane.tsx`): asked for
 * from a song's right-click menu, the song measured in the pane that opens
 * beside the page while its points gather on the graph under it, the preset
 * made and retouched, and kept for the song. The points and the word over
 * them are the graph's own (`SmartEqDust`, `TuneDustChip`), the draft's
 * card the chat's own; the steps and the keys are the pane's markup, which
 * reads the listener's own run.
 */
const ROW = '.library-list__row[data-tour-row="1"]';
const LIST = `${ROW} .library-list__col--title, .library-list__menu`;
const CARD = '.smart-eq__controls';
const DRAFT = '.sound-card.is-draft, .smart-eq__foot';
export const SMART_SHOTS: readonly IWalkShot[] = [
  { point: 1, seconds: 2.2, spot: ROW, press: 'right' },
  {
    point: 1,
    seconds: 2.8,
    focus: LIST,
    spot: '[data-tour="smart"]',
    press: 'left',
  },
  { point: 2, seconds: 2.4, spot: '.sound-chat__progress, .smart-eq__steps' },
  {
    point: 2,
    seconds: 3.6,
    focus: '.tour-window__graph',
    spot: '.tour-window__graph .graph-plot',
  },
  // The points closing into the curve, the graph lit while they do.
  {
    point: 2,
    seconds: 1.2,
    focus: '.tour-window__graph',
    spot: '.tour-window__graph .graph-plot',
  },
  {
    point: 2,
    seconds: 3.2,
    focus: '.tour-window__graph',
    spot: '.tour-window__graph .graph-plot',
  },
  {
    point: 3,
    seconds: 3,
    focus: CARD,
    spot: `${CARD} .smart-eq__row:nth-child(2) .segmented__option:first-child`,
    press: 'left',
  },
  { point: 3, seconds: 2.8, focus: DRAFT, spot: '.sound-card.is-draft' },
  {
    point: 3,
    seconds: 3,
    focus: DRAFT,
    spot: '.smart-eq__foot .button.small:not(.subtle)',
    press: 'left',
  },
  { point: 3, seconds: 2.6, spot: '.wave-preset__plate' },
];
const MENU = 1;
const MEASURING = 2;
const CHECKING = 4;
const MADE = 5;
const WARMER = 7;
const KEPT = 9;
/** The preset made and playing, its Keep in view. */
export const SMART_STILL = 8;

const MEASURE_SECONDS = 5.6;

const momentAt = (shot: number): TSmartMoment => {
  if (shot < MEASURING) {
    return 'before';
  }
  if (shot < CHECKING) {
    return 'measuring';
  }
  return shot < MADE ? 'checking' : 'made';
};

const STEPS = [
  'smartPreset.step.measure',
  'smartPreset.step.style',
  'smartPreset.step.build',
  'smartPreset.step.check',
] as const;

/** How far the run has got, and its four steps. */
const Progress = ({ isChecking }: { isChecking: boolean }) => {
  const { t } = useTranslation();
  return (
    <>
      <div className="sound-chat__progress smart-eq__progress">
        <span className="sound-chat__progress-words">
          {t(
            isChecking
              ? 'smartPreset.progress.checking'
              : 'soundChat.progress.measuring',
            { title: TUNE_SONG },
          )}
        </span>
        <button type="button" className="button small subtle">
          {t('soundChat.progress.cancel')}
        </button>
        <span className="sound-chat__progress-bar" aria-hidden="true">
          <i
            key={String(isChecking)}
            className="tour-window__filling"
            style={{
              animationDuration: `calc(${isChecking ? 1.2 : MEASURE_SECONDS}s * var(--walk-pace, 1))`,
            }}
          />
        </span>
        <small>{t('soundChat.progress.note')}</small>
      </div>
      <ol className="smart-eq__steps">
        {STEPS.map((step, at) => {
          const now = isChecking ? 3 : 0;
          let state = '';
          if (at < now) {
            state = ' is-done';
          } else if (at === now) {
            state = ' is-now';
          }
          return (
            <li key={step} className={`smart-eq__step${state}`}>
              <span aria-hidden="true">{at + 1}</span>
              {t(step)}
            </li>
          );
        })}
      </ol>
    </>
  );
};

/** What the preset changes, each with its why. */
const useDraft = (): ISoundDraftCard => {
  const { t } = useTranslation();
  return {
    card: 'draft',
    name: TUNE_SONG,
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
    ],
    check: {
      title: TUNE_SONG,
      truePeakDbtp: -1.2,
      crestDb: 11.4,
      againstBeforeLu: 0.2,
    },
    curveOnly: false,
  };
};

const SmartPane = ({ shot }: { shot: number }) => {
  const { t } = useTranslation();
  const draft = useDraft();
  const isMade = shot >= MADE;
  return (
    <TourPane side="smart" top={0} bottom={TRANSPORT_HEIGHT - TOUR_WINDOW.edge}>
      <section className="studio-chat sound-chat">
        <header className="sound-chat__head">
          <span className="sound-chat__plan">{t('smartPreset.where')}</span>
          <TourPaneKey glyph="close" />
        </header>
        <div
          className={`smart-eq${shot >= WARMER ? ' tour-window__foot' : ''}`}
        >
          <p className="smart-eq__subject">
            <span className="sound-pins__chip">
              <MenuIcon name="song" />
              <span className="sound-pins__name">
                {`${TUNE_SONG} - ${TUNE_ARTIST}`}
              </span>
            </span>
          </p>
          {isMade ? (
            <>
              <SoundStepCard card={TUNE_MEASURE} />
              <SmartEqControls
                pressed={
                  shot >= WARMER ? 'smartPreset.retouch.warmer' : undefined
                }
              />
              <SoundStepCard card={draft} actions={false} />
            </>
          ) : (
            <Progress isChecking={shot >= CHECKING} />
          )}
        </div>
        {isMade && (
          <div className="smart-eq__foot">
            <TourDraftKeys state={shot >= KEPT ? 'kept' : 'draft'} />
          </div>
        )}
      </section>
    </TourPane>
  );
};

export default function SmartEqLive({ shot }: IWalkDrawingProps) {
  const { t } = useTranslation();
  const dust = useSmartDust(momentAt(shot), MEASURE_SECONDS);
  const isMade = shot >= MADE;
  return (
    <TourLibraryPage
      plays={1}
      preset={isMade ? TUNE_SONG : t('dsp.eqPreset.pop')}
      graph={{ dust, voicing: isMade ? SMART_MADE : undefined }}
      tune={{
        isOpen: shot >= MEASURING,
        isWorking: shot < MADE && shot >= MEASURING,
      }}
      pane={shot >= MEASURING ? <SmartPane shot={shot} /> : undefined}
      menu={
        shot === MENU && (
          <TourMenuAt target={ROW} at="press">
            <TourSongMenu page="song" own={TUNE_SONG} />
          </TourMenuAt>
        )
      }
    />
  );
}
