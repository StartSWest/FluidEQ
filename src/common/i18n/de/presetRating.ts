/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/** Bewertungen, Rezensionen und Meldungen geteilter Presets. Siehe `en/presetRating.ts`. */
export default {
  'presetRating.reportPreset': 'Preset melden',
  'presetRating.reportedPreset': 'Sie haben dieses Preset gemeldet',

  'presetRating.cancel': 'Abbrechen',

  'presetRating.error.suspended':
    'Dieses Konto kann gerade nicht bewerten oder melden.',
  'presetRating.error.own': 'Das ist Ihr eigenes Preset.',
  'presetRating.error.takenDown':
    'Ihre Bewertung dieses Presets wurde entfernt.',
  'presetRating.error.rateLimited':
    'Zu viele in dieser Stunde. Versuchen Sie es später.',
  'presetRating.error.hasLink':
    'Nehmen Sie den Link heraus: Rezensionen enthalten keine Adressen.',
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
