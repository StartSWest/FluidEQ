/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import LitSlide from './LitSlide';
import MoreSlide from './MoreSlide';
import TourLiveFigure from './TourLiveFigure';
import FavouritesLive from './live27/FavouritesLive';
import GridLive from './live27/GridLive';
import IdeasLive from './live27/IdeasLive';
import StudioLive from './live27/StudioLive';
import type { ISlideActions } from './slides';

/**
 * 2.7 in the Scenes tab's own What's New, in look A: scenes as visualizers
 * for the music, standing on the EQ's grid, and Publish's check of it first,
 * the direction of the release (Ivan, 2026-12-09); then the Studio chat's
 * ideas, which are seen before they are made; then Favourites in the
 * look picker, the simpler Studio, and the rest of the
 * release on a page of its own.
 * Desktop backgrounds, 3D wallpapers and scenes with words belong to
 * FluidWallpapers now, so words in 3D worlds are not news here.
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

export function IdeasSlide({ actions }: { actions: ISlideActions }) {
  return (
    <LitSlide
      prefix="tour.v27.ideas"
      onOpen={() => actions.openTab('community')}
      figure={
        <TourLiveFigure
          Drawing={IdeasLive}
          width={950}
          height={420}
          marks={[
            { target: '.studio-idea-card__picture', side: 'left' },
            { target: '.studio-question', side: 'left' },
            { target: '.tour-live27-ideas__skills', side: 'left' },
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
    />
  );
}

export function MoreScenesSlide() {
  return (
    <MoreSlide
      kicker="tour.v27.alsoScenes"
      lines={[
        ['graph', 'tour.v27.alsoScenes.slope'],
        ['layout', 'tour.v27.alsoScenes.edges'],
        ['eqBars', 'tour.v27.alsoScenes.city'],
        ['theme', 'tour.v27.alsoScenes.colours'],
        ['image', 'tour.v27.alsoScenes.editor'],
        ['reset', 'tour.v27.alsoScenes.undo'],
        ['folder', 'tour.v27.alsoScenes.projects'],
        ['monitor', 'tour.v27.alsoScenes.wallpapers'],
        ['plus', 'tour.v27.alsoScenes.plus'],
      ]}
    />
  );
}
