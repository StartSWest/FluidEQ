/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

const soundChat = {
  'soundChat.title': 'Regola con l’IA',
  'soundChat.label': 'Chat di Regola con l’IA',
  'soundChat.key.hint':
    'Nomina un brano, un artista o un genere: la tua musica viene misurata e ne nasce un profilo sonoro',
  'soundChat.tab.sound': 'Suono',
  'soundChat.empty.title':
    'Nomina un suono. Claude lo misura e crea il tuo profilo.',
  'soundChat.empty.body':
    'Un brano, un artista, un genere o solo parole: «metal, ma meno aspro».',
  'soundChat.empty.song': 'Un brano',
  'soundChat.empty.songHint': 'Dalla tua Libreria, misurato per intero',
  'soundChat.empty.songSay': 'Fallo suonare come il brano ',
  'soundChat.empty.artist': 'Un artista',
  'soundChat.empty.artistHint':
    'I suoi dischi nella tua Libreria, o quello che se ne sa',
  'soundChat.empty.artistSay': 'Nello stile dell’artista ',
  'soundChat.empty.genre': 'Un genere',
  'soundChat.empty.genreHint': 'Dalle note di ricerca di FluidEQ',
  'soundChat.empty.genreSay': 'Un profilo per il genere ',
  'soundChat.empty.live': 'Quello che suona ora',
  'soundChat.empty.liveHint':
    'Qualsiasi programma. Ascolta per qualche secondo',
  'soundChat.empty.liveSay':
    'Ascolta quello che suona ora e regola di conseguenza.',
  'soundChat.placeholderFirst': 'Nomina un riferimento…',
  'soundChat.placeholder': 'Chiedi una modifica o nomina un altro riferimento',
  'soundChat.missingTitle': 'Regola il tuo suono chattando con la tua IA',
  'soundChat.fine':
    'All’assistente arrivano solo numeri sulla tua musica: livelli per banda e loudness. Mai l’audio.',
  'soundChat.draft.playing': 'Bozza in riproduzione',
  'soundChat.draft.before': 'Stai ascoltando il tuo suono di prima',
  'soundChat.draft.note':
    'Non salvata. Il tuo suono di prima della chat è a un clic.',
  'soundChat.draft.keep': 'Tieni',
  'soundChat.draft.keepHint': 'Salva questa bozza come un tuo preset',
  'soundChat.draft.bringBackHint':
    'Riproduce il tuo suono com’era prima della chat',
  'soundChat.draft.hearBefore': 'Prima',
  'soundChat.draft.hearDraft': 'Bozza',
  'soundChat.draft.compare': 'Confronta',
  'soundChat.draft.kept': 'Salvato come {name}',
  'soundChat.draft.keptWhere': 'Nei tuoi preset',
  'soundChat.draft.from': 'da {name}',
  'soundChat.draft.curveOnly':
    'Con Equalizer APO in tutto il sistema si sente solo la curva. I filtri suonano nel lettore della Libreria.',
  'soundChat.draft.checked': 'Verificato su {title}',
  'soundChat.draft.peak': 'picco {value} dBTP',
  'soundChat.draft.crest': 'cresta {value} dB',
  'soundChat.draft.level': '{value} LU rispetto a prima',
  'soundChat.draft.unchecked': 'Non verificato su un brano',
  'soundChat.basis.measured': 'Misurato · il tuo file',
  'soundChat.basis.heard': 'Ascoltato dal vivo',
  'soundChat.basis.notes': 'Dalle note di FluidEQ',
  'soundChat.basis.knowledge': 'A memoria · non misurato',
  'soundChat.measure.loudness': 'Loudness',
  'soundChat.measure.truePeak': 'Picco reale',
  'soundChat.measure.crest': 'Cresta',
  'soundChat.measure.range': 'Gamma',
  'soundChat.measure.through': 'attraverso il tuo profilo {value}',
  'soundChat.measure.spectrum': 'Spettro di {title}',
  'soundChat.measure.legendSong': 'Il brano',
  'soundChat.measure.legendThrough': 'Attraverso il tuo profilo',
  'soundChat.live.title': 'Quello che suona',
  'soundChat.playingNow': 'il profilo in riproduzione',
  'soundChat.progress.measuring': 'Misuro {title}',
  'soundChat.progress.listening': 'Ascolto quello che suona',
  'soundChat.progress.note':
    'Non si sente nulla mentre un brano viene misurato.',
  'soundChat.progress.cancel': 'Annulla',
  'soundChat.row.on': 'Attivo',
  'soundChat.row.off': 'Spento',
  'soundChat.row.none': '—',
  'soundChat.row.band': 'Banda {index}',
  'soundChat.row.type.peak': 'Campana',
  'soundChat.row.type.low_shelf': 'Shelf basso',
  'soundChat.row.type.high_shelf': 'Shelf alto',
  'soundChat.step.read_sound': 'Ha letto il suono in riproduzione',
  'soundChat.step.read_soundNow': 'Legge il suono in riproduzione',
  'soundChat.step.list_presets': 'Ha scorso i preset',
  'soundChat.step.list_presetsNow': 'Scorre i preset',
  'soundChat.step.read_preset': 'Ha letto un preset',
  'soundChat.step.read_presetNow': 'Legge un preset',
  'soundChat.step.read_genre_notes': 'Ha letto le note di un genere',
  'soundChat.step.read_genre_notesNow': 'Legge le note di un genere',
  'soundChat.step.find_tracks': 'Ha cercato nella tua Libreria',
  'soundChat.step.find_tracksNow': 'Cerca nella tua Libreria',
  'soundChat.step.measure_track': 'Ha misurato un brano',
  'soundChat.step.measure_trackNow': 'Misura un brano',
  'soundChat.step.listen_live': 'Ha ascoltato quello che suona',
  'soundChat.step.listen_liveNow': 'Ascolta quello che suona',
  'soundChat.step.check_draft': 'Ha verificato il profilo su un brano',
  'soundChat.step.check_draftNow': 'Verifica il profilo su un brano',
  'soundChat.step.try_draft': 'Ha messo una bozza',
  'soundChat.step.try_draftNow': 'Mette una bozza',
  'soundChat.step.keep_as_preset': 'Ha salvato la bozza',
  'soundChat.step.keep_as_presetNow': 'Salva la bozza',
  'soundChat.step.bring_back': 'Ha ripristinato il tuo suono',
  'soundChat.step.bring_backNow': 'Ripristina il tuo suono',
  'soundChat.step.other': 'Ha lavorato sul suono',
  'soundChat.step.otherNow': 'Lavora sul suono',
  'soundChat.ask.web':
    'Per leggere sul web di un disco o di un artista. Quello che trova è segnato come non misurato.',
  'soundChat.curve.draft':
    '{name}, una bozza di Regola con l’IA. La tua curva di prima della chat è disegnata dietro.',
} as const;

export default soundChat;
