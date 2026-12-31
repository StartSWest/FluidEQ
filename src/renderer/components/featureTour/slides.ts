/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License version 3 or later.
*/

import type { TranslationKey } from '../../../common/i18n';
import { featureTourKey, type TTourPart } from '../../../common/featureTour';
import { runsOnLinux } from '../../utils/platform';
import { WALKTHROUGH_SLIDE } from './walkthroughFilm';
import { GET_PLUS_SLIDE, PLUS_TAB_SLIDE } from './getPlusOffer';

/**
 * The workspace tabs a slide can send the user to. `community` is Plus;
 * `games` is the Gaming Lab, and `presets` the EQ's Presets.
 */
export type TTourTab =
  | 'eq'
  | 'presets'
  | 'games'
  | 'share'
  | 'library'
  | 'dsp'
  | 'karaoke'
  | 'video'
  | 'mic'
  | 'community';

/** What a slide can ask the app to do on the user's behalf. */
export interface ISlideActions {
  /** Close the tour and land on that tab. */
  openTab: (tab: TTourTab) => void;
  /** Close the tour and turn the window into the Compact player. */
  openPlayer: () => void;
  /** Close the tour and open the user guide. */
  openGuide: () => void;
  /** Close the tour and open "Out of sight", from the main menu. */
  openOutOfSight: () => void;
  /** Put another slide of the same What's New on stage, by its id. */
  showSlide: (id: string) => void;
}

/**
 * What a slide is, without what it draws: its drawing is found by its id
 * (`slideBodies.ts`), which only the tour itself loads. The Visualizers tab
 * reads this list for the names of its news, and the shell to hand the tour
 * its slides; neither may bring the slides' figures with it.
 */
export interface ITourSlide {
  id: string;
  /** The rail entry: what the feature is called, and one line under it. */
  titleKey: TranslationKey;
  subtitleKey: TranslationKey;
  /**
   * The feature release that announced it, `major.minor`, when the tour
   * shows it as new; absent on a standing slide. The rail heads each
   * release's slides with its number.
   */
  release?: string;
  /**
   * Which What's New the slide is in. Absent is the sound's, which opens
   * after an update; `visuals` is the Visualizers tab's own: scenes, the
   * Gallery, the Studio and lighting (Ivan, 2026-11-11:
   * "nothing to do with the visualizer, never").
   */
  part?: TTourPart;
}

type TSlideEntry = Omit<ITourSlide, 'release'>;

const SECOND_OUTPUT: TSlideEntry = {
  id: 'second-output',
  titleKey: 'tour.output.title',
  subtitleKey: 'tour.output.subtitle',
};

const SHARE_AUDIO: TSlideEntry = {
  id: 'share-audio',
  titleKey: 'tour.share.title',
  subtitleKey: 'tour.share.subtitle',
};

const ROOM: TSlideEntry = {
  id: 'room',
  titleKey: 'tour.room.title',
  subtitleKey: 'tour.room.subtitle',
};

/**
 * 2.0 announced the Compact player as two players; 2.1 made them one (Ivan,
 * 2026-10-25), and the slide moves up to say so, as the Room's did.
 */
const COMPACT_PLAYER: TSlideEntry = {
  id: 'compact-player',
  titleKey: 'tour.player.title',
  subtitleKey: 'tour.player.subtitle',
};

/**
 * 2.0 announced a game's own sound as presets switched by the game in front;
 * 2.3's Gaming Lab gives each game its own copy, tuned on one page (Ivan,
 * 2026-11-04), and the slide moves up to say so. Its id stays the one 2.0
 * gave it, so a reader who has seen 2.0's is not shown two games slides.
 */
const GAMING_LAB: TSlideEntry = {
  id: 'game-presets',
  titleKey: 'tour.games.title',
  subtitleKey: 'tour.games.subtitle',
};

/**
 * 1.7, in the order it was announced: the engine first, because everything
 * plays through it.
 */
