/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License version 3 or later.
*/

import type { ComponentType } from 'react';
import type { TranslationKey } from '../../../common/i18n';
import { featureTourKey, type TTourPart } from '../../../common/featureTour';
import ShareAudioSlide from './ShareAudioSlide';
import SupportSlide from './SupportSlide';
import {
  CustomLooksSlide,
  DspSlide,
  KaraokeMakerSlide,
  KaraokeSlide,
  LibrarySlide,
  OnlineMediaSlide,
  SecondOutputSlide,
} from './evergreen';
import {
  DynamicLightingSlide,
  FluidEngineSlide,
  PlusSlide,
  RoomSlide,
  VisualizersSlide,
} from './release17';
import {
  GraphViewsSlide,
  GuideSearchSlide,
  LookSlide,
  PresetsSlide,
  StudioSlide,
  ToneSlide,
} from './release18';
import {
  EngineSoundSlide,
  SparksSlide,
  VisualizerEngineSlide,
} from './release20';
import {
  BandsSlide,
  CompactPlayerSlide,
  DeEsserSlide,
  EarsSlide,
  MyCurvesSlide,
  OutputsSlide,
  SongsSlide,
  StudioChatSlide,
} from './release21';
import KaraokeBackgroundSlide, { LanguagesSlide, TraySlide } from './release22';
import GamingLabSlide from './release23';
import {
  AnimationsSlide,
  PicturesSlide,
  SceneControlsSlide,
  StageSlide,
  StudioAiSlide,
} from './release24';
import SignedSlide from './release25Sound';
import SongLevelSlide from './release24Sound';
import {
  CodeSlide,
  FullscreenSlide,
  MakersSlide,
  WatchSlide,
} from './release25';
import WalkthroughSlide, { WALKTHROUGH_FILM } from './WalkthroughSlide';
import {
  AutoEqSlide,
  DynamicsSlide,
  EqSlide,
  KaraokeSlide26,
  LibrarySlide26,
  MicSlide,
  WindowSlide,
} from './release26';
import {
  ColoursSlide,
  LooksSlide,
  PlusSlide26,
  PublishSlide,
} from './release26Visuals';
import {
  EveryPageSlide,
  FeaturesSlide,
  RecordSlide,
  SmartEqSlide,
  GamingShareSlide,
  KnobEqSlide,
  LibraryMenusSlide,
  MicAroundSlide,
  MoreSoundSlide,
  AutoNormalizeSlide,
  OutputSlide,
  SaturationSlide,
  TuneSlide,
} from './release27';
import {
  EditLookSlide,
  FavouritesSlide,
  GridSlide,
  StoreSlide,
  ThemesSlide,
  IdeasSlide,
  MoreScenesSlide,
  StudioSlide27,
} from './release27Visuals';
import {
  DialogueSlide,
  ThemeShowSlide,
  MoreScenesSlide31,
  MoreSoundSlide31,
} from './release31';
import GetPlusSlide from './GetPlusSlide';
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
  /** Put another slide of the same What's New on stage, by its id. */
  showSlide: (id: string) => void;
}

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
  Body: ComponentType<{ actions: ISlideActions }>;
}

type TSlideEntry = Omit<ITourSlide, 'release'>;

const SECOND_OUTPUT: TSlideEntry = {
  id: 'second-output',
  titleKey: 'tour.output.title',
  subtitleKey: 'tour.output.subtitle',
  Body: SecondOutputSlide,
};

const SHARE_AUDIO: TSlideEntry = {
  id: 'share-audio',
  titleKey: 'tour.share.title',
  subtitleKey: 'tour.share.subtitle',
  Body: ShareAudioSlide,
};

const ROOM: TSlideEntry = {
  id: 'room',
  titleKey: 'tour.room.title',
  subtitleKey: 'tour.room.subtitle',
  Body: RoomSlide,
};

/**
 * 2.0 announced the Compact player as two players; 2.1 made them one (Ivan,
 * 2026-10-25), and the slide moves up to say so, as the Room's did.
 */
