/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { VisualizersDrawing } from '../../help/live/plusFigures';
import LitSlide from './LitSlide';
import MoreSlide from './MoreSlide';
import TourLiveFigure from './TourLiveFigure';
import EditLookLive, {
  EDIT_LOOK_SHOTS,
  EDIT_LOOK_STILL,
} from './live27/EditLookLive';
import FavouritesLive, {
  FAVOURITES_SHOTS,
  FAVOURITES_STILL,
} from './live27/FavouritesLive';
import GridLive, { GRID_SHOTS, GRID_STILL } from './live27/GridLive';
import IdeasLive, { IDEAS_SHOTS, IDEAS_STILL } from './live27/IdeasLive';
import StudioLive, { STUDIO_SHOTS, STUDIO_STILL } from './live27/StudioLive';
import ThemeShots, { THEME_SHOTS } from './live27/ThemeShots';
import { TOUR_WINDOW } from './live27/window/TourWindow';
import type { ISlideActions } from './slides';
import WalkSlide from './walk/WalkSlide';

/**
 * 2.7 in the Scenes tab's own What's New, in look A: scenes as visualizers
 * for the music, standing on the EQ's grid, and Publish's check of it first,
 * the direction of the release (Ivan, 2026-12-09); then Edit look on the
 * look's own bar; then the Studio chat's ideas, which are seen before they are made; then Favourites in the
 * look picker, the simpler Studio, and the rest of the
 * release on a page of its own. The Store and a window theme dressing the
 * whole window stand before them, after Plus (2026-12-15).
 * Desktop backgrounds, 3D wallpapers and scenes with words belong to
 * FluidWallpapers now, so words in 3D worlds are not news here.
 */

/**
 * The Store, where the Scenes tab stood (Ivan, 2026-12-11/12): the tab drawn
 * by the Help's drawing of it, from the Store's own rows and Create scene,
 * with no look of the server's in it.
 */
export function StoreSlide({ actions }: { actions: ISlideActions }) {
  return (
    <LitSlide
      prefix="tour.v27.store"
      onOpen={() => actions.openTab('community')}
      figure={
        <TourLiveFigure
          Drawing={VisualizersDrawing}
          // The Help's own width: narrower, the rail folds to its icons and
          // the rows the points name lose their names.
          width={1400}
          height={440}
          // Featured, then the first of the looks' shelves (the rail lists
          // Featured, Scenes, then each kind of look), then Create scene.
          marks={[
            { target: '.community__channel:nth-of-type(1)' },
            { target: '.community__channel:nth-of-type(3)' },
            { target: '.gallery-create' },
          ]}
        />
      }
    />
  );
}

/**
 * A window theme dressing the whole window (2026-12-15): three of the
 * Store's framed themes as its own pictures of them are made, the parts the
 * points name marked on the large one.
 */
export function ThemesSlide({ actions }: { actions: ISlideActions }) {
  return (
    <LitSlide
      prefix="tour.v27.themes"
      onOpen={() => actions.openTab('community')}
      figure={
        <TourLiveFigure
          Drawing={ThemeShots}
          width={THEME_SHOTS.width}
          height={THEME_SHOTS.height}
          marks={[
            { target: '.tour-themes__spot.is-bar', side: 'center' },
            { target: '.tour-themes__spot.is-name', side: 'center' },
            { target: '.tour-themes__spot.is-rim', side: 'center' },
          ]}
        />
      }
    />
  );
}

export function GridSlide({ actions }: { actions: ISlideActions }) {
  return (
    <WalkSlide
      prefix="tour.v27.grid"
      onOpen={() => actions.openTab('community')}
      Drawing={GridLive}
      shots={GRID_SHOTS}
      still={GRID_STILL}
      width={TOUR_WINDOW.width}
      height={TOUR_WINDOW.height}
    />
  );
}

export function EditLookSlide({ actions }: { actions: ISlideActions }) {
  return (
    <WalkSlide
      prefix="tour.v27.editLook"
      onOpen={() => actions.openTab('eq')}
      Drawing={EditLookLive}
      shots={EDIT_LOOK_SHOTS}
      still={EDIT_LOOK_STILL}
      width={TOUR_WINDOW.width}
      height={TOUR_WINDOW.height}
    />
  );
}

export function IdeasSlide({ actions }: { actions: ISlideActions }) {
  return (
    <WalkSlide
      prefix="tour.v27.ideas"
      onOpen={() => actions.openTab('community')}
      Drawing={IdeasLive}
      shots={IDEAS_SHOTS}
      still={IDEAS_STILL}
      width={TOUR_WINDOW.width}
      height={TOUR_WINDOW.height}
    />
  );
}

export function FavouritesSlide({ actions }: { actions: ISlideActions }) {
  return (
    <WalkSlide
      prefix="tour.v27.favourites"
      onOpen={() => actions.openTab('eq')}
      Drawing={FavouritesLive}
      shots={FAVOURITES_SHOTS}
      still={FAVOURITES_STILL}
      width={TOUR_WINDOW.width}
      height={TOUR_WINDOW.height}
    />
  );
}

export function StudioSlide27({ actions }: { actions: ISlideActions }) {
  return (
    <WalkSlide
      prefix="tour.v27.studio"
      onOpen={() => actions.openTab('community')}
      Drawing={StudioLive}
      shots={STUDIO_SHOTS}
      still={STUDIO_STILL}
      width={TOUR_WINDOW.width}
      height={TOUR_WINDOW.height}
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
        ['theme', 'tour.v27.alsoScenes.lookMenu'],
        ['bell', 'tour.v27.alsoScenes.notice'],
      ]}
    />
  );
}
