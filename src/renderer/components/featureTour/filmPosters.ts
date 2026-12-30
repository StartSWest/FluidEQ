/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import compactPlayer from './filmPosters/compact-player.jpg';
import customLooks from './filmPosters/custom-looks.jpg';
import deEsser from './filmPosters/de-esser.jpg';
import deleteImport from './filmPosters/delete-import.jpg';
import dsp from './filmPosters/dsp.jpg';
import eachEar from './filmPosters/each-ear.jpg';
import engineSound from './filmPosters/engine-sound.jpg';
import everyOutput from './filmPosters/every-output.jpg';
import fluideqEngine from './filmPosters/fluideq-engine.jpg';
import gamingLab from './filmPosters/gaming-lab.jpg';
import gamingLabOverview from './filmPosters/gaming-lab-overview.jpg';
import headphonePresets from './filmPosters/headphone-presets.jpg';
// The app's own window, not a frame of its film: that one is recorded after the
// build, and an older film plays in its place until it is on the site.
import howItWorks from './filmPosters/how-it-works.jpg';
import karaoke from './filmPosters/karaoke.jpg';
import karaokeMaker from './filmPosters/karaoke-maker.jpg';
import library from './filmPosters/library.jpg';
// Not a frame of its film, which is recorded after the build: one of
// FluidEQ's own scenes as the graph drew it (the tour's capture), so the
// frame shows the visualizers before the film arrives and behind "coming
// soon" until it is uploaded. Swap for a real frame when there is one.
import visuals from '../../../../assets/tour/scene-neon-city.jpg';

/**
 * A frame of each film, bundled with the app, by film id: what a film's
 * frame shows before the site has sent a single picture — on the What's New
 * slide while it loads, and in Help until play is pressed.
 */
const FILM_POSTERS: Readonly<Record<string, string>> = {
  'compact-player': compactPlayer,
  'custom-looks': customLooks,
  'de-esser': deEsser,
  'delete-import': deleteImport,
  dsp,
  'each-ear': eachEar,
  'engine-sound': engineSound,
  'every-output': everyOutput,
  'fluideq-engine': fluideqEngine,
  'gaming-lab': gamingLab,
  'gaming-lab-overview': gamingLabOverview,
  'headphone-presets': headphonePresets,
  'how-it-works': howItWorks,
  karaoke,
  'karaoke-maker': karaokeMaker,
  library,
  visuals,
};

export default FILM_POSTERS;
