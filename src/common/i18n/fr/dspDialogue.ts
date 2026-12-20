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
  'dsp.dialogue.title': 'Dialogues',
  'dsp.dialogue.description':
    'Garde les voix d’un film au-dessus de ses explosions, de sa musique et de ses effets, mesuré par rapport aux voix elles-mêmes, pour que vous n’ayez jamais à jouer du volume.',
  'dsp.dialogue.engineOld':
    'Dialogues a besoin du FluidEQ Engine le plus récent. Le reste du rack joue ; ce filtre démarre dès que le moteur est mis à jour.',
  'dsp.dialogue.picture': 'Ce que font les réglages à une minute de film',
  'dsp.dialogue.voices': 'Voix',
  'dsp.dialogue.ceiling': 'Le plus fort +{db} dB',
  'dsp.dialogue.asMixed': 'Tel que mixé',
  'dsp.dialogue.asHeard': 'Tel que vous l’entendez',
  'dsp.dialogue.clarity': 'Clarté',
  'dsp.dialogue.clarityTitle': 'Pendant que quelqu’un parle',
  'dsp.dialogue.clarityHint': 'Tout le reste recule',
  'dsp.dialogue.clarityFigure': '−{db} dB',
  'dsp.dialogue.guard': 'Retenue',
  'dsp.dialogue.guardTitle': 'Moments forts',
  'dsp.dialogue.guardHint': 'Jamais plus que ceci au-dessus des voix',
  'dsp.dialogue.guardFigure': '+{db} dB',
  'dsp.dialogue.ai': 'Voix par IA',
  'dsp.dialogue.aiHint':
    'Trouve les voix avec le modèle vocal, pour que la musique et les explosions reculent deux fois plus sans emporter les voix. Utilise plus de processeur et retarde le son d’environ 90 ms.',
  'dsp.dialogue.aiMissing':
    'Nécessite le modèle vocal, le téléchargement de 10 Mo qu’utilise le module Voix du Débruitage. Il tourne sur ce PC ; rien n’est envoyé nulle part.',
  'dsp.dialogue.isolate': 'Voix seules',
  'dsp.dialogue.isolateHint':
    'N’entendre que les voix, telles que ce filtre les trouve',
  'dsp.dialoguePreset.movie': 'Cinéma',
  'dsp.dialoguePreset.dubbed': 'Film doublé',
  'dsp.dialoguePreset.night': 'Nuit',
  'dsp.dialoguePreset.gentle': 'Séries',
  'help.dsp.dialogue':
    'Garde les voix d’un film au-dessus de ses explosions et de sa musique.',
};
