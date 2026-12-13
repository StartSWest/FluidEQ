/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

const soundChat = {
  'soundChat.title': 'Настроить с ИИ',
  'soundChat.label': 'Чат «Настроить с ИИ»',
  'soundChat.key.working': 'Работает',
  'soundChat.key.waiting': 'Ждёт вашего ответа',
  'soundChat.key.ready': 'Есть что послушать',
  'soundChat.key.hint':
    'Назовите песню, исполнителя или жанр: ваша музыка будет измерена, и для неё будет создан звуковой профиль',
  'soundChat.empty.title':
    'Назовите звук. Claude измерит его и создаст ваш профиль.',
  'soundChat.empty.body':
    'Песня, исполнитель, жанр или просто слова: «метал, но мягче».',
  'soundChat.placeholderFirst': 'Назовите ориентир…',
  'soundChat.placeholder': 'Попросите изменить или назовите другой ориентир',
  'soundChat.missingTitle': 'Настройте звук в чате со своим ИИ',
  'soundChat.fine':
    'Помощнику передаются только числа о вашей музыке: уровни по полосам и громкость. Никогда не звук.',
  'soundChat.draft.playing': 'Играет черновик',
  'soundChat.draft.before': 'Вы слышите прежний звук',
  'soundChat.draft.note': 'Не сохранено. Ваш звук до чата — в одном нажатии.',
  'soundChat.draft.keep': 'Оставить',
  'soundChat.draft.keepHint': 'Сохранить этот черновик как свой пресет',
  'soundChat.draft.bringBackHint': 'Вернуть звук таким, каким он был до чата',
  'soundChat.draft.hearBefore': 'До',
  'soundChat.draft.hearDraft': 'Черновик',
  'soundChat.draft.compare': 'Сравнить',
  'soundChat.draft.kept': 'Сохранено как {name}',
  'soundChat.draft.keptWhere': 'В ваших пресетах',
  'soundChat.draft.from': 'на основе {name}',
  'soundChat.draft.curveOnly':
    'С Equalizer APO во всей системе слышна только кривая. Фильтры работают в проигрывателе Библиотеки.',
  'soundChat.draft.checked': 'Проверено на {title}',
  'soundChat.draft.peak': 'пик {value} dBTP',
  'soundChat.draft.crest': 'крест-фактор {value} дБ',
  'soundChat.draft.level': '{value} LU к прежнему',
  'soundChat.draft.unchecked': 'Не проверено на песне',
  'soundChat.basis.measured': 'Измерено · ваш файл',
  'soundChat.basis.heard': 'Услышано вживую',
  'soundChat.basis.notes': 'Из заметок FluidEQ',
  'soundChat.basis.knowledge': 'По памяти · не измерено',
  'soundChat.measure.loudness': 'Громкость',
  'soundChat.measure.truePeak': 'Истинный пик',
  'soundChat.measure.crest': 'Крест-фактор',
  'soundChat.measure.range': 'Диапазон',
  'soundChat.measure.through': 'через ваш профиль {value}',
  'soundChat.measure.spectrum': 'Спектр {title}',
  'soundChat.measure.legendSong': 'Песня',
  'soundChat.measure.legendThrough': 'Через ваш профиль',
  'soundChat.live.title': 'То, что играет',
  'soundChat.playingNow': 'играющий профиль',
  'soundChat.progress.measuring': 'Измеряется {title}',
  'soundChat.progress.listening': 'Слушает то, что играет',
  'soundChat.progress.note':
    'Измеряется беззвучно. Ваша музыка играет дальше и ни на что не влияет.',
  'soundChat.progress.cancel': 'Отмена',
  'soundChat.row.on': 'Включено',
  'soundChat.row.off': 'Выключен',
  'soundChat.row.none': '—',
  'soundChat.row.band': 'Полоса {index}',
  'soundChat.row.type.peak': 'Пик',
  'soundChat.row.type.low_shelf': 'Нижняя полка',
  'soundChat.row.type.high_shelf': 'Верхняя полка',
  'soundChat.step.read_sound': 'Прочитал играющий звук',
  'soundChat.step.read_soundNow': 'Читает играющий звук',
  'soundChat.step.list_presets': 'Просмотрел пресеты',
  'soundChat.step.list_presetsNow': 'Просматривает пресеты',
  'soundChat.step.read_preset': 'Прочитал пресет',
  'soundChat.step.read_presetNow': 'Читает пресет',
  'soundChat.step.read_genre_notes': 'Прочитал заметки о жанре',
  'soundChat.step.read_genre_notesNow': 'Читает заметки о жанре',
  'soundChat.step.find_tracks': 'Поискал в вашей Библиотеке',
  'soundChat.step.find_tracksNow': 'Ищет в вашей Библиотеке',
  'soundChat.step.measure_track': 'Измерил песню',
  'soundChat.step.measure_trackNow': 'Измеряет песню',
  'soundChat.step.listen_live': 'Послушал то, что играет',
  'soundChat.step.listen_liveNow': 'Слушает то, что играет',
  'soundChat.step.check_draft': 'Проверил профиль на песне',
  'soundChat.step.check_draftNow': 'Проверяет профиль на песне',
  'soundChat.step.try_draft': 'Поставил черновик',
  'soundChat.step.try_draftNow': 'Ставит черновик',
  'soundChat.step.try_draftAgain': 'Черновик нужно поправить: новая попытка',
  'soundChat.step.try_draftAgainHint':
    'FluidEQ проверяет каждый черновик на вашей музыке до того, как вы его услышите. Тот, что даёт слишком высокие пики или меняет громкость, возвращается на доработку. Ничего не сломалось.',
  'soundChat.step.keep_as_preset': 'Сохранил черновик',
  'soundChat.step.keep_as_presetNow': 'Сохраняет черновик',
  'soundChat.step.bring_back': 'Вернул ваш звук',
  'soundChat.step.bring_backNow': 'Возвращает ваш звук',
  'soundChat.step.other': 'Поработал над звуком',
  'soundChat.step.otherNow': 'Работает над звуком',
  'soundChat.ask.web':
    'Чтобы прочитать в интернете о записи или исполнителе. Найденное помечается как неизмеренное.',
  'soundChat.curve.draft':
    '{name} — черновик из «Настроить с ИИ». Ваша кривая до чата нарисована за ним.',
  'soundChat.pin.add': 'Закрепить',
  'soundChat.pin.addHint':
    'Закрепите ориентир за этим сообщением. Символ @ в поле открывает тот же список',
  'soundChat.pin.remove': 'Открепить {name}',
  'soundChat.pin.use': 'Закрепить «{name}»',
  'soundChat.pin.none': 'В вашей Библиотеке ничего не найдено',
  'soundChat.pin.nothingPlaying': 'Ничего не играет',
  'soundChat.pin.library': 'Песня из вашей Библиотеки',
  'soundChat.pin.libraryHint': 'Найдите её; то, что играет, стоит первым',
  'soundChat.pin.playing': 'То, что играет сейчас',
  'soundChat.pin.playingHint': 'Любая программа, закрепляется как играет',
  'soundChat.pin.preset': 'Пресет',
  'soundChat.pin.presetHint': 'Из FluidEQ или ваш собственный',
  'soundChat.pin.genre': 'Жанр',
  'soundChat.pin.genreHint':
    'С заметками FluidEQ или любой, который вы назовёте',
  'soundChat.pin.artist': 'Исполнитель',
  'soundChat.pin.artistHint':
    'Любое имя: сначала ваша Библиотека, затем интернет',
  'soundChat.pin.sound': 'Звук',
  'soundChat.pin.soundHint': 'Ваше название того, что вы ищете',
  'soundChat.pin.searchLibrary': 'Поиск в вашей Библиотеке…',
  'soundChat.pin.searchPreset': 'Поиск по пресетам…',
  'soundChat.pin.searchGenre': 'Назовите жанр…',
  'soundChat.pin.searchArtist': 'Назовите исполнителя…',
  'soundChat.pin.searchSound': 'Назовите звук…',
  'soundChat.mode.new': 'Новый пресет',
  'soundChat.pin.output': 'Выход, как он звучит сейчас',
  'soundChat.pin.outputHint': 'Что бы ни играло, не одна песня',
  'soundChat.draft.listed': 'Создан здесь, ещё не сохранён',
  'soundChat.pin.album': 'Альбом из вашей Библиотеки',
  'soundChat.pin.albumHint': 'Один пресет для всего альбома',
  'soundChat.pin.searchAlbum': 'Поиск по альбомам…',
  'soundChat.pin.albumSongs': 'Песен: {count}',
  'soundChat.step.measure_album': 'Альбом измерен',
  'soundChat.step.measure_albumNow': 'Измеряет альбом',
  'soundChat.draft.playThis': 'Включить эту',
  'soundChat.draft.playThisHint':
    'Снова включает эту версию; «До», «Черновик» и «Сохранить» относятся к ней',
  'soundChat.progress.waitingSilent':
    'Пауза: ничего не играет. Включите снова, и прослушивание продолжится',
  'soundChat.progress.waitingOther':
    'Пауза: играет другая песня. Включите «{title}» снова, и прослушивание продолжится',
  'soundChat.own.title': 'Использовать свой ИИ',
  'soundChat.own.body':
    'Открывает звуковые инструменты FluidEQ вашему собственному ИИ-помощнику: он читает ваш звук, измеряет песни, включает черновики и сохраняет пресеты, как этот чат. Только на этом компьютере и по вашему ключу; числа о вашей музыке, никогда не звук.',
  'soundChat.own.paste':
    'Вставьте это в чат с вашим ИИ. В тексте сказано, для чего нужны инструменты и как подключиться; после этого начните новый сеанс.',
  // The first message, sent by itself when Tune with AI is pressed on a
  // record in the Library.
  'soundChat.start.album':
    'Настрой пресет для этого альбома. Измерь его, учти его стиль, включи черновик, чтобы я послушал, и скажи, что ты изменил.',
  'soundChat.start.song':
    'Настрой пресет для этой песни. Измерь её, учти её стиль, включи черновик, чтобы я послушал, и скажи, что ты изменил.',
  // Keep, for the song or the album the conversation tunes.
  'soundChat.draft.keepSong': 'Оставить для этой песни',
  'soundChat.draft.keepAlbum': 'Оставить для этого альбома',
  'soundChat.draft.keepSongHint':
    'Сохраняет черновик как собственный звук этой песни: он играет всякий раз, когда играет песня, а затем возвращается ваш звук',
  'soundChat.draft.keepAlbumHint':
    'Сохраняет черновик как собственный звук этого альбома: его играет каждая песня альбома, а затем возвращается ваш звук',
  'soundChat.draft.asPreset': 'Как пресет',
  'soundChat.draft.keptSong': '{name} теперь играет с этой песней',
  'soundChat.draft.keptAlbum': '{name} теперь играет с этим альбомом',
  'soundChat.draft.keptElsewhereAlbum':
    'Сейчас играет другой альбом, поэтому звучит ваш собственный звук. Этот звук включится, как только заиграет песня из этого альбома.',
  'soundChat.draft.keptElsewhereSong':
    'Сейчас играет другая песня, поэтому звучит ваш собственный звук. Этот звук включится, как только заиграет эта песня.',
  'soundChat.draft.yours':
    'С вашими собственными изменениями. «Оставить» сохранит звук таким, каким вы его слышите; версия чата снова включается с её карточки.',
  'soundChat.start.any':
    'Настрой мой звук под это. Измерь или прочитай, что нужно, включи черновик, чтобы я послушал, и скажи, что ты изменил.',
  'soundChat.start.again':
    'Настрой это ещё раз. Прочитай звук, какой он сейчас, измерь, что нужно, включи новый черновик и скажи, что ты изменил.',
} as const;

export default soundChat;
