/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { DialogueDrawing } from '../../help/live/dspFigures';
import LitSlide from './LitSlide';
import MoreSlide from './MoreSlide';
import TourLiveFigure from './TourLiveFigure';
import type { ISlideActions } from './slides';

/**
 * 3.1 in What's New: Dialogue, the one new thing of its own page, drawn by
 * the stage's real bar and controls on its Movie profile; then the rest in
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

export function MoreSoundSlide31() {
  return (
    <MoreSlide
      kicker="tour.v31.also"
      lines={[
        ['sparkle', 'tour.v31.also.youtube'],
        ['playlist', 'tour.v31.also.karaoke'],
        ['layout', 'tour.v31.also.dspBar'],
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
