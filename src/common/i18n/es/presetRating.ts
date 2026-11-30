/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/** Valoraciones, reseñas y reportes de presets compartidos. Ver `en/presetRating.ts`. */
export default {
  'presetRating.title': 'Valoraciones',
  'presetRating.count': '{count} valoraciones',
  'presetRating.count.one': '1 valoración',
  'presetRating.new': 'Nuevo',
  'presetRating.outOfFive': '{value} de 5 estrellas',
  'presetRating.spreadRow': '{stars} estrellas: {count}',
  'presetRating.notRated': 'Sin valorar todavía',
  'presetRating.none': 'Aún sin valoraciones',
  'presetRating.noneHint': 'Valóralo cuando lo hayas escuchado.',
  'presetRating.ownHint':
    'Compartiste este preset. Quien lo añada desde tu enlace lo valora aquí.',
  'presetRating.yours': 'Tu valoración',
  'presetRating.rate': 'Valorar',
  'presetRating.change': 'Cambiar',
  'presetRating.hidden': 'Tu reseña está oculta mientras se revisa.',
  'presetRating.you': 'Tú',
  'presetRating.member': 'Un miembro de FluidEQ',
  'presetRating.report': 'Reportar',
  'presetRating.reported': 'Reportada',
  'presetRating.reportPreset': 'Reportar preset',
  'presetRating.reportedPreset': 'Reportaste este preset',
  'presetRating.allReviews': 'Las {count} reseñas',
  'presetRating.fewerReviews': 'Menos reseñas',
  'presetRating.gone':
    'Este preset ya no se comparte, así que no se puede valorar.',
  'presetRating.offline': 'No se cargaron las valoraciones.',
  'presetRating.retry': 'Reintentar',

  'presetRating.rateTitle': 'Valorar {name}',
  'presetRating.rateLead':
    'Tus estrellas y palabras salen junto al nombre de tu cuenta, aquí y en la página del preset.',
  'presetRating.star.1': 'Malo',
  'presetRating.star.2': 'Regular',
  'presetRating.star.3': 'Bueno',
  'presetRating.star.4': 'Muy bueno',
  'presetRating.star.5': 'Excelente',
  'presetRating.pickStars': 'Elige las estrellas',
  'presetRating.words': 'Unas palabras (opcional)',
  'presetRating.wordsPlaceholder': '¿Qué hace bien, y con qué?',
  'presetRating.noLinks': 'Sin enlaces',
  'presetRating.wordsCount': '{count} / {max}',
  'presetRating.post': 'Publicar valoración',
  'presetRating.update': 'Actualizar valoración',
  'presetRating.remove': 'Quitar mi valoración',
  'presetRating.cancel': 'Cancelar',
  'presetRating.changeLater': 'Puedes cambiarla luego desde el mismo sitio.',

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
