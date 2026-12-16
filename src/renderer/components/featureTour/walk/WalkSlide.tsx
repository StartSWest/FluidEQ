/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import {
  useMemo,
  useState,
  type ComponentType,
  type CSSProperties,
} from 'react';
import MenuIcon from '../../../icons/MenuIcon';
import { prefersReducedMotion } from '../../../utils/bandReveal';
import { useTranslation } from '../../../utils/I18nContext';
import type { TLitKey, TLitPrefix } from '../LitSlide';
import { TourClock } from '../useTourFrames';
import useWalk from './useWalk';
import WalkFigure, { type IWalkDrawingProps } from './WalkFigure';
import {
  WALK_PACE,
  pointSeconds,
  type IWalkShot,
  type TWalkPoint,
} from './walkShots';

const POINTS: readonly TWalkPoint[] = [1, 2, 3];

/**
 * Plays to their end the picture's motions that end - a card fading in, the
 * camera on its way, a press - before the pause holds what is left. The
 * pause stops every motion where it is, and a card the walk had just
 * brought in was held at the first frame of its fade: the picture went
 * blank but for the step's line (2026-12-16, pausing right after pressing a
 * step). What loops - the needles, the music - stands where it is.
 */
const finishEntrances = (figure: HTMLElement | null) => {
  (figure?.getAnimations?.({ subtree: true }) ?? []).forEach((motion) => {
    const timing = motion.effect?.getComputedTiming();
    if (
      timing &&
      timing.iterations !== Infinity &&
      motion.playState === 'running'
    ) {
      motion.finish();
    }
  });
};

interface IWalkSlideProps {
  prefix: TLitPrefix;
  /** Closes the tour where the feature is. */
  onOpen: () => void;
  Drawing: ComponentType<IWalkDrawingProps>;
  shots: readonly IWalkShot[];
  /** The moment it stands on with the app's Animations off. */
  still: number;
  width: number;
  height: number;
}

/**
 * A 2.7 slide that walks its feature (Ivan, 2026-12-11: "show real interface
 * on each case and be more clear on how the feature work"): the app's own
 * window in the picture, and three steps under it, the one being told lit
 * and filling as it goes. A step can be pressed, and the walk goes on from
 * there; the picture can be pressed, and it stands as it is until it is
 * pressed again ("or user can pause them").
 */
export default function WalkSlide({
  prefix,
  onOpen,
  Drawing,
  shots,
  still,
  width,
  height,
}: IWalkSlideProps) {
  const { t } = useTranslation();
  const key = (suffix: TLitKey) => `${prefix}.${suffix}` as const;
  const [isPaused, setPaused] = useState(false);
  const clock = useMemo(() => ({ isPaused, pace: WALK_PACE }), [isPaused]);
  const { shot, run, go } = useWalk(shots, still, clock);
  const { point: current } = shots[shot];

  return (
    <div
      className={`tour-slide tour-lit tour-walk${isPaused ? ' is-paused' : ''}`}
    >
      <header className="tour-walk__head">
        <div className="tour-walk__words">
          <span className="tour-slide__kicker">{t(key('kicker'))}</span>
          <h3 className="tour-slide__title">{t(key('title'))}</h3>
          <p className="tour-slide__lead">{t(key('lead'))}</p>
        </div>
        <button type="button" className="button small subtle" onClick={onOpen}>
          {t(key('open'))}
        </button>
      </header>

      <figure
        className="tour-lit__figure tour-walk__figure"
        style={{ '--walk-pace': WALK_PACE } as CSSProperties}
      >
        <TourClock.Provider value={clock}>
          <WalkFigure
            Drawing={Drawing}
            shots={shots}
            shot={shot}
            width={width}
            height={height}
          />
        </TourClock.Provider>
        {/* The whole picture, as a film is pressed; its mark in the corner
            says what the press does. Nothing to pause with Animations off. */}
        {!prefersReducedMotion() && (
          <button
            type="button"
            className="tour-walk__pause"
            aria-label={t(isPaused ? 'library.play' : 'library.pause')}
            title={t(isPaused ? 'library.play' : 'library.pause')}
            onClick={(event) => {
              if (!isPaused) {
                finishEntrances(event.currentTarget.parentElement);
              }
              setPaused((paused) => !paused);
            }}
          >
            <span>
              <MenuIcon name={isPaused ? 'play' : 'pause'} />
            </span>
          </button>
        )}
      </figure>

      <ol className="tour-walk__steps">
        {POINTS.map((point) => {
          const isOn = point === current;
          return (
            <li key={point} className="tour-walk__step">
              <button
                type="button"
                className={isOn ? 'is-on' : undefined}
                aria-current={isOn ? 'step' : undefined}
                onClick={() => {
                  setPaused(false);
                  go(point);
                }}
              >
                <span className="tour-walk__track" aria-hidden="true">
                  {isOn && (
                    <i
                      key={run}
                      style={{
                        animationDuration: `${pointSeconds(shots, point) * WALK_PACE}s`,
                      }}
                    />
                  )}
                </span>
                <span className="tour-lit__number" aria-hidden="true">
                  {point}
                </span>
                <span>{t(key(`point${point}`))}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