const COMPACT_PLAYER: TSlideEntry = {
  id: 'compact-player',
  titleKey: 'tour.player.title',
  subtitleKey: 'tour.player.subtitle',
  Body: CompactPlayerSlide,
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
  Body: GamingLabSlide,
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
    Body: FluidEngineSlide,
  },
  ROOM,
  {
    id: 'fluideq-plus',
    titleKey: 'tour.plus.title',
    subtitleKey: 'tour.plus.subtitle',
    Body: PlusSlide,
  },
  {
    id: 'visualizers',
    titleKey: 'tour.visualizers.title',
    subtitleKey: 'tour.visualizers.subtitle',
    Body: VisualizersSlide,
  },
  {
    id: 'dynamic-lighting',
    titleKey: 'tour.lighting.title',
    subtitleKey: 'tour.lighting.subtitle',
    Body: DynamicLightingSlide,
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
    Body: LookSlide,
  },
  {
    id: 'visualizer-engine',
    titleKey: 'tour.gpu.title',
    subtitleKey: 'tour.gpu.subtitle',
    Body: VisualizerEngineSlide,
  },
  {
    id: 'pointer-sparks',
    titleKey: 'tour.sparks.title',
    subtitleKey: 'tour.sparks.subtitle',
    Body: SparksSlide,
  },
  {
    id: 'presets',
    titleKey: 'tour.presets.title',
    subtitleKey: 'tour.presets.subtitle',
    Body: PresetsSlide,
  },
  {
    id: 'engine-sound',
    titleKey: 'tour.sound.title',
    subtitleKey: 'tour.sound.subtitle',
    Body: EngineSoundSlide,
  },
  ROOM,
  GAMING_LAB,
  COMPACT_PLAYER,
  {
    id: 'graph-views',
    titleKey: 'tour.graph.title',
    subtitleKey: 'tour.graph.subtitle',
    Body: GraphViewsSlide,
  },
  {
    id: 'tone',
    titleKey: 'tour.tone.title',
    subtitleKey: 'tour.tone.subtitle',
    Body: ToneSlide,
  },
  {
    id: 'studio',
    part: 'visuals',
    titleKey: 'tour.studio.title',
    subtitleKey: 'tour.studio.subtitle',
    Body: StudioSlide,
  },
  {
    id: 'guide-search',
    titleKey: 'tour.help.title',
    subtitleKey: 'tour.help.subtitle',
    Body: GuideSearchSlide,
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
    Body: OutputsSlide,
  },
  {
    id: 'each-ear',
    titleKey: 'tour.ears.title',
    subtitleKey: 'tour.ears.subtitle',
    Body: EarsSlide,
  },
  SHARE_AUDIO,
  COMPACT_PLAYER,
  {
    id: 'band-labels',
    titleKey: 'tour.bands.title',
    subtitleKey: 'tour.bands.subtitle',
    Body: BandsSlide,
  },
  {
    id: 'my-curves',
    titleKey: 'tour.myCurves.title',
    subtitleKey: 'tour.myCurves.subtitle',
    Body: MyCurvesSlide,
  },
  {
    id: 'song-sound',
    titleKey: 'tour.songs.title',
    subtitleKey: 'tour.songs.subtitle',
    Body: SongsSlide,
  },
  {
    id: 'de-esser',
    titleKey: 'tour.deesser.title',
    subtitleKey: 'tour.deesser.subtitle',
    Body: DeEsserSlide,
  },
  {
    id: 'studio-chat',
    part: 'visuals',
    titleKey: 'tour.chat.title',
    subtitleKey: 'tour.chat.subtitle',
    Body: StudioChatSlide,
  },
];

/**
 * 2.2: the walkthrough of the whole app first, then Karaoke's backdrop,
 * starting in the tray and the two new languages.
 */
