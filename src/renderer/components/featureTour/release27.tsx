/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import OwnAiDrawing from '../../help/live/ownAiFigure';
import LitSlide from './LitSlide';
import MoreSlide from './MoreSlide';
import PlusTrialCard from './PlusTrialCard';
import TourLiveFigure from './TourLiveFigure';
import FeaturesMenu, { FEATURES_MENU } from './live27/FeaturesMenu';
import EveryPageLive, {
  PAGES_SHOTS,
  PAGES_STILL,
} from './live27/EveryPageLive';
import KnobEqLive, { KNOB_EQ_SHOTS, KNOB_EQ_STILL } from './live27/KnobEqLive';
import GamingShareLive, {
  GAMING_SHOTS,
  GAMING_STILL,
} from './live27/GamingShareLive';
import LibraryMenusLive, {
  LIBRARY_SHOTS,
  LIBRARY_STILL,
} from './live27/LibraryMenusLive';
import MicAroundLive, { MIC_SHOTS, MIC_STILL } from './live27/MicAroundLive';
import OutputLive, { OUTPUT_SHOTS, OUTPUT_STILL } from './live27/OutputLive';
import RecordLive, { RECORD_SHOTS, RECORD_STILL } from './live27/RecordLive';
import SaturationLive, {
  SATURATION_SHOTS,
  SATURATION_STILL,
} from './live27/SaturationLive';
import SmartEqLive, { SMART_SHOTS, SMART_STILL } from './live27/SmartEqLive';
import TuneLive, { TUNE_SHOTS, TUNE_STILL } from './live27/TuneLive';
import { TOUR_WINDOW } from './live27/window/TourWindow';
import WalkSlide from './walk/WalkSlide';
import type { ISlideActions } from './slides';

/**
 * 2.7's sound, in the sound's What's New, in 2.6's look A: Tune with AI
 * first, the release's headline, with what it leads to - a preset kept with
 * its own song or album - and Smart EQ, which makes one with no AI, then
 * the same tools from the listener's own AI; then the EQ on every page, the
 * knob EQ, Saturation on the Equaliser's bands, Gaming profiles shared from
 * the Lab, what else shapes an output and a mic beside FluidEQ, the
 * Library's menus and columns, the parts of FluidEQ that can be switched
 * off, and the rest of the release on a page of its own. Each on a live
 * picture of the page it is on, drawn on made-up data, never the
 * listener's. The sliders and knobs left for the Scenes part on 2026-12-15:
 * the menu's Controls row they walked is gone, and they are Store looks.
 */

export function TuneSlide({ actions }: { actions: ISlideActions }) {
  return (
    <WalkSlide
      prefix="tour.v27.tune"
      onOpen={() => actions.openTab('dsp')}
      Drawing={TuneLive}
      shots={TUNE_SHOTS}
      still={TUNE_STILL}
      width={TOUR_WINDOW.width}
      height={TOUR_WINDOW.height}
    />
  );
}

export function RecordSlide({ actions }: { actions: ISlideActions }) {
  return (
    <WalkSlide
      prefix="tour.v27.record"
      onOpen={() => actions.openTab('library')}
      Drawing={RecordLive}
      shots={RECORD_SHOTS}
      still={RECORD_STILL}
      width={TOUR_WINDOW.width}
      height={TOUR_WINDOW.height}
    />
  );
}

export function SmartEqSlide({ actions }: { actions: ISlideActions }) {
  return (
    <WalkSlide
      prefix="tour.v27.smart"
      onOpen={() => actions.openTab('library')}
      Drawing={SmartEqLive}
      shots={SMART_SHOTS}
      still={SMART_STILL}
      width={TOUR_WINDOW.width}
      height={TOUR_WINDOW.height}
    />
  );
}

/**
 * "Use your own AI", drawn by Help's own figure of its card (three made-up
 * assistants connected, one brought up to date), never the listener's.
 */
export function OwnAiSlide({ actions }: { actions: ISlideActions }) {
  return (
    <LitSlide
      prefix="tour.v27.ownAi"
      isTall
      onOpen={() => actions.openTab('dsp')}
      figure={
        <TourLiveFigure
          Drawing={OwnAiDrawing}
          width={420}
          height={900}
          marks={[
            { target: '.studio-agent__head .switch' },
            {
              target:
                '.sound-agent__providers > :nth-child(2) .sound-agent__open',
            },
            { target: '.sound-agent__step:nth-child(3)' },
          ]}
        />
      }
    />
  );
}

