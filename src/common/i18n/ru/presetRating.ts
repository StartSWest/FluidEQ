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
  'presetRating.title': 'Оценки',
  'presetRating.count': 'Оценок: {count}',
  'presetRating.count.one': '1 оценка',
  'presetRating.new': 'Новый',
  'presetRating.outOfFive': '{value} из 5 звёзд',
  'presetRating.spreadRow': 'Звёзд — {stars}: {count}',
  'presetRating.notRated': 'Ещё не оценён',
  'presetRating.none': 'Оценок пока нет',
  'presetRating.noneHint': 'Оцените, когда послушаете.',
  'presetRating.ownHint':
    'Это ваш общий пресет. Те, кто добавил его по вашей ссылке, оценивают его здесь.',
  'presetRating.yours': 'Ваша оценка',
  'presetRating.rate': 'Оценить',
  'presetRating.change': 'Изменить',
  'presetRating.hidden': 'Ваш отзыв скрыт на время проверки.',
  'presetRating.you': 'Вы',
  'presetRating.member': 'Участник FluidEQ',
  'presetRating.report': 'Пожаловаться',
  'presetRating.reported': 'Жалоба отправлена',
  'presetRating.reportPreset': 'Пожаловаться на пресет',
  'presetRating.reportedPreset': 'Вы пожаловались на этот пресет',
  'presetRating.allReviews': 'Все отзывы ({count})',
  'presetRating.fewerReviews': 'Меньше отзывов',
  'presetRating.gone': 'Этим пресетом больше не делятся, его нельзя оценить.',
  'presetRating.offline': 'Оценки не загрузились.',
  'presetRating.retry': 'Повторить',

  'presetRating.rateTitle': 'Оценить {name}',
  'presetRating.rateLead':
    'Ваши звёзды и слова видны рядом с именем вашей учётной записи — здесь и на странице пресета.',
  'presetRating.star.1': 'Плохо',
  'presetRating.star.2': 'Так себе',
  'presetRating.star.3': 'Хорошо',
  'presetRating.star.4': 'Очень хорошо',
  'presetRating.star.5': 'Отлично',
  'presetRating.pickStars': 'Выберите звёзды',
  'presetRating.words': 'Пара слов (необязательно)',
  'presetRating.wordsPlaceholder': 'Что у него получается хорошо и на чём?',
  'presetRating.noLinks': 'Без ссылок',
  'presetRating.wordsCount': '{count} / {max}',
  'presetRating.post': 'Опубликовать оценку',
  'presetRating.update': 'Обновить оценку',
  'presetRating.remove': 'Удалить мою оценку',
  'presetRating.cancel': 'Отмена',
  'presetRating.changeLater': 'Изменить её можно позже там же.',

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