const RELEASE_22: TSlideEntry[] = [
  {
    id: WALKTHROUGH_FILM,
    titleKey: 'tour.walkthrough.title',
    subtitleKey: 'tour.walkthrough.subtitle',
    Body: WalkthroughSlide,
  },
  {
    id: 'karaoke-background',
    titleKey: 'tour.karaokeBackground.title',
    subtitleKey: 'tour.karaokeBackground.subtitle',
    Body: KaraokeBackgroundSlide,
  },
  {
    id: 'tray-start',
    titleKey: 'tour.tray.title',
    subtitleKey: 'tour.tray.subtitle',
    Body: TraySlide,
  },
  {
    id: 'languages',
    titleKey: 'tour.languages.title',
    subtitleKey: 'tour.languages.subtitle',
    Body: LanguagesSlide,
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
    Body: AnimationsSlide,
  },
  {
    id: 'studio-pictures',
    part: 'visuals',
    titleKey: 'tour.pictures.title',
    subtitleKey: 'tour.pictures.subtitle',
    Body: PicturesSlide,
  },
  {
    id: 'studio-stage',
    part: 'visuals',
    titleKey: 'tour.stage.title',
    subtitleKey: 'tour.stage.subtitle',
    Body: StageSlide,
  },
  {
    id: 'studio-ai',
    part: 'visuals',
    titleKey: 'tour.ai.title',
    subtitleKey: 'tour.ai.subtitle',
    Body: StudioAiSlide,
  },
  {
    id: 'scene-controls',
    titleKey: 'tour.controls.title',
    subtitleKey: 'tour.controls.subtitle',
    Body: SceneControlsSlide,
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
  Body: SongLevelSlide,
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
    Body: FullscreenSlide,
  },
  {
    id: 'studio-watch',
    part: 'visuals',
    titleKey: 'tour.watch.title',
    subtitleKey: 'tour.watch.subtitle',
    Body: WatchSlide,
  },
  {
    id: 'studio-makers',
    part: 'visuals',
    titleKey: 'tour.makers.title',
    subtitleKey: 'tour.makers.subtitle',
    Body: MakersSlide,
  },
  {
    id: 'studio-code',
    part: 'visuals',
    titleKey: 'tour.code.title',
    subtitleKey: 'tour.code.subtitle',
    Body: CodeSlide,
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
  Body: SignedSlide,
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
    Body: WindowSlide,
  },
  {
    id: 'auto-eq-26',
    titleKey: 'tour.v26.autoEq.name',
    subtitleKey: 'tour.v26.autoEq.subtitle',
    Body: AutoEqSlide,
  },
  {
    id: 'mic-26',
    titleKey: 'tour.v26.mic.name',
    subtitleKey: 'tour.v26.mic.subtitle',
    Body: MicSlide,
  },
  {
    id: 'eq-26',
    titleKey: 'tour.v26.eq.name',
    subtitleKey: 'tour.v26.eq.subtitle',
    Body: EqSlide,
  },
  {
    id: 'dynamics-26',
    titleKey: 'tour.v26.dynamics.name',
    subtitleKey: 'tour.v26.dynamics.subtitle',
    Body: DynamicsSlide,
  },
  {
    id: 'library-26',
    titleKey: 'tour.v26.library.name',
    subtitleKey: 'tour.v26.library.subtitle',
    Body: LibrarySlide26,
  },
  {
    id: 'karaoke-26',
    titleKey: 'tour.v26.karaoke.name',
    subtitleKey: 'tour.v26.karaoke.subtitle',
    Body: KaraokeSlide26,
  },
  // The Scenes tab's own What's New, in the same look, Plus first.
  {
    id: 'plus-26',
    titleKey: 'tour.v26.plus.name',
    subtitleKey: 'tour.v26.plus.subtitle',
    Body: PlusSlide26,
  },
  {
    id: 'looks-26',
    titleKey: 'tour.v26.looks.name',
    subtitleKey: 'tour.v26.looks.subtitle',
    Body: LooksSlide,
  },
  {
    id: 'publish-26',
    part: 'visuals',
    titleKey: 'tour.v26.publish.name',
    subtitleKey: 'tour.v26.publish.subtitle',
    Body: PublishSlide,
  },
  {
    id: 'colours-26',
    titleKey: 'tour.v26.colours.name',
    subtitleKey: 'tour.v26.colours.subtitle',
    Body: ColoursSlide,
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
    Body: GetPlusSlide,
  },
  {
    id: PLUS_TAB_SLIDE,
    titleKey: 'tour.v27.store.name',
    subtitleKey: 'tour.v27.store.subtitle',
    Body: StoreSlide,
  },
  {
    id: 'auto-normalize-27',
    titleKey: 'tour.v27.autoNormalize.name',
    subtitleKey: 'tour.v27.autoNormalize.subtitle',
    Body: AutoNormalizeSlide,
  },
  {
    id: 'themes-27',
    titleKey: 'tour.v27.themes.name',
    subtitleKey: 'tour.v27.themes.subtitle',
    Body: ThemesSlide,
  },
  {
    id: 'tune-27',
    titleKey: 'tour.v27.tune.name',
    subtitleKey: 'tour.v27.tune.subtitle',
    Body: TuneSlide,
  },
  {
    id: 'record-27',
    titleKey: 'tour.v27.record.name',
    subtitleKey: 'tour.v27.record.subtitle',
    Body: RecordSlide,
  },
  {
    id: 'smart-eq-27',
    titleKey: 'tour.v27.smart.name',
    subtitleKey: 'tour.v27.smart.subtitle',
    Body: SmartEqSlide,
  },
  {
    id: 'pages-27',
    titleKey: 'tour.v27.pages.name',
    subtitleKey: 'tour.v27.pages.subtitle',
    Body: EveryPageSlide,
  },
  {
    id: 'knob-eq-27',
    titleKey: 'tour.v27.knobEq.name',
    subtitleKey: 'tour.v27.knobEq.subtitle',
    Body: KnobEqSlide,
  },
  {
    id: 'saturation-27',
    titleKey: 'tour.v27.saturation.name',
    subtitleKey: 'tour.v27.saturation.subtitle',
    Body: SaturationSlide,
  },
  {
    id: 'edit-look-27',
    titleKey: 'tour.v27.editLook.name',
    subtitleKey: 'tour.v27.editLook.subtitle',
    Body: EditLookSlide,
  },
  {
    id: 'favourites-27',
    titleKey: 'tour.v27.favourites.name',
    subtitleKey: 'tour.v27.favourites.subtitle',
    Body: FavouritesSlide,
  },
  {
    id: 'gaming-share-27',
    titleKey: 'tour.v27.gaming.name',
    subtitleKey: 'tour.v27.gaming.subtitle',
    Body: GamingShareSlide,
  },
  {
    id: 'output-27',
    titleKey: 'tour.v27.output.name',
    subtitleKey: 'tour.v27.output.subtitle',
    Body: OutputSlide,
  },
  {
    id: 'mic-27',
    titleKey: 'tour.v27.mic.name',
    subtitleKey: 'tour.v27.mic.subtitle',
    Body: MicAroundSlide,
  },
  {
    id: 'library-27',
    titleKey: 'tour.v27.library.name',
    subtitleKey: 'tour.v27.library.subtitle',
    Body: LibraryMenusSlide,
  },
  {
    id: 'features-27',
    titleKey: 'tour.v27.features.name',
    subtitleKey: 'tour.v27.features.subtitle',
    Body: FeaturesSlide,
  },
  {
    id: 'more-27',
    titleKey: 'tour.v27.more.name',
    subtitleKey: 'tour.v27.more.subtitle',
    Body: MoreSoundSlide,
  },
  {
    id: 'grid-27',
    part: 'visuals',
    titleKey: 'tour.v27.grid.name',
    subtitleKey: 'tour.v27.grid.subtitle',
    Body: GridSlide,
  },
  {
    id: 'ideas-27',
    part: 'visuals',
    titleKey: 'tour.v27.ideas.name',
    subtitleKey: 'tour.v27.ideas.subtitle',
    Body: IdeasSlide,
  },
  {
    id: 'studio-27',
    part: 'visuals',
    titleKey: 'tour.v27.studio.name',
    subtitleKey: 'tour.v27.studio.subtitle',
    Body: StudioSlide27,
  },
  {
    id: 'more-scenes-27',
    part: 'visuals',
    titleKey: 'tour.v27.more.name',
    subtitleKey: 'tour.v27.more.subtitle',
    Body: MoreScenesSlide,
  },
];

