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
  'help.dialogue.title': 'Dialoghi: sentire le voci di un film',
  'help.dialogue.intro':
    'Dialoghi tiene le voci di un film sopra le esplosioni, la musica e gli effetti. Misura i momenti forti sulle voci stesse, così non devi inseguire il volume.',
  'help.dialogue.steps':
    'Apri DSP → Dialoghi, attivalo e scegli un profilo: Film, Film doppiato, Notte o Serie. I preset Film e Film · Stanza lo attivano per te.\nAlza Chiarezza finché ogni parola si segue bene: decide quanto si fa indietro tutto il resto mentre qualcuno parla.\nAlza Contenimento se le esplosioni saltano ancora fuori: decide di quanto un momento forte può superare le voci.\nAttiva Solo voci per sentire ciò che il filtro prende per voci, poi disattivalo.\nPer una separazione più pulita, scarica il modello vocale e attiva Voci con IA. Usa più processore e ritarda il suono di circa 90 ms.',
  'help.dialogue.tip':
    'Se lo sfondo sembra respirare, abbassa Chiarezza. Dialoghi è fatto per film e serie; lascialo spento con la musica.',
  'help.dialogue.keywords':
    'dialoghi, voci, parlato, film, cinema, doppiato, doppiaggio, esplosioni, effetti, volume, notte, serie, chiarezza, contenimento, voci con ia',
};
