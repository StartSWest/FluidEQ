/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/** Valutazioni, recensioni e segnalazioni dei preset condivisi. Vedi `en/presetRating.ts`. */
export default {
  'presetRating.title': 'Valutazioni',
  'presetRating.count': '{count} valutazioni',
  'presetRating.count.one': '1 valutazione',
  'presetRating.new': 'Nuovo',
  'presetRating.outOfFive': '{value} su 5 stelle',
  'presetRating.spreadRow': '{stars} stelle: {count}',
  'presetRating.notRated': 'Non ancora valutato',
  'presetRating.none': 'Ancora nessuna valutazione',
  'presetRating.noneHint': 'Valutalo dopo averlo ascoltato.',
  'presetRating.ownHint':
    'Hai condiviso questo preset. Chi lo aggiunge dal tuo link lo valuta qui.',
  'presetRating.yours': 'La tua valutazione',
  'presetRating.rate': 'Valuta',
  'presetRating.change': 'Cambia',
  'presetRating.hidden': 'La tua recensione è nascosta mentre viene esaminata.',
  'presetRating.you': 'Tu',
  'presetRating.member': 'Un membro di FluidEQ',
  'presetRating.report': 'Segnala',
  'presetRating.reported': 'Segnalata',
  'presetRating.reportPreset': 'Segnala il preset',
  'presetRating.reportedPreset': 'Hai segnalato questo preset',
  'presetRating.allReviews': 'Tutte le {count} recensioni',
  'presetRating.fewerReviews': 'Meno recensioni',
  'presetRating.gone':
    'Questo preset non è più condiviso, quindi non si può valutare.',
  'presetRating.offline': 'Le valutazioni non si sono caricate.',
  'presetRating.retry': 'Riprova',

  'presetRating.rateTitle': 'Valuta {name}',
  'presetRating.rateLead':
    'Le tue stelle e parole compaiono accanto al nome del tuo account, qui e sulla pagina del preset.',
  'presetRating.star.1': 'Scarso',
  'presetRating.star.2': 'Discreto',
  'presetRating.star.3': 'Buono',
  'presetRating.star.4': 'Molto buono',
  'presetRating.star.5': 'Eccellente',
  'presetRating.pickStars': 'Scegli le stelle',
  'presetRating.words': 'Qualche parola (facoltativo)',
  'presetRating.wordsPlaceholder': 'Cosa fa bene, e con cosa?',
  'presetRating.noLinks': 'Niente link',
  'presetRating.wordsCount': '{count} / {max}',
  'presetRating.post': 'Pubblica valutazione',
  'presetRating.update': 'Aggiorna valutazione',
  'presetRating.remove': 'Rimuovi la mia valutazione',
  'presetRating.cancel': 'Annulla',
  'presetRating.changeLater': 'Potrai cambiarla dopo dallo stesso punto.',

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
