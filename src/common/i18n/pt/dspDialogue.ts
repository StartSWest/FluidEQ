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
  'dsp.dialogue.title': 'Diálogos',
  'dsp.dialogue.description':
    'Mantém as vozes de um filme acima das explosões, da música e dos efeitos, medido em relação às próprias vozes, para você nunca precisar mexer no volume.',
  'dsp.dialogue.engineOld':
    'Diálogos precisa do FluidEQ Engine mais recente. O resto do rack está tocando; este filtro começa assim que o motor for atualizado.',
  'dsp.dialogue.picture': 'O que os controles fazem com um minuto de filme',
  'dsp.dialogue.voices': 'Vozes',
  'dsp.dialogue.ceiling': 'O mais alto +{db} dB',
  'dsp.dialogue.asMixed': 'Como foi mixado',
  'dsp.dialogue.asHeard': 'Como você ouve',
  'dsp.dialogue.clarity': 'Clareza',
  'dsp.dialogue.clarityTitle': 'Enquanto alguém fala',
  'dsp.dialogue.clarityHint': 'Todo o resto recua',
  'dsp.dialogue.clarityFigure': '−{db} dB',
  'dsp.dialogue.guard': 'Contenção',
  'dsp.dialogue.guardTitle': 'Momentos altos',
  'dsp.dialogue.guardHint': 'Nunca mais do que isto acima das vozes',
  'dsp.dialogue.guardFigure': '+{db} dB',
  'dsp.dialogue.ai': 'Vozes com IA',
  'dsp.dialogue.aiHint':
    'Encontra as vozes com o modelo de voz, assim a música e as explosões recuam o dobro sem levar as vozes junto. Usa mais processador e atrasa o som em cerca de 90 ms.',
  'dsp.dialogue.aiMissing':
    'Precisa do modelo de voz, o download de 10 MB que o módulo Voz da Redução de ruído usa. Ele roda neste PC; nada é enviado para lugar nenhum.',
  'dsp.dialogue.isolate': 'Só vozes',
  'dsp.dialogue.isolateHint': 'Ouça só as vozes, como este filtro as encontra',
  'dsp.dialoguePreset.movie': 'Cinema',
  'dsp.dialoguePreset.dubbed': 'Filme dublado',
  'dsp.dialoguePreset.night': 'Noite',
  'dsp.dialoguePreset.gentle': 'Séries',
  'help.dsp.dialogue':
    'Mantém as vozes de um filme acima das explosões e da música.',
};
