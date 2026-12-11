/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { ComponentType } from 'react';
import { useTranslation } from '../../../utils/I18nContext';
import type { TLitKey, TLitPrefix } from '../LitSlide';
import useWalk from './useWalk';
import WalkFigure, { type IWalkDrawingProps } from './WalkFigure';
import { pointSeconds, type IWalkShot, type TWalkPoint } from './walkShots';

const POINTS: readonly TWalkPoint[] = [1, 2, 3];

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
 * there.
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
  const { shot, run, go } = useWalk(shots, still);
  const { point: current } = shots[shot];

  return (
    <div className="tour-slide tour-lit tour-walk">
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

      <figure className="tour-lit__figure">
        <WalkFigure
          Drawing={Drawing}
          shots={shots}
          shot={shot}
          width={width}
          height={height}
        />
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
                onClick={() => go(point)}
              >
                <span className="tour-walk__track" aria-hidden="true">
                  {isOn && (
                    <i
                      key={run}
                      style={{
                        animationDuration: `${pointSeconds(shots, point)}s`,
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
