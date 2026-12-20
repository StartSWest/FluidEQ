/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
GNU General Public License for more details.

You should have received a copy of the GNU General Public License
along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/

/** The Library's tag editor. See `../en/libraryTags.ts`. */
const libraryTags = {
  'library.tags.menu.edit': 'Modifica tag…',
  'library.tags.menu.editMany': 'Modifica i tag di {count} brani…',
  'library.tags.menu.editAlbum': 'Modifica i tag dell’album…',
  'library.tags.menu.cover': 'Cambia copertina…',
  'library.tags.menu.shortcut': 'Ctrl+I',
  'library.tags.selection.count': '{count} brani',
  'library.tags.selection.edit': 'Modifica tag',
  'library.tags.selection.clear': 'Annulla selezione',

  'library.tags.field.title': 'Titolo',
  'library.tags.field.artist': 'Artista',
  'library.tags.field.composer': 'Compositore',
  'library.tags.field.album': 'Album',
  'library.tags.field.albumArtist': 'Artista dell’album',
  'library.tags.field.trackNo': 'Traccia',
  'library.tags.field.trackTotal': 'Tracce totali',
  'library.tags.field.discNo': 'Disco',
  'library.tags.field.discTotal': 'Dischi totali',
  'library.tags.field.year': 'Anno',
  'library.tags.field.genre': 'Genere',
  'library.tags.field.bpm': 'BPM',
  'library.tags.field.comment': 'Commento',
  'library.tags.field.grouping': 'Raggruppamento',
  'library.tags.field.publisher': 'Etichetta',
  'library.tags.field.copyright': 'Copyright',
  'library.tags.field.isrc': 'ISRC',
  'library.tags.field.conductor': 'Direttore',
  'library.tags.field.subtitle': 'Sottotitolo',
  'library.tags.field.remixer': 'Remix di',
  'library.tags.field.initialKey': 'Tonalità',
  'library.tags.field.compilation': 'Compilation',
  'library.tags.field.titleSort': 'Ordinamento titolo',
  'library.tags.field.artistSort': 'Ordinamento artista',
  'library.tags.field.albumSort': 'Ordinamento album',
  'library.tags.field.albumArtistSort': 'Ordinamento artista dell’album',
  'library.tags.field.composerSort': 'Ordinamento compositore',
  'library.tags.field.musicBrainzTrackId': 'Registrazione MusicBrainz',
  'library.tags.field.musicBrainzReleaseId': 'Pubblicazione MusicBrainz',
  'library.tags.field.musicBrainzArtistId': 'Artista MusicBrainz',
  'library.tags.field.musicBrainzReleaseArtistId':
    'Artista dell’album MusicBrainz',
  'library.tags.field.musicBrainzReleaseGroupId':
    'Gruppo di pubblicazioni MusicBrainz',

  'library.tags.panel.title': 'Modifica tag',
  'library.tags.panel.position': '{index} di {count}',
  'library.tags.panel.previous': 'Brano precedente (Alt+↑)',
  'library.tags.panel.next': 'Brano successivo (Alt+↓)',
  'library.tags.panel.close': 'Chiudi (Esc): le modifiche restano',
  'library.tags.panel.reading': 'Lettura dei tag del file…',
  'library.tags.panel.readFailed':
    'Impossibile leggere i tag di questo file. Potrebbe essere danneggiato o in uso.',
  'library.tags.panel.missing': 'Questo brano non è più sul disco.',
  'library.tags.panel.unsupported':
    'FluidEQ non modifica i tag di questo tipo di file.',
  'library.tags.group.song': 'Brano',
  'library.tags.group.album': 'Album',
  'library.tags.group.details': 'Dettagli',
  'library.tags.group.file': 'File',
  'library.tags.of': 'di',
  'library.tags.sameAsArtist': 'Come l’artista',
  'library.tags.putBack': 'Ripristina',
  'library.tags.noArtist': 'Nessun artista',
  'library.tags.noAlbum': 'Nessun album',
  'library.tags.genre.inLibrary': 'Nella tua libreria',
  'library.tags.tip.fileName': 'Il titolo è il nome del file. Usare {title}?',
  'library.tags.tip.fileNameTrack':
    'Il titolo è il nome del file. Usare {title}, traccia {track}?',
  'library.tags.tip.use': 'Usa',

  'library.tags.cover.dropHint': 'Trascina o incolla un’immagine',
  'library.tags.cover.facts': '{width} × {height} · {kind} · {size}',
  'library.tags.cover.factsShort': '{kind} · {size}',
  'library.tags.cover.none': 'Nessuna copertina in questo file',
  'library.tags.cover.new': 'Nuova copertina · {width} × {height}',
  'library.tags.cover.removed': 'Copertina rimossa al salvataggio',
  'library.tags.cover.refused': 'Solo un’immagine JPEG o PNG fino a 20 MB.',
  'library.tags.cover.emptyClipboard':
    'Negli appunti non c’è nessuna immagine.',

  'library.tags.more.toggle': 'Altri campi',
  'library.tags.more.count': '{count} in questo file · aggiungine altri',
  'library.tags.more.countNone': 'aggiungine altri',
  'library.tags.more.add': 'Aggiungi un campo',
  'library.tags.more.addHint':
    'Qualsiasi campo consentito dal formato, tramite il suo codice.',
  'library.tags.more.code': 'Codice',
  'library.tags.more.value': 'Valore',
  'library.tags.more.addConfirm': 'Aggiungi',
  'library.tags.more.badCode':
    'Il formato di questo file non può conservare quel codice come testo.',

  'library.tags.file.format': 'Formato',
  'library.tags.file.tags': 'Tag nel file',
  'library.tags.file.noTags': 'Nessun tag',
  'library.tags.file.writeAs': 'Scrivi come',
  'library.tags.file.keep': 'Mantieni {version}',
  'library.tags.file.v23Note':
    'La v2.3 è quella che Esplora file di Windows, le autoradio e i lettori più vecchi leggono meglio. La v2.4 salva UTF-8 e più valori per campo.',
  'library.tags.file.v24Note':
    'Esplora file di Windows e alcune autoradio leggono male la v2.4; la v2.3 è la scelta sicura se questo file viaggia.',
  'library.tags.file.id3v1': 'Tieni aggiornato il vecchio tag ID3v1',
  'library.tags.file.readOnly':
    'Questo file è di sola lettura. Ti verrà chiesto prima di scriverlo.',

  'library.tags.foot.none': 'Nessuna modifica',
  'library.tags.foot.noneHint': 'Le modifiche restano mentre scorri l’album',
  'library.tags.foot.changes': '{count} modifiche non salvate',
  'library.tags.foot.changesOne': '1 modifica non salvata',
  'library.tags.foot.inSongs': 'in {count} brani',
  'library.tags.foot.inSongsOne': 'in 1 brano',
  'library.tags.revert': 'Annulla modifiche',
  'library.tags.save': 'Salva',
  'library.tags.saveSongs': 'Salva {count} brani',
  'library.tags.saveFailed':
    'Alcuni valori non si sono potuti scrivere così come sono. Controlla i campi segnati.',

  'library.tags.set.reading': 'Lettura dei tag · {done} di {count}',
  'library.tags.set.use': 'Usa {value}',
  'library.tags.set.coversMixed': '{count} copertine diverse',
  'library.tags.set.coversNone': '{count} brani non ne hanno',
  'library.tags.set.coverOne': 'Una copertina per tutti',
  'library.tags.set.coverNoneAll': 'Nessun brano ha una copertina',
  'library.tags.set.coverToAll': 'Per tutti i {count} brani',
  'library.tags.set.songs': 'Brani',
  'library.tags.set.renumber': 'Rinumera per ordine',
  'library.tags.files.title': 'Nomi dei file',
  'library.tags.files.keep': 'Lascia invariati',
  'library.tags.files.custom': 'Personalizzato…',
  'library.tags.files.pattern': 'Schema del nome',
  'library.tags.files.patternHint': 'Scrivi e aggiungi tag con i pulsanti',
  'library.tags.files.addTag': 'Aggiungi un tag',
  'library.tags.files.token.track': 'N.',
  'library.tags.files.token.title': 'Titolo',
  'library.tags.files.token.artist': 'Artista',
  'library.tags.files.token.albumArtist': 'Artista dell’album',
  'library.tags.files.token.album': 'Album',
  'library.tags.files.token.year': 'Anno',
  'library.tags.files.token.disc': 'Disco',
  'library.tags.files.count': '{count} file cambiano nome',
  'library.tags.files.countOne': '1 file cambia nome',
  'library.tags.files.none': 'Tutti i file hanno già questo nome',
  'library.tags.files.clash':
    '{count} brani avrebbero lo stesso nome. Distinguili per salvare.',
  'library.tags.files.clashOne':
    'Un brano prenderebbe il nome di un altro file. Distinguili per salvare.',
  'library.tags.files.clashRow': 'Stesso nome di un altro file',
  'library.tags.set.fixAuto': 'Correggi automaticamente',
  'library.tags.set.moreFields': 'Altri campi ({fields})',
  'library.tags.set.varies': 'Varia:',
  'library.tags.set.variesPlaceholder': 'Varia · scrivine uno per tutti',
  'library.tags.set.useForAll': 'Usa per tutti i {count} brani',
  'library.tags.set.found': '{count} brani trovati',
  'library.tags.set.foundOne': '1 brano trovato',
  'library.tags.set.foundNone': 'Nessun titolo lo contiene',
  'library.tags.cover.change': 'Cambia copertina',
  'library.tags.cover.changeShort': 'Cambia',
  'library.tags.cover.chooseImage': 'Scegli un’immagine…',
  'library.tags.cover.pasteImage': 'Incolla dagli appunti',
  'library.tags.cover.removeCover': 'Rimuovi la copertina',
  'library.tags.set.find': 'Trova nei titoli',
  'library.tags.set.replaceWith': 'Sostituisci con',
  'library.tags.set.replaceAll': 'Sostituisci tutto',
  'library.tags.set.sheetHint':
    'Invio scende · Tab va a destra · Ctrl+D copia la cella sopra · trascina una riga dalla maniglia per riordinarla, poi Rinumera.',
  'library.tags.set.col.no': 'N.',
  'library.tags.set.col.time': 'Durata',
  'library.tags.set.grip': 'Trascina per riordinare',
  'library.tags.set.missingCell': 'manca',
  'library.tags.set.groupSongs': '{count} brani',
  'library.tags.set.changes': '{count} modifiche',
  'library.tags.set.changesOne': '1 modifica',
  'library.tags.set.files': '{count} file · ancora nulla di scritto',
  'library.tags.set.filesOne': '1 file · ancora nulla di scritto',
  'library.tags.set.discard': 'Scarta',
  'library.tags.set.back': 'Indietro',
  'library.tags.set.leaveAsk': 'Uscire senza salvare queste modifiche?',
  'library.tags.set.keepEditing': 'Continua a modificare',
  'library.tags.set.unreadable':
    '{count} brani non si sono potuti leggere e restano fuori.',

  'library.tags.write.progress': 'Scrittura dei tag · {done} di {count}',
  'library.tags.write.undoing': 'Ripristino dei tag · {done} di {count}',
  'library.tags.write.background': 'Continua in background',
  'library.tags.write.show': 'Mostra',
  'library.tags.write.cancel': 'Annulla',
  'library.tags.write.written': '{done} di {count} scritti',
  'library.tags.write.needYou': '{count} hanno bisogno di te',
  'library.tags.write.review': 'Controlla {count} file',
  'library.tags.write.reviewOne': 'Controlla 1 file',
  'library.tags.write.done': '{count} file aggiornati',
  'library.tags.write.doneOne': '1 file aggiornato',
  'library.tags.write.doneNote':
    'I tag precedenti sono conservati: Annulla li rimette tutti.',
  'library.tags.write.undo': 'Annulla',
  'library.tags.write.undone': 'Annullato',
  'library.tags.write.undoneNote':
    'Ogni file ha di nuovo i tag precedenti, copertina compresa.',
  'library.tags.write.stopped': 'Fermato dopo {done} di {count}',
  'library.tags.write.stoppedNote':
    'I file già scritti mantengono i nuovi tag; Annulla rimette quelli vecchi.',
  'library.tags.write.failed': '{count} non si sono potuti scrivere',
  'library.tags.write.failedOne': '1 non si è potuto scrivere',
  'library.tags.write.dismiss': 'Chiudi',
  'library.tags.problems.title': '{count} file hanno bisogno di te',
  'library.tags.problems.titleOne': '1 file ha bisogno di te',
  'library.tags.problems.allHandled': 'Tutto risolto',
  'library.tags.problems.locked':
    'Aperto in un altro programma. Chiudilo lì e riprova.',
  'library.tags.problems.readOnly':
    'Questo file è di sola lettura, quindi non si può modificare così com’è.',
  'library.tags.problems.failed':
    'Impossibile scrivere questo file. È rimasto com’era; non si è perso nulla.',
  'library.tags.problems.missing':
    'Questo file non è più dove la libreria l’aveva trovato.',
  'library.tags.problems.retry': 'Riprova',
  'library.tags.problems.skip': 'Salta',
  'library.tags.problems.makeWritable': 'Rendi scrivibile e scrivi',
  'library.tags.problems.skipAll': 'Salta tutti',
  'library.tags.problems.failedCopy':
    'Non è stato possibile creare accanto la copia con cui si scrive. Il file è com’era. Riprova; se l’unità è piena o occupata, liberala prima.',
  'library.tags.problems.failedTags':
    'Non è stato possibile scrivere i tag: il file potrebbe essere danneggiato o insolito. È com’era. Riprova, oppure aprilo con un altro editor di tag.',
  'library.tags.problems.failedCheck':
    'Al controllo, la copia scritta non risultava lo stesso brano, quindi non è stata usata. Il file è com’era.',
  'library.tags.problems.failedUndo':
    'Non è stato possibile conservare ciò che serve ad Annulla, quindi non è stato scritto nulla. Il file è com’era.',
  'library.tags.problems.failedPlace':
    'La copia scritta non ha potuto prendere il posto del file. Il file è com’era. Se un’app di sincronizzazione come OneDrive ci sta lavorando, riprova quando ha finito.',
  'library.tags.problems.failedTaken':
    'Un altro file nella sua cartella ha già il nuovo nome, quindi ha mantenuto il suo. Rinomina o sposta l’altro file e riprova.',
  'library.tags.problems.failedRename':
    'L’unità non ha accettato il nuovo nome, quindi ha mantenuto il suo. Riprova; se un’app di sincronizzazione come OneDrive lo sta usando, attendi che finisca.',
  'library.tags.problems.options': 'Opzioni per questo file',
  'library.tags.problems.openTags': 'Vedi i tag',
  'library.tags.problems.reveal': 'Mostra in Esplora file',
  'library.tags.problems.everythingElse': 'Tutto il resto è scritto',
  'library.tags.problems.undoCovers': 'Annulla vale anche per questi',
  'library.tags.menu.fix': 'Correggi i tag automaticamente…',
  'library.tags.menu.fixAlbum': 'Correggi questo album…',
  'library.tags.menu.fixShortcut': 'Ctrl+Maiusc+I',
  'library.tags.hero.fix': 'Correggi i tag',
  'library.tags.selection.fix': 'Correggi',
  'library.tags.fix.empty': 'vuoto',
  'library.tags.fix.albums': '{count} album',
  'library.tags.fix.albumChanges': '{count} modifiche',
  'library.tags.fix.albumChangesOne': '1 modifica',
  'library.tags.fix.nothingFound':
    'FluidEQ non ha trovato nulla da correggere in questi brani.',
  'library.tags.fix.noPicture':
    'Non è stato possibile usare l’immagine nella cartella dell’album.',
  'library.tags.fix.filled':
    'FluidEQ ha completato ciò che mancava. Ciò che cambia è colorato, con il vecchio valore barrato accanto: controlla e salva, oppure scarta.',
  'library.tags.fix.fixAlbum': 'Correggi',
  'library.tags.fix.openAlbum': 'Apri',
  'library.tags.fix.editByHand': 'Modifica tutto a mano',
  'library.tags.folders.eyebrow': 'Cartella grande',
  'library.tags.folders.count': '{count} cartelle con brani',
  'library.tags.folders.lead':
    'Troppi brani da modificare insieme. Scegli una cartella: si apre da sola nell’editor, e Indietro o Salva ti riportano qui, con la cartella segnata.',
  'library.tags.folders.saved': 'Salvato',
  'library.tags.folders.edit': 'Modifica',
  'library.tags.set.cancelReading': 'Annulla',
  'library.tags.fix.albumComplete': 'Completo',
  'library.tags.changes.title': 'Modifiche',
  'library.tags.changes.none':
    'Ancora nessuna modifica. Ciò che cambi compare qui prima di salvare.',
  'library.tags.changes.album': 'Per tutto l’album',
  'library.tags.changes.songs': 'Brano per brano',
  'library.tags.changes.removed': 'rimosso',
  'library.tags.changes.cover': 'Copertina',
  'library.tags.changes.coverNew': 'Nuova immagine',
  'library.tags.changes.coverRemoved': 'Rimossa',
  'library.tags.cover.useOne': 'Usane una per tutti i brani',
  'library.tags.cover.useThis': 'Usa questa copertina per tutti i brani',
  'library.tags.cover.searchWeb': 'Cerca la copertina su Internet…',
  'library.tags.cover.searchHint':
    'Nel browser, copia l’immagine che vuoi e scegli Incolla, oppure trascinala sulla copertina.',
  'library.tags.set.searchWeb': 'Cerca l’album su Internet',
  'library.tags.set.searchWebNote':
    'Apre l’album su MusicBrainz nel browser. FluidEQ non scarica nulla.',
  'library.tags.write.undoAsk':
    'Ripristinare i tag precedenti di {count} file?',
  'library.tags.write.undoAskOne': 'Ripristinare i tag precedenti di 1 file?',
  'library.tags.write.doneNoteNamed':
    'I tag e i nomi precedenti sono conservati: Annulla li ripristina tutti.',
  'library.tags.write.undoneNoteNamed':
    'Ogni file ha di nuovo i tag e il nome precedenti, copertina inclusa.',
  'library.tags.write.stoppedNoteNamed':
    'I file già scritti mantengono i nuovi tag e nomi; Annulla li ripristina.',
  'library.tags.write.undoAskNamed':
    'Ripristinare i tag e i nomi precedenti di {count} file?',
  'library.tags.write.undoAskOneNamed':
    'Ripristinare i tag e il nome precedenti di 1 file?',
  'library.tags.write.undoKeep': 'No',
  'library.tags.write.undoConfirm': 'Annulla',
  'library.tags.albumFrom.title': 'Nome dell’album',
  'library.tags.albumFrom.tags': 'Dai tag',
  'library.tags.albumFrom.folder': 'Nome della cartella',
  'library.tags.albumFrom.parent': 'La cartella superiore',
  'library.tags.albumFrom.none': 'La cartella non lo dice',
  'library.tags.albumFrom.names': '{count} nomi diversi',
  'library.tags.albumFrom.songs': '{count} brani cambiano album',
  'library.tags.albumFrom.songsOne': '1 brano cambia album',
  'library.tags.albumFrom.albums': '{count} album cambiano nome',
  'library.tags.albumFrom.same': 'Hanno già questo nome',
  'library.tags.albumFrom.nothing': 'La cartella non dice il nome dell’album',
  'library.tags.albumFrom.from': 'Dalla cartella',
  'library.tags.albumFrom.doubt':
    'Controlla: FluidEQ ha tolto qualcosa che forse faceva parte del nome.',
  'library.tags.albumNames.menu': 'Dai agli album il nome della loro cartella…',
  'library.tags.albumNames.title': 'Nomi degli album dalle loro cartelle',
  'library.tags.albumNames.lead':
    'FluidEQ legge il nome di ogni cartella e lo ripulisce; ciò che toglie è barrato. Scrivi sopra qualsiasi nome, o lascia un album com’è. Nulla viene scritto prima di Salva, e Annulla rimette tutto com’era.',
  'library.tags.albumNames.scope.missing':
    'Senza album o «sconosciuto» · {count}',
  'library.tags.albumNames.scope.other': 'Altro nome · {count}',
  'library.tags.albumNames.scope.all': 'Tutti · {count}',
  'library.tags.albumNames.same':
    '{count} cartelle corrispondono già al loro album e non compaiono',
  'library.tags.albumNames.col.folder': 'Cartella',
  'library.tags.albumNames.col.now': 'Album ora',
  'library.tags.albumNames.col.next': 'Nuovo album',
  'library.tags.albumNames.col.songs': 'Brani',
  'library.tags.albumNames.nowMany': '{album} e altri {count}',
  'library.tags.albumNames.leave': 'Lascia questo album com’è',
  'library.tags.albumNames.putBack': 'Ripristina la proposta',
  'library.tags.albumNames.left': 'Resta com’è',
  'library.tags.albumNames.page': '{from}–{to} di {total}',
  'library.tags.albumNames.previous': 'Precedenti',
  'library.tags.albumNames.next': 'Successivi',
  'library.tags.albumNames.none': 'Nessuna cartella qui propone un altro nome.',
  'library.tags.albumNames.count': '{count} album cambiano nome',
  'library.tags.albumNames.countOne': '1 album cambia nome',
  'library.tags.albumNames.save': 'Salva {count} album',
  'library.tags.albumNames.saveOne': 'Salva 1 album',
  'library.tags.albumNames.more':
    'Altri {count} album aspettano il prossimo Salva.',
  'library.tags.albumNames.check': 'Controlla: forse manca parte del nome',
};

export default libraryTags;