const RELEASE_17: TSlideEntry[] = [
  {
    id: 'fluideq-engine',
    titleKey: 'tour.engine.title',
    subtitleKey: 'tour.engine.subtitle',
  },
  ROOM,
  {
    id: 'fluideq-plus',
    titleKey: 'tour.plus.title',
    subtitleKey: 'tour.plus.subtitle',
  },
  {
    id: 'visualizers',
    titleKey: 'tour.visualizers.title',
    subtitleKey: 'tour.visualizers.subtitle',
  },
  {
    id: 'dynamic-lighting',
    titleKey: 'tour.lighting.title',
    subtitleKey: 'tour.lighting.subtitle',
  },
];

/**
 * 2.0, prepared as 1.8 and never released under that number, which is why
 * most of its slides live in `release18.tsx` (the later ones in
 * `release20.tsx`). In the order Ivan named what 2.0 is (2026-09-28): the new
 * look, which is the first thing anyone sees; the visualizers' new engine and
 * the sparks they throw; the presets and the engine that plays them; the
 * Room; games; then the Compact player and the rest. The Room moves up into
 * this release: thirteen of its twenty-four rooms, the page they are picked
 * on and its free locks arrived here, and one slide cannot stand in two
 * places. The Dark theme's slide went with the two themes: the theme is one
 * slider now, and the new look's slide shows it.
 */
const RELEASE_20: TSlideEntry[] = [
  {
    id: 'new-look',
    titleKey: 'tour.look.title',
    subtitleKey: 'tour.look.subtitle',
  },
  {
    id: 'visualizer-engine',
    titleKey: 'tour.gpu.title',
    subtitleKey: 'tour.gpu.subtitle',
  },
  {
    id: 'pointer-sparks',
    titleKey: 'tour.sparks.title',
    subtitleKey: 'tour.sparks.subtitle',
  },
  {
    id: 'presets',
    titleKey: 'tour.presets.title',
    subtitleKey: 'tour.presets.subtitle',
  },
  {
    id: 'engine-sound',
    titleKey: 'tour.sound.title',
    subtitleKey: 'tour.sound.subtitle',
  },
  ROOM,
  GAMING_LAB,
  COMPACT_PLAYER,
  {
    id: 'graph-views',
    titleKey: 'tour.graph.title',
    subtitleKey: 'tour.graph.subtitle',
  },
  {
    id: 'tone',
    titleKey: 'tour.tone.title',
    subtitleKey: 'tour.tone.subtitle',
  },
  {
    id: 'studio',
    part: 'visuals',
    titleKey: 'tour.studio.title',
    subtitleKey: 'tour.studio.subtitle',
  },
  {
    id: 'guide-search',
    titleKey: 'tour.help.title',
    subtitleKey: 'tour.help.subtitle',
  },
];

/**
 * 2.1, in the order of what a listener meets first: every output keeping its
 * own sound, a band tuned for each ear, Share Audio both ways (its slide says
 * so now; it was a standing one), the one Compact player in place of 2.0's
 * two (its slide moved up), the bands read out on the graph with EQ mode
 * beside it, the listener's own list of curves beside OPRA's, songs that
 * remember their sound, the DSP rack's De-esser, and the Studio's chat.
 */
const RELEASE_21: TSlideEntry[] = [
  {
    id: 'every-output',
    titleKey: 'tour.outputs.title',
    subtitleKey: 'tour.outputs.subtitle',
  },
  {
    id: 'each-ear',
    titleKey: 'tour.ears.title',
    subtitleKey: 'tour.ears.subtitle',
  },
  SHARE_AUDIO,
  COMPACT_PLAYER,
  {
    id: 'band-labels',
    titleKey: 'tour.bands.title',
    subtitleKey: 'tour.bands.subtitle',
  },
  {
    id: 'my-curves',
    titleKey: 'tour.myCurves.title',
    subtitleKey: 'tour.myCurves.subtitle',
  },
  {
    id: 'song-sound',
    titleKey: 'tour.songs.title',
    subtitleKey: 'tour.songs.subtitle',
  },
  {
    id: 'de-esser',
    titleKey: 'tour.deesser.title',
    subtitleKey: 'tour.deesser.subtitle',
  },
  {
    id: 'studio-chat',
    part: 'visuals',
    titleKey: 'tour.chat.title',
    subtitleKey: 'tour.chat.subtitle',
  },
];

