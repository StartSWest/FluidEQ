/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Recorded rooms in the Room's page: the menu's group, its two dialogs, and
 * why a file somebody picked is no room (`dsp.room.recorded.*`).
 */
export default {
  'dsp.room.recorded.title': 'Записанные комнаты',
  'dsp.room.recorded.mine': 'Мои комнаты',
  'dsp.room.recorded.library': 'Библиотека комнат',
  'dsp.room.recorded.hint':
    'Настоящие комнаты: так слышал их колонки человек, сидевший внутри.',
  'dsp.room.recorded.stereo': 'Стерео',
  'dsp.room.recorded.count': 'Колонок: {count}',
  'dsp.room.recorded.own': 'Ваша запись',
  'dsp.room.recorded.where': 'Где',
  'dsp.room.recorded.speakers': 'Колонки',
  'dsp.room.recorded.reverb': 'Реверберация',
  'dsp.room.recorded.recordedWith': 'Записано с помощью',
  'dsp.room.recorded.credit': 'Авторы',
  'dsp.room.recorded.adapted': '{names}. Адаптировано для FluidEQ.',
  'dsp.room.recorded.licence': 'Лицензия',
  'dsp.room.recorded.use': 'Включить эту комнату',
  'dsp.room.recorded.pickFiles': 'Выбрать файлы',
  'dsp.room.recorded.pickFolder': 'Выбрать папку',
  'dsp.room.recorded.pickHint':
    'Файлы WAV, папка с ними, файл HeSuVi или Impulcifer либо конфигурация Equalizer APO.',
  'dsp.room.recorded.empty': 'Своих комнат пока нет',
  'dsp.room.recorded.mirrored': 'получена из противоположной колонки',
  'dsp.room.recorded.leftOut':
    'Эквалайзер в этой конфигурации не относится к комнате и не взят.',
  'dsp.room.recorded.name': 'Название',
  'dsp.room.recorded.dummyHead': 'Искусственная голова',
  'dsp.room.recorded.ownEars': 'Мои уши, наушники уже скорректированы',
  'dsp.room.recorded.save': 'Сохранить и включить',
  'dsp.room.recorded.remove': 'Удалить',
  'dsp.room.recorded.doubled':
    'Эта комната уже корректирует ваши наушники, а коррекция наушников тоже включена.',
  'dsp.room.recorded.resting':
    'Расстояние, размер, стены, голова и места колонок заданы самой записью.',
  'dsp.room.recorded.missing': 'Запись этой комнаты не найдена',
  'dsp.room.recorded.engineOld':
    'Записанным комнатам нужен новейший FluidEQ Engine. Комната заработает, как только движок обновится.',
  'dsp.room.recorded.refused.oneEar':
    'В этом файле один канал на колонку. Комнате нужны два: по одному на каждое ухо.',
  'dsp.room.recorded.refused.channels':
    'Число каналов в этом файле не подходит ни к одному известному FluidEQ виду комнат.',
  'dsp.room.recorded.refused.mixed':
    'Эти файлы не из одной комнаты: у них разная частота дискретизации или разные каналы.',
  'dsp.room.recorded.refused.noFront':
    'В этой записи нет пары колонок впереди.',
  'dsp.room.recorded.refused.noRoom': 'Эта конфигурация не образует комнату.',
  'dsp.room.recorded.refused.network':
    'Эта конфигурация указывает на файл в сети, FluidEQ такие не открывает.',
  'dsp.room.recorded.refused.missingFile':
    'Нужного этой комнате файла нет на месте.',
  'dsp.room.recorded.refused.noFiles': 'Здесь нет файлов WAV.',
  'dsp.room.recorded.refused.tooLarge': 'Это слишком большой файл для комнаты.',
};
