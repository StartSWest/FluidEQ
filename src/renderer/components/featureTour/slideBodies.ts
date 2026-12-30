/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License version 3 or later.
*/

import type { ComponentType } from 'react';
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
import WalkthroughSlide from './WalkthroughSlide';
import { WALKTHROUGH_SLIDE } from './walkthroughFilm';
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
  MoreScenesSlide31,
  MoreSoundSlide31,
  RoomsSlide,
  ThemeShowSlide,
  WholeWindowSlide,
} from './release31';
import { AwaySlide, MoreSlide32 } from './release32';
import GetPlusSlide from './GetPlusSlide';
import { GET_PLUS_SLIDE, PLUS_TAB_SLIDE } from './getPlusOffer';
import type { ISlideActions } from './slides';

/**
 * What each of What's New's slides draws, by the slide's id (`slides.ts`).
 *
 * Apart from the list because the drawings are built from the app's own parts
 * - the rack, the Studio, Karaoke, the Library - and whatever imports them
 * brings all of those with it. Only the tour does (`featureTourPage.ts`).
 */
const SLIDE_BODIES: Readonly<
  Record<string, ComponentType<{ actions: ISlideActions }>>
> = {
  'second-output': SecondOutputSlide,
  'share-audio': ShareAudioSlide,
  room: RoomSlide,
  'compact-player': CompactPlayerSlide,
  'game-presets': GamingLabSlide,
  'fluideq-engine': FluidEngineSlide,
  'fluideq-plus': PlusSlide,
  visualizers: VisualizersSlide,
  'dynamic-lighting': DynamicLightingSlide,
  'new-look': LookSlide,
  'visualizer-engine': VisualizerEngineSlide,
  'pointer-sparks': SparksSlide,
  presets: PresetsSlide,
  'engine-sound': EngineSoundSlide,
  'graph-views': GraphViewsSlide,
  tone: ToneSlide,
  studio: StudioSlide,
  'guide-search': GuideSearchSlide,
  'every-output': OutputsSlide,
  'each-ear': EarsSlide,
  'band-labels': BandsSlide,
  'my-curves': MyCurvesSlide,
  'song-sound': SongsSlide,
  'de-esser': DeEsserSlide,
  'studio-chat': StudioChatSlide,
  [WALKTHROUGH_SLIDE]: WalkthroughSlide,
  'karaoke-background': KaraokeBackgroundSlide,
  'tray-start': TraySlide,
  languages: LanguagesSlide,
  'studio-animations': AnimationsSlide,
  'studio-pictures': PicturesSlide,
  'studio-stage': StageSlide,
  'studio-ai': StudioAiSlide,
  'scene-controls': SceneControlsSlide,
  'song-level': SongLevelSlide,
  'studio-fullscreen': FullscreenSlide,
  'studio-watch': WatchSlide,
  'studio-makers': MakersSlide,
  'studio-code': CodeSlide,
  signed: SignedSlide,
  'window-26': WindowSlide,
  'auto-eq-26': AutoEqSlide,
  'mic-26': MicSlide,
  'eq-26': EqSlide,
  'dynamics-26': DynamicsSlide,
  'library-26': LibrarySlide26,
  'karaoke-26': KaraokeSlide26,
  'plus-26': PlusSlide26,
  'looks-26': LooksSlide,
  'publish-26': PublishSlide,
  'colours-26': ColoursSlide,
  [GET_PLUS_SLIDE]: GetPlusSlide,
  [PLUS_TAB_SLIDE]: StoreSlide,
  'auto-normalize-27': AutoNormalizeSlide,
  'themes-27': ThemesSlide,
  'tune-27': TuneSlide,
  'record-27': RecordSlide,
  'smart-eq-27': SmartEqSlide,
  'pages-27': EveryPageSlide,
  'knob-eq-27': KnobEqSlide,
  'saturation-27': SaturationSlide,
  'edit-look-27': EditLookSlide,
  'favourites-27': FavouritesSlide,
  'gaming-share-27': GamingShareSlide,
  'output-27': OutputSlide,
  'mic-27': MicAroundSlide,
  'library-27': LibraryMenusSlide,
  'features-27': FeaturesSlide,
  'more-27': MoreSoundSlide,
  'grid-27': GridSlide,
  'ideas-27': IdeasSlide,
  'studio-27': StudioSlide27,
  'more-scenes-27': MoreScenesSlide,
  'themes-31': WholeWindowSlide,
  'dialogue-31': DialogueSlide,
  'rooms-31': RoomsSlide,
  'theme-show-31': ThemeShowSlide,
  'more-31': MoreSoundSlide31,
  'more-scenes-31': MoreScenesSlide31,
  'away-32': AwaySlide,
  'more-32': MoreSlide32,
  library: LibrarySlide,
  dsp: DspSlide,
  'custom-looks': CustomLooksSlide,
  karaoke: KaraokeSlide,
  'karaoke-maker': KaraokeMakerSlide,
  'online-media': OnlineMediaSlide,
  'support-the-work': SupportSlide,
  'support-the-work-visuals': SupportSlide,
};

export default SLIDE_BODIES;
