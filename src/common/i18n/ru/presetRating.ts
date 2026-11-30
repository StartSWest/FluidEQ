/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Оценки, отзывы и жалобы на общие пресеты. См. `en/presetRating.ts`.
 * Счёт записан без склонения («Оценок: 5»): правил множественного числа нет.
 */
export default {
  'presetRating.reportPreset': 'Пожаловаться на пресет',
  'presetRating.reportedPreset': 'Вы пожаловались на этот пресет',

  'presetRating.cancel': 'Отмена',

  'presetRating.error.suspended':
    'Эта учётная запись сейчас не может оценивать и жаловаться.',
  'presetRating.error.own': 'Это ваш собственный пресет.',
  'presetRating.error.takenDown': 'Ваша оценка этого пресета была удалена.',
  'presetRating.error.rateLimited':
    'Слишком много за этот час. Попробуйте позже.',
  'presetRating.error.hasLink': 'Уберите ссылку: в отзывах не бывает адресов.',
  'presetRating.error.tooLong': 'Не больше 280 символов.',
  'presetRating.error.missing': 'Этим пресетом больше не делятся.',
  'presetRating.error.offline': 'Нет ответа от сервера FluidEQ.',

  'presetRating.reportTitle': 'Пожаловаться на {name}',
  'presetRating.reportReviewTitle': 'Пожаловаться на отзыв',
  'presetRating.reportLead':
    'Расскажите, что не так. Автор не увидит, кто отправил жалобу.',
  'presetRating.reason.loud': 'Слишком громко или больно',
  'presetRating.reason.loudHint': 'Больно слушать или сильно перегружает',
  'presetRating.reason.offensive': 'Оскорбительное название или слова',
  'presetRating.reason.offensiveHint':
    'Ненависть, травля или контент для взрослых',
  'presetRating.reason.copied': 'Скопировано у другого',
  'presetRating.reason.copiedHint': 'Чужой пресет выдан за свой',
  'presetRating.reason.spam': 'Спам или реклама',
  'presetRating.reason.spamHint': 'Название или отзыв, которые что-то продают',
  'presetRating.reportNote': 'Три жалобы скрывают его до проверки.',
  'presetRating.send': 'Отправить жалобу',
  'presetRating.sending': 'Отправка…',
} as const;
