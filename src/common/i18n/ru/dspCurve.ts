/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The Curve filter's card, on the DSP page and in the Gaming Lab alike
 * (Ivan, 2026-12-02, "One Curve filter"), and the rail's mark on a filter
 * changed since its preset was picked. In a file of its own, as the other
 * stages' are: `dsp.ts` is past the size this project allows.
 */
export default {
  'dsp.curve.title': 'Кривая',
  'dsp.curve.startFrom': 'Начать с',
  'dsp.curve.startFromHint':
    'Загрузить кривую жанрового пресета, игрового профиля или одной из Моих кривых',
  'dsp.curve.group.presets': 'Жанровые пресеты',
  'dsp.curve.group.saved': 'Ваши пресеты',
  'dsp.curve.group.gaming': 'Игровые профили',
  'dsp.curve.group.mine': 'Мои кривые',
  'dsp.curve.changedFrom': 'Изменено: {name}',
  'dsp.curve.putBack': 'Вернуть кривую {name} как была',
  'dsp.curve.strength': 'Сила',
  'dsp.curve.addBand': 'Добавить полосу',
  'dsp.curve.removeBand': 'Удалить полосу',
  'dsp.curve.bands': 'Полосы кривой',
  'dsp.curve.empty':
    'Кривая не играет. Начните с жанрового пресета, игрового профиля или одной из Моих кривых.',
  'dsp.curve.descPlaying':
    'Звучание {name} поверх Вашего EQ. Перетащите точку, чтобы изменить.',
  'dsp.curve.descChanged':
    'Звучание {name}, изменённое. Пунктир показывает исходный {name}.',
  'dsp.curve.descDraft':
    'Кривая вашей копии. Ничего не сохраняется, пока вы не нажмёте «Сохранить пресет».',
  'dsp.curve.descGame':
    '{name}, копия этой игры. Изменения здесь остаются с {game}.',
  'dsp.curve.descNone': 'Звучание пресета или игры поверх Вашего EQ.',
  'dsp.rail.changed': 'Изменено после выбора пресета',
};
