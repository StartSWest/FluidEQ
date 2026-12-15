/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The main menu's Features column and the first launch's choice of parts
 * (`common/features.ts`): which parts of FluidEQ run, and what each one
 * stops when it is switched off.
 */
export default {
  'features.title': 'Features',
  'features.preset.everything': 'Everything',
  'features.preset.audio': 'Audio processing only',
  'features.preset.headphone': 'Headphone EQ only',
  'features.preset.own': 'Your own choice',
  'features.fixed': 'EQ and audio engine',
  'features.always': 'Always on',
  'features.stops.dsp': 'Off: the DSP effects stop processing the sound',
  'features.stops.mic': 'Off: your microphone is heard without its effects',
  'features.stops.games': 'Off: nothing watches which game is open',
  'features.stops.library': 'Off: no music folder scans and no music player',
  'features.stops.karaoke': 'Off: no song separation and no stage',
  'features.stops.video': 'Off: its built-in browser is never started',
  'features.stops.share': 'Off: no network links and no sharing service',
  'features.stops.community':
    'Off: no Store or gallery updates; your look stays',
  'features.offFree': 'Off: costs nothing',
  'features.welcome.eyebrow': 'Welcome to {product}',
  'features.welcome.title': 'What will you use it for?',
  'features.welcome.body':
    'What you leave off takes no tab, no memory and no processor time. The EQ and the audio engine are always on. You can change this any time in the main menu.',
  'features.welcome.says.everything': 'Every part, as it comes',
  'features.welcome.says.audio': 'EQ, DSP, Mic and Gaming Lab',
  'features.welcome.says.headphone': 'The EQ and your headphone correction',
  'features.welcome.each': 'Choose each one',
  'features.welcome.start': 'Start',
};
