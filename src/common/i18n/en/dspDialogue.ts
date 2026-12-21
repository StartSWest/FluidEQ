/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Dialogue's page (`dsp.dialogue.*`), its profiles' names and its line in
 * Help's DSP list, in a file of their own as the knob EQ's are. The voice
 * model's download says the words the Denoise card already has
 * (`dsp.denoise.voiceDownload` and the two beside it).
 */
export default {
  'dsp.dialogue.title': 'Dialogue',
  'dsp.dialogue.description':
    'Keeps a film’s voices above its explosions, music and effects, measured against the voices themselves, so you never ride the volume.',
  'dsp.dialogue.engineOld':
    'Dialogue needs the newest FluidEQ Engine. The rest of the rack is playing; this filter starts once the engine is updated.',
  'dsp.dialogue.picture': 'What the dials do to a minute of a film',
  'dsp.dialogue.voices': 'Voices',
  'dsp.dialogue.ceiling': 'Loudest +{db} dB',
  'dsp.dialogue.asMixed': 'As mixed',
  'dsp.dialogue.asHeard': 'As you hear it',
  'dsp.dialogue.clarity': 'Clarity',
  'dsp.dialogue.clarityTitle': 'While someone speaks',
  'dsp.dialogue.clarityHint': 'Everything else steps back',
  'dsp.dialogue.clarityFigure': '−{db} dB',
  'dsp.dialogue.guard': 'Guard',
  'dsp.dialogue.guardTitle': 'Loud moments',
  'dsp.dialogue.guardHint': 'Never more than this over the voices',
  'dsp.dialogue.guardFigure': '+{db} dB',
  'dsp.dialogue.ai': 'AI voices',
  'dsp.dialogue.aiHint':
    'Finds the voices with the voice model, so music and explosions step back twice as far without taking the voices with them. Uses more processor and delays the sound about 90 ms.',
  'dsp.dialogue.aiMissing':
    'Needs the voice model, the 10 MB download the Voice module of Denoise uses. It runs on this PC; nothing is sent anywhere.',
  'dsp.dialogue.isolate': 'Voices only',
  'dsp.dialogue.isolateHint': 'Hear only the voices, as this filter finds them',
  'dsp.dialoguePreset.movie': 'Movie',
  'dsp.dialoguePreset.dubbed': 'Dubbed film',
  'dsp.dialoguePreset.night': 'Night',
  'dsp.dialoguePreset.gentle': 'Series',
  'help.dsp.dialogue': 'Keeps a film’s voices above its explosions and music.',
  'help.dialogue.title': 'Dialogue: hear the voices in a film',
  'help.dialogue.intro':
    'Dialogue keeps a film’s voices above its explosions, music and effects. It measures the loud moments against the voices themselves, so you do not have to ride the volume.',
  'help.dialogue.steps':
    'Open DSP → Dialogue, switch it on and pick a profile: Movie, Dubbed film, Night or Series. The Movie and Movie · Room presets switch it on for you.\nRaise Clarity until every word is easy to follow: it sets how far everything else steps back while someone speaks.\nRaise Guard if explosions still jump out: it sets how far above the voices a loud moment may go.\nTurn Voices only on to hear what the filter takes for voices, then turn it off again.\nFor a cleaner separation, download the voice model and switch AI voices on. It uses more processor and delays the sound about 90 ms.',
  'help.dialogue.tip':
    'If the background sounds as if it breathes in and out, lower Clarity. Dialogue is made for films and series; leave it off for music.',
  'help.dialogue.keywords':
    'dialogue, voices, speech, film, movie, dubbed, explosions, effects, loud, quiet voices, night mode, series, clarity, guard, ai voices',
};
