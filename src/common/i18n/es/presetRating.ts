/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/** Valoraciones, reseñas y reportes de presets compartidos. Ver `en/presetRating.ts`. */
export default {
  'presetRating.reportPreset': 'Reportar preset',
  'presetRating.reportedPreset': 'Reportaste este preset',

  'presetRating.cancel': 'Cancelar',

  'presetRating.error.suspended':
    'Esta cuenta no puede valorar ni reportar ahora.',
  'presetRating.error.own': 'Este preset es tuyo.',
  'presetRating.error.takenDown': 'Tu valoración de este preset fue retirada.',
  'presetRating.error.rateLimited':
    'Demasiadas en esta hora. Inténtalo más tarde.',
  'presetRating.error.hasLink':
    'Quita el enlace: las reseñas no llevan direcciones.',
  'presetRating.error.tooLong': 'Máximo 280 caracteres.',
  'presetRating.error.missing': 'Este preset ya no se comparte.',
  'presetRating.error.offline': 'Sin respuesta del servidor de FluidEQ.',

  'presetRating.reportTitle': 'Reportar {name}',
  'presetRating.reportReviewTitle': 'Reportar esta reseña',
  'presetRating.reportLead':
    'Cuéntanos qué pasa. El autor no verá quién lo envió.',
  'presetRating.reason.loud': 'Demasiado fuerte o molesto',
  'presetRating.reason.loudHint': 'Duele escucharlo, o satura mucho',
  'presetRating.reason.offensive': 'Nombre o palabras ofensivas',
  'presetRating.reason.offensiveHint': 'Odio, acoso o contenido para adultos',
  'presetRating.reason.copied': 'Copiado de otra persona',
  'presetRating.reason.copiedHint':
    'El preset de alguien publicado como propio',
  'presetRating.reason.spam': 'Spam o publicidad',
  'presetRating.reason.spamHint': 'Un nombre o reseña que vende algo',
  'presetRating.reportNote': 'Tres reportes lo ocultan hasta que se revise.',
  'presetRating.send': 'Enviar reporte',
  'presetRating.sending': 'Enviando…',
} as const;
