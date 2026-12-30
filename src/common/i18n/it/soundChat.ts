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
  'soundChat.missingBody':
    '«Regola con l’IA» chatta tramite il Claude Code di questo computer, con il tuo piano Claude. Claude Code non è ancora installato.',
  'soundChat.fine':
    'All’assistente arrivano ciò che scrivi e l’immagine che aggiungi, nomi (brani, artisti, album, generi, playlist, cartelle, preset, dispositivi), se un brano che non è nella tua Libreria è riprodotto dal Karaoke o da un altro programma, e numeri (livelli, loudness, le tue impostazioni del suono). Mai l’audio.',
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
  'soundChat.draft.hearAgain': 'Ascoltala',
  'soundChat.draft.onNow': 'In riproduzione',
  'soundChat.draft.unsaved': 'Bozza non salvata',
  'soundChat.draft.unsavedNote':
    'Ora suona un altro suono. Riascolta la bozza, o tienila.',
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
    'Apre gli strumenti audio di FluidEQ a un tuo assistente IA: legge il tuo suono, misura i tuoi brani, mette bozze e conserva preset, come questa chat. Solo su questo computer e con la tua chiave; nomi e numeri sulla tua musica e sul tuo suono, e se un brano è riprodotto dal Karaoke o da un altro programma, ma mai l’audio.',
  'soundChat.own.bodyOn':
    'FluidEQ si è aggiunto da solo agli assistenti IA di questo computer:',
  'soundChat.own.connected': '{name} è collegato',
  'soundChat.own.connectedAnyone': 'La tua IA è collegata',
  'soundChat.own.since': 'dalle {time}',
  'soundChat.own.connection': 'Collegamento',
  'soundChat.own.providers': 'Assistenti IA di questo computer',
  'soundChat.own.state.connected': 'Collegato',
  'soundChat.own.state.working': 'Collegamento…',
  'soundChat.own.state.missing': 'Non installato',
  'soundChat.own.state.off': 'Non collegato',
  'soundChat.own.why.busy':
    'Non è stato possibile: il suo file di impostazioni era occupato',
  'soundChat.own.why.format':
    'Non è stato possibile: il suo file di impostazioni ha commenti o una forma che FluidEQ non riscrive',
  'soundChat.own.why.unreadable':
    'Non è stato possibile leggere o scrivere il suo file di impostazioni',
  'soundChat.own.why.command':
    'Non è stato possibile: il suo comando non l’ha fatto',
  'soundChat.own.retry': 'Riprova',
  'soundChat.own.other': 'Altra IA',
  'soundChat.own.otherHint': 'Indirizzo e chiave, per aggiungerla a mano',
  'soundChat.own.copyOther': 'Copia i dati',
  'soundChat.own.oldKey':
    'Una sessione della tua IA aperta prima della nuova chiave ha ancora quella vecchia: aprine una nuova.',
  'soundChat.own.keyHint':
    'La chiave apre solo questi strumenti, su questo computer.',
  'soundChat.own.yourAi': 'La tua IA',
  'soundChat.own.watch': 'Guarda',
  'soundChat.own.howTitle': 'Come si usa',
  'soundChat.own.step.open':
    'Apri la tua IA in una nuova conversazione. Una già aperta non vede FluidEQ.',
  'soundChat.own.step.openWith':
    'Apri la tua IA in una nuova conversazione con il suo pulsante {open}. Una già aperta non vede FluidEQ.',
  'soundChat.own.step.ask': 'Incolla questo, o chiediglielo con parole tue:',
  'soundChat.own.step.watch':
    'Guarda qui cosa fa e ascolta. Poi premi {keep}, oppure {back} per tornare al tuo suono di prima.',
  'soundChat.own.copyExample': 'Copia',
  'soundChat.own.quoted': '«{text}»',
  'soundChat.own.open': 'Apri',
  'soundChat.own.openName': 'Apri {name}',
  'soundChat.own.openHint': 'Avvia {name} in una nuova conversazione',
  'soundChat.own.openFailed': 'Impossibile avviare {name}. Aprilo tu.',
  'soundChat.own.connectedCount': 'IA collegate: {count}',
  'soundChat.own.tuning': '{name} sta regolando…',
  'soundChat.own.lastSeen': 'L’ultima a collegarsi: {name}, alle {time}',
  'soundChat.own.state.updated': 'Aggiornato',
  'soundChat.own.why.edited': 'Modificato a mano: FluidEQ lo lascia com’è',
  'soundChat.own.allow.yes': 'Usa gli strumenti di FluidEQ senza chiedere',
  'soundChat.own.allow.cli':
    'La sua riga di comando li usa senza chiedere; il suo editor segue la propria impostazione',
  'soundChat.own.allow.asks':
    'Chiede prima di ogni passo: è una regola di {name}',
  'soundChat.own.allow.not-set':
    'Chiede prima di ogni passo. Puoi consentire FluidEQ nelle impostazioni di {name}',
  'soundChat.own.update': 'Aggiorna',
  'soundChat.own.live':
    'Niente da aggiornare a mano: FluidEQ tiene aggiornato ogni collegamento, e la tua IA riceve gli strumenti e le istruzioni più recenti di FluidEQ nella sua prossima nuova conversazione.',
  'soundChat.own.prompt.tools':
    'Fallo con gli strumenti audio di FluidEQ (fluideq-sound).',
  'soundChat.own.prompt.sound':
    'Usa gli strumenti audio di FluidEQ (fluideq-sound) per regolare il mio suono: leggilo prima e poi chiedimi cosa voglio.',
  'soundChat.feed.title': 'Cosa fa la tua IA',
  'soundChat.feed.note':
    'Quello che la tua IA ti scrive resta nella sua finestra. Qui vedi cosa ha chiesto a FluidEQ e cosa ne è uscito.',
  'soundChat.feed.now': 'ora',
  'soundChat.feed.someSong': 'un brano',
  'soundChat.feed.someAlbum': 'un album',
  'soundChat.feed.somePreset': 'un preset',
  'soundChat.feed.curveBands': 'Bande della Curva: {count}',
  'soundChat.feed.curveEmpty': 'Curva vuota',
  'soundChat.feed.rackOff': 'Filtri spenti',
  'soundChat.feed.found': 'Brani trovati: {count}',
  'soundChat.feed.presetsListed': 'Preset: {count}',
  'soundChat.feed.curve': 'La Curva della bozza (bande: {count})',
  'soundChat.feed.why.refused':
    'Il controllo di FluidEQ l’ha rifiutata: più forte, o oltre il picco. La tua IA la corregge.',
  'soundChat.feed.why.cancelled': 'L’hai annullato.',
  'soundChat.feed.why.unreadable':
    'Non è stato possibile aprire il file del brano.',
  'soundChat.feed.why.other': 'FluidEQ non ha potuto farlo.',
  'soundChat.feed.read_sound.done': 'Ha letto il suono in riproduzione',
  'soundChat.feed.read_sound.doing': 'Sta leggendo il suono in riproduzione',
  'soundChat.feed.list_presets.done': 'Ha letto l’elenco dei preset',
  'soundChat.feed.list_presets.doing': 'Sta leggendo l’elenco dei preset',
  'soundChat.feed.read_preset.done': 'Ha letto il preset {subject}',
  'soundChat.feed.read_preset.doing': 'Sta leggendo il preset {subject}',
  'soundChat.feed.read_genre_notes.done': 'Ha letto le note di {subject}',
  'soundChat.feed.read_genre_notes.doing': 'Sta leggendo le note di {subject}',
  'soundChat.feed.find_tracks.done':
    'Ha cercato «{subject}» nella tua Libreria',
  'soundChat.feed.find_tracks.doing':
    'Sta cercando «{subject}» nella tua Libreria',
  'soundChat.feed.measure_track.done': 'Ha misurato {subject}',
  'soundChat.feed.measure_track.doing': 'Sta misurando {subject}',
  'soundChat.feed.measure_album.done': 'Ha misurato l’album {subject}',
  'soundChat.feed.measure_album.doing': 'Sta misurando l’album {subject}',
  'soundChat.feed.listen_live.done': 'Ha ascoltato ciò che suona',
  'soundChat.feed.listen_live.doing': 'Sta ascoltando ciò che suona',
  'soundChat.feed.check_draft.done': 'Ha verificato la bozza su {subject}',
  'soundChat.feed.check_draft.doing': 'Sta verificando la bozza su {subject}',
  'soundChat.feed.try_draft.done': 'Ha messo una bozza: {subject}',
  'soundChat.feed.try_draft.doing': 'Sta mettendo una bozza: {subject}',
  'soundChat.feed.keep_as_preset.done': 'Ha salvato il preset {subject}',
  'soundChat.feed.keep_as_preset.doing': 'Sta salvando il preset {subject}',
  'soundChat.feed.bring_back.done': 'Ha rimesso il tuo suono di prima',
  'soundChat.feed.bring_back.doing': 'Sta rimettendo il tuo suono di prima',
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
  'soundChat.tabs.label': 'Regolazioni',
  'soundChat.tabs.general': 'Generale',
  'soundChat.tabs.close': 'Chiudi {name}',
  'soundChat.tabs.onOutput': 'Ha l’uscita',
  'soundChat.tabs.queued': 'In attesa dell’uscita',
  'soundChat.tabs.another': 'Un’altra regolazione',
  'soundChat.output.waitListen':
    'In attesa dell’uscita: «{name}» sta ascoltando ciò che suona.',
  'soundChat.output.waitDraft':
    'Suona la bozza di un’altra regolazione: {what}. Tienila lì o scartala, e questa regolazione riparte da sola.',
  'soundChat.output.note':
    'Questa regolazione riprende da sola appena l’uscita è libera.',
  'soundChat.output.show': 'Vai a quella regolazione',
  'soundChat.output.stop': 'Smetti di aspettare',
  'soundChat.output.discard': 'Scarta quella bozza',
  'soundChat.output.discardHint':
    'Rimette il tuo suono di prima, e questa regolazione riparte. La bozza resta nella sua regolazione, dove Ascolta questa la rimette.',
  'soundChat.output.whatAlbum': 'l’album «{name}»',
  'soundChat.output.whatSongs': 'i brani di «{name}»',
  'soundChat.output.whatSong': 'il brano «{name}»',
  'soundChat.output.whatOther': '«{name}»',
  'soundChat.start.songs':
    'Regola un preset per questi brani. Misurali come un insieme, tieni conto dei loro stili, metti una bozza da farmi ascoltare e dimmi cosa hai cambiato.',
  'soundChat.draft.keepSongs': 'Tieni per questi brani',
  'soundChat.draft.keepSongsHint':
    'Salva questa bozza come preset e la dà a ciascuno di questi brani: suona appena ne parte uno, poi torna il tuo suono',
  'soundChat.draft.keptSongs': '{name} ora suona con questi brani',
  'soundChat.draft.keptElsewhereSongs':
    'Ora non suona nessuno di questi brani, quindi senti il tuo suono. Questo suonerà appena ne parte uno.',
} as const;

export default soundChat;
