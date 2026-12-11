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
  'dsp.knobEq.title': 'EQ de botões',
  'dsp.knobEq.description':
    'Um equalizador que se ajusta de ouvido: graves, médios e agudos em botões, e Textura para dar cor analógica. Não adiciona atraso.',
  'dsp.knobEq.engineOld':
    'O EQ de botões precisa do FluidEQ Engine mais recente. O resto do rack está tocando; este filtro começa assim que o motor for atualizado.',
  'dsp.knobEq.focus': 'Foco',
  'dsp.knobEq.meters': 'Nível de saída, esquerda e direita',
  'dsp.knobEq.voices': 'Textura de som',
  'dsp.knobEq.voice.valve': 'Válvula',
  'dsp.knobEq.voice.tape': 'Fita',
  'dsp.knobEq.voice.iron': 'Ferro',
  'dsp.knobEq.voice.transistor': 'Transistor',
  'dsp.knobEq.voice.silk': 'Seda',
  'dsp.knobEq.voiceHint.valve': 'Quente e redonda: encorpa vozes e graves.',
  'dsp.knobEq.voiceHint.tape':
    'Suaviza os picos e os agudos duros, e une a mixagem.',
  'dsp.knobEq.voiceHint.iron': 'Peso e impacto nos graves, médios mais densos.',
  'dsp.knobEq.voiceHint.transistor':
    'Nítida e com ataque: mais presença e gume.',
  'dsp.knobEq.voiceHint.silk': 'Um brilho fino no topo: ar sem dureza.',
  'dsp.knobEqPreset.warmVinyl': 'Vinil quente',
  'dsp.knobEqPreset.tapeDeck': 'Gravador de fita',
  'dsp.knobEqPreset.bigIron': 'Ferro pesado',
  'dsp.knobEqPreset.radioVoice': 'Voz de rádio',
  'dsp.knobEqPreset.openAir': 'Ar aberto',
  'dsp.knobEqPreset.loudness': 'Loudness',
  'dsp.knobEqPreset.punchyBass': 'Graves com impacto',
};