/**
 * 2.2: the walkthrough of the whole app first, then Karaoke's backdrop,
 * starting in the tray and the two new languages.
 */
const RELEASE_22: TSlideEntry[] = [
  {
    id: WALKTHROUGH_SLIDE,
    titleKey: 'tour.walkthrough.title',
    subtitleKey: 'tour.walkthrough.subtitle',
  },
  {
    id: 'karaoke-background',
    titleKey: 'tour.karaokeBackground.title',
    subtitleKey: 'tour.karaokeBackground.subtitle',
  },
  {
    id: 'tray-start',
    titleKey: 'tour.tray.title',
    subtitleKey: 'tour.tray.subtitle',
  },
  {
    id: 'languages',
    titleKey: 'tour.languages.title',
    subtitleKey: 'tour.languages.subtitle',
  },
];

/** 2.3: the Gaming Lab. */
const RELEASE_23: TSlideEntry[] = [GAMING_LAB];

/**
 * 2.4: the Studio first and most of all (Ivan, 2026-11-09: "whats new very
 * big the new studio capability and all that is posible to do with it") -
 * its animations, the pictures in its chat, its stage, its AI and what a
 * scene hands the member to tune - with the rest of the release listed
 * under the last of them.
 */
const RELEASE_24: TSlideEntry[] = [
  {
    id: 'studio-animations',
    part: 'visuals',
    titleKey: 'tour.animations.title',
    subtitleKey: 'tour.animations.subtitle',
  },
  {
    id: 'studio-pictures',
    part: 'visuals',
    titleKey: 'tour.pictures.title',
    subtitleKey: 'tour.pictures.subtitle',
  },
  {
    id: 'studio-stage',
    part: 'visuals',
    titleKey: 'tour.stage.title',
    subtitleKey: 'tour.stage.subtitle',
  },
  {
    id: 'studio-ai',
    part: 'visuals',
    titleKey: 'tour.ai.title',
    subtitleKey: 'tour.ai.subtitle',
  },
  {
    id: 'scene-controls',
    titleKey: 'tour.controls.title',
    subtitleKey: 'tour.controls.subtitle',
  },
];

/**
 * 2.4's sound, announced from 2.5: its own tour listed it under the
 * visualizers' camera, and from 2.5 the What's New that opens after an update
 * is the sound's alone.
 */
const SONG_LEVEL: TSlideEntry = {
  id: 'song-level',
  titleKey: 'tour.level.title',
  subtitleKey: 'tour.level.subtitle',
};

/**
 * 2.5's visualizers, all of them in the Visualizers' own What's New: full
 * screen, the AI that watches a scene, Higgsfield and the Code tab,
 * with the rest of the release listed under the last.
 */
const RELEASE_25: TSlideEntry[] = [
  {
    id: 'studio-fullscreen',
    part: 'visuals',
    titleKey: 'tour.fullscreen.title',
    subtitleKey: 'tour.fullscreen.subtitle',
  },
  {
    id: 'studio-watch',
    part: 'visuals',
    titleKey: 'tour.watch.title',
    subtitleKey: 'tour.watch.subtitle',
  },
  {
    id: 'studio-makers',
    part: 'visuals',
    titleKey: 'tour.makers.title',
    subtitleKey: 'tour.makers.subtitle',
  },
  {
    id: 'studio-code',
    part: 'visuals',
    titleKey: 'tour.code.title',
    subtitleKey: 'tour.code.subtitle',
  },
];

/**
 * 2.5's news for everybody, at the head of the sound's What's New: the road
 * so far, how long FluidEQ has been alive, the walkthrough film, and that it
 * is now signed by its developer and keeps updating itself, free for everyone
 * (Ivan, 2026-11-11: no paid edition). Not visualizer news, so it is the
 * sound's.
 */
const SIGNED: TSlideEntry = {
  id: 'signed',
  titleKey: 'tour.signed.title',
  subtitleKey: 'tour.signed.subtitle',
};