/**
 * 3.1: Plus still opens the tour, one page of it for each person (Ivan,
 * 2026-12-16: "number 1 is plus"), then Dialogue, the theme show and the rest;
 * the Studio's few lines are in the Scenes tab's own.
 */
const RELEASE_31: TSlideEntry[] = [
  ...RELEASE_27.filter(
    ({ id }) => id === GET_PLUS_SLIDE || id === PLUS_TAB_SLIDE,
  ),
  {
    id: 'dialogue-31',
    titleKey: 'tour.v31.dialogue.name',
    subtitleKey: 'tour.v31.dialogue.subtitle',
    Body: DialogueSlide,
  },
  {
    id: 'theme-show-31',
    titleKey: 'tour.v31.show.name',
    subtitleKey: 'tour.v31.show.subtitle',
    Body: ThemeShowSlide,
  },
  {
    id: 'more-31',
    titleKey: 'tour.v27.more.name',
    subtitleKey: 'tour.v31.more.subtitle',
    Body: MoreSoundSlide31,
  },
  {
    id: 'more-scenes-31',
    part: 'visuals',
    titleKey: 'tour.v27.more.name',
    subtitleKey: 'tour.v31.more.subtitle',
    Body: MoreScenesSlide31,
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
    ...RELEASE_22.filter((entry) => entry.id !== WALKTHROUGH_FILM),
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
    ...RELEASE_22.filter((entry) => entry.id !== WALKTHROUGH_FILM),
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
    ...RELEASE_22.filter((entry) => entry.id !== WALKTHROUGH_FILM),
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
    ...RELEASE_22.filter((entry) => entry.id !== WALKTHROUGH_FILM),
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
    Body: LibrarySlide,
  },
  {
    id: 'dsp',
    titleKey: 'tour.dsp.title',
    subtitleKey: 'tour.dsp.subtitle',
    Body: DspSlide,
  },
  {
    id: 'custom-looks',
    titleKey: 'tour.looks.title',
    subtitleKey: 'tour.looks.subtitle',
    Body: CustomLooksSlide,
  },
  {
    id: 'karaoke',
    titleKey: 'tour.karaoke.title',
    subtitleKey: 'tour.karaoke.subtitle',
    Body: KaraokeSlide,
  },
  {
    id: 'karaoke-maker',
    titleKey: 'tour.maker.title',
    subtitleKey: 'tour.maker.subtitle',
    Body: KaraokeMakerSlide,
  },
  {
    id: 'online-media',
    titleKey: 'tour.media.title',
    subtitleKey: 'tour.media.subtitle',
    Body: OnlineMediaSlide,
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
    Body: SupportSlide,
  },
  {
    id: 'support-the-work-visuals',
    part: 'visuals',
    titleKey: 'supportNote.tour.name',
    subtitleKey: 'supportNote.tour.subtitle',
    Body: SupportSlide,
  },
];

export const featureTourFor = (version: string): ITourSlide[] => {
  const featured = NEW_BY_RELEASE[featureTourKey(version)] ?? [];
  const featuredIds = new Set(featured.map((entry) => entry.id));
  return [
    ...featured,
    ...ALWAYS.filter((entry) => !featuredIds.has(entry.id)),
    ...SUPPORT_PAGES,
  ];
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
