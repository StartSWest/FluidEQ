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
  'dsp.knobEq.title': 'EQ à boutons',
  'dsp.knobEq.description':
    'Un égaliseur qui se règle à l’oreille : graves, médiums et aigus sur des boutons, et Texture pour la couleur analogique. Il n’ajoute aucun retard.',
  'dsp.knobEq.engineOld':
    'L’EQ à boutons a besoin du FluidEQ Engine le plus récent. Le reste du rack joue ; ce filtre démarre dès que le moteur est mis à jour.',
  'dsp.knobEq.focus': 'Focus',
  'dsp.knobEq.meters': 'Niveau de sortie, gauche et droite',
  'dsp.knobEq.voices': 'Texture sonore',
  'dsp.knobEq.voice.valve': 'Lampe',
  'dsp.knobEq.voice.tape': 'Bande',
  'dsp.knobEq.voice.iron': 'Fer',
  'dsp.knobEq.voice.transistor': 'Transistor',
  'dsp.knobEq.voice.silk': 'Soie',
  'dsp.knobEq.voiceHint.valve':
    'Chaude et ronde : elle épaissit les voix et les graves.',
  'dsp.knobEq.voiceHint.tape':
    'Adoucit les crêtes et les aigus durs, et soude le mixage.',
  'dsp.knobEq.voiceHint.iron':
    'Du poids et de l’impact dans les graves, des médiums plus denses.',
  'dsp.knobEq.voiceHint.transistor':
    'Nette, avec de l’attaque : plus de présence et de mordant.',
  'dsp.knobEq.voiceHint.silk':
    'Un éclat fin tout en haut : de l’air sans dureté.',
  'dsp.knobEqPreset.warmVinyl': 'Vinyle chaleureux',
  'dsp.knobEqPreset.tapeDeck': 'Platine à bande',
  'dsp.knobEqPreset.bigIron': 'Fer lourd',
  'dsp.knobEqPreset.radioVoice': 'Voix de radio',
  'dsp.knobEqPreset.openAir': 'Grand air',
  'dsp.knobEqPreset.loudness': 'Loudness',
  'dsp.knobEqPreset.punchyBass': 'Graves percutants',
};