/**
 * 2.6's sound (Ivan picked look A on 2026-11-25): the window, white or dark,
 * first, then Auto EQ, the Mic tab, the EQ page, Dynamics' curves, the
 * Library and Karaoke's score, each on a live picture of its page; and in
 * the Scenes tab's own, Plus first, then the look picker, the publishing on
 * press and a scene's window colours.
 */
const RELEASE_26: TSlideEntry[] = [
  {
    id: 'window-26',
    titleKey: 'tour.v26.window.name',
    subtitleKey: 'tour.v26.window.subtitle',
  },
  {
    id: 'auto-eq-26',
    titleKey: 'tour.v26.autoEq.name',
    subtitleKey: 'tour.v26.autoEq.subtitle',
  },
  {
    id: 'mic-26',
    titleKey: 'tour.v26.mic.name',
    subtitleKey: 'tour.v26.mic.subtitle',
  },
  {
    id: 'eq-26',
    titleKey: 'tour.v26.eq.name',
    subtitleKey: 'tour.v26.eq.subtitle',
  },
  {
    id: 'dynamics-26',
    titleKey: 'tour.v26.dynamics.name',
    subtitleKey: 'tour.v26.dynamics.subtitle',
  },
  {
    id: 'library-26',
    titleKey: 'tour.v26.library.name',
    subtitleKey: 'tour.v26.library.subtitle',
  },
  {
    id: 'karaoke-26',
    titleKey: 'tour.v26.karaoke.name',
    subtitleKey: 'tour.v26.karaoke.subtitle',
  },
  // The Scenes tab's own What's New, in the same look, Plus first.
  {
    id: 'plus-26',
    titleKey: 'tour.v26.plus.name',
    subtitleKey: 'tour.v26.plus.subtitle',
  },
  {
    id: 'looks-26',
    titleKey: 'tour.v26.looks.name',
    subtitleKey: 'tour.v26.looks.subtitle',
  },
  {
    id: 'publish-26',
    part: 'visuals',
    titleKey: 'tour.v26.publish.name',
    subtitleKey: 'tour.v26.publish.subtitle',
  },
  {
    id: 'colours-26',
    titleKey: 'tour.v26.colours.name',
    subtitleKey: 'tour.v26.colours.subtitle',
  },
];

/**
 * 2.7, in the order Ivan gave on 2026-12-16 ("number 1 is plus", "the sec
 * one more important is the punch feature in the auto normalizer"): Plus
 * first, one page of it for each person, because what matters is that people
 * try it ("I just need user to try plus"): what Plus brings, with the free
 * week on its button, to whoever could get it, and the Plus tab itself to a
 * member ("you have two get plus and plus what are they for?"); then Auto normalize with
 * Punch and what changed in how it keeps the volume; then a window theme
 * dressing the whole window; then Tune with AI (from the listener's own AI
 * too, said there and not on a page of its own: "if I have tune with ai no
 * need for showing use another ai"), a record's own preset and Smart EQ; the
 * EQ on every page, the knob EQ and Saturation; Edit look and Favourites;
 * Gaming profiles shared, an output's own effects, the Mic in Windows, the
 * Library's menus, the parts that can be switched off, and the rest. Only
 * the Studio's news stays in the Scenes tab's own ("only studio stuffs stay
 * there"): graph scenes checked on the grid as they are published, the
 * Studio's ideas, the simpler Studio and the rest of its changes.
 */
