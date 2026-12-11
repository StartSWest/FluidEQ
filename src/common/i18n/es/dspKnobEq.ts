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
  'dsp.knobEq.title': 'EQ de perillas',
  'dsp.knobEq.description':
    'Un ecualizador que se toca de oído: graves, medios y agudos en perillas, y Textura para dar color analógico. No añade retardo.',
  'dsp.knobEq.engineOld':
    'El EQ de perillas necesita el FluidEQ Engine más reciente. El resto del rack está sonando; este filtro empieza en cuanto el motor se actualice.',
  'dsp.knobEq.focus': 'Foco',
  'dsp.knobEq.meters': 'Nivel de salida, izquierda y derecha',
  'dsp.knobEq.voices': 'Textura de sonido',
  'dsp.knobEq.voice.valve': 'Válvula',
  'dsp.knobEq.voice.tape': 'Cinta',
  'dsp.knobEq.voice.iron': 'Hierro',
  'dsp.knobEq.voice.transistor': 'Transistor',
  'dsp.knobEq.voice.silk': 'Seda',
  'dsp.knobEq.voiceHint.valve': 'Cálida y redonda: engorda voces y graves.',
  'dsp.knobEq.voiceHint.tape':
    'Suaviza los picos y los agudos duros, y une la mezcla.',
  'dsp.knobEq.voiceHint.iron':
    'Peso y pegada en los graves, medios más densos.',
  'dsp.knobEq.voiceHint.transistor':
    'Nítida y con ataque: más presencia y filo.',
  'dsp.knobEq.voiceHint.silk': 'Un brillo fino arriba: aire sin dureza.',
  'dsp.knobEqPreset.warmVinyl': 'Vinilo cálido',
  'dsp.knobEqPreset.tapeDeck': 'Pletina de cinta',
  'dsp.knobEqPreset.bigIron': 'Hierro pesado',
  'dsp.knobEqPreset.radioVoice': 'Voz de radio',
  'dsp.knobEqPreset.openAir': 'Aire abierto',
  'dsp.knobEqPreset.loudness': 'Loudness',
  'dsp.knobEqPreset.punchyBass': 'Graves con pegada',
};
