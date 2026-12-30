/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

const soundChat = {
  'soundChat.title': 'Mit KI abstimmen',
  'soundChat.label': 'Chat „Mit KI abstimmen“',
  'soundChat.key.working': 'Arbeitet',
  'soundChat.key.waiting': 'Wartet auf Ihre Antwort',
  'soundChat.key.ready': 'Es gibt etwas zu hören',
  'soundChat.key.hint':
    'Nennen Sie einen Song, einen Künstler oder ein Genre: Ihre Musik wird gemessen und ein Klangprofil dafür erstellt',
  'soundChat.empty.title':
    'Nennen Sie einen Klang. Claude misst ihn und erstellt Ihr Profil.',
  'soundChat.empty.body':
    'Ein Song, ein Künstler, ein Genre oder einfach Worte: „Metal, aber weniger scharf“.',
  'soundChat.placeholderFirst': 'Nennen Sie eine Referenz…',
  'soundChat.placeholder':
    'Bitten Sie um eine Änderung oder nennen Sie eine andere Referenz',
  'soundChat.missingTitle': 'Stimmen Sie Ihren Klang im Chat mit Ihrer KI ab',
  'soundChat.missingBody':
    '„Mit KI abstimmen“ chattet über das Claude Code auf diesem Computer, mit Ihrem eigenen Claude-Abo. Claude Code ist noch nicht installiert.',
  'soundChat.fine':
    'Der Assistent bekommt, was Sie schreiben, und ein Bild, das Sie hinzufügen, Namen (Songs, Künstler, Alben, Genres, Playlists, Ordner, Presets, Geräte), ob ein Song, der nicht in Ihrer Bibliothek ist, im Karaoke oder in einem anderen Programm läuft, und Zahlen (Pegel, Lautheit, Ihre Klangeinstellungen). Niemals das Audio.',
  'soundChat.draft.playing': 'Entwurf läuft',
  'soundChat.draft.before': 'Sie hören Ihren Klang von vorher',
  'soundChat.draft.note':
    'Nicht gespeichert. Ihr Klang von vor dem Chat ist einen Klick entfernt.',
  'soundChat.draft.keep': 'Behalten',
  'soundChat.draft.keepHint': 'Diesen Entwurf als eigenes Preset speichern',
  'soundChat.draft.bringBackHint': 'Spielt Ihren Klang wie vor dem Chat',
  'soundChat.draft.hearBefore': 'Vorher',
  'soundChat.draft.hearDraft': 'Entwurf',
  'soundChat.draft.hearAgain': 'Anhören',
  'soundChat.draft.onNow': 'Läuft gerade',
  'soundChat.draft.unsaved': 'Entwurf nicht gespeichert',
  'soundChat.draft.unsavedNote':
    'Jetzt läuft ein anderer Klang. Hören Sie den Entwurf noch einmal, oder behalten Sie ihn.',
  'soundChat.draft.compare': 'Vergleichen',
  'soundChat.draft.kept': 'Gespeichert als {name}',
  'soundChat.draft.keptWhere': 'In Ihren Presets',
  'soundChat.draft.from': 'ausgehend von {name}',
  'soundChat.draft.curveOnly':
    'Mit Equalizer APO ist systemweit nur die Kurve zu hören. Die Filter spielen im Player der Bibliothek.',
  'soundChat.draft.checked': 'Geprüft mit {title}',
  'soundChat.draft.peak': 'Spitze {value} dBTP',
  'soundChat.draft.crest': 'Crest {value} dB',
  'soundChat.draft.level': '{value} LU gegenüber vorher',
  'soundChat.draft.unchecked': 'Nicht mit einem Song geprüft',
  'soundChat.basis.measured': 'Gemessen · Ihre Datei',
  'soundChat.basis.heard': 'Live gehört',
  'soundChat.basis.notes': 'Aus den Notizen von FluidEQ',
  'soundChat.basis.knowledge': 'Aus Wissen · nicht gemessen',
  'soundChat.measure.loudness': 'Lautheit',
  'soundChat.measure.truePeak': 'True Peak',
  'soundChat.measure.crest': 'Crest',
  'soundChat.measure.range': 'Umfang',
  'soundChat.measure.through': 'durch Ihr Profil {value}',
  'soundChat.measure.spectrum': 'Spektrum von {title}',
  'soundChat.measure.legendSong': 'Der Song',
  'soundChat.measure.legendThrough': 'Durch Ihr Profil',
  'soundChat.live.title': 'Was gerade läuft',
  'soundChat.playingNow': 'das laufende Profil',
  'soundChat.progress.measuring': '{title} wird gemessen',
  'soundChat.progress.listening': 'Hört zu, was gerade läuft',
  'soundChat.progress.note':
    'Lautlos gemessen. Ihre Musik läuft weiter und ändert nichts daran.',
  'soundChat.progress.cancel': 'Abbrechen',
  'soundChat.row.on': 'Ein',
  'soundChat.row.off': 'Aus',
  'soundChat.row.none': '—',
  'soundChat.row.band': 'Band {index}',
  'soundChat.row.type.peak': 'Glocke',
  'soundChat.row.type.low_shelf': 'Tiefen-Shelf',
  'soundChat.row.type.high_shelf': 'Höhen-Shelf',
  'soundChat.step.read_sound': 'Laufenden Klang gelesen',
  'soundChat.step.read_soundNow': 'Liest den laufenden Klang',
  'soundChat.step.list_presets': 'Presets durchgesehen',
  'soundChat.step.list_presetsNow': 'Sieht die Presets durch',
  'soundChat.step.read_preset': 'Ein Preset gelesen',
  'soundChat.step.read_presetNow': 'Liest ein Preset',
  'soundChat.step.read_genre_notes': 'Notizen eines Genres gelesen',
  'soundChat.step.read_genre_notesNow': 'Liest die Notizen eines Genres',
  'soundChat.step.find_tracks': 'Ihre Bibliothek durchsucht',
  'soundChat.step.find_tracksNow': 'Durchsucht Ihre Bibliothek',
  'soundChat.step.measure_track': 'Einen Song gemessen',
  'soundChat.step.measure_trackNow': 'Misst einen Song',
  'soundChat.step.listen_live': 'Gehört, was gerade läuft',
  'soundChat.step.listen_liveNow': 'Hört zu, was gerade läuft',
  'soundChat.step.check_draft': 'Profil mit einem Song geprüft',
  'soundChat.step.check_draftNow': 'Prüft das Profil mit einem Song',
  'soundChat.step.try_draft': 'Entwurf aufgelegt',
  'soundChat.step.try_draftNow': 'Legt einen Entwurf auf',
  'soundChat.step.try_draftAgain':
    'Ein Entwurf musste angepasst werden: neuer Versuch',
  'soundChat.step.try_draftAgainHint':
    'FluidEQ prüft jeden Entwurf an Ihrer Musik, bevor Sie ihn hören. Einer mit zu hohen Spitzen oder anderer Lautstärke geht zum Anpassen zurück. Es ist nichts schiefgegangen.',
  'soundChat.step.keep_as_preset': 'Entwurf gespeichert',
  'soundChat.step.keep_as_presetNow': 'Speichert den Entwurf',
  'soundChat.step.bring_back': 'Ihren Klang zurückgeholt',
  'soundChat.step.bring_backNow': 'Holt Ihren Klang zurück',
  'soundChat.step.other': 'Am Klang gearbeitet',
  'soundChat.step.otherNow': 'Arbeitet am Klang',
  'soundChat.ask.web':
    'Um im Web über eine Aufnahme oder einen Künstler zu lesen. Was dabei gefunden wird, ist als nicht gemessen markiert.',
  'soundChat.curve.draft':
    '{name}, ein Entwurf von „Mit KI abstimmen“. Ihre Kurve von vor dem Chat ist dahinter gezeichnet.',
  'soundChat.pin.add': 'Anheften',
  'soundChat.pin.addHint':
    'Eine Referenz an diese Nachricht anheften. Ein @ im Feld öffnet dieselbe Liste',
  'soundChat.pin.remove': '{name} lösen',
  'soundChat.pin.use': '„{name}“ anheften',
  'soundChat.pin.none': 'Nichts in Ihrer Bibliothek passt',
  'soundChat.pin.nothingPlaying': 'Es läuft nichts',
  'soundChat.pin.library': 'Ein Song aus Ihrer Bibliothek',
  'soundChat.pin.libraryHint': 'Suchen Sie ihn; was gerade läuft, steht oben',
  'soundChat.pin.playing': 'Was gerade läuft',
  'soundChat.pin.playingHint': 'Jedes Programm, angeheftet, wie es läuft',
  'soundChat.pin.preset': 'Ein Preset',
  'soundChat.pin.presetHint': 'Eines von FluidEQ oder ein eigenes',
  'soundChat.pin.genre': 'Ein Genre',
  'soundChat.pin.genreHint':
    'Eines mit Notizen von FluidEQ oder ein beliebiges',
  'soundChat.pin.artist': 'Ein Künstler',
  'soundChat.pin.artistHint':
    'Beliebiger Name: erst Ihre Bibliothek, dann das Web',
  'soundChat.pin.sound': 'Ein Klang',
  'soundChat.pin.soundHint': 'Ein eigener Name für das, was Sie suchen',
  'soundChat.pin.searchLibrary': 'Ihre Bibliothek durchsuchen…',
  'soundChat.pin.searchPreset': 'Presets durchsuchen…',
  'soundChat.pin.searchGenre': 'Ein Genre nennen…',
  'soundChat.pin.searchArtist': 'Einen Künstler nennen…',
  'soundChat.pin.searchSound': 'Den Klang benennen…',
  'soundChat.mode.new': 'Neues Preset',
  'soundChat.pin.output': 'Die Ausgabe, wie sie jetzt klingt',
  'soundChat.pin.outputHint': 'Was auch läuft, kein einzelner Song',
  'soundChat.draft.listed': 'Hier erstellt, noch nicht behalten',
  'soundChat.pin.album': 'Ein Album aus Ihrer Bibliothek',
  'soundChat.pin.albumHint': 'Ein Preset für das ganze Album',
  'soundChat.pin.searchAlbum': 'Ihre Alben durchsuchen…',
  'soundChat.pin.albumSongs': '{count} Songs',
  'soundChat.step.measure_album': 'Ein Album gemessen',
  'soundChat.step.measure_albumNow': 'Misst ein Album',
  'soundChat.draft.playThis': 'Diese abspielen',
  'soundChat.draft.playThisHint':
    'Legt diese Version wieder auf; Vorher, Entwurf und Behalten gelten dann für sie',
  'soundChat.progress.waitingSilent':
    'Pausiert: Es läuft nichts. Spielen Sie es erneut ab, dann geht das Zuhören weiter',
  'soundChat.progress.waitingOther':
    'Pausiert: Es läuft ein anderer Song. Spielen Sie „{title}“ erneut ab, dann geht das Zuhören weiter',
  'soundChat.own.title': 'Eigene KI verwenden',
  'soundChat.own.body':
    'Öffnet die Klangwerkzeuge von FluidEQ für einen eigenen KI-Assistenten: Er liest Ihren Klang, misst Ihre Songs, legt Entwürfe auf und behält Presets, wie dieser Chat. Nur auf diesem Computer und hinter Ihrem Schlüssel; Namen und Zahlen zu Ihrer Musik und Ihrem Klang und auch, ob ein Song im Karaoke oder in einem anderen Programm läuft, aber nie das Audio.',
  'soundChat.own.bodyOn':
    'FluidEQ hat sich selbst bei den KI-Assistenten auf diesem Computer eingetragen:',
  'soundChat.own.connected': '{name} ist verbunden',
  'soundChat.own.connectedAnyone': 'Ihre KI ist verbunden',
  'soundChat.own.since': 'seit {time}',
  'soundChat.own.connection': 'Verbindung',
  'soundChat.own.providers': 'KI-Assistenten auf diesem Computer',
  'soundChat.own.state.connected': 'Verbunden',
  'soundChat.own.state.working': 'Wird verbunden…',
  'soundChat.own.state.missing': 'Nicht installiert',
  'soundChat.own.state.off': 'Nicht verbunden',
  'soundChat.own.why.busy': 'Nicht möglich: Ihre Einstellungsdatei war belegt',
  'soundChat.own.why.format':
    'Nicht möglich: Ihre Einstellungsdatei enthält Kommentare oder eine Form, die FluidEQ nicht neu schreibt',
  'soundChat.own.why.unreadable':
    'Die Einstellungsdatei konnte nicht gelesen oder geschrieben werden',
  'soundChat.own.why.command':
    'Nicht möglich: Der eigene Befehl hat es nicht getan',
  'soundChat.own.retry': 'Erneut versuchen',
  'soundChat.own.other': 'Andere KI',
  'soundChat.own.otherHint':
    'Adresse und Schlüssel, um sie von Hand einzutragen',
  'soundChat.own.copyOther': 'Daten kopieren',
  'soundChat.own.oldKey':
    'Eine Sitzung Ihrer KI, die vor dem neuen Schlüssel geöffnet wurde, hat noch den alten: Starten Sie dort eine neue Sitzung.',
  'soundChat.own.keyHint':
    'Der Schlüssel öffnet nur diese Werkzeuge, auf diesem Computer.',
  'soundChat.own.yourAi': 'Ihre KI',
  'soundChat.own.watch': 'Ansehen',
  'soundChat.own.howTitle': 'So geht es',
  'soundChat.own.step.open':
    'Öffnen Sie Ihre KI in einer neuen Unterhaltung. Eine, die schon offen war, sieht FluidEQ nicht.',
  'soundChat.own.step.openWith':
    'Öffnen Sie Ihre KI mit ihrer Schaltfläche {open} in einer neuen Unterhaltung. Eine, die schon offen war, sieht FluidEQ nicht.',
  'soundChat.own.step.ask':
    'Fügen Sie dies dort ein, oder bitten Sie sie in Ihren eigenen Worten:',
  'soundChat.own.step.watch':
    'Sehen Sie hier, was sie tut, und hören Sie zu. Drücken Sie dann {keep}, oder {back} für Ihren Klang von vorher.',
  'soundChat.own.copyExample': 'Kopieren',
  'soundChat.own.quoted': '„{text}“',
  'soundChat.own.open': 'Öffnen',
  'soundChat.own.openName': '{name} öffnen',
  'soundChat.own.openHint': 'Startet {name} in einer neuen Unterhaltung',
  'soundChat.own.openFailed':
    '{name} ließ sich nicht starten. Öffnen Sie es selbst.',
  'soundChat.own.connectedCount': 'Verbundene KIs: {count}',
  'soundChat.own.tuning': '{name} stimmt ab…',
  'soundChat.own.lastSeen': 'Zuletzt verbunden: {name}, um {time}',
  'soundChat.own.state.updated': 'Aktualisiert',
  'soundChat.own.why.edited': 'Von Hand geändert: FluidEQ lässt es, wie es ist',
  'soundChat.own.allow.yes':
    'Führt die Werkzeuge von FluidEQ ohne Nachfrage aus',
  'soundChat.own.allow.cli':
    'Die Kommandozeile führt sie ohne Nachfrage aus; der Editor folgt seiner eigenen Einstellung',
  'soundChat.own.allow.asks':
    'Fragt vor jedem Schritt nach: Das ist eine eigene Regel von {name}',
  'soundChat.own.allow.not-set':
    'Fragt vor jedem Schritt nach. Sie können FluidEQ in den Einstellungen von {name} erlauben',
  'soundChat.own.update': 'Aktualisieren',
  'soundChat.own.live':
    'Nichts von Hand zu aktualisieren: FluidEQ hält jede Verbindung aktuell, und Ihre KI bekommt die neuesten Werkzeuge und Anweisungen von FluidEQ in ihrer nächsten neuen Unterhaltung.',
  'soundChat.own.prompt.tools':
    'Verwenden Sie dafür die Klangwerkzeuge von FluidEQ (fluideq-sound).',
  'soundChat.own.prompt.sound':
    'Verwenden Sie die Klangwerkzeuge von FluidEQ (fluideq-sound), um meinen Klang abzustimmen: Lesen Sie ihn zuerst und fragen Sie mich dann, was ich möchte.',
  'soundChat.feed.title': 'Was Ihre KI tut',
  'soundChat.feed.note':
    'Was Ihre KI Ihnen schreibt, bleibt in ihrem eigenen Fenster. Hier sehen Sie, worum sie FluidEQ gebeten hat und was dabei herauskam.',
  'soundChat.feed.now': 'jetzt',
  'soundChat.feed.someSong': 'einen Song',
  'soundChat.feed.someAlbum': 'ein Album',
  'soundChat.feed.somePreset': 'ein Preset',
  'soundChat.feed.curveBands': 'Bänder der Kurve: {count}',
  'soundChat.feed.curveEmpty': 'Kurve leer',
  'soundChat.feed.rackOff': 'Filter aus',
  'soundChat.feed.found': 'Gefundene Songs: {count}',
  'soundChat.feed.presetsListed': 'Presets: {count}',
  'soundChat.feed.curve': 'Die Kurve des Entwurfs (Bänder: {count})',
  'soundChat.feed.why.refused':
    'Die eigene Prüfung von FluidEQ hat ihn abgelehnt: lauter oder über dem Spitzenpegel. Ihre KI korrigiert ihn.',
  'soundChat.feed.why.cancelled': 'Sie haben abgebrochen.',
  'soundChat.feed.why.unreadable':
    'Die Datei des Songs ließ sich nicht öffnen.',
  'soundChat.feed.why.other': 'FluidEQ konnte es nicht tun.',
  'soundChat.feed.read_sound.done': 'Hat den laufenden Klang gelesen',
  'soundChat.feed.read_sound.doing': 'Liest den laufenden Klang',
  'soundChat.feed.list_presets.done': 'Hat die Presetliste gelesen',
  'soundChat.feed.list_presets.doing': 'Liest die Presetliste',
  'soundChat.feed.read_preset.done': 'Hat das Preset {subject} gelesen',
  'soundChat.feed.read_preset.doing': 'Liest das Preset {subject}',
  'soundChat.feed.read_genre_notes.done':
    'Hat die Notizen zu {subject} gelesen',
  'soundChat.feed.read_genre_notes.doing': 'Liest die Notizen zu {subject}',
  'soundChat.feed.find_tracks.done':
    'Hat in Ihrer Bibliothek nach „{subject}“ gesucht',
  'soundChat.feed.find_tracks.doing':
    'Sucht in Ihrer Bibliothek nach „{subject}“',
  'soundChat.feed.measure_track.done': 'Hat {subject} gemessen',
  'soundChat.feed.measure_track.doing': 'Misst {subject}',
  'soundChat.feed.measure_album.done': 'Hat das Album {subject} gemessen',
  'soundChat.feed.measure_album.doing': 'Misst das Album {subject}',
  'soundChat.feed.listen_live.done': 'Hat zugehört, was läuft',
  'soundChat.feed.listen_live.doing': 'Hört zu, was läuft',
  'soundChat.feed.check_draft.done': 'Hat den Entwurf mit {subject} geprüft',
  'soundChat.feed.check_draft.doing': 'Prüft den Entwurf mit {subject}',
  'soundChat.feed.try_draft.done': 'Hat einen Entwurf aufgelegt: {subject}',
  'soundChat.feed.try_draft.doing': 'Legt einen Entwurf auf: {subject}',
  'soundChat.feed.keep_as_preset.done': 'Hat das Preset {subject} gespeichert',
  'soundChat.feed.keep_as_preset.doing': 'Speichert das Preset {subject}',
  'soundChat.feed.bring_back.done':
    'Hat Ihren Klang von vorher wiederhergestellt',
  'soundChat.feed.bring_back.doing': 'Stellt Ihren Klang von vorher wieder her',
  // The first message, sent by itself when Tune with AI is pressed on a
  // record in the Library.
  'soundChat.start.album':
    'Stimme ein Preset für dieses Album ab. Miss es, berücksichtige seinen Stil, lege einen Entwurf zum Anhören auf und sag mir, was du geändert hast.',
  'soundChat.start.song':
    'Stimme ein Preset für diesen Titel ab. Miss ihn, berücksichtige seinen Stil, lege einen Entwurf zum Anhören auf und sag mir, was du geändert hast.',
  // Keep, for the song or the album the conversation tunes.
  'soundChat.draft.keepSong': 'Für diesen Titel behalten',
  'soundChat.draft.keepAlbum': 'Für dieses Album behalten',
  'soundChat.draft.keepSongHint':
    'Speichert diesen Entwurf als eigenen Klang dieses Titels: Er spielt immer, wenn der Titel läuft, danach kehrt Ihr eigener Klang zurück',
  'soundChat.draft.keepAlbumHint':
    'Speichert diesen Entwurf als eigenen Klang dieses Albums: Jeder Titel des Albums spielt ihn, danach kehrt Ihr eigener Klang zurück',
  'soundChat.draft.asPreset': 'Als Preset',
  'soundChat.draft.keptSong': '{name} spielt jetzt mit diesem Titel',
  'soundChat.draft.keptAlbum': '{name} spielt jetzt mit diesem Album',
  'soundChat.draft.keptElsewhereAlbum':
    'Gerade läuft ein anderes Album, also hören Sie Ihren eigenen Klang. Dieser Klang spielt, sobald ein Titel des Albums läuft.',
  'soundChat.draft.keptElsewhereSong':
    'Gerade läuft ein anderer Titel, also hören Sie Ihren eigenen Klang. Dieser Klang spielt, sobald der Titel läuft.',
  'soundChat.draft.yours':
    'Mit Ihren eigenen Änderungen. Behalten speichert es so, wie Sie es hören; die Version des Chats spielt wieder von ihrer Karte.',
  'soundChat.start.any':
    'Stimme meinen Klang dafür ab. Miss oder lies, was du brauchst, lege einen Entwurf zum Anhören auf und sag mir, was du geändert hast.',
  'soundChat.start.again':
    'Stimme das noch einmal ab. Lies den Klang, wie er jetzt ist, miss, was du brauchst, lege einen neuen Entwurf auf und sag mir, was du geändert hast.',
  'soundChat.tabs.label': 'Abstimmungen',
  'soundChat.tabs.general': 'Allgemein',
  'soundChat.tabs.close': '{name} schließen',
  'soundChat.tabs.onOutput': 'Hat die Ausgabe',
  'soundChat.tabs.queued': 'Wartet auf die Ausgabe',
  'soundChat.tabs.another': 'Eine andere Abstimmung',
  'soundChat.output.waitListen':
    'Wartet auf die Ausgabe: „{name}“ hört gerade, was spielt.',
  'soundChat.output.waitDraft':
    'Der Entwurf einer anderen Abstimmung spielt: {what}. Behalten Sie ihn dort oder verwerfen Sie ihn, dann läuft diese Abstimmung von selbst weiter.',
  'soundChat.output.note':
    'Diese Abstimmung geht von selbst weiter, sobald die Ausgabe frei ist.',
  'soundChat.output.show': 'Zu dieser Abstimmung',
  'soundChat.output.stop': 'Nicht mehr warten',
  'soundChat.output.discard': 'Diesen Entwurf verwerfen',
  'soundChat.output.discardHint':
    'Spielt Ihren Klang von vorher, und diese Abstimmung läuft weiter. Der Entwurf bleibt in seiner Abstimmung, wo Diese abspielen ihn wieder auflegt.',
  'soundChat.output.whatAlbum': 'das Album „{name}“',
  'soundChat.output.whatSongs': 'die Titel aus „{name}“',
  'soundChat.output.whatSong': 'der Titel „{name}“',
  'soundChat.output.whatOther': '„{name}“',
  'soundChat.start.songs':
    'Stimme ein Preset für diese Titel ab. Miss sie als Ganzes, berücksichtige ihre Stile, lege einen Entwurf zum Anhören auf und sag mir, was du geändert hast.',
  'soundChat.draft.keepSongs': 'Für diese Titel behalten',
  'soundChat.draft.keepSongsHint':
    'Speichert diesen Entwurf als Preset und gibt ihn jedem dieser Titel: Er spielt, sobald einer von ihnen läuft, danach kehrt Ihr eigener Klang zurück',
  'soundChat.draft.keptSongs': '{name} spielt jetzt mit diesen Titeln',
  'soundChat.draft.keptElsewhereSongs':
    'Gerade läuft keiner dieser Titel, also hören Sie Ihren eigenen Klang. Dieser Klang spielt, sobald einer von ihnen läuft.',
} as const;

export default soundChat;
