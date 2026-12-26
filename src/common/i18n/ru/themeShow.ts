/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { Dictionary } from '../en';

const themeShow: Partial<Dictionary> = {
  'themeShow.title': 'Шоу тем',
  'themeShow.play': 'Запустить шоу тем',
  'themeShow.pause': 'Приостановить шоу тем',
  'themeShow.previous': 'Предыдущая тема',
  'themeShow.next': 'Следующая тема',
  'themeShow.goTo': 'Перейти к теме {name}',
  'themeShow.upNext': 'Далее: {name}',
  'themeShow.now': 'Сейчас',
  'themeShow.byHand': 'Эту выбрали вы',
  'themeShow.byHand.note':
    'Шоу на паузе, чтобы оставить вам {name}. Нажмите «Воспроизвести», чтобы продолжить.',
  'themeShow.byHand.add': 'Добавить',
  'themeShow.back': 'Вернуть моё',
  'themeShow.back.note': 'Окно осталось таким, каким его оставило шоу.',
  'themeShow.every': 'Интервал',
  'themeShow.every.less': 'Меньше',
  'themeShow.every.more': 'Больше',
  'themeShow.every.unit': 'Единица',
  'themeShow.unit.seconds': 'с',
  'themeShow.unit.minutes': 'мин',
  'themeShow.unit.hours': 'ч',
  'themeShow.unit.days': 'дни',
  'themeShow.order': 'Порядок',
  'themeShow.order.list': 'По списку',
  'themeShow.order.shuffle': 'Случайный',
  'themeShow.order.shuffle.hint':
    'Каждая тема один раз, каждый круг в новом порядке',
  'themeShow.withPlus': 'С Plus',
  'themeShow.remove': 'Убрать {name} из шоу',
  'themeShow.move': 'Переместить {name}',
  'themeShow.move.hint': 'Перетащите или используйте стрелки вверх и вниз',
  'themeShow.waiting': 'Ждут Plus: {count}. Шоу продолжается с остальными.',
  'themeShow.add': 'Добавить темы',
  'themeShow.none': 'Без темы',
  'themeShow.empty': 'Ваше шоу пусто',
  'themeShow.empty.body':
    'Добавьте две темы или больше, и FluidEQ будет переходить от одной к другой.',
  'themeShow.oneMore': 'Нужна ещё одна тема',
  'themeShow.oneMore.body':
    '{name} уже в шоу. С ещё одной темой оно может начаться.',
  'themeShow.choose': 'Выбрать темы',
  'themeShow.card.add': 'Шоу',
  'themeShow.page.add': 'Добавить в ваше шоу',
  'themeShow.addName': '{name} в вашем шоу',
  'themeShow.in': 'В вашем шоу',
  'themeShow.sum': 'Тем: {count} · {time}',
};

export default themeShow;