export function EveryPageSlide({ actions }: { actions: ISlideActions }) {
  return (
    <WalkSlide
      prefix="tour.v27.pages"
      onOpen={() => actions.openTab('dsp')}
      Drawing={EveryPageLive}
      shots={PAGES_SHOTS}
      still={PAGES_STILL}
      width={TOUR_WINDOW.width}
      height={TOUR_WINDOW.height}
    />
  );
}

export function KnobEqSlide({ actions }: { actions: ISlideActions }) {
  return (
    <WalkSlide
      prefix="tour.v27.knobEq"
      onOpen={() => actions.openTab('dsp')}
      Drawing={KnobEqLive}
      shots={KNOB_EQ_SHOTS}
      still={KNOB_EQ_STILL}
      width={TOUR_WINDOW.width}
      height={TOUR_WINDOW.height}
    />
  );
}

export function SaturationSlide({ actions }: { actions: ISlideActions }) {
  return (
    <WalkSlide
      prefix="tour.v27.saturation"
      onOpen={() => actions.openTab('dsp')}
      Drawing={SaturationLive}
      shots={SATURATION_SHOTS}
      still={SATURATION_STILL}
      width={TOUR_WINDOW.width}
      height={TOUR_WINDOW.height}
    />
  );
}

export function GamingShareSlide({ actions }: { actions: ISlideActions }) {
  return (
    <WalkSlide
      prefix="tour.v27.gaming"
      onOpen={() => actions.openTab('games')}
      Drawing={GamingShareLive}
      shots={GAMING_SHOTS}
      still={GAMING_STILL}
      width={TOUR_WINDOW.width}
      height={TOUR_WINDOW.height}
    />
  );
}

export function OutputSlide({ actions }: { actions: ISlideActions }) {
  return (
    <WalkSlide
      prefix="tour.v27.output"
      onOpen={() => actions.openTab('eq')}
      Drawing={OutputLive}
      shots={OUTPUT_SHOTS}
      still={OUTPUT_STILL}
      width={TOUR_WINDOW.width}
      height={TOUR_WINDOW.height}
    />
  );
}

export function MicAroundSlide({ actions }: { actions: ISlideActions }) {
  return (
    <WalkSlide
      prefix="tour.v27.mic"
      onOpen={() => actions.openTab('mic')}
      Drawing={MicAroundLive}
      shots={MIC_SHOTS}
      still={MIC_STILL}
      width={TOUR_WINDOW.width}
      height={TOUR_WINDOW.height}
    />
  );
}

export function LibraryMenusSlide({ actions }: { actions: ISlideActions }) {
  return (
    <WalkSlide
      prefix="tour.v27.library"
      onOpen={() => actions.openTab('library')}
      Drawing={LibraryMenusLive}
      shots={LIBRARY_SHOTS}
      still={LIBRARY_STILL}
      width={TOUR_WINDOW.width}
      height={TOUR_WINDOW.height}
    />
  );
}

/**
 * The main menu's Features column, down the slide's height, on parts
 * switched off here for the picture (`FeaturesMenu`), never the listener's.
 */
export function FeaturesSlide({ actions }: { actions: ISlideActions }) {
  return (
    <LitSlide
      prefix="tour.v27.features"
      isTall
      onOpen={() => actions.openTab('eq')}
      figure={
        <TourLiveFigure
          Drawing={FeaturesMenu}
          width={FEATURES_MENU.width}
          height={FEATURES_MENU.height}
          marks={[
            { target: '.is-features .worn-looks__title', side: 'top' },
            { target: '.features-menu__preset.is-chosen' },
            { target: '.features-menu__off' },
          ]}
        />
      }
    />
  );
}

export function MoreSoundSlide() {
  return (
    <MoreSlide
      kicker="tour.v27.also"
      lines={[
        ['volume', 'tour.v27.also.presetVolume'],
        ['monitor', 'tour.v27.also.screen'],
        ['next', 'tour.v27.also.songEnd'],
        ['graph', 'tour.v27.also.curve'],
        ['waveform', 'tour.v27.also.denoise'],
        ['steady', 'tour.v27.also.normalizer'],
        ['album', 'tour.v27.also.library'],
        ['bothWays', 'tour.v27.also.shareSound'],
        ['genre', 'tour.v27.also.presetKept'],
        ['shuffle', 'tour.v27.also.surprise'],
        ['camera', 'tour.v27.also.camera'],
        ['motion', 'tour.v27.also.punch'],
        ['folder', 'tour.v27.also.albumFolder'],
        ['eqBars', 'tour.v27.also.meter'],
        ['menu', 'tour.v27.also.tray'],
      ]}
      after={<PlusTrialCard />}
    />
  );
}
