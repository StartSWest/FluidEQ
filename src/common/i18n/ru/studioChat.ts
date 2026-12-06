const studioChat = {
  'studioChat.label': 'Создать с ИИ',
  'studioChat.title': 'Создать с ИИ',
  'studioChat.where': 'Claude Code на этом компьютере',
  'studioChat.wherePlan': 'Claude Code · план {plan}',
  'studioChat.new': 'Новый чат',
  'studioChat.otherAi': 'Другой ИИ',
  'studioChat.menu': 'Параметры чата',
  'studioChat.backToChat': 'Вернуться в чат',
  'studioChat.fold': 'Свернуть чат',
  'studioChat.unfold': 'Создать с ИИ',
  'studioChat.inspect':
    'Это одна из сцен FluidEQ, открытая, чтобы заглянуть внутрь. Начните свой проект, чтобы создать сцену вместе с Claude.',
  'studioChat.noProject':
    'Начните проект, и Claude создаст его сцену вместе с вами здесь.',
  'studioChat.checking': 'Ищем Claude Code на этом компьютере…',
  'studioChat.missingTitle': 'Создавайте сцены в чате со своим ИИ',
  'studioChat.missingBody':
    'Студия общается через Claude Code на этом компьютере, по вашему собственному плану Claude. Он ещё не установлен.',
  'studioChat.signInTitle': 'Войдите в Claude',
  'studioChat.signInBody':
    'Claude Code установлен, но вход не выполнен. Вы входите на странице самой Anthropic в браузере; FluidEQ её никогда не видит.',
  'studioChat.install': 'Установить Claude Code',
  'studioChat.signIn': 'Войти',
  'studioChat.signingIn': 'Ждём входа…',
  'studioChat.checkAgain': 'Проверить снова',
  'studioChat.plans':
    'Для Claude Code нужен план Claude Pro, Max, Team или Enterprise.',
  'studioChat.otherAiNote':
    '«Другой ИИ» вместо этого копирует промпт для ChatGPT, Codex или любого другого ассистента.',
  'studioChat.welcomeTitle': 'Какой должна быть эта сцена?',
  'studioChat.welcomeBody':
    'Опишите её одной фразой. Claude напишет её, посмотрит на неё, послушает с ней вашу музыку и включит каждую версию на сцене.',
  'studioChat.you': 'Вы',
  'studioChat.claude': 'Claude',
  'studioChat.attachedNote': 'С изображением сцены',
  'studioChat.seenLarger': 'Показать изображение крупнее',
  'studioChat.thinking': 'Думает…',
  'studioChat.step.theScene': 'сцену',
  'studioChat.step.look': 'Посмотрел на сцену',
  'studioChat.step.lookNow': 'Смотрит на сцену…',
  'studioChat.step.animation': 'Посмотрел анимацию {file}',
  'studioChat.step.animationNow': 'Смотрит анимацию {file}…',
  'studioChat.step.sheet': 'Сделал кадры {file}',
  'studioChat.step.sheetNow': 'Делает кадры {file}…',
  'studioChat.step.hear': 'Послушал музыку',
  'studioChat.step.hearNow': 'Слушает музыку…',
  'studioChat.step.read': 'Прочитал {file}',
  'studioChat.step.readNow': 'Читает {file}…',
  'studioChat.step.write': 'Изменил {file}',
  'studioChat.step.writeNow': 'Изменяет {file}…',
  'studioChat.step.search': 'Просмотрел проект',
  'studioChat.step.searchNow': 'Просматривает проект…',
  'studioChat.step.other': 'Поработал над сценой',
  'studioChat.step.otherNow': 'Работает над сценой…',
  'studioChat.version': 'Версия {version}',
  'studioChat.playing': 'Играет на сцене',
  'studioChat.bringBack': 'Вернуть',
  'studioChat.broughtBack': 'Снова на сцене',
  'studioChat.bringBackFailed': 'Не удалось вернуть эту версию.',
  'studioChat.stopped': 'Остановлено.',
  'studioChat.failed.missing': 'Claude Code больше нет на этом компьютере.',
  'studioChat.failed.signedOut':
    'В Claude Code выполнен выход, или срок входа истёк. Войдите в Claude снова, чтобы продолжить.',
  'studioChat.failed.limit':
    'Достигнут лимит использования вашего плана Claude. Он сбросится через некоторое время; тогда отправьте сообщение ещё раз.',
  'studioChat.failed.crashed':
    'Claude Code остановился, не закончив. Отправьте сообщение ещё раз, чтобы продолжить.',
  'studioChat.failed.limitFiveHour':
    'Достигнут 5-часовой лимит сессии вашего плана Claude.',
  'studioChat.failed.limitWeek':
    'Достигнут недельный лимит вашего плана Claude.',
  'studioChat.failed.limitOpus':
    'Достигнут недельный лимит Opus в вашем плане Claude.',
  'studioChat.failed.subscription':
    'Claude Code сейчас не может использовать вашу подписку Claude. Обычно это просроченный платёж, или ваша организация её отключила. Проверьте план на claude.ai и попробуйте ещё раз.',
  'studioChat.failed.network':
    'Не удалось связаться с Claude. Проверьте подключение к интернету и попробуйте ещё раз.',
  'studioChat.failed.server':
    'Claude перегружен, или на его стороне возникла проблема. Обычно это проходит через минуту.',
  'studioChat.failed.tooLong':
    'Этот чат стал слишком длинным, чтобы Claude мог его прочитать. Сожмите его или начните новый чат.',
  'studioChat.failed.said': 'Claude Code ответил: «{words}»',
  'studioChat.failed.model':
    'Claude Code отклонил эту модель: ваш тариф или аккаунт Claude её не включает. Выберите другую модель и попробуйте снова.',
  'studioChat.modelOthers': 'Другие версии',
  'studioChat.placeholderFirst': 'Опишите вашу сцену…',
  'studioChat.placeholder':
    'Попросите изменение, например «пусть свет вспыхивает на малом барабане»',
  'studioChat.attach': 'Приложить сцену',
  'studioChat.attached': 'Изображение прикреплено',
  'studioChat.attachHint':
    'Отправить вместе с сообщением изображение сцены в её нынешнем виде',
  'studioChat.attachPicture': 'Прикрепить изображение',
  'studioChat.attachPictureHint':
    'Прикрепите изображение с компьютера. Его также можно вставить через Ctrl+V или перетащить сюда.',
  'studioChat.send': 'Отправить',
  'studioChat.stop': 'Остановить',
  'studioChat.fine':
    'Работает через ваш собственный Claude Code по вашему плану Claude. Он может менять файлы этого проекта, видеть и слышать сцену. FluidEQ никогда не видит ваш вход.',
  'studioChat.status.working': 'Claude работает над сценой',
  'studioChat.model': 'Модель',
  'studioChat.effort': 'Усилие',
  'studioChat.modelDefault': 'Стандарт',
  'studioChat.effortDefault': 'Стандарт',
  'studioChat.effortLow': 'Низкое',
  'studioChat.effortMedium': 'Среднее',
  'studioChat.effortHigh': 'Высокое',
  'studioChat.effortXhigh': 'Очень высокое',
  'studioChat.effortMax': 'Максимальное',
  'studioChat.carryOn': 'Продолжить',
  'studioChat.carryOnMessage':
    'Пожалуйста, продолжи с того места, где остановился.',
  'studioChat.resize': 'Перетащите, чтобы изменить ширину чата',
  'studioChat.effortHint':
    'Насколько глубоко думает Claude. Для большинства изменений подходит «Среднее».',
  'studioChat.modelHintDefault': 'Как настроено в Claude Code',
  'studioChat.modelHintDefaultNamed': 'Что задано в Claude Code: {model}',
  'studioChat.modelUnavailable': 'Нет в вашем тарифе Claude',
  'studioChat.modelUnavailableChosen':
    'Нет в вашем тарифе Claude, поэтому чат использует модель по умолчанию',
  'studioChat.modelHintFable': 'Самая мощная, для самых сложных сцен',
  'studioChat.modelHintOpus': 'Глубокая и внимательная, для больших изменений',
  'studioChat.modelHintSonnet': 'Быстрая и толковая, для большинства изменений',
  'studioChat.modelHintHaiku': 'Самая быстрая, для мелких правок',
  'studioChat.effortWarning':
    'При большем усилии Claude думает дольше: ответы занимают больше времени и быстрее расходуют лимиты вашего плана Claude.',
  'studioChat.step.picture': 'Изображение {file} создано',
  'studioChat.step.pack': 'Изображения добавлены в сцену',
  'studioChat.step.packNow': 'Изображения добавляются в сцену…',
  'studioChat.step.pictureNow': 'Создаётся картинка {file}…',
  'studioChat.step.make': 'Сделано в Higgsfield',
  'studioChat.step.makeNow': 'Создаётся в Higgsfield…',
  'studioChat.step.makeAsked': 'Запрошено у Higgsfield',
  'studioChat.made.working': 'Higgsfield создаёт изображение…',
  'studioChat.made.fetching': 'Изображение загружается…',
  'studioChat.made.refused': 'Higgsfield не смог создать это изображение.',
  'studioChat.made.unreadable':
    'Higgsfield создал изображение, но его не удалось перенести в чат.',
  'studioChat.made.unfinished':
    'Higgsfield не закончил это изображение к концу ответа.',
  'studioChat.ask.toolTitle': 'Разрешить Claude использовать {tool}?',
  'studioChat.ask.toolBody':
    'Один из ваших собственных инструментов или плагинов Claude Code. Он работает на этом компьютере, с вашими учётными записями, только если вы разрешите.',
  'studioChat.ask.allow': 'Разрешить',
  'studioChat.ask.allowAlways': 'Всегда разрешать',
  'studioChat.ask.allowAlwaysHint':
    'Больше не спрашивать про {tool}: сохраняется в ваших настройках Claude Code',
  'studioChat.ask.deny': 'Не разрешать',
  'studioChat.ask.foreign':
    'Эта сцена пришла извне FluidEQ, поэтому ИИ спрашивает перед каждой командой.',
  'studioChat.outside.title': 'Эта сцена пришла извне FluidEQ',
  'studioChat.outside.body':
    'Эту папку создал не FluidEQ, и текст в её файлах может велеть ИИ выполнять команды, поэтому он спрашивает вас перед каждой. Если сцена ваша или вы знаете, кто её создал, доверьтесь ей: тогда она станет одной из ваших.',
  'studioChat.outside.trust': 'Я доверяю этой сцене',
  'studioChat.memberCopy.title':
    'Сцена участника: ИИ спрашивает перед каждой командой',
  'studioChat.memberCopy.body':
    'Текст в её файлах может велеть ИИ что-то запустить, поэтому он спрашивает вас перед каждой командой. Сцену участника нельзя отметить как доверенную.',
  'studioChat.elsewhere.title': 'FluidWallpapers отвечает в этом чате.',
  'studioChat.elsewhere.body':
    'То, что вы отправите, подождёт, пока ответ не закончится.',
  'studioChat.past.title': 'Прошлые чаты',
  'studioChat.past.empty':
    'Прошлых чатов пока нет. Когда вы начнёте новый чат, этот сохранится здесь.',
  'studioChat.past.loading': 'Ищем прошлые чаты…',
  'studioChat.past.fromClaude': 'Сохранён Claude Code',
  'studioChat.past.fromClaudeHint':
    'Найден в собственной копии Claude Code: сообщения вернутся, а версии для восстановления — нет.',
  'studioChat.past.delete': 'Удалить этот чат',
  'studioChat.past.busy':
    'Дождитесь, пока Claude закончит, прежде чем открывать другой чат.',
  'studioChat.zoom.label': 'Размер текста в чате',
  'studioChat.zoom.in': 'Крупнее',
  'studioChat.zoom.out': 'Мельче',
  'studioChat.zoom.reset': 'Вернуть обычный размер',
  'studioChat.copy': 'Копировать',
  'studioChat.latest': 'К последнему',
  'studioChat.latestWriting': 'Claude ещё пишет: к последнему',
  'studioChat.copied': 'Скопировано',
  'studioChat.sketch.title': 'Рисовать на изображении',
  'studioChat.sketch.lead':
    'Обводите, указывайте стрелками, подписывайте рядом или обрезайте до главного. Claude увидит ваши пометки вместе с изображением. Чтобы двигать увеличенное изображение, зажмите пробел и перетаскивайте.',
  'studioChat.sketch.done': 'Использовать это изображение',
  'studioChat.sketch.attach': 'Прикрепить к чату',
  'studioChat.viewer.draw': 'Рисовать',
  'studioChat.viewer.drawHint':
    'Рисуйте на этом изображении там, где вы его увеличили, затем прикрепите его к следующему сообщению.',
  'studioChat.sketch.cancel': 'Отмена',
  'studioChat.sketch.undo': 'Отменить',
  'studioChat.sketch.clear': 'Стереть всё',
  'studioChat.sketch.ink': 'Цвет',
  'studioChat.sketch.red': 'Красный',
  'studioChat.sketch.yellow': 'Жёлтый',
  'studioChat.sketch.cyan': 'Голубой',
  'studioChat.sketch.white': 'Белый',
  'studioChat.sketch.width': 'Перо',
  'studioChat.sketch.thin': 'Тонкое перо',
  'studioChat.sketch.thick': 'Толстое перо',
  'studioChat.sketch.canvas': 'Изображение сцены для рисования',
  'studioChat.sketch.open': 'Рисовать на изображении',
  'studioChat.sketch.remove': 'Убрать изображение',
  'studioChat.sketch.tool': 'Инструмент',
  'studioChat.sketch.pen': 'Перо',
  'studioChat.sketch.arrow': 'Стрелка',
  'studioChat.sketch.text': 'Текст',
  'studioChat.sketch.textHint': 'Введите и нажмите Enter',
  'studioChat.sketch.crop': 'Обрезать',
  'studioChat.sketch.cropApply': 'Обрезать',
  'studioChat.sketch.cropHint': 'Оставить только то, что внутри рамки (Enter)',
  'studioChat.accounts.title': 'Аккаунты',
  'studioChat.accounts.open': 'Посмотреть, какие аккаунты использует чат',
  'studioChat.accounts.claude': 'Claude',
  'studioChat.accounts.unknown': 'Вход выполнен',
  'studioChat.accounts.switch': 'Использовать другой аккаунт',
  'studioChat.accounts.claudeMissing':
    'Claude Code не установлен на этом компьютере.',
  'studioChat.accounts.claudeOut': 'В Claude Code не выполнен вход.',
  'studioChat.accounts.fine':
    'FluidEQ показывает, какие это аккаунты, и никогда не видит их данные входа.',
  'studioChat.welcomeSceneTitle': 'Что изменить в {name}?',
  'studioChat.welcomeSceneBody':
    'Скажите Claude, что изменить: внешний вид, движение под музыку, цвета или свет. Claude редактирует эту сцену и показывает каждую версию на сцене.',
  'studioChat.queue.title':
    'В очереди · Claude прочитает всё вместе на следующем шаге',
  'studioChat.queue.send': 'В очередь: Claude прочитает на следующем шаге',
  'studioChat.queue.remove': 'Убрать',
  'studioChat.queue.sent':
    'Передано Claude: он прочитает, как только закончит текущий шаг',
  'studioChat.queue.picture': 'С изображением сцены',
  'studioChat.step.compact': 'Беседа сжата',
  'studioChat.step.compactNow': 'Сжимаю беседу…',
  'studioChat.step.compactTokens': '{before} → {after} токенов',
  'studioChat.compact.label': 'Сжать',
  'studioChat.context.share': '{percent}% контекста',
  'studioChat.context.detail':
    '{used} из {window} токенов в контекстном окне Claude. Сжатие освобождает место.',
  'studioChat.context.tokens': '{used} токенов контекста',
  'studioChat.failed.fableLimit': 'Недельный лимит Fable исчерпан.',
  'studioChat.fable.back': 'Fable снова будет доступен {time}.',
  'studioChat.fable.checking': 'Проверяем, остался ли запас у Opus…',
  'studioChat.fable.opusRoom':
    'У Opus в вашем тарифе ещё есть запас. Переключить этот чат на Opus и отправить сообщение снова?',
  'studioChat.fable.switch': 'Переключить на Opus',
  'studioChat.fable.notNow': 'Не сейчас',
  'studioChat.fable.opusFull': 'Opus тоже достиг своего лимита:',
  'studioChat.limits.fable': 'Fable · эта неделя',
  'studioChat.limits.opus': 'Opus · эта неделя',
  'studioChat.limits.fiveHour': 'Текущий сеанс (5 часов)',
  'studioChat.limits.week': 'Эта неделя',
  'studioChat.limits.used': 'Использовано {percent}%',
  'studioChat.limits.resets': 'Сброс: {time}',
  'studioChat.limits.asOf': 'На {time} · обновляется при каждом ответе Claude',
  'studioChat.limits.none':
    'Claude Code не сообщил лимиты этого аккаунта на 5 часов и на неделю. Они будут запрошены снова, когда вы откроете это в следующий раз.',
  'studioChat.context.tokensOf': '{used} из {window} токенов',
  'studioChat.context.explain':
    'Каждое сообщение несёт всю беседу. Сжатие подытоживает её до этого места, и следующие сообщения становятся легче.',
  'studioChat.queue.sendNow': 'Отправить сейчас',
  'studioChat.queue.sendNowHint':
    'Останавливает текущий шаг Claude и передаёт всё это сейчас одним сообщением',
  'studioChat.step.times': '×{count}',
  'studioChat.picked.lead':
    'Выбрано в сцене (меняй только это, если я не скажу иначе):',
  'studioChat.picked.label': 'Выбрано в сцене',
  'studioChat.picked.remove': 'Убрать {name}',
  'studioChat.accounts.higgsfield': 'Higgsfield',
  'studioChat.accounts.higgsfieldReady': 'Подключён через ваш Claude Code',
  'studioChat.accounts.higgsfieldNote':
    'Делает картинки, видео, которые становятся анимациями, и 3D-модели на ваши собственные кредиты Higgsfield.',
  'studioChat.accounts.higgsfieldMissing':
    'Ещё не настроен. FluidEQ может добавить инструменты Higgsfield в ваш Claude Code и открыть вход в браузере. Higgsfield требует платный план, и всё, что он создаёт, расходует его кредиты.',
  'studioChat.accounts.higgsfieldOut':
    'Higgsfield есть в вашем Claude Code, но вход не выполнен.',
  'studioChat.accounts.higgsfieldConnector':
    'Higgsfield подключён к вашему Claude Code через claude.ai, а этот чат не может пользоваться подключением claude.ai. Настройте его здесь один раз и войдите — тогда чат сможет им пользоваться.',
  'studioChat.accounts.higgsfieldUnreachable':
    'Claude Code сейчас не смог связаться с Higgsfield.',
  'studioChat.accounts.higgsfieldConnecting':
    'Завершите вход на странице Higgsfield в браузере. После этого карточка обновится.',
  'studioChat.accounts.higgsfieldSetUp': 'Настроить Higgsfield',
  'studioChat.accounts.higgsfieldSignIn': 'Войти через Higgsfield',
  'studioChat.accounts.higgsfieldAbout': 'Что такое Higgsfield?',
  'studioChat.accounts.checkAgain': 'Проверить снова',
  'studioChat.accounts.higgsfieldChecking':
    'Ищем Higgsfield в вашем Claude Code…',
  'studioChat.accounts.checking': 'Проверяем…',
} as const;

export default studioChat;
