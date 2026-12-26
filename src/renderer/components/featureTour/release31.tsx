/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { DialogueDrawing } from '../../help/live/dspFigures';
import RoomLibraryDrawing from '../../help/live/roomLibraryFigure';
import ThemeShowDrawing from '../../help/live/themeShowFigure';
import ThemeWindowsDrawing from '../../help/live/themeWindowsFigure';
import { openPlusPlace } from '../../plus/plusNavigation';
import { useTranslation } from '../../utils/I18nContext';
import LitSlide from './LitSlide';
import MoreSlide from './MoreSlide';
import TourLiveFigure from './TourLiveFigure';
import type { ISlideActions } from './slides';

/**
 * 3.1 in What's New: the themes that are the whole window, in pictures; the
 * theme show, to be tried on eight of them; Dialogue, drawn by the stage's
 * real bar and controls on its Movie profile; and the rooms that exist, by
 * their own library. Then the rest in a line each, the Studio's in the Scenes tab's own.
 */
export function WholeWindowSlide({ actions }: { actions: ISlideActions }) {
  return (
    <LitSlide
      prefix="tour.v31.themes"
      onOpen={() => {
        openPlusPlace('theme');
        actions.openTab('community');
      }}
      figure={
        <TourLiveFigure
          Drawing={ThemeWindowsDrawing}
          width={1100}
          height={500}
          marks={[
            { target: '.theme-windows-figure__window', side: 'corner' },
            { target: '.theme-windows-figure__device', side: 'corner' },
            { target: '.theme-windows-figure__player', side: 'corner' },
          ]}
        />
      }
    />
  );
}

/** Dialogue, by its own controls. */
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

/** The Room's library of real rooms, as its dialog opens. */
export function RoomsSlide({ actions }: { actions: ISlideActions }) {
  return (
    <LitSlide
      prefix="tour.v31.rooms"
      onOpen={() => actions.openTab('dsp')}
      figure={
        <TourLiveFigure
          Drawing={RoomLibraryDrawing}
          width={940}
          height={460}
          marks={[
            { target: '.recorded-rooms__list > li:nth-child(2)' },
            { target: '.recorded-room__facts dl', side: 'right' },
            { target: '.segmented__option:first-child' },
          ]}
        />
      }
    />
  );
}

/** The theme show, to be tried: its own panel, and a window that changes theme. */
export function ThemeShowSlide({ actions }: { actions: ISlideActions }) {
  const { t } = useTranslation();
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
          height={418}
          tryName={t('tour.v31.show.name')}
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
        ['eqBars', 'tour.v31.also.smooth'],
        ['power', 'tour.v31.also.delay'],
        ['album', 'tour.v31.also.wave'],
        ['playlist', 'tour.v31.also.onePlayer'],
        ['sparkle', 'tour.v31.also.youtube'],
        ['playlist', 'tour.v31.also.karaoke'],
        ['layout', 'tour.v31.also.lists'],
        ['eqBars', 'tour.v31.also.meters'],
        ['theme', 'tour.v31.also.themes'],
        ['power', 'tour.v31.also.assistant'],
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
