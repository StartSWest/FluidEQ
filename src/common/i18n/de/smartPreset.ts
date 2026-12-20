/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

const smartPreset = {
  'smartPreset.title': 'Smart EQ',
  'smartPreset.label': 'Smart EQ: ein Preset von FluidEQ',
  'smartPreset.sides': 'Wer abstimmt',
  'smartPreset.where': 'FluidEQs eigene Regeln · ohne KI',
  'smartPreset.noAi': 'Keine KI? Smart EQ erstellt das Preset',
  'smartPreset.row.key': 'ohne KI',
  'smartPreset.row.hint':
    'FluidEQ misst es und erstellt dafür ein ganzes Preset, nach eigenen Regeln',
  'smartPreset.empty.title':
    'Ein ganzes Preset für eine Aufnahme, von FluidEQ erstellt.',
  'smartPreset.empty.body':
    'Es misst die Aufnahme, liest ihren Stil und stellt Kurve und Filter dafür ein. Nichts zu tippen, keine KI.',
  'smartPreset.empty.playing': 'Der Song, der gerade läuft',
  'smartPreset.empty.playingNone':
    'Spielen Sie einen Song aus Ihrer Bibliothek',
  'smartPreset.empty.library':
    'Oder klicken Sie in der Bibliothek mit der rechten Maustaste auf einen Song oder ein Album und wählen Sie Smart EQ.',
  'smartPreset.empty.fine':
    'Aus Messungen Ihrer eigenen Dateien und den Genre-Presets von FluidEQ. Für Wünsche wie „weniger scharf“ nutzen Sie „Mit KI abstimmen“.',
  'smartPreset.step.measure': 'Aufnahme messen',
  'smartPreset.step.style': 'Stil lesen',
  'smartPreset.step.build': 'Kurve und Filter aufbauen',
  'smartPreset.step.check': 'An den Songs prüfen',
  'smartPreset.progress.starting': 'Messung beginnt',
  'smartPreset.progress.building': 'Preset wird aufgebaut',
  'smartPreset.progress.checking': 'Prüfung an {title}',
  'smartPreset.measured.songs': '{count} von {total} Songs',
  'smartPreset.style.label': 'Stil',
  'smartPreset.style.none': 'Kein Stil',
  'smartPreset.style.noneHint': 'Nur aus der Messung erstellt',
  'smartPreset.style.hint': 'Das Genre-Preset, von dem dieses ausgeht',
  'smartPreset.style.fromTags': 'Aus den Tags der Aufnahme gelesen',
  'smartPreset.style.fromYou': 'Von Ihnen gewählt',
  'smartPreset.style.fromNone':
    'Kein Genre in den Tags: nur aus der Messung erstellt',
  'smartPreset.retouch.tone': 'Klang',
  'smartPreset.retouch.warmer': 'Wärmer',
  'smartPreset.retouch.brighter': 'Heller',
  'smartPreset.retouch.bass': 'Bass',
  'smartPreset.retouch.lessBass': 'Weniger Bass',
  'smartPreset.retouch.moreBass': 'Mehr Bass',
  'smartPreset.retouch.strength': 'Stärke',
  'smartPreset.retouch.gentler': 'Sanfter',
  'smartPreset.retouch.stronger': 'Stärker',
  'smartPreset.retouch.note':
    'Jede Anpassung erstellt das Preset neu und prüft es.',
  'smartPreset.why.excess':
    'Diese Aufnahme liegt hier {db} dB über der Balance.',
  'smartPreset.why.lack':
    'Diese Aufnahme liegt hier {db} dB unter der Balance.',
  'smartPreset.why.retouch': 'Ihre Anpassung: {name}.',
  'smartPreset.why.style': 'Die eigene Textur dieses Stils.',
  'smartPreset.why.styleHalved':
    'Die Textur dieses Stils, zur Hälfte: Die Aufnahme ist stark limitiert.',
  'smartPreset.why.wide':
    'Schon breit: Die Seiten liegen {db} dB unter der Mitte. Nichts wird weiter verbreitert.',
  'smartPreset.why.bright':
    'Die Höhen liegen schon {db} dB über der Balance: keine Obertöne hinzugefügt.',
  'smartPreset.why.deep':
    'Der Tiefbass liegt schon {db} dB über der Balance: kein Bass erzeugt.',
  'smartPreset.why.sibilant':
    'Der S-Bereich liegt {db} dB über der Präsenz darunter.',
  'smartPreset.why.louder':
    'Es war {lu} LU lauter als Ihr Klang: zurückgenommen.',
  'smartPreset.why.quieter':
    'Es war {lu} LU leiser als Ihr Klang: ausgeglichen.',
  'smartPreset.why.peak':
    'Die Spitze lag bei {dbtp} dBTP: Die Obergrenze wurde gesenkt.',
  'smartPreset.note.missed': 'Konnte nicht geöffnet werden: {titles}.',
  'smartPreset.note.unjudged':
    'Zu wenig Klang, um den Ton zu beurteilen: Die Kurve ist die des Stils.',
  'smartPreset.note.compromise':
    'Die Songs liegen bis zu {db} dB auseinander: Ein Preset für alle ist ein Kompromiss.',
  'smartPreset.note.asItIs':
    'Diese Aufnahme liegt auf der Balance: Das Preset des Stils passt unverändert.',
  'smartPreset.failed.notFound':
    'Diese Aufnahme ist nicht mehr in der Bibliothek.',
  'smartPreset.failed.noHost':
    'Der Player von FluidEQ konnte zum Messen nicht gestartet werden.',
  'smartPreset.failed.unreadable':
    'Die Dateien konnten nicht geöffnet werden: Vielleicht wurden sie verschoben.',
  'smartPreset.failed.cancelled': 'Abgebrochen. Nichts wurde geändert.',
  'smartPreset.failed.failed': 'Die Messung wurde nicht abgeschlossen.',
  'smartPreset.again': 'Erneut versuchen',
  'smartPreset.auto.make': 'Mit Smart EQ abstimmen',
  'smartPreset.auto.hint':
    'Misst die Aufnahme und baut ihr ein ganzes Preset: Kurve und Filter. Ohne KI.',
  'smartPreset.auto.album': 'Ihr Album',
  'smartPreset.graph.measuring': 'misst {percent} %',
  'smartPreset.graph.checking': 'prüft das Preset',
  'smartPreset.graph.done': 'Entwurf läuft',
} as const;

export default smartPreset;
