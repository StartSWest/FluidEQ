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
  'dsp.knobEq.title': 'Drehregler-EQ',
  'dsp.knobEq.description':
    'Ein Equalizer nach Gehör: Bass, Mitten und Höhen auf Drehreglern, dazu Textur für analoge Färbung. Er verzögert nichts.',
  'dsp.knobEq.engineOld':
    'Der Drehregler-EQ braucht die neueste FluidEQ Engine. Der Rest des Racks spielt; dieser Filter startet, sobald die Engine aktualisiert ist.',
  'dsp.knobEq.focus': 'Fokus',
  'dsp.knobEq.meters': 'Ausgangspegel, links und rechts',
  'dsp.knobEq.voices': 'Klangtextur',
  'dsp.knobEq.voice.valve': 'Röhre',
  'dsp.knobEq.voice.tape': 'Band',
  'dsp.knobEq.voice.iron': 'Eisen',
  'dsp.knobEq.voice.transistor': 'Transistor',
  'dsp.knobEq.voice.silk': 'Seide',
  'dsp.knobEq.voiceHint.valve': 'Warm und rund: macht Stimmen und Bass voller.',
  'dsp.knobEq.voiceHint.tape':
    'Glättet Spitzen und harte Höhen und hält den Mix zusammen.',
  'dsp.knobEq.voiceHint.iron': 'Gewicht und Druck im Bass, dichtere Mitten.',
  'dsp.knobEq.voiceHint.transistor':
    'Klar und zupackend: mehr Präsenz und Kante.',
  'dsp.knobEq.voiceHint.silk': 'Ein feiner Glanz ganz oben: Luft ohne Härte.',
  'dsp.knobEqPreset.warmVinyl': 'Warmes Vinyl',
  'dsp.knobEqPreset.tapeDeck': 'Bandmaschine',
  'dsp.knobEqPreset.bigIron': 'Schweres Eisen',
  'dsp.knobEqPreset.radioVoice': 'Radiostimme',
  'dsp.knobEqPreset.openAir': 'Offene Luft',
  'dsp.knobEqPreset.loudness': 'Loudness',
  'dsp.knobEqPreset.punchyBass': 'Druckvoller Bass',
};