const RELEASE_27: TSlideEntry[] = [
  {
    id: GET_PLUS_SLIDE,
    titleKey: 'tour.v27.getPlus.name',
    subtitleKey: 'tour.v27.getPlus.subtitle',
  },
  {
    id: PLUS_TAB_SLIDE,
    titleKey: 'tour.v27.store.name',
    subtitleKey: 'tour.v27.store.subtitle',
  },
  {
    id: 'auto-normalize-27',
    titleKey: 'tour.v27.autoNormalize.name',
    subtitleKey: 'tour.v27.autoNormalize.subtitle',
  },
  {
    id: 'themes-27',
    titleKey: 'tour.v27.themes.name',
    subtitleKey: 'tour.v27.themes.subtitle',
  },
  {
    id: 'tune-27',
    titleKey: 'tour.v27.tune.name',
    subtitleKey: 'tour.v27.tune.subtitle',
  },
  {
    id: 'record-27',
    titleKey: 'tour.v27.record.name',
    subtitleKey: 'tour.v27.record.subtitle',
  },
  {
    id: 'smart-eq-27',
    titleKey: 'tour.v27.smart.name',
    subtitleKey: 'tour.v27.smart.subtitle',
  },
  {
    id: 'pages-27',
    titleKey: 'tour.v27.pages.name',
    subtitleKey: 'tour.v27.pages.subtitle',
  },
  {
    id: 'knob-eq-27',
    titleKey: 'tour.v27.knobEq.name',
    subtitleKey: 'tour.v27.knobEq.subtitle',
  },
  {
    id: 'saturation-27',
    titleKey: 'tour.v27.saturation.name',
    subtitleKey: 'tour.v27.saturation.subtitle',
  },
  {
    id: 'edit-look-27',
    titleKey: 'tour.v27.editLook.name',
    subtitleKey: 'tour.v27.editLook.subtitle',
  },
  {
    id: 'favourites-27',
    titleKey: 'tour.v27.favourites.name',
    subtitleKey: 'tour.v27.favourites.subtitle',
  },
  {
    id: 'gaming-share-27',
    titleKey: 'tour.v27.gaming.name',
    subtitleKey: 'tour.v27.gaming.subtitle',
  },
  {
    id: 'output-27',
    titleKey: 'tour.v27.output.name',
    subtitleKey: 'tour.v27.output.subtitle',
  },
  {
    id: 'mic-27',
    titleKey: 'tour.v27.mic.name',
    subtitleKey: 'tour.v27.mic.subtitle',
  },
  {
    id: 'library-27',
    titleKey: 'tour.v27.library.name',
    subtitleKey: 'tour.v27.library.subtitle',
  },
  {
    id: 'features-27',
    titleKey: 'tour.v27.features.name',
    subtitleKey: 'tour.v27.features.subtitle',
  },
  {
    id: 'more-27',
    titleKey: 'tour.v27.more.name',
    subtitleKey: 'tour.v27.more.subtitle',
  },
  {
    id: 'grid-27',
    part: 'visuals',
    titleKey: 'tour.v27.grid.name',
    subtitleKey: 'tour.v27.grid.subtitle',
  },
  {
    id: 'ideas-27',
    part: 'visuals',
    titleKey: 'tour.v27.ideas.name',
    subtitleKey: 'tour.v27.ideas.subtitle',
  },
  {
    id: 'studio-27',
    part: 'visuals',
    titleKey: 'tour.v27.studio.name',
    subtitleKey: 'tour.v27.studio.subtitle',
  },
  {
    id: 'more-scenes-27',
    part: 'visuals',
    titleKey: 'tour.v27.more.name',
    subtitleKey: 'tour.v27.more.subtitle',
  },
];

/**
 * 3.1: Plus still opens the tour, one page of it for each person (Ivan,
 * 2026-12-16: "number 1 is plus"), then the themes that are the whole window
 * and the show that goes through them, Dialogue, the rooms that exist and the
 * rest;
 * the Studio's few lines are in the Scenes tab's own.
 */
const RELEASE_31: TSlideEntry[] = [
  ...RELEASE_27.filter(
    ({ id }) => id === GET_PLUS_SLIDE || id === PLUS_TAB_SLIDE,
  ),
  {
    id: 'themes-31',
    titleKey: 'tour.v31.themes.name',
    subtitleKey: 'tour.v31.themes.subtitle',
  },
  {
    id: 'theme-show-31',
    titleKey: 'tour.v31.show.name',
    subtitleKey: 'tour.v31.show.subtitle',
  },
  {
    id: 'dialogue-31',
    titleKey: 'tour.v31.dialogue.name',
    subtitleKey: 'tour.v31.dialogue.subtitle',
  },
  {
    id: 'rooms-31',
    titleKey: 'tour.v31.rooms.name',
    subtitleKey: 'tour.v31.rooms.subtitle',
  },
  {
    id: 'more-31',
    titleKey: 'tour.v27.more.name',
    subtitleKey: 'tour.v31.more.subtitle',
  },
  {
    id: 'more-scenes-31',
    part: 'visuals',
    titleKey: 'tour.v27.more.name',
    subtitleKey: 'tour.v31.more.subtitle',
  },
];

