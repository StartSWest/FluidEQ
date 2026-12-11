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
  'dsp.knobEq.title': 'EQ a manopole',
  'dsp.knobEq.description':
    'Un equalizzatore che si regola a orecchio: bassi, medi e alti su manopole, e Trama per il colore analogico. Non aggiunge ritardo.',
  'dsp.knobEq.engineOld':
    'L’EQ a manopole richiede il FluidEQ Engine più recente. Il resto del rack sta suonando; questo filtro parte appena il motore viene aggiornato.',
  'dsp.knobEq.focus': 'Fuoco',
  'dsp.knobEq.meters': 'Livello di uscita, sinistra e destra',
  'dsp.knobEq.voices': 'Trama sonora',
  'dsp.knobEq.voice.valve': 'Valvola',
  'dsp.knobEq.voice.tape': 'Nastro',
  'dsp.knobEq.voice.iron': 'Ferro',
  'dsp.knobEq.voice.transistor': 'Transistor',
  'dsp.knobEq.voice.silk': 'Seta',
  'dsp.knobEq.voiceHint.valve': 'Calda e rotonda: dà corpo a voci e bassi.',
  'dsp.knobEq.voiceHint.tape':
    'Ammorbidisce i picchi e gli alti duri, e tiene insieme il mix.',
  'dsp.knobEq.voiceHint.iron': 'Peso e impatto nei bassi, medi più densi.',
  'dsp.knobEq.voiceHint.transistor':
    'Nitida e con attacco: più presenza e mordente.',
  'dsp.knobEq.voiceHint.silk':
    'Una lucentezza fine in alto: aria senza durezza.',
  'dsp.knobEqPreset.warmVinyl': 'Vinile caldo',
  'dsp.knobEqPreset.tapeDeck': 'Registratore a nastro',
  'dsp.knobEqPreset.bigIron': 'Ferro pesante',
  'dsp.knobEqPreset.radioVoice': 'Voce da radio',
  'dsp.knobEqPreset.openAir': 'Aria aperta',
  'dsp.knobEqPreset.loudness': 'Loudness',
  'dsp.knobEqPreset.punchyBass': 'Bassi incisivi',
};
