/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/** Valutazioni, recensioni e segnalazioni dei preset condivisi. Vedi `en/presetRating.ts`. */
export default {
  'presetRating.reportPreset': 'Segnala il preset',
  'presetRating.reportedPreset': 'Hai segnalato questo preset',

  'presetRating.cancel': 'Annulla',

  'presetRating.error.suspended':
    'Questo account non può valutare né segnalare ora.',
  'presetRating.error.own': 'Questo preset è tuo.',
  'presetRating.error.takenDown':
    'La tua valutazione di questo preset è stata rimossa.',
  'presetRating.error.rateLimited': 'Troppe in quest’ora. Riprova più tardi.',
  'presetRating.error.hasLink':
    'Togli il link: le recensioni non contengono indirizzi.',
  'presetRating.error.tooLong': 'Al massimo 280 caratteri.',
  'presetRating.error.missing': 'Questo preset non è più condiviso.',
  'presetRating.error.offline': 'Nessuna risposta dal server di FluidEQ.',

  'presetRating.reportTitle': 'Segnala {name}',
  'presetRating.reportReviewTitle': 'Segnala questa recensione',
  'presetRating.reportLead':
    'Dicci cosa non va. L’autore non vedrà chi l’ha inviata.',
  'presetRating.reason.loud': 'Troppo forte o fastidioso',
  'presetRating.reason.loudHint': 'Fa male ascoltarlo, o distorce molto',
  'presetRating.reason.offensive': 'Nome o parole offensive',
  'presetRating.reason.offensiveHint': 'Odio, molestie o contenuti per adulti',
  'presetRating.reason.copied': 'Copiato da qualcun altro',
  'presetRating.reason.copiedHint':
    'Il preset di qualcuno pubblicato come proprio',
  'presetRating.reason.spam': 'Spam o pubblicità',
  'presetRating.reason.spamHint': 'Un nome o una recensione che vende qualcosa',
  'presetRating.reportNote':
    'Tre segnalazioni lo nascondono finché non viene esaminato.',
  'presetRating.send': 'Invia segnalazione',
  'presetRating.sending': 'Invio…',
} as const;
