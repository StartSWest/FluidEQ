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
  'soundChat.fine':
    'Den Assistenten erreichen nur Zahlen zu Ihrer Musik: Pegel pro Band und Lautheit. Niemals das Audio.',
  'soundChat.draft.playing': 'Entwurf läuft',
  'soundChat.draft.before': 'Sie hören Ihren Klang von vorher',
  'soundChat.draft.note':
    'Nicht gespeichert. Ihr Klang von vor dem Chat ist einen Klick entfernt.',
  'soundChat.draft.keep': 'Behalten',
  'soundChat.draft.keepHint': 'Diesen Entwurf als eigenes Preset speichern',
  'soundChat.draft.bringBackHint': 'Spielt Ihren Klang wie vor dem Chat',
  'soundChat.draft.hearBefore': 'Vorher',
  'soundChat.draft.hearDraft': 'Entwurf',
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
    'Öffnet die Klangwerkzeuge von FluidEQ für einen eigenen KI-Assistenten: Er liest Ihren Klang, misst Ihre Songs, legt Entwürfe auf und behält Presets, wie dieser Chat. Nur auf diesem Computer und hinter Ihrem Schlüssel; Zahlen zu Ihrer Musik, nie das Audio.',
  'soundChat.own.paste':
    'Fügen Sie dies in einen Chat mit Ihrer KI ein. Es sagt ihr, wozu die Werkzeuge dienen und wie sie sich verbindet; starten Sie danach eine neue Sitzung.',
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
} as const;

export default soundChat;
