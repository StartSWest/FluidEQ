/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { DialogueDrawing } from '../../help/live/dspFigures';
import ThemeShowDrawing from '../../help/live/themeShowFigure';
import { openPlusPlace } from '../../plus/plusNavigation';
import LitSlide from './LitSlide';
import MoreSlide from './MoreSlide';
import TourLiveFigure from './TourLiveFigure';
import type { ISlideActions } from './slides';

/**
 * 3.1 in What's New: Dialogue, drawn by the stage's real bar and controls on
 * its Movie profile, and the theme show, by its own panel; then the rest in
 * a line each, the Studio's in the Scenes tab's own.
 */
export function DialogueSlide({ actions }: { actions: ISlideActions }) {
  return (
    <LitSlide
      prefix="tour.v31.dialogue"
      onOpen={() => actions.openTab('dsp')}
      figure={
        <TourLiveFigure
          Drawing={DialogueDrawing}
          width={1000}
          height={420}
          marks={[
            { target: '.dsp-dialogue-bar .dsp-eq-preset-label', side: 'top' },
            { target: '.dsp-dialogue-part:nth-child(1) .knob' },
            { target: '.dsp-dialogue-part:nth-child(2) .knob' },
          ]}
        />
      }
    />
  );
}

/** The theme show, drawn by its own panel beside a window that changes theme. */
export function ThemeShowSlide({ actions }: { actions: ISlideActions }) {
  return (
    <LitSlide
      prefix="tour.v31.show"
      onOpen={() => {
        openPlusPlace('theme');
        actions.openTab('community');
      }}
      figure={
        <TourLiveFigure
          Drawing={ThemeShowDrawing}
          width={1100}
          height={520}
          marks={[
            { target: '.theme-show-stage__keys .is-main', side: 'top' },
            { target: '.theme-show-every', side: 'right' },
            { target: '.theme-show-row:nth-child(2) .theme-show-row__grip' },
          ]}
        />
      }
    />
  );
}

export function MoreSoundSlide31() {
  return (
    <MoreSlide
      kicker="tour.v31.also"
      lines={[
        ['theme', 'tour.v31.also.graphs'],
        ['layout', 'tour.v31.also.themesWhole'],
        ['sparkle', 'tour.v31.also.youtube'],
        ['playlist', 'tour.v31.also.karaoke'],
        ['layout', 'tour.v31.also.dspBar'],
        ['eqBars', 'tour.v31.also.meters'],
        ['surround', 'tour.v31.also.rooms'],
        ['theme', 'tour.v31.also.themes'],
        ['power', 'tour.v31.also.assistant'],
        ['sparkle', 'tour.v31.also.pet'],
        ['theme', 'tour.v31.also.themeStep'],
        ['album', 'tour.v31.also.before'],
        ['theme', 'tour.v31.also.seasonLights'],
      ]}
    />
  );
}

export function MoreScenesSlide31() {
  return (
    <MoreSlide
      kicker="tour.v31.also"
      lines={[
        ['theme', 'tour.v31.alsoScenes.dress'],
        ['bell', 'tour.v31.alsoScenes.publish'],
        ['sparkle', 'tour.v31.alsoScenes.suggestion'],
        ['album', 'tour.v31.alsoScenes.song'],
      ]}
    />
  );
}
