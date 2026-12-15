/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The main menu's Features column and the first launch's choice of parts
 * (`common/features.ts`): which parts of FluidEQ run, and what each one
 * stops when it is switched off.
 */
export default {
  'features.title': 'Функции',
  'features.preset.everything': 'Всё',
  'features.preset.audio': 'Только обработка звука',
  'features.preset.headphone': 'Только эквалайзер наушников',
  'features.preset.own': 'Свой выбор',
  'features.fixed': 'Эквалайзер и аудиодвижок',
  'features.always': 'Всегда включены',
  'features.stops.dsp': 'Выключено: эффекты DSP перестают обрабатывать звук',
  'features.stops.mic': 'Выключено: ваш микрофон звучит без эффектов',
  'features.stops.games': 'Выключено: ничто не следит, какая игра открыта',
  'features.stops.library':
    'Выключено: нет сканирования папок с музыкой и нет плеера',
  'features.stops.karaoke': 'Выключено: нет разделения песен и нет сцены',
  'features.stops.video': 'Выключено: встроенный браузер не запускается',
  'features.stops.share':
    'Выключено: нет сетевых подключений и службы общего доступа',
  'features.stops.community':
    'Выключено: нет новинок Магазина и галереи; ваше оформление остаётся',
  'features.offFree': 'Выключено: ничего не расходует',
  'features.welcome.eyebrow': 'Добро пожаловать в {product}',
  'features.welcome.title': 'Для чего вы будете его использовать?',
  'features.welcome.body':
    'То, что вы оставите выключенным, не занимает ни вкладку, ни память, ни время процессора. Эквалайзер и аудиодвижок всегда включены. Это можно изменить в любой момент в главном меню.',
  'features.welcome.says.everything': 'Все части, как есть',
  'features.welcome.says.audio':
    'Эквалайзер, DSP, Микрофон и Игровая лаборатория',
  'features.welcome.says.headphone': 'Эквалайзер и коррекция ваших наушников',
  'features.welcome.each': 'Выбрать по одной',
  'features.welcome.start': 'Начать',
};
