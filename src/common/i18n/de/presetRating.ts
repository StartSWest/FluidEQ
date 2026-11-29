/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/** Bewertungen, Rezensionen und Meldungen geteilter Presets. Siehe `en/presetRating.ts`. */
export default {
  'presetRating.title': 'Bewertungen',
  'presetRating.count': '{count} Bewertungen',
  'presetRating.count.one': '1 Bewertung',
  'presetRating.new': 'Neu',
  'presetRating.outOfFive': '{value} von 5 Sternen',
  'presetRating.spreadRow': '{stars} Sterne: {count}',
  'presetRating.notRated': 'Noch nicht bewertet',
  'presetRating.none': 'Noch keine Bewertungen',
  'presetRating.noneHint': 'Bewerte es, sobald du es gehört hast.',
  'presetRating.ownHint':
    'Du hast dieses Preset geteilt. Wer es über deinen Link hinzufügt, bewertet es hier.',
  'presetRating.yours': 'Deine Bewertung',
  'presetRating.rate': 'Bewerten',
  'presetRating.change': 'Ändern',
  'presetRating.hidden':
    'Deine Rezension ist ausgeblendet, solange sie geprüft wird.',
  'presetRating.you': 'Du',
  'presetRating.member': 'Ein FluidEQ-Mitglied',
  'presetRating.report': 'Melden',
  'presetRating.reported': 'Gemeldet',
  'presetRating.reportPreset': 'Preset melden',
  'presetRating.reportedPreset': 'Du hast dieses Preset gemeldet',
  'presetRating.allReviews': 'Alle {count} Rezensionen',
  'presetRating.fewerReviews': 'Weniger Rezensionen',
  'presetRating.gone':
    'Dieses Preset wird nicht mehr geteilt und kann nicht bewertet werden.',
  'presetRating.offline': 'Bewertungen wurden nicht geladen.',
  'presetRating.retry': 'Erneut versuchen',

  'presetRating.rateTitle': '{name} bewerten',
  'presetRating.rateLead':
    'Deine Sterne und Worte stehen neben deinem Kontonamen, hier und auf der Seite des Presets.',
  'presetRating.star.1': 'Schlecht',
  'presetRating.star.2': 'Mäßig',
  'presetRating.star.3': 'Gut',
  'presetRating.star.4': 'Sehr gut',
  'presetRating.star.5': 'Hervorragend',
  'presetRating.pickStars': 'Sterne wählen',
  'presetRating.words': 'Ein paar Worte (optional)',
  'presetRating.wordsPlaceholder': 'Was macht es gut, und womit?',
  'presetRating.noLinks': 'Keine Links',
  'presetRating.wordsCount': '{count} / {max}',
  'presetRating.post': 'Bewertung senden',
  'presetRating.update': 'Bewertung aktualisieren',
  'presetRating.remove': 'Meine Bewertung entfernen',
  'presetRating.cancel': 'Abbrechen',
  'presetRating.changeLater':
    'Du kannst sie später an derselben Stelle ändern.',

  'presetRating.error.suspended':
    'Dieses Konto kann gerade nicht bewerten oder melden.',
  'presetRating.error.own': 'Das ist dein eigenes Preset.',
  'presetRating.error.takenDown':
    'Deine Bewertung dieses Presets wurde entfernt.',
  'presetRating.error.rateLimited':
    'Zu viele in dieser Stunde. Versuch es später.',
  'presetRating.error.hasLink':
    'Nimm den Link heraus: Rezensionen enthalten keine Adressen.',
  'presetRating.error.tooLong': 'Höchstens 280 Zeichen.',
  'presetRating.error.missing': 'Dieses Preset wird nicht mehr geteilt.',
  'presetRating.error.offline': 'Keine Antwort vom FluidEQ-Server.',

  'presetRating.reportTitle': '{name} melden',
  'presetRating.reportReviewTitle': 'Diese Rezension melden',
  'presetRating.reportLead':
    'Sag uns, was nicht stimmt. Der Autor sieht nicht, wer es gemeldet hat.',
  'presetRating.reason.loud': 'Zu laut oder schmerzhaft',
  'presetRating.reason.loudHint':
    'Es tut beim Hören weh oder übersteuert stark',
  'presetRating.reason.offensive': 'Anstößiger Name oder Text',
  'presetRating.reason.offensiveHint':
    'Hass, Belästigung oder Inhalte für Erwachsene',
  'presetRating.reason.copied': 'Von jemand anderem kopiert',
  'presetRating.reason.copiedHint': 'Fremdes Preset als eigenes geteilt',
  'presetRating.reason.spam': 'Spam oder Werbung',
  'presetRating.reason.spamHint':
    'Ein Name oder eine Rezension, die etwas verkauft',
  'presetRating.reportNote':
    'Drei Meldungen blenden es aus, bis es geprüft ist.',
  'presetRating.send': 'Meldung senden',
  'presetRating.sending': 'Wird gesendet…',
} as const;
