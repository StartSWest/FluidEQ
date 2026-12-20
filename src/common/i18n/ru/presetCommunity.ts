/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/** Избранное FluidEQ и Сообщество во вкладке «Пресет». См. `en/presetCommunity.ts`. */
export default {
  'presetCommunity.fromPeople': 'От людей',
  'presetCommunity.featured': 'Рекомендуемые',
  'presetCommunity.community': 'Сообщество',
  'presetCommunity.pick': 'Выбор FluidEQ',

  'presetCommunity.sort.label': 'Порядок',
  'presetCommunity.sort.top': 'Популярные',
  'presetCommunity.sort.new': 'Новые',
  'presetCommunity.sort.week': 'За неделю',

  'presetCommunity.likes':
    'Лайки: {count}. Лайк — это 👍 под его постом на форуме.',
  'presetCommunity.byline': 'Опубликовал {author} · {date}',
  'presetCommunity.trying':
    'Сейчас звучит он. Ваш звук вернётся, когда вы выберете другой.',
  'presetCommunity.cantTry':
    'Ваш эквалайзер изменён в собственном файле Equalizer APO, и проба его потеряет. Добавьте пресет, чтобы послушать.',
  'presetCommunity.inYours': 'Уже в «Свои»',
  'presetCommunity.report': 'Пожаловаться на GitHub',
  'presetCommunity.more': 'Ещё',

  'presetCommunity.loading': 'Загружаем пресеты с форума…',
  'presetCommunity.offline':
    'FluidEQ не удалось связаться с форумом. Проверьте подключение и попробуйте ещё раз.',
  'presetCommunity.retry': 'Повторить',
  'presetCommunity.empty':
    'Здесь пока пусто. Поделитесь своим: в «Свои» откройте его меню ⋯ и выберите «Показать в сообществе».',
  'presetCommunity.emptyWeek':
    'На этой неделе ещё ничем не поделились. Остальное — в «Популярные» и «Новые».',

  'presetCommunity.onForum': 'На форуме',
  'presetCommunity.yourPost': 'Ваш пост на форуме',
  'presetCommunity.comments': 'Комментариев: {count}',
  'presetCommunity.comments.one': '1 комментарий',
  'presetCommunity.noComments': 'Комментариев пока нет.',
  'presetCommunity.countsLater':
    'Лайки и комментарии появятся здесь, когда список форума обновится.',
  'presetCommunity.gone': 'Этого поста больше нет на форуме.',
  'presetCommunity.like': 'Нравится',
  'presetCommunity.liked': 'Вам нравится',
  'presetCommunity.likeElsewhere':
    'Открывает пост на форуме, где для лайка нужно войти в GitHub.',
  'presetCommunity.review': 'Отзыв на форуме',
  'presetCommunity.openPost': 'Открыть пост',

  'presetCommunity.list': 'Показать в сообществе',
  'presetCommunity.unlist': 'Убрать из сообщества',
  'presetCommunity.update': 'Обновить в сообществе',
  'presetCommunity.listed': 'В сообществе',
  'presetCommunity.listedHint':
    'Это ваш пост в разделе Presets на форуме, под вашим именем на GitHub. Его можно убрать в любой момент.',
  'presetCommunity.notListed':
    'Покажите его в сообществе, чтобы опубликовать в разделе Presets на форуме под вашим именем на GitHub: попробовать сможет любой.',
  'presetCommunity.changed':
    'Вы изменили его после публикации. Обновите пост, чтобы поделиться тем, как он звучит сейчас.',
  'presetCommunity.listing': 'Минутку…',
  'presetCommunity.unlisted': 'Убран из сообщества',
  'presetCommunity.updated': 'Обновлено в сообществе',
  'presetCommunity.compose':
    'Форум открыт на вашем посте: войдите там в GitHub и нажмите «Создать тему».',
  'presetCommunity.notYours':
    'Он пришёл из поста другого участника, так что делиться им — его право.',
  'presetCommunity.signedOut': 'Сначала войдите в GitHub на форуме.',
  'presetCommunity.rateLimited':
    'GitHub просит немного подождать. Попробуйте позже.',
  'presetCommunity.nameTaken':
    'У другого пресета в сообществе уже есть такое название. Переименуйте свой и покажите его снова.',
  'presetCommunity.unconfigured':
    'Эта сборка FluidEQ не может публиковать на форуме.',
  'presetCommunity.failed': 'Форум не ответил. Попробуйте ещё раз.',
} as const;
