/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

const soundChat = {
  'soundChat.title': 'Regola con l’IA',
  'soundChat.label': 'Chat di Regola con l’IA',
  'soundChat.key.working': 'Al lavoro',
  'soundChat.key.waiting': 'In attesa della tua risposta',
  'soundChat.key.ready': 'C’è qualcosa da ascoltare',
  'soundChat.key.hint':
    'Nomina un brano, un artista o un genere: la tua musica viene misurata e ne nasce un profilo sonoro',
  'soundChat.empty.title':
    'Nomina un suono. Claude lo misura e crea il tuo profilo.',
  'soundChat.empty.body':
    'Un brano, un artista, un genere o solo parole: «metal, ma meno aspro».',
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
    'Misurato in silenzio. La tua musica continua e non cambia nulla.',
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
  'soundChat.step.try_draftAgain': 'Una bozza da ritoccare: nuovo tentativo',
  'soundChat.step.try_draftAgainHint':
    'FluidEQ controlla ogni bozza sulla tua musica prima che tu la senta. Quella con picchi troppo alti o un volume diverso torna indietro per essere ritoccata. Non è andato storto nulla.',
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
  'soundChat.pin.add': 'Fissa',
  'soundChat.pin.addHint':
    'Fissa un riferimento a questo messaggio. Scrivere @ nella casella apre la stessa lista',
  'soundChat.pin.remove': 'Togli {name}',
  'soundChat.pin.use': 'Fissa «{name}»',
  'soundChat.pin.none': 'Niente nella tua Libreria corrisponde',
  'soundChat.pin.nothingPlaying': 'Non suona niente',
  'soundChat.pin.library': 'Un brano della tua Libreria',
  'soundChat.pin.libraryHint': 'Cercalo; quello che suona è in cima',
  'soundChat.pin.playing': 'Quello che suona ora',
  'soundChat.pin.playingHint': 'Qualsiasi programma, fissato mentre suona',
  'soundChat.pin.preset': 'Un preset',
  'soundChat.pin.presetHint': 'Uno di FluidEQ o tuo',
  'soundChat.pin.genre': 'Un genere',
  'soundChat.pin.genreHint': 'Uno con le note di FluidEQ, o quello che nomini',
  'soundChat.pin.artist': 'Un artista',
  'soundChat.pin.artistHint':
    'Qualsiasi nome: prima la tua Libreria, poi il web',
  'soundChat.pin.sound': 'Un suono',
  'soundChat.pin.soundHint': 'Un nome tuo per quello che cerchi',
  'soundChat.pin.searchLibrary': 'Cerca nella tua Libreria…',
  'soundChat.pin.searchPreset': 'Cerca tra i preset…',
  'soundChat.pin.searchGenre': 'Nomina un genere…',
  'soundChat.pin.searchArtist': 'Nomina un artista…',
  'soundChat.pin.searchSound': 'Dai un nome al suono…',
  'soundChat.mode.new': 'Nuovo preset',
  'soundChat.pin.output': 'L’uscita, così come suona ora',
  'soundChat.pin.outputHint': 'Qualunque cosa suoni, non un brano',
  'soundChat.draft.listed': 'Creato qui, non ancora conservato',
  'soundChat.pin.album': 'Un album della tua Libreria',
  'soundChat.pin.albumHint': 'Un preset per tutto l’album',
  'soundChat.pin.searchAlbum': 'Cerca tra i tuoi album…',
  'soundChat.pin.albumSongs': '{count} brani',
  'soundChat.step.measure_album': 'Album misurato',
  'soundChat.step.measure_albumNow': 'Misura di un album',
  'soundChat.draft.playThis': 'Ascolta questa',
  'soundChat.draft.playThisHint':
    'Rimette questa versione; Prima, Bozza e Conserva agiscono su di essa',
  'soundChat.progress.waitingSilent':
    'In pausa: non suona niente. Fallo ripartire e l’ascolto continua',
  'soundChat.progress.waitingOther':
    'In pausa: suona un altro brano. Fai ripartire «{title}» e l’ascolto continua',
  'soundChat.own.title': 'Usa la tua IA',
  'soundChat.own.body':
    'Apre gli strumenti audio di FluidEQ a un tuo assistente IA: legge il tuo suono, misura i tuoi brani, mette bozze e conserva preset, come questa chat. Solo su questo computer e con la tua chiave; numeri sulla tua musica, mai l’audio.',
  'soundChat.own.paste':
    'Incolla questo in una chat con la tua IA. Le dice a cosa servono gli strumenti e come collegarsi; avvia una nuova sessione quando l’ha fatto.',
  // The first message, sent by itself when Tune with AI is pressed on a
  // record in the Library.
  'soundChat.start.album':
    'Regola un preset per questo album. Misuralo, tieni conto del suo stile, metti una bozza da farmi ascoltare e dimmi cosa hai cambiato.',
  'soundChat.start.song':
    'Regola un preset per questo brano. Misuralo, tieni conto del suo stile, metti una bozza da farmi ascoltare e dimmi cosa hai cambiato.',
  // Keep, for the song or the album the conversation tunes.
  'soundChat.draft.keepSong': 'Tieni per questo brano',
  'soundChat.draft.keepAlbum': 'Tieni per questo album',
  'soundChat.draft.keepSongHint':
    'Salva questa bozza come suono proprio di questo brano: suona ogni volta che suona il brano, poi torna il tuo suono',
  'soundChat.draft.keepAlbumHint':
    'Salva questa bozza come suono proprio di questo album: lo suona ogni brano dell’album, poi torna il tuo suono',
  'soundChat.draft.asPreset': 'Come preset',
  'soundChat.draft.keptSong': '{name} ora suona con questo brano',
  'soundChat.draft.keptAlbum': '{name} ora suona con questo album',
  'soundChat.draft.keptElsewhereAlbum':
    'Ora suona un altro album, quindi senti il tuo suono. Questo suonerà appena parte un brano di questo album.',
  'soundChat.draft.keptElsewhereSong':
    'Ora suona un altro brano, quindi senti il tuo suono. Questo suonerà appena parte quel brano.',
  'soundChat.draft.yours':
    'Con le tue modifiche. Tieni lo salva come lo senti; la versione della chat suona di nuovo dalla sua scheda.',
  'soundChat.start.any':
    'Regola il mio suono per questo. Misura o leggi ciò che ti serve, metti una bozza da farmi ascoltare e dimmi cosa hai cambiato.',
  'soundChat.start.again':
    'Regola questo di nuovo. Leggi il suono com’è adesso, misura ciò che ti serve, metti una nuova bozza e dimmi cosa hai cambiato.',
} as const;

export default soundChat;