/**
 * 3.2: Plus opens the tour as it does in every release, then the window put
 * away, which is what this one is about, and the rest in a line each.
 */
const RELEASE_32: TSlideEntry[] = [
  ...RELEASE_31.filter(
    ({ id }) => id === GET_PLUS_SLIDE || id === PLUS_TAB_SLIDE,
  ),
  {
    id: 'away-32',
    titleKey: 'tour.v32.away.name',
    subtitleKey: 'tour.v32.away.subtitle',
  },
  {
    id: 'more-32',
    titleKey: 'tour.v27.more.name',
    subtitleKey: 'tour.v32.more.subtitle',
  },
];

const announced = (release: string, entries: TSlideEntry[]): ITourSlide[] =>
  entries.map((entry) => ({ ...entry, release }));

/**
 * What each feature release shows as new, keyed by `major.minor`.
 *
 * Only the big things go here: an engine, a membership, a theme, a whole new
 * way of using the window. A release whose changes are all fixes and small
 * additions has no entry, and the tour opens with the standing slides alone.
 *
 * A release also keeps showing the release before it as new, under its own
 * number (Ivan, 2026-09-22: "keep all new stuffs still new"): a week after 1.7
 * most people had not met its slides yet, and the version they are coming
 * from decides what is new to them, not the version they are going to.
 */
