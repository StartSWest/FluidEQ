/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/** Empfohlen und Community im Preset-Tab. Siehe `en/presetCommunity.ts`. */
export default {
  'presetCommunity.fromPeople': 'Von Menschen',
  'presetCommunity.featured': 'Empfohlen',
  'presetCommunity.community': 'Community',
  'presetCommunity.pick': 'FluidEQ-Tipp',

  'presetCommunity.sort.label': 'Reihenfolge',
  'presetCommunity.sort.top': 'Beliebt',
  'presetCommunity.sort.new': 'Neu',
  'presetCommunity.sort.week': 'Diese Woche',

  'presetCommunity.likes':
    'Likes: {count}. Ein Like ist ein 👍 auf seinem Forumsbeitrag.',
  'presetCommunity.byline': 'Gepostet von {author} · {date}',
  'presetCommunity.trying':
    'Läuft gerade. Ihr Klang kommt zurück, sobald Sie ein anderes wählen.',
  'presetCommunity.cantTry':
    'Ihr EQ wurde in der eigenen Datei von Equalizer APO geändert; das Ausprobieren würde ihn verwerfen. Fügen Sie das Preset hinzu, um es zu hören.',
  'presetCommunity.inYours': 'Schon in Eigene',
  'presetCommunity.report': 'Auf GitHub melden',
  'presetCommunity.more': 'Mehr',

  'presetCommunity.loading': 'Presets werden aus dem Forum geholt…',
  'presetCommunity.offline':
    'FluidEQ hat das Forum nicht erreicht. Prüfen Sie die Verbindung und versuchen Sie es erneut.',
  'presetCommunity.retry': 'Erneut versuchen',
  'presetCommunity.empty':
    'Noch nichts hier. Teilen Sie eines Ihrer eigenen: Öffnen Sie in Eigene sein ⋯-Menü und wählen Sie In der Community zeigen.',
  'presetCommunity.emptyWeek':
    'Diese Woche wurde noch nichts geteilt. Beliebt und Neu zeigen den Rest.',

  'presetCommunity.onForum': 'Im Forum',
  'presetCommunity.yourPost': 'Ihr Beitrag im Forum',
  'presetCommunity.comments': '{count} Kommentare',
  'presetCommunity.comments.one': '1 Kommentar',
  'presetCommunity.noComments': 'Noch keine Kommentare.',
  'presetCommunity.countsLater':
    'Likes und Kommentare erscheinen hier, sobald die Liste des Forums nachgezogen hat.',
  'presetCommunity.gone': 'Dieser Beitrag ist nicht mehr im Forum.',
  'presetCommunity.like': 'Gefällt mir',
  'presetCommunity.liked': 'Gefällt Ihnen',
  'presetCommunity.likeElsewhere':
    'Öffnet den Beitrag im Forum, wo Sie sich bei GitHub anmelden, um ihn zu liken.',
  'presetCommunity.review': 'Im Forum bewerten',
  'presetCommunity.openPost': 'Beitrag öffnen',

  'presetCommunity.list': 'In der Community zeigen',
  'presetCommunity.unlist': 'Aus der Community nehmen',
  'presetCommunity.update': 'In der Community aktualisieren',
  'presetCommunity.listed': 'In der Community',
  'presetCommunity.listedHint':
    'Es ist Ihr Beitrag im Presets-Board des Forums, unter Ihrem GitHub-Namen. Sie können es jederzeit herausnehmen.',
  'presetCommunity.notListed':
    'Zeigen Sie es in der Community, um es unter Ihrem GitHub-Namen im Presets-Board des Forums zu posten, damit alle es ausprobieren können.',
  'presetCommunity.changed':
    'Sie haben es seit dem Posten geändert. Aktualisieren Sie den Beitrag, damit er zeigt, wie es jetzt klingt.',
  'presetCommunity.listing': 'Einen Moment…',
  'presetCommunity.unlisted': 'Aus der Community genommen',
  'presetCommunity.updated': 'In der Community aktualisiert',
  'presetCommunity.compose':
    'Das Forum ist bei Ihrem Beitrag geöffnet: Melden Sie sich dort bei GitHub an und drücken Sie auf „Thema erstellen“.',
  'presetCommunity.notYours':
    'Es kam aus dem Beitrag eines anderen Mitglieds, also teilt es diese Person.',
  'presetCommunity.signedOut': 'Melden Sie sich zuerst im Forum bei GitHub an.',
  'presetCommunity.rateLimited':
    'GitHub bittet um eine kurze Pause. Versuchen Sie es später erneut.',
  'presetCommunity.nameTaken':
    'Ein anderes Preset in der Community hat schon diesen Namen. Benennen Sie Ihres um und zeigen Sie es dann noch einmal.',
  'presetCommunity.unconfigured':
    'Diese FluidEQ-Version kann nicht im Forum posten.',
  'presetCommunity.failed':
    'Das Forum hat nicht geantwortet. Versuchen Sie es erneut.',
} as const;
