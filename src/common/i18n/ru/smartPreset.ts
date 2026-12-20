/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

const smartPreset = {
  'smartPreset.title': 'Smart EQ',
  'smartPreset.label': 'Smart EQ: пресет, созданный FluidEQ',
  'smartPreset.sides': 'Кто настраивает',
  'smartPreset.where': 'Собственные правила FluidEQ · без ИИ',
  'smartPreset.noAi': 'Нет ИИ? Smart EQ создаст пресет',
  'smartPreset.row.key': 'без ИИ',
  'smartPreset.row.hint':
    'FluidEQ измеряет запись и создаёт для неё целый пресет по своим правилам',
  'smartPreset.empty.title': 'Целый пресет для записи, созданный FluidEQ.',
  'smartPreset.empty.body':
    'Он измеряет запись, читает её стиль и настраивает кривую и фильтры. Ничего не нужно писать, без ИИ.',
  'smartPreset.empty.playing': 'Песня, которая играет',
  'smartPreset.empty.playingNone': 'Включите песню из своей Библиотеки',
  'smartPreset.empty.library':
    'Или щёлкните правой кнопкой по песне или альбому в Библиотеке и выберите Smart EQ.',
  'smartPreset.empty.fine':
    'Создано по измерениям ваших файлов и жанровым пресетам FluidEQ. Для просьб вроде «менее резко» используйте «Настроить с ИИ».',
  'smartPreset.step.measure': 'Измерить запись',
  'smartPreset.step.style': 'Определить стиль',
  'smartPreset.step.build': 'Собрать кривую и фильтры',
  'smartPreset.step.check': 'Проверить на песнях',
  'smartPreset.progress.starting': 'Начинаю измерение',
  'smartPreset.progress.building': 'Собираю пресет',
  'smartPreset.progress.checking': 'Проверка на {title}',
  'smartPreset.measured.songs': '{count} из {total} песен',
  'smartPreset.style.label': 'Стиль',
  'smartPreset.style.none': 'Без стиля',
  'smartPreset.style.noneHint': 'Создан только по измерению',
  'smartPreset.style.hint': 'Жанровый пресет, от которого он отталкивается',
  'smartPreset.style.fromTags': 'Прочитан из тегов записи',
  'smartPreset.style.fromYou': 'Выбран вами',
  'smartPreset.style.fromNone': 'В тегах нет жанра: создан только по измерению',
  'smartPreset.retouch.tone': 'Тон',
  'smartPreset.retouch.warmer': 'Теплее',
  'smartPreset.retouch.brighter': 'Ярче',
  'smartPreset.retouch.bass': 'Бас',
  'smartPreset.retouch.lessBass': 'Меньше баса',
  'smartPreset.retouch.moreBass': 'Больше баса',
  'smartPreset.retouch.strength': 'Сила',
  'smartPreset.retouch.gentler': 'Мягче',
  'smartPreset.retouch.stronger': 'Сильнее',
  'smartPreset.retouch.note':
    'Каждая правка создаёт пресет заново и проверяет его.',
  'smartPreset.why.excess': 'Здесь у записи на {db} дБ больше баланса.',
  'smartPreset.why.lack': 'Здесь у записи на {db} дБ меньше баланса.',
  'smartPreset.why.retouch': 'Ваша правка: {name}.',
  'smartPreset.why.style': 'Собственная Текстура этого стиля.',
  'smartPreset.why.styleHalved':
    'Текстура этого стиля, вполовину: запись сильно ограничена лимитером.',
  'smartPreset.why.wide':
    'Уже широко: бока на {db} дБ ниже центра. Больше ничего не расширяется.',
  'smartPreset.why.bright':
    'Верх уже на {db} дБ выше баланса: гармоники не добавляются.',
  'smartPreset.why.deep':
    'Низ уже на {db} дБ выше баланса: бас не генерируется.',
  'smartPreset.why.sibilant':
    'Область «с» на {db} дБ выше присутствия под ней.',
  'smartPreset.why.louder': 'Вышло на {lu} LU громче вашего звука: убавлено.',
  'smartPreset.why.quieter': 'Вышло на {lu} LU тише вашего звука: прибавлено.',
  'smartPreset.why.peak': 'Пик доходил до {dbtp} dBTP: потолок понижен.',
  'smartPreset.note.missed': 'Не удалось открыть: {titles}.',
  'smartPreset.note.unjudged':
    'Слишком мало звука, чтобы судить о тоне: кривая взята у стиля.',
  'smartPreset.note.compromise':
    'Песни расходятся до {db} дБ: один пресет для всех — компромисс.',
  'smartPreset.note.asItIs':
    'Эта запись сбалансирована: пресет стиля подходит как есть.',
  'smartPreset.failed.notFound': 'Этой записи больше нет в Библиотеке.',
  'smartPreset.failed.noHost':
    'Не удалось запустить проигрыватель FluidEQ для измерения.',
  'smartPreset.failed.unreadable':
    'Не удалось открыть файлы: возможно, они перемещены.',
  'smartPreset.failed.cancelled': 'Отменено. Ничего не изменено.',
  'smartPreset.failed.failed': 'Измерение не завершилось.',
  'smartPreset.again': 'Повторить',
  'smartPreset.auto.make': 'Настроить со Smart EQ',
  'smartPreset.auto.hint':
    'Измеряет запись и собирает для неё целый пресет: кривую и фильтры. Без ИИ.',
  'smartPreset.auto.album': 'Её альбом',
  'smartPreset.graph.measuring': 'измерение {percent} %',
  'smartPreset.graph.checking': 'проверка пресета',
  'smartPreset.graph.done': 'играет черновик',
} as const;

export default smartPreset;
