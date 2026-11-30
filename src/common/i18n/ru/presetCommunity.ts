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
  'presetCommunity.member': 'Участник FluidEQ',

  'presetCommunity.sort.label': 'Порядок',
  'presetCommunity.sort.top': 'Популярные',
  'presetCommunity.sort.new': 'Новые',
  'presetCommunity.sort.week': 'За неделю',

  'presetCommunity.likes':
    'Лайки: {count}. Лайк — это оценка в четыре или пять звёзд.',
  'presetCommunity.byline': 'Поделился: {author} · {date}',
  'presetCommunity.trying':
    'Сейчас звучит он. Ваш звук вернётся, когда вы выберете другой.',
  'presetCommunity.cantTry':
    'Ваш эквалайзер изменён в собственном файле Equalizer APO, и проба его потеряет. Добавьте пресет, чтобы послушать.',
  'presetCommunity.inYours': 'Уже в «Свои»',
  'presetCommunity.copyLink': 'Копировать ссылку',
  'presetCommunity.linkCopied': 'Ссылка скопирована',
  'presetCommunity.report': 'Пожаловаться на пресет',
  'presetCommunity.reported': 'Жалоба отправлена',
  'presetCommunity.more': 'Ещё',
  'presetCommunity.searching': 'Поиск в сообществе…',

  'presetCommunity.loading': 'Загрузка пресетов из FluidEQ…',
  'presetCommunity.offline':
    'FluidEQ не смог связаться со своим сервером. Проверьте подключение и попробуйте снова.',
  'presetCommunity.retry': 'Повторить',
  'presetCommunity.empty':
    'Здесь пока пусто. Поделитесь своим: в «Свои» откройте его меню ⋯ и выберите «Показать в сообществе».',
  'presetCommunity.emptyWeek':
    'На этой неделе ещё ничем не поделились. Остальное — в «Популярные» и «Новые».',

  'presetCommunity.list': 'Показать в сообществе',
  'presetCommunity.unlist': 'Убрать из сообщества',
  'presetCommunity.listed': 'В сообществе',
  'presetCommunity.listedHint':
    'Участники находят его в «Сообществе» с вашим именем. Убрать можно в любой момент.',
  'presetCommunity.notListed':
    'Его видят только те, у кого есть ссылка. Покажите его в сообществе, чтобы его нашли все участники.',
  'presetCommunity.listing': 'Сохранение…',
  'presetCommunity.unlisted': 'Убран из сообщества',
  'presetCommunity.notYours':
    'Он пришёл по ссылке другого участника, поэтому делиться им — его право.',
  'presetCommunity.hidden':
    'Скрыт, пока FluidEQ рассматривает жалобы. Вернётся, если его оставят.',
} as const;
