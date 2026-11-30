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
  'presetCommunity.member': 'Ein FluidEQ-Mitglied',

  'presetCommunity.sort.label': 'Reihenfolge',
  'presetCommunity.sort.top': 'Beliebt',
  'presetCommunity.sort.new': 'Neu',
  'presetCommunity.sort.week': 'Diese Woche',

  'presetCommunity.likes':
    'Likes: {count}. Ein Like ist eine Bewertung mit vier oder fünf Sternen.',
  'presetCommunity.byline': 'Geteilt von {author} · {date}',
  'presetCommunity.trying':
    'Läuft gerade. Dein Klang kommt zurück, sobald du ein anderes wählst.',
  'presetCommunity.cantTry':
    'Dein EQ wurde in der eigenen Datei von Equalizer APO geändert; das Ausprobieren würde ihn verwerfen. Füge das Preset hinzu, um es zu hören.',
  'presetCommunity.inYours': 'Schon in Eigene',
  'presetCommunity.copyLink': 'Link kopieren',
  'presetCommunity.linkCopied': 'Link kopiert',
  'presetCommunity.report': 'Dieses Preset melden',
  'presetCommunity.reported': 'Gemeldet',
  'presetCommunity.more': 'Mehr',
  'presetCommunity.searching': 'Suche in der Community…',

  'presetCommunity.loading': 'Presets werden von FluidEQ geholt…',
  'presetCommunity.offline':
    'FluidEQ hat seinen Server nicht erreicht. Prüfe die Verbindung und versuche es erneut.',
  'presetCommunity.retry': 'Erneut versuchen',
  'presetCommunity.empty':
    'Noch nichts hier. Teile eines deiner eigenen: Öffne in Eigene sein ⋯-Menü und wähle In der Community zeigen.',
  'presetCommunity.emptyWeek':
    'Diese Woche wurde noch nichts geteilt. Beliebt und Neu zeigen den Rest.',

  'presetCommunity.list': 'In der Community zeigen',
  'presetCommunity.unlist': 'Aus der Community nehmen',
  'presetCommunity.listed': 'In der Community',
  'presetCommunity.listedHint':
    'Mitglieder finden es unter Community, mit deinem Namen. Du kannst es jederzeit herausnehmen.',
  'presetCommunity.notListed':
    'Nur wer den Link hat, sieht es. Zeige es in der Community, damit alle Mitglieder es finden.',
  'presetCommunity.listing': 'Wird gespeichert…',
  'presetCommunity.unlisted': 'Aus der Community genommen',
  'presetCommunity.notYours':
    'Es kam über den Link eines anderen Mitglieds; teilen darf es diese Person.',
  'presetCommunity.hidden':
    'Ausgeblendet, solange FluidEQ Meldungen dazu prüft. Es kommt zurück, wenn es bleibt.',
} as const;
