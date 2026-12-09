/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import LitSlide from './LitSlide';
import TourLiveFigure from './TourLiveFigure';
import FavouritesLive from './live27/FavouritesLive';
import GridLive from './live27/GridLive';
import StudioLive from './live27/StudioLive';
import type { ISlideActions } from './slides';

/**
 * 2.7 in the Scenes tab's own What's New, in look A: graph scenes standing
 * on the EQ's grid and Publish's check of it first, the main thing of the
 * release for scenes; then Favourites in the look picker, and the simpler
 * Studio with the rest of the release under it.
 */

export function GridSlide({ actions }: { actions: ISlideActions }) {
  return (
    <LitSlide
      prefix="tour.v27.grid"
      onOpen={() => actions.openTab('community')}
      figure={
        <TourLiveFigure
          Drawing={GridLive}
          width={700}
          height={480}
          marks={[
            { target: '.tour-live27-grid__graph', side: 'corner' },
            { target: '.studio-publish-grid__ruler', side: 'left' },
            { target: '.studio-publish-grid__status', side: 'left' },
          ]}
        />
      }
    />
  );
}

export function FavouritesSlide({ actions }: { actions: ISlideActions }) {
  return (
    <LitSlide
      prefix="tour.v27.favourites"
      onOpen={() => actions.openTab('eq')}
      figure={
        <TourLiveFigure
          Drawing={FavouritesLive}
          width={880}
          height={600}
          marks={[
            { target: '.look-picker__place:nth-child(2)', side: 'right' },
            { target: '.look-picker__star.is-on', side: 'right' },
            { target: '.look-picker__place:nth-child(3)', side: 'left' },
          ]}
        />
      }
    />
  );
}

export function StudioSlide27({ actions }: { actions: ISlideActions }) {
  return (
    <LitSlide
      prefix="tour.v27.studio"
      onOpen={() => actions.openTab('community')}
      figure={
        <TourLiveFigure
          Drawing={StudioLive}
          width={1000}
          height={350}
          marks={[
            { target: '.studio-projects-position', side: 'top' },
            {
              target: '.studio-stage-controls__button[aria-haspopup="menu"]',
              side: 'top',
            },
            { target: '.tour-live27-studio__menu', side: 'left' },
          ]}
        />
      }
      also={{
        heading: 'tour.v27.alsoScenes',
        lines: [
          'tour.v27.alsoScenes.slope',
          'tour.v27.alsoScenes.editor',
          'tour.v27.alsoScenes.words',
          'tour.v27.alsoScenes.undo',
          'tour.v27.alsoScenes.wallpapers',
        ],
      }}
    />
  );
}
