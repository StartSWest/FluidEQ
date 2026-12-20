/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The knob EQ's page (`dsp.knobEq.*`), its five sound textures and its
 * profiles' names, in a file of their own as the Dynamics stage's are. Its
 * ranges, Gain, Freq and Texture are the words the rack already has
 * (`eq.tone.*`, `dsp.eq.gain`, `dsp.exciter.bandFreq`,
 * `dsp.exciter.texture`).
 */
export default {
  'dsp.knobEq.title': 'Knob EQ',
  'dsp.knobEq.description':
    'An equaliser played by ear: bass, mid and treble on knobs, and Texture for analogue colour. It adds no delay.',
  'dsp.knobEq.engineOld':
    'The knob EQ needs the newest FluidEQ Engine. The rest of the rack is playing; this filter starts once the engine is updated.',
  'dsp.knobEq.focus': 'Focus',
  'dsp.knobEq.meters': 'Output level, left and right',
  'dsp.knobEq.voices': 'Sound texture',
  'dsp.knobEq.voice.valve': 'Valve',
  'dsp.knobEq.voice.tape': 'Tape',
  'dsp.knobEq.voice.iron': 'Iron',
  'dsp.knobEq.voice.transistor': 'Transistor',
  'dsp.knobEq.voice.silk': 'Silk',
  'dsp.knobEq.voiceHint.valve': 'Warm and round: it thickens voices and bass.',
  'dsp.knobEq.voiceHint.tape':
    'Softens peaks and hard treble, and holds the mix together.',
  'dsp.knobEq.voiceHint.iron': 'Weight and punch in the bass, denser mids.',
  'dsp.knobEq.voiceHint.transistor':
    'Crisp, with attack: more presence and edge.',
  'dsp.knobEq.voiceHint.silk':
    'A fine sheen on the top: air without harshness.',
  'dsp.knobEqPreset.warmVinyl': 'Warm vinyl',
  'dsp.knobEqPreset.tapeDeck': 'Tape deck',
  'dsp.knobEqPreset.bigIron': 'Big iron',
  'dsp.knobEqPreset.radioVoice': 'Radio voice',
  'dsp.knobEqPreset.openAir': 'Open air',
  'dsp.knobEqPreset.loudness': 'Loudness',
  'dsp.knobEqPreset.punchyBass': 'Punchy bass',
};
