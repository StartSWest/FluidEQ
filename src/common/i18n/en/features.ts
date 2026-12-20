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
  'features.offFree': 'Off: costs nothing',
  'features.welcome.eyebrow': 'Welcome to {product}',
  'features.welcome.title': 'What will you use it for?',
  'features.welcome.body':
    'What you leave off takes no tab, no memory and no processor time. The EQ and the audio engine are always on. You can change this any time in the main menu.',
  'features.welcome.each': 'Choose each one',
  'features.welcome.start': 'Start',
  'features.preset.player': 'Sound and player',
  'features.presetFor.everything': 'For all of FluidEQ: every part on',
  'features.presetFor.player':
    'For listening to your music: all the sound, the Library and Karaoke',
  'features.presetFor.audio':
    'For tuning every program’s sound: EQ, DSP, Mic and Gaming Lab',
  'features.presetFor.headphone':
    'For a corrected headphone and nothing else: the EQ alone',
  'features.dspOff.hint': 'DSP off: {rack}',
  'features.dspOff.notes':
    'DSP is switched off, so this preset’s rack is not playing. Its curve still plays in the main EQ.',
  'features.dspOff.turnOn': 'Turn on DSP for the full sound',
  'features.dspOff.editing':
    'DSP is off: you are editing the curve only. The rack stays as it is, for when DSP is on.',
  'features.dspOff.browse': 'Browse presets',
};
