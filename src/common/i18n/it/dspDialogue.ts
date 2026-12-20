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
  'dsp.dialogue.title': 'Dialoghi',
  'dsp.dialogue.description':
    'Tiene le voci di un film sopra le esplosioni, la musica e gli effetti, misurato sulle voci stesse, così non devi mai inseguire il volume.',
  'dsp.dialogue.engineOld':
    'Dialoghi richiede il FluidEQ Engine più recente. Il resto del rack suona; questo filtro parte appena il motore viene aggiornato.',
  'dsp.dialogue.picture': 'Cosa fanno le manopole a un minuto di film',
  'dsp.dialogue.voices': 'Voci',
  'dsp.dialogue.ceiling': 'Il più forte +{db} dB',
  'dsp.dialogue.asMixed': 'Come è mixato',
  'dsp.dialogue.asHeard': 'Come lo senti',
  'dsp.dialogue.clarity': 'Chiarezza',
  'dsp.dialogue.clarityTitle': 'Mentre qualcuno parla',
  'dsp.dialogue.clarityHint': 'Tutto il resto si fa da parte',
  'dsp.dialogue.clarityFigure': '−{db} dB',
  'dsp.dialogue.guard': 'Contenimento',
  'dsp.dialogue.guardTitle': 'Momenti forti',
  'dsp.dialogue.guardHint': 'Mai più di così sopra le voci',
  'dsp.dialogue.guardFigure': '+{db} dB',
  'dsp.dialogue.ai': 'Voci con IA',
  'dsp.dialogue.aiHint':
    'Trova le voci con il modello vocale, così musica ed esplosioni si fanno da parte il doppio senza portarsi via le voci. Usa più processore e ritarda il suono di circa 90 ms.',
  'dsp.dialogue.aiMissing':
    'Richiede il modello vocale, il download da 10 MB che usa il modulo Voce della Riduzione del rumore. Funziona su questo PC; non viene inviato nulla.',
  'dsp.dialogue.isolate': 'Solo voci',
  'dsp.dialogue.isolateHint':
    'Ascolta solo le voci, come le trova questo filtro',
  'dsp.dialoguePreset.movie': 'Film',
  'dsp.dialoguePreset.dubbed': 'Film doppiato',
  'dsp.dialoguePreset.night': 'Notte',
  'dsp.dialoguePreset.gentle': 'Serie',
  'help.dsp.dialogue':
    'Tiene le voci di un film sopra le esplosioni e la musica.',
};