const NEW_BY_RELEASE: Record<string, ITourSlide[]> = {
  // 3.2 first, then 3.1 still new under its number for whoever skipped it,
  // then everything before, no longer announced.
  '3.2': [
    ...announced('3.2', RELEASE_32),
    ...announced(
      '3.1',
      RELEASE_31.filter((entry) => !RELEASE_32.includes(entry)),
    ),
    ...RELEASE_27.filter((entry) => !RELEASE_32.includes(entry)),
    ...RELEASE_26,
    SIGNED,
    ...RELEASE_25,
    SONG_LEVEL,
    ...RELEASE_24,
    ...RELEASE_23,
    // The walkthrough film opens from 2.5's first page, so it is not shown twice.
    ...RELEASE_22.filter((entry) => entry.id !== WALKTHROUGH_SLIDE),
    ...RELEASE_21.filter((entry) => !RELEASE_23.includes(entry)),
    ...RELEASE_20.filter(
      (entry) => !RELEASE_21.includes(entry) && !RELEASE_23.includes(entry),
    ),
  ],
  // 3.1 first, then 3.0 still new under its number for whoever skipped it,
  // then everything before, no longer announced. Plus's pages are 3.1's own
  // here, so they are not shown twice.
  '3.1': [
    ...announced('3.1', RELEASE_31),
    ...announced(
      '3.0',
      RELEASE_27.filter((entry) => !RELEASE_31.includes(entry)),
    ),
    ...RELEASE_26,
    SIGNED,
    ...RELEASE_25,
    SONG_LEVEL,
    ...RELEASE_24,
    ...RELEASE_23,
    // The walkthrough film opens from 2.5's first page, so it is not shown twice.
    ...RELEASE_22.filter((entry) => entry.id !== WALKTHROUGH_SLIDE),
    ...RELEASE_21.filter((entry) => !RELEASE_23.includes(entry)),
    ...RELEASE_20.filter(
      (entry) => !RELEASE_21.includes(entry) && !RELEASE_23.includes(entry),
    ),
  ],
  // 3.0 first, then 2.6 still new under its number for whoever skipped it,
  // then everything before, no longer announced.
  '3.0': [
    ...announced('3.0', RELEASE_27),
    ...announced('2.6', RELEASE_26),
    SIGNED,
    ...RELEASE_25,
    SONG_LEVEL,
    ...RELEASE_24,
    ...RELEASE_23,
    // The walkthrough film opens from 2.5's first page, so it is not shown twice.
    ...RELEASE_22.filter((entry) => entry.id !== WALKTHROUGH_SLIDE),
    ...RELEASE_21.filter((entry) => !RELEASE_23.includes(entry)),
    ...RELEASE_20.filter(
      (entry) => !RELEASE_21.includes(entry) && !RELEASE_23.includes(entry),
    ),
  ],
  // 2.6 first, then 2.5 still new under its number for whoever skipped it
  // (its signing page, and the Studio's slides in the Scenes part), then
  // everything before, no longer announced.
  '2.6': [
    ...announced('2.6', RELEASE_26),
    ...announced('2.5', [SIGNED]),
    ...announced('2.5', RELEASE_25),
    SONG_LEVEL,
    ...RELEASE_24,
    ...RELEASE_23,
    // The walkthrough film opens from 2.5's first page, so it is not shown twice.
    ...RELEASE_22.filter((entry) => entry.id !== WALKTHROUGH_SLIDE),
    ...RELEASE_21.filter((entry) => !RELEASE_23.includes(entry)),
    ...RELEASE_20.filter(
      (entry) => !RELEASE_21.includes(entry) && !RELEASE_23.includes(entry),
    ),
  ],
  // The sound's What's New opens on 2.5's signing, then 2.4's sound,
  // never shown as a slide before; the Visualizers' opens on 2.5's own and
  // keeps 2.4 as new under its number.
  '2.5': [
    ...announced('2.5', [SIGNED]),
    ...announced('2.5', RELEASE_25),
    ...announced('2.4', [SONG_LEVEL]),
    ...announced('2.4', RELEASE_24),
    // Earlier features remain discoverable without being announced again.
    ...RELEASE_23,
    // The walkthrough film opens from 2.5's first page, so it is not shown twice.
    ...RELEASE_22.filter((entry) => entry.id !== WALKTHROUGH_SLIDE),
    ...RELEASE_21.filter((entry) => !RELEASE_23.includes(entry)),
    ...RELEASE_20.filter(
      (entry) => !RELEASE_21.includes(entry) && !RELEASE_23.includes(entry),
    ),
  ],
  '2.4': [
    ...announced('2.4', RELEASE_24),
    ...announced('2.3', RELEASE_23),
    // Earlier features remain discoverable without being announced again.
    ...RELEASE_22,
    ...RELEASE_21.filter((entry) => !RELEASE_23.includes(entry)),
    ...RELEASE_20.filter(
      (entry) => !RELEASE_21.includes(entry) && !RELEASE_23.includes(entry),
    ),
  ],
  '2.3': [
    ...announced('2.3', RELEASE_23),
    ...announced('2.2', RELEASE_22),
    // Earlier features remain discoverable without being announced again;
    // the games slide 2.0 announced is 2.3's now.
    ...RELEASE_21.filter((entry) => !RELEASE_23.includes(entry)),
    ...RELEASE_20.filter(
      (entry) => !RELEASE_21.includes(entry) && !RELEASE_23.includes(entry),
    ),
  ],
  '2.2': [
    ...announced('2.2', RELEASE_22),
    ...announced('2.1', RELEASE_21),
    // Earlier features remain discoverable without being announced again.
    ...RELEASE_20.filter((entry) => !RELEASE_21.includes(entry)),
  ],
  '1.6': announced('1.6', [SECOND_OUTPUT, SHARE_AUDIO]),
  '1.7': announced('1.7', RELEASE_17),
  '2.0': [
    ...announced('2.0', RELEASE_20),
    ...announced(
      '1.7',
      RELEASE_17.filter((entry) => !RELEASE_20.includes(entry)),
    ),
  ],
  // A slide 2.1 moved up is new under 2.1 alone, as the Room is under 2.0.
  '2.1': [
    ...announced('2.1', RELEASE_21),
    ...announced(
      '2.0',
      RELEASE_20.filter((entry) => !RELEASE_21.includes(entry)),
    ),
  ],
};

/**
 * 1.7's slides, standing from 2.1 on: two releases back, they are no longer
 * new to anyone coming from the one before, and nothing announced once leaves
 * the tour. The Room stays with 2.0, which announced most of it.
 */
