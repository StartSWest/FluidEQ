/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import LitSlide from './LitSlide';
import TourLiveFigure from './TourLiveFigure';
import ColoursLive from './live26/ColoursLive';
import GalleryLive from './live26/GalleryLive';
import LooksLive from './live26/LooksLive';
import PublishLive from './live26/PublishLive';
import type { ISlideActions } from './slides';

/**
 * 2.6 in the Scenes tab's own What's New, look A like the sound's: Plus
 * first, the main thing (Ivan, 2026-11-28: "make clear plus is the main
 * thing"), drawn as the gallery's own head over its cards; then the look
 * picker, publishing that records its own preview, and the colours a scene
 * lends the window last, with the rest of the release under it (the
 * Publish slide is a tall one, whose column has no room for that list).
 */

export function LooksSlide({ actions }: { actions: ISlideActions }) {
  return (
    <LitSlide
      prefix="tour.v26.looks"
      onOpen={() => actions.openTab('eq')}
      figure={
        <TourLiveFigure
          Drawing={LooksLive}
          width={880}
          height={600}
          marks={[
            { target: '.look-picker__rail', side: 'left' },
            {
              target: '.look-picker__grid--styles > :first-child',
              side: 'corner',
            },
            { target: '.look-picker__views', side: 'left' },
          ]}
        />
      }
    />
  );
}

export function ColoursSlide({ actions }: { actions: ISlideActions }) {
  return (
    <LitSlide
      prefix="tour.v26.colours"
      onOpen={() => actions.openTab('community')}
      figure={
        <TourLiveFigure
          Drawing={ColoursLive}
          width={900}
          height={420}
          marks={[
            { target: '.window-colour-swatches', side: 'left' },
            { target: '.window-colours-preview', side: 'left' },
            { target: '.window-colour-finder', side: 'left' },
          ]}
        />
      }
      also={{
        heading: 'tour.v26.alsoScenes',
        lines: [
          'tour.v26.alsoScenes.auto',
          'tour.v26.alsoScenes.quality',
          'tour.v26.alsoScenes.looks',
          'tour.v26.alsoScenes.ambient',
          'tour.v26.alsoScenes.studio',
        ],
      }}
    />
  );
}

export function PlusSlide26({ actions }: { actions: ISlideActions }) {
  return (
    <LitSlide
      prefix="tour.v26.plus"
      onOpen={() => actions.openTab('community')}
      figure={
        <TourLiveFigure
          Drawing={GalleryLive}
          width={820}
          height={300}
          marks={[
            { target: '.plus-offer__title', side: 'top' },
            { target: '.plus-offer__get', side: 'left' },
            { target: '.plus-offer__extra', side: 'left' },
          ]}
        />
      }
    />
  );
}

export function PublishSlide({ actions }: { actions: ISlideActions }) {
  return (
    <LitSlide
      prefix="tour.v26.publish"
      isTall
      onOpen={() => actions.openTab('community')}
      figure={
        <TourLiveFigure
          Drawing={PublishLive}
          width={560}
          height={520}
          marks={[
            { target: '.studio-publish__note-ai', side: 'left' },
            { target: '.studio-publish__note-head', side: 'left' },
            { target: '.studio-publish__video', side: 'left' },
          ]}
        />
      }
    />
  );
}
