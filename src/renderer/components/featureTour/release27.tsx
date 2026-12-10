/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import LitSlide from './LitSlide';
import TourLiveFigure from './TourLiveFigure';
import GamingShareLive from './live27/GamingShareLive';
import LibraryMenusLive from './live27/LibraryMenusLive';
import MicAroundLive from './live27/MicAroundLive';
import OutputLive from './live27/OutputLive';
import TuneLive from './live27/TuneLive';
import type { ISlideActions } from './slides';

/**
 * 2.7's sound, in the sound's What's New, in 2.6's look A: Tune with AI
 * first, the release's headline, then Gaming profiles shared from the Lab, then what else shapes an output and a mic
 * beside FluidEQ, then the Library's menus and columns with the rest of the
 * release under it. Each on a live picture of the page it is on, drawn on
 * made-up data, never the listener's.
 */

export function TuneSlide({ actions }: { actions: ISlideActions }) {
  return (
    <LitSlide
      prefix="tour.v27.tune"
      isTall
      onOpen={() => actions.openTab('dsp')}
      figure={
        <TourLiveFigure
          Drawing={TuneLive}
          width={360}
          height={580}
          // On the draft once it is on: the three are there from then on.
          marks={[
            { target: '.sound-chat__draft', side: 'left' },
            { target: '.sound-card.is-draft .sound-card__check', side: 'left' },
            { target: '.studio-chat__version', side: 'left' },
          ]}
        />
      }
    />
  );
}

export function GamingShareSlide({ actions }: { actions: ISlideActions }) {
  return (
    <LitSlide
      prefix="tour.v27.gaming"
      onOpen={() => actions.openTab('games')}
      figure={
        <TourLiveFigure
          Drawing={GamingShareLive}
          width={920}
          height={330}
          marks={[
            { target: '.gaming-trying__mark', side: 'left' },
            {
              target:
                '.gaming-profiles__section:first-child .gaming-profile:first-child .gaming-mark',
              side: 'top',
            },
            { target: '.gaming-share__button', side: 'top' },
          ]}
        />
      }
    />
  );
}

export function OutputSlide({ actions }: { actions: ISlideActions }) {
  return (
    <LitSlide
      prefix="tour.v27.output"
      isTall
      onOpen={() => actions.openTab('eq')}
      figure={
        <TourLiveFigure
          Drawing={OutputLive}
          width={330}
          height={560}
          marks={[
            { target: '.output-own .switch', side: 'left' },
            { target: '.output-own__inside', side: 'left' },
            { target: '.output-spatial__light', side: 'left' },
          ]}
        />
      }
    />
  );
}

export function MicAroundSlide({ actions }: { actions: ISlideActions }) {
  return (
    <LitSlide
      prefix="tour.v27.mic"
      onOpen={() => actions.openTab('mic')}
      figure={
        <TourLiveFigure
          Drawing={MicAroundLive}
          width={1100}
          height={640}
          marks={[
            { target: '.mic-rail__own', side: 'left' },
            { target: '.mic-around .dsp-band-title', side: 'left' },
            {
              target: '.mic-around__actions .button:last-child',
              side: 'right',
            },
          ]}
        />
      }
    />
  );
}

export function LibraryMenusSlide({ actions }: { actions: ISlideActions }) {
  return (
    <LitSlide
      prefix="tour.v27.library"
      onOpen={() => actions.openTab('library')}
      figure={
        <TourLiveFigure
          Drawing={LibraryMenusLive}
          width={1100}
          height={330}
          marks={[
            { target: '.tour-live27-library__menu', side: 'right' },
            { target: '.library-list__resize.is-dragging', side: 'center' },
            { target: '.library-up-next__chip', side: 'left' },
          ]}
        />
      }
      also={{
        heading: 'tour.v27.also',
        lines: [
          'tour.v27.also.curve',
          'tour.v27.also.denoise',
          'tour.v27.also.normalizer',
          'tour.v27.also.library',
          'tour.v27.also.shareSound',
          'tour.v27.also.presetKept',
          'tour.v27.also.graphTabs',
        ],
      }}
    />
  );
}
