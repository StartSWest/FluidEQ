/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

const soundChat = {
  'soundChat.title': 'Mit KI abstimmen',
  'soundChat.label': 'Chat „Mit KI abstimmen“',
  'soundChat.key.hint':
    'Nennen Sie einen Song, einen Künstler oder ein Genre: Ihre Musik wird gemessen und ein Klangprofil dafür erstellt',
  'soundChat.tab.sound': 'Klang',
  'soundChat.empty.title':
    'Nennen Sie einen Klang. Claude misst ihn und erstellt Ihr Profil.',
  'soundChat.empty.body':
    'Ein Song, ein Künstler, ein Genre oder einfach Worte: „Metal, aber weniger scharf“.',
  'soundChat.empty.song': 'Ein Song',
  'soundChat.empty.songHint': 'Aus Ihrer Bibliothek, vollständig gemessen',
  'soundChat.empty.songSay': 'Lass es klingen wie den Song ',
  'soundChat.empty.artist': 'Ein Künstler',
  'soundChat.empty.artistHint':
    'Seine Aufnahmen in Ihrer Bibliothek oder was über sie bekannt ist',
  'soundChat.empty.artistSay': 'Im Stil des Künstlers ',
  'soundChat.empty.genre': 'Ein Genre',
  'soundChat.empty.genreHint': 'Aus den Recherchenotizen von FluidEQ',
  'soundChat.empty.genreSay': 'Ein Profil für das Genre ',
  'soundChat.empty.live': 'Was gerade läuft',
  'soundChat.empty.liveHint': 'Jedes Programm. Hört einige Sekunden zu',
  'soundChat.empty.liveSay':
    'Hör dir an, was gerade läuft, und stimme darauf ab.',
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
    'Während ein Song gemessen wird, ist nichts zu hören.',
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
} as const;

export default soundChat;