const STANDING_17: TSlideEntry[] = RELEASE_17.filter(
  (entry) => !RELEASE_20.includes(entry),
);

/**
 * The standing slides: everything that has been here a while, for whoever has
 * never opened it. A release's new slides join this list once the next
 * release takes their place, so nothing announced once disappears from the
 * tour. Always after the new ones, always in this order: the most recent
 * arrivals first, then the tabs, ending on Online Media, the thing most
 * people came for; only the maker's note (`SUPPORT_PAGES`) comes after it.
 */
const ALWAYS: TSlideEntry[] = [
  ...STANDING_17,
  SECOND_OUTPUT,
  SHARE_AUDIO,
  {
    id: 'library',
    titleKey: 'tour.library.title',
    subtitleKey: 'tour.library.subtitle',
  },
  {
    id: 'dsp',
    titleKey: 'tour.dsp.title',
    subtitleKey: 'tour.dsp.subtitle',
  },
  {
    id: 'custom-looks',
    titleKey: 'tour.looks.title',
    subtitleKey: 'tour.looks.subtitle',
  },
  {
    id: 'karaoke',
    titleKey: 'tour.karaoke.title',
    subtitleKey: 'tour.karaoke.subtitle',
  },
  {
    id: 'karaoke-maker',
    titleKey: 'tour.maker.title',
    subtitleKey: 'tour.maker.subtitle',
  },
  {
    id: 'online-media',
    titleKey: 'tour.media.title',
    subtitleKey: 'tour.media.subtitle',
  },
];

/**
 * The last page of both What's News, for whoever reads to the end: the
 * maker's note asking for support (Ivan, 2026-12-08). One entry per part, as
 * a slide belongs to one part only.
 */
const SUPPORT_PAGES: TSlideEntry[] = [
  {
    id: 'support-the-work',
    titleKey: 'supportNote.tour.name',
    subtitleKey: 'supportNote.tour.subtitle',
  },
  {
    id: 'support-the-work-visuals',
    part: 'visuals',
    titleKey: 'supportNote.tour.name',
    subtitleKey: 'supportNote.tour.subtitle',
  },
];

/**
 * What only Windows has: Dynamic lighting goes through Windows Dynamic
 * Lighting and Razer Chroma's Windows service, so Linux does not show it.
 * The tray slide draws Windows' taskbar corner and says "sign in to
 * Windows"; Linux starts in the tray too, but only on a desktop that draws
 * tray icons, which that picture cannot promise. The 2.2 walkthrough was
 * recorded on Windows and Linux shows it all the same (Ivan, 2026-10-29: "the
 * app keep not showing the walt video on whats new"). The Mic tab's voice
 * rack runs inside the Windows engine on the microphone, and the Linux
 * engine processes no microphone; an output's own effects are a maker's
 * registrations in Windows, which the Output card only offers there.
 */
const WINDOWS_ONLY = new Set([
  'dynamic-lighting',
  'mic-26',
  'mic-27',
  'output-27',
  'tray-start',
]);

export const featureTourFor = (version: string): ITourSlide[] => {
  const featured = NEW_BY_RELEASE[featureTourKey(version)] ?? [];
  const featuredIds = new Set(featured.map((entry) => entry.id));
  const slides = [
    ...featured,
    ...ALWAYS.filter((entry) => !featuredIds.has(entry.id)),
    ...SUPPORT_PAGES,
  ];
  return runsOnLinux()
    ? slides.filter((entry) => !WINDOWS_ONLY.has(entry.id))
    : slides;
};

/** A part's slides, in the tour's order. */
export const slidesOfPart = (
  slides: ITourSlide[],
  part: TTourPart,
): ITourSlide[] => slides.filter((slide) => (slide.part ?? 'sound') === part);

/**
 * The slides a part announces as new in this version, `major.minor`:
 * nothing when the release brought that part nothing.
 */
export const newInPart = (
  slides: ITourSlide[],
  part: TTourPart,
  version: string,
): ITourSlide[] =>
  slidesOfPart(slides, part).filter(
    (slide) => slide.release === featureTourKey(version),
  );
