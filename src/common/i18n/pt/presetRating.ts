/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/** Avaliações, comentários e denúncias de presets compartilhados. Veja `en/presetRating.ts`. */
export default {
  'presetRating.reportPreset': 'Denunciar preset',
  'presetRating.reportedPreset': 'Você denunciou este preset',

  'presetRating.cancel': 'Cancelar',

  'presetRating.error.suspended':
    'Esta conta não pode avaliar nem denunciar agora.',
  'presetRating.error.own': 'Este preset é seu.',
  'presetRating.error.takenDown': 'Sua avaliação deste preset foi removida.',
  'presetRating.error.rateLimited': 'Muitas nesta hora. Tente mais tarde.',
  'presetRating.error.hasLink': 'Tire o link: comentários não levam endereços.',
  'presetRating.error.tooLong': 'No máximo 280 caracteres.',
  'presetRating.error.missing': 'Este preset não é mais compartilhado.',
  'presetRating.error.offline': 'Sem resposta do servidor do FluidEQ.',

  'presetRating.reportTitle': 'Denunciar {name}',
  'presetRating.reportReviewTitle': 'Denunciar este comentário',
  'presetRating.reportLead':
    'Conte o que está errado. O autor não verá quem enviou.',
  'presetRating.reason.loud': 'Alto demais ou incômodo',
  'presetRating.reason.loudHint': 'Dói ouvir, ou distorce muito',
  'presetRating.reason.offensive': 'Nome ou palavras ofensivas',
  'presetRating.reason.offensiveHint': 'Ódio, assédio ou conteúdo adulto',
  'presetRating.reason.copied': 'Copiado de outra pessoa',
  'presetRating.reason.copiedHint': 'O preset de alguém publicado como próprio',
  'presetRating.reason.spam': 'Spam ou propaganda',
  'presetRating.reason.spamHint': 'Um nome ou comentário que vende algo',
  'presetRating.reportNote': 'Três denúncias o ocultam até ser analisado.',
  'presetRating.send': 'Enviar denúncia',
  'presetRating.sending': 'Enviando…',
} as const;
