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
  'soundChat.missingBody':
    '«Настроить с ИИ» общается через Claude Code на этом компьютере, по вашему собственному плану Claude. Claude Code ещё не установлен.',
  'soundChat.fine':
    'Помощник получает то, что вы пишете, и добавленное вами изображение, названия и имена (песни, исполнители, альбомы, жанры, плейлисты, папки, пресеты, устройства), то, играет ли песня не из вашей Библиотеки в Караоке или в другой программе, и числа (уровни, громкость, настройки звука). Никогда не аудио.',
  'soundChat.draft.playing': 'Играет черновик',
  'soundChat.draft.before': 'Вы слышите прежний звук',
  'soundChat.draft.note': 'Не сохранено. Ваш звук до чата — в одном нажатии.',
  'soundChat.draft.keep': 'Оставить',
  'soundChat.draft.keepHint': 'Сохранить этот черновик как свой пресет',
  'soundChat.draft.bringBackHint': 'Вернуть звук таким, каким он был до чата',
  'soundChat.draft.hearBefore': 'До',
  'soundChat.draft.hearDraft': 'Черновик',
  'soundChat.draft.hearAgain': 'Послушать',
  'soundChat.draft.onNow': 'Играет сейчас',
  'soundChat.draft.unsaved': 'Черновик не сохранён',
  'soundChat.draft.unsavedNote':
    'Сейчас играет другой звук. Послушайте черновик ещё раз или оставьте его.',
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
    'Открывает звуковые инструменты FluidEQ вашему собственному ИИ-помощнику: он читает ваш звук, измеряет песни, включает черновики и сохраняет пресеты, как этот чат. Только на этом компьютере и по вашему ключу; названия и числа о вашей музыке и звуке, а также то, играет ли песня в Караоке или в другой программе, но никогда не аудио.',
  'soundChat.own.bodyOn':
    'FluidEQ сам добавил себя в ИИ-ассистенты на этом компьютере:',
  'soundChat.own.connected': '{name} подключён',
  'soundChat.own.connectedAnyone': 'Ваш ИИ подключён',
  'soundChat.own.since': 'с {time}',
  'soundChat.own.connection': 'Подключение',
  'soundChat.own.providers': 'ИИ-ассистенты на этом компьютере',
  'soundChat.own.state.connected': 'Подключён',
  'soundChat.own.state.working': 'Подключение…',
  'soundChat.own.state.missing': 'Не установлен',
  'soundChat.own.state.off': 'Не подключён',
  'soundChat.own.why.busy': 'Не удалось: файл настроек был занят',
  'soundChat.own.why.format':
    'Не удалось: в файле настроек есть комментарии или форма, которую FluidEQ не переписывает',
  'soundChat.own.why.unreadable':
    'Не удалось прочитать или записать файл настроек',
  'soundChat.own.why.command':
    'Не удалось: его собственная команда этого не сделала',
  'soundChat.own.retry': 'Повторить',
  'soundChat.own.other': 'Другой ИИ',
  'soundChat.own.otherHint': 'Адрес и ключ, чтобы добавить вручную',
  'soundChat.own.copyOther': 'Скопировать данные',
  'soundChat.own.oldKey':
    'Сеанс вашего ИИ, открытый до нового ключа, всё ещё со старым: начните в нём новый сеанс.',
  'soundChat.own.keyHint':
    'Ключ открывает только эти инструменты и только на этом компьютере.',
  'soundChat.own.yourAi': 'Ваш ИИ',
  'soundChat.own.watch': 'Смотреть',
  'soundChat.own.howTitle': 'Как пользоваться',
  'soundChat.own.step.open':
    'Откройте ваш ИИ в новом разговоре. Уже открытый разговор не видит FluidEQ.',
  'soundChat.own.step.openWith':
    'Откройте ваш ИИ в новом разговоре кнопкой «{open}» в его строке. Уже открытый разговор не видит FluidEQ.',
  'soundChat.own.step.ask': 'Вставьте это или попросите своими словами:',
  'soundChat.own.step.watch':
    'Смотрите здесь, что он делает, и слушайте. Понравилось — нажмите «{keep}»; нет — «{back}», и вернётся прежний звук.',
  'soundChat.own.copyExample': 'Скопировать',
  'soundChat.own.quoted': '«{text}»',
  'soundChat.own.open': 'Открыть',
  'soundChat.own.openName': 'Открыть {name}',
  'soundChat.own.openHint': 'Запускает {name} в новом разговоре',
  'soundChat.own.openFailed': 'Не удалось запустить {name}. Откройте его сами.',
  'soundChat.own.connectedCount': 'Подключено ИИ: {count}',
  'soundChat.own.tuning': '{name} настраивает звук…',
  'soundChat.own.lastSeen': 'Последним подключился {name}, в {time}',
  'soundChat.own.state.updated': 'Обновлён',
  'soundChat.own.why.edited': 'Изменён вручную: FluidEQ оставляет как есть',
  'soundChat.own.allow.yes': 'Запускает инструменты FluidEQ без вопросов',
  'soundChat.own.allow.cli':
    'Командная строка запускает их без вопросов; редактор следует своей настройке',
  'soundChat.own.allow.asks':
    'Спрашивает перед каждым шагом: это собственное правило {name}',
  'soundChat.own.allow.not-set':
    'Спрашивает перед каждым шагом. Разрешить FluidEQ можно в настройках {name}',
  'soundChat.own.update': 'Обновить',
  'soundChat.own.live':
    'Обновлять вручную ничего не нужно: FluidEQ сам поддерживает каждое подключение, а ваш ИИ получает новейшие инструменты и инструкции FluidEQ в своём следующем новом разговоре.',
  'soundChat.own.prompt.tools':
    'Используйте для этого звуковые инструменты FluidEQ (fluideq-sound).',
  'soundChat.own.prompt.sound':
    'Используйте звуковые инструменты FluidEQ (fluideq-sound), чтобы настроить мой звук: сначала прочитайте его, потом спросите, чего я хочу.',
  'soundChat.feed.title': 'Что делает ваш ИИ',
  'soundChat.feed.note':
    'То, что ваш ИИ пишет вам, остаётся в его собственном окне. Здесь видно, что он попросил у FluidEQ и что получилось.',
  'soundChat.feed.now': 'сейчас',
  'soundChat.feed.someSong': 'песню',
  'soundChat.feed.someAlbum': 'альбом',
  'soundChat.feed.somePreset': 'пресет',
  'soundChat.feed.curveBands': 'Полос в Кривой: {count}',
  'soundChat.feed.curveEmpty': 'Кривая пуста',
  'soundChat.feed.rackOff': 'Фильтры выключены',
  'soundChat.feed.found': 'Найдено песен: {count}',
  'soundChat.feed.presetsListed': 'Пресетов: {count}',
  'soundChat.feed.curve': 'Кривая черновика (полос: {count})',
  'soundChat.feed.why.refused':
    'Проверка FluidEQ отклонила его: громче или выше пика. Ваш ИИ исправит.',
  'soundChat.feed.why.cancelled': 'Вы отменили.',
  'soundChat.feed.why.unreadable': 'Не удалось открыть файл песни.',
  'soundChat.feed.why.other': 'FluidEQ не смог это сделать.',
  'soundChat.feed.read_sound.done': 'Прочитал текущий звук',
  'soundChat.feed.read_sound.doing': 'Читает текущий звук',
  'soundChat.feed.list_presets.done': 'Прочитал список пресетов',
  'soundChat.feed.list_presets.doing': 'Читает список пресетов',
  'soundChat.feed.read_preset.done': 'Прочитал пресет {subject}',
  'soundChat.feed.read_preset.doing': 'Читает пресет {subject}',
  'soundChat.feed.read_genre_notes.done': 'Прочитал заметки о {subject}',
  'soundChat.feed.read_genre_notes.doing': 'Читает заметки о {subject}',
  'soundChat.feed.find_tracks.done': 'Искал «{subject}» в вашей Библиотеке',
  'soundChat.feed.find_tracks.doing': 'Ищет «{subject}» в вашей Библиотеке',
  'soundChat.feed.measure_track.done': 'Измерил {subject}',
  'soundChat.feed.measure_track.doing': 'Измеряет {subject}',
  'soundChat.feed.measure_album.done': 'Измерил альбом {subject}',
  'soundChat.feed.measure_album.doing': 'Измеряет альбом {subject}',
  'soundChat.feed.listen_live.done': 'Послушал, что играет',
  'soundChat.feed.listen_live.doing': 'Слушает, что играет',
  'soundChat.feed.check_draft.done': 'Проверил черновик на {subject}',
  'soundChat.feed.check_draft.doing': 'Проверяет черновик на {subject}',
  'soundChat.feed.try_draft.done': 'Включил черновик: {subject}',
  'soundChat.feed.try_draft.doing': 'Включает черновик: {subject}',
  'soundChat.feed.keep_as_preset.done': 'Сохранил пресет {subject}',
  'soundChat.feed.keep_as_preset.doing': 'Сохраняет пресет {subject}',
  'soundChat.feed.bring_back.done': 'Вернул ваш прежний звук',
  'soundChat.feed.bring_back.doing': 'Возвращает ваш прежний звук',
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
  'soundChat.tabs.label': 'Настройки',
  'soundChat.tabs.general': 'Общая',
  'soundChat.tabs.close': 'Закрыть «{name}»',
  'soundChat.tabs.onOutput': 'Занимает выход',
  'soundChat.tabs.queued': 'Ждёт выхода',
  'soundChat.tabs.another': 'Другая настройка',
  'soundChat.output.waitListen':
    'Ждём выхода: «{name}» слушает то, что играет.',
  'soundChat.output.waitDraft':
    'Играет черновик другой настройки: {what}. Оставьте его там или отбросьте, и эта настройка продолжится сама.',
  'soundChat.output.note':
    'Эта настройка продолжится сама, как только выход освободится.',
  'soundChat.output.show': 'Перейти к этой настройке',
  'soundChat.output.stop': 'Не ждать',
  'soundChat.output.discard': 'Отбросить этот черновик',
  'soundChat.output.discardHint':
    'Возвращает ваш прежний звук, и эта настройка продолжается. Черновик остаётся в своей настройке, где «Включить эту» вернёт его.',
  'soundChat.output.whatAlbum': 'альбом «{name}»',
  'soundChat.output.whatSongs': 'песни из «{name}»',
  'soundChat.output.whatSong': 'песня «{name}»',
  'soundChat.output.whatOther': '«{name}»',
  'soundChat.start.songs':
    'Настрой пресет для этих песен. Измерь их как одно целое, учти их стили, включи черновик, чтобы я послушал, и скажи, что ты изменил.',
  'soundChat.draft.keepSongs': 'Оставить для этих песен',
  'soundChat.draft.keepSongsHint':
    'Сохраняет черновик как пресет и назначает его каждой из этих песен: он играет, когда звучит любая из них, а затем возвращается ваш звук',
  'soundChat.draft.keptSongs': '{name} теперь играет с этими песнями',
  'soundChat.draft.keptElsewhereSongs':
    'Сейчас не играет ни одна из этих песен, поэтому звучит ваш собственный звук. Этот звук включится, как только заиграет одна из них.',
} as const;

export default soundChat;
