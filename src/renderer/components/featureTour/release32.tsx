/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { TranslationKey } from '../../../common/i18n';
import AwayDrawing from '../../help/live/awayFigure';
import type { MenuIconName } from '../../icons/MenuIcon';
import { runsOnLinux } from '../../utils/platform';
import LitSlide from './LitSlide';
import MoreSlide from './MoreSlide';
import TourLiveFigure from './TourLiveFigure';
import type { ISlideActions } from './slides';

/**
 * 3.2 in What's New: the window put away, by the question it asks on the
 * desktop and the panel its answer is kept in, and the rest in a line each.
 */
export function AwaySlide({ actions }: { actions: ISlideActions }) {
  return (
    <LitSlide
      prefix="tour.v32.away"
      onOpen={actions.openOutOfSight}
      figure={
        <TourLiveFigure
          Drawing={AwayDrawing}
          width={960}
          height={340}
          marks={[
            { target: '.out-of-sight__always', side: 'corner' },
            { target: '.away-card', side: 'corner' },
            {
              target: '.out-of-sight__row:nth-child(2) .segmented',
              side: 'right',
            },
          ]}
        />
      }
    />
  );
}

/**
 * What 3.2 mended in the engine Windows runs: the one that stayed silent
 * there and its update, and microphones, which Linux's engine does not take.
 */
const WINDOWS_ENGINE: readonly (readonly [MenuIconName, TranslationKey])[] = [
  ['power', 'tour.v32.also.engine'],
  ['microphone', 'tour.v32.also.microphones'],
];

export function MoreSlide32() {
  return (
    <MoreSlide
      kicker="tour.v32.also"
      lines={[
        ...(runsOnLinux() ? [] : WINDOWS_ENGINE),
        ['layout', 'tour.v32.also.whole'],
        ['playlist', 'tour.v32.also.onePlayer'],
        ['theme', 'tour.v32.also.dress'],
        ['surround', 'tour.v32.also.outputs'],
        ['eqBars', 'tour.v32.also.presets'],
        ['away', 'tour.v32.also.disk'],
        ['image', 'tour.v32.also.newLooks'],
        ['sparkle', 'tour.v32.also.plus'],
      ]}
    />
  );
}
