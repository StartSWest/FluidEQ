/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The Mic tab: each microphone's own sound, played by the FluidEQ Engine on
 * the microphone itself, so every app hears it (Ivan, 2026-11-20).
 */
export default {
  'mic.tab': 'Микрофон',
  'mic.label': 'Микрофон',
  'mic.pickHint':
    'Выберите микрофон Windows: его эффекты получат все приложения',
  'mic.list.heading': 'Микрофоны на этом компьютере',
  'mic.list.on': 'Включён',
  'mic.list.off': 'Не настроен',
  'mic.live': 'Работает',
  'mic.live.both': 'Микрофон Windows · работает в приложениях и звонках',
  'mic.live.apps': 'Микрофон Windows · работает в приложениях',
  'mic.live.calls': 'Микрофон Windows для звонков · работает только в звонках',
  'mic.live.here':
    'Работает только здесь · приложения записывают другой микрофон',
  'mic.windows.apps': 'Приложения записывают другой микрофон: {name}',
  'mic.windows.calls':
    'Звонки (WhatsApp, Discord, Teams) идут через другой микрофон: {name}',
  'mic.windows.callsBare':
    'Звонки (WhatsApp, Discord, Teams) идут через {name}, где нет FluidEQ',
  'mic.windows.body': 'В их записи нет эффектов {mic}.',
  'mic.windows.failed':
    'Windows не принял изменение. Попробуйте ещё раз или выберите микрофон в параметрах звука Windows.',
  'mic.windows.use': 'Использовать этот микрофон в Windows',
  'mic.windows.useForCalls': 'Использовать и для звонков',
  'mic.windows.working': 'Меняем…',
  'mic.windows.appsUnnamed': 'Приложения записывают другой микрофон',
  'mic.windows.callsUnnamed':
    'Звонки (WhatsApp, Discord, Teams) идут через другой микрофон',
  'mic.notSetUp': 'Для этого микрофона ещё не настроено',
  'mic.state.opening': 'Открываем микрофон…',
  'mic.state.noInput': 'Windows сейчас не показывает вход для этого микрофона',
  'mic.state.blocked': 'Windows не дала FluidEQ открыть этот микрофон',
  'mic.state.waiting': 'Микрофон открыт · ждём, пока на нём запустится движок',
  'mic.meter.gateOpen': 'Голос проходит',
  'mic.meter.gateClosed': 'Гейт закрыт',
  'mic.meter.compressor': 'Компрессор',
  'mic.meter.limiter': 'Лимитер',
  'mic.monitor.label': 'Слушать итоговый звук',
  'mic.monitor.hint':
    'Воспроизводит то, что слышат другие, на выход, который вы слушаете',
  'mic.monitor.warning':
    'Используйте наушники: через колонки голос возвращается в микрофон и возникает свист.',
  'mic.effectsOff.short':
    'Улучшения звука Windows выключены для этого микрофона',
  'mic.effectsOff.title': 'Улучшения звука выключены для {mic}',
  'mic.effectsOff.body':
    'Пока они выключены, Windows не применяет к этому микрофону никаких эффектов, и FluidEQ не может его обрабатывать. Включите «Улучшения звука» в свойствах микрофона.',
  'mic.effectsOff.button': 'Открыть параметры звука Windows',
  'mic.picture.label':
    'Ваш голос: бледным — то, что улавливает микрофон, ярким — то, что слышат другие',
  'mic.picture.raw': 'Ваш микрофон',
  'mic.picture.heard': 'Что слышат другие',
  'mic.picture.gate': 'Гейт',
  'mic.profile.label': 'Профиль микрофона',
  'mic.profile.pickHint':
    'Начните с профиля под то, как вы пользуетесь микрофоном',
  'mic.profile.group.use': 'По назначению',
  'mic.profile.group.mic': 'По микрофону',
  'mic.profile.tuned': 'изменён',
  'mic.profile.stream': 'Стриминг',
  'mic.profile.stream.hint':
    'Тёплый, близкий и ровный голос для Twitch и YouTube',
  'mic.profile.podcast': 'Подкаст',
  'mic.profile.podcast.hint': 'Естественный голос с мягким контролем',
  'mic.profile.chat': 'Игровой чат',
  'mic.profile.chat.hint':
    'Чёткий голос на первом плане в Discord и командном чате, тишина между словами',
  'mic.profile.sing': 'Пение',
  'mic.profile.sing.hint':
    'Открытый и воздушный звук без пампинга, каждый вдох сохранён',
  'mic.profile.broadcast': 'Эфир',
  'mic.profile.broadcast.hint': 'Радиоголос: мощный низ, плотный и собранный',
  'mic.profile.noisy': 'Шумная комната',
  'mic.profile.noisy.hint':
    'Вентиляторы, дети, улица: очиститель на максимум и мягкий гейт',
  'mic.profile.meet': 'Встречи',
  'mic.profile.meet.hint':
    'Teams и Zoom: чёткая речь, а свою очистку они делают сами',
  'mic.profile.laptop': 'Микрофон ноутбука',
  'mic.profile.laptop.hint':
    'Тонкий, далёкий и гулкий звук: срез низких выше, очистка сильнее',
  'mic.profile.headset': 'Микрофон гарнитуры',
  'mic.profile.headset.hint':
    'Маленький капсюль у самого рта: возвращает теплоту, убирает взрывные',
  'mic.reset': 'Сбросить до «{profile}»',
  'mic.setup.title': 'FluidEQ Engine ещё не настроен для {mic}.',
  'mic.setup.body':
    'Windows один раз попросит разрешение. Ваши выходы продолжат звучать, пока идёт настройка.',
  'mic.setup.button': 'Настроить на этом микрофоне',
  'mic.setup.working': 'Настройка…',
  'mic.setup.declined':
    'Windows не дала разрешения, поэтому ничего не изменилось.',
  'mic.setup.failed': 'Не удалось настроить на этом микрофоне.',
  'mic.notFluid.title':
    'Собственный звук микрофона воспроизводит FluidEQ Engine.',
  'mic.notFluid.body':
    'Его звук сохранён и зазвучит, как только будет выбран FluidEQ Engine.',
  'mic.empty.backTitle': 'Windows возвращает ваши микрофоны',
  'mic.empty.backBody':
    'Они появятся здесь, как только Windows снова их покажет, обычно вскоре после перезапуска звука.',
  'mic.empty.lookAgain': 'Искать снова',
  'mic.stage.level': 'Уровень голоса',
  'mic.level.title': 'Уровень голоса',
  'mic.level.description':
    'Держит ваш голос на ровном уровне, пока вы говорите: поднимает, когда вы говорите тихо или далеко от микрофона, и опускает, когда вы кричите. Комнату между словами он не поднимает никогда.',
  'mic.level.group': 'Уровень',
  'mic.level.groupHint':
    'Цель — уровень, на котором держится голос. Наибольший подъём — насколько можно поднять тихий голос.',
  'mic.level.target': 'Цель',
  'mic.level.maxLift': 'Наиб. подъём',
  'mic.level.live.title': 'Ваш голос, выровненный',
  'mic.level.live.label':
    'Ваш голос за последние десять секунд — как он приходит и после выравнивания — относительно цели',
  'mic.level.live.keyArrives': 'Как приходит',
  'mic.level.live.keyLevelled': 'Выровненный',
  'mic.level.live.keyTarget': 'Цель',
  'mic.level.live.target': 'цель {db} dB',
  'mic.level.live.lifted': 'Усиление сейчас',
  'mic.level.live.state': 'Сейчас',
  'mic.level.live.following': 'Следует за голосом',
  'mic.level.live.holding': 'Держит уровень',
  'mic.preset.lowCut.speech': 'Речь',
  'mic.preset.lowCut.deep': 'Низкий голос',
  'mic.preset.lowCut.headset': 'Гарнитура близко',
  'mic.preset.lowCut.rumble': 'Защита от гула',
  'mic.preset.lowCut.distant': 'Настольный микрофон вдали',
  'mic.preset.denoise.light': 'Слегка',
  'mic.preset.denoise.studio': 'Студия',
  'mic.preset.denoise.home': 'Домашний офис',
  'mic.preset.denoise.noisy': 'Шумная комната',
  'mic.preset.denoise.fan': 'Вентилятор и кондиционер',
  'mic.preset.gate.gentle': 'Мягко',
  'mic.preset.gate.calls': 'Звонки',
  'mic.preset.gate.podcast': 'Подкаст',
  'mic.preset.gate.stream': 'Стриминг',
  'mic.preset.gate.tight': 'Плотно',
  'mic.preset.level.gentle': 'Мягко',
  'mic.preset.level.calls': 'Звонки',
  'mic.preset.level.podcast': 'Подкаст',
  'mic.preset.level.stream': 'Стриминг',
  'mic.preset.level.soft': 'Тихий голос',
  'mic.picture.taken': 'Видимый серый = то, что убрали фильтры',
  'mic.preset.level.everyday': 'Обычный голос',
  'mic.stage.reverb': 'Реверб',
  'mic.reverb.title': 'Реверб',
  'mic.reverb.description':
    'Помещает ваш голос в пространство: пластину для пения, маленькую комнату для немного воздуха. Добавляется только хвост, поэтому голос сохраняет своё время.',
  'mic.reverb.group.type': 'Пространство',
  'mic.reverb.type.plate': 'Пластина',
  'mic.reverb.type.vocalPlate': 'Вокальная пластина',
  'mic.reverb.type.room': 'Комната',
  'mic.reverb.type.chamber': 'Камера',
  'mic.reverb.type.hall': 'Зал',
  'mic.reverb.typeHint.plate':
    'Яркий и плотный с первого мгновения, классический звук за поющим голосом.',
  'mic.reverb.typeHint.vocalPlate':
    'Темнее и короче: стоит за голосом, не заливая его.',
  'mic.reverb.typeHint.room':
    'Маленькая и близкая: немного воздуха вокруг голоса, никогда не эхо.',
  'mic.reverb.typeHint.chamber':
    'Тёплая и округлая, с более мягким началом, чем у пластины.',
  'mic.reverb.typeHint.hall':
    'Большой и медленно нарастающий, с длинным хвостом для баллад.',
  'mic.reverb.group.tail': 'Хвост',
  'mic.reverb.group.tailHint':
    'Микс — насколько громок хвост рядом с голосом. Преддилей оставляет паузу, чтобы слова оставались чёткими.',
  'mic.reverb.mix': 'Микс',
  'mic.reverb.decay': 'Затухание',
  'mic.reverb.predelay': 'Преддилей',
  'mic.reverb.group.colour': 'Окраска',
  'mic.reverb.group.colourHint':
    'Тон делает хвост темнее, срез низов убирает муть голоса, ширина раскрывает его на стереомикрофоне.',
  'mic.reverb.tone': 'Тон',
  'mic.reverb.lowCut': 'Срез низов',
  'mic.reverb.width': 'Ширина',
  'mic.reverb.group.duck': 'Пока вы говорите',
  'mic.reverb.group.duckHint':
    'Хвост отступает, пока вы говорите, и раскрывается в паузах, чтобы каждое слово было чётким.',
  'mic.reverb.duckDb': 'Отступ',
  'mic.reverb.tail.title': 'Форма хвоста',
  'mic.reverb.tail.label':
    'Ваш голос и хвост реверба после него, от его уровня вниз на 60 dB за время затухания',
  'mic.reverb.tail.keyVoice': 'Ваш голос',
  'mic.reverb.tail.keyTail': 'Хвост',
  'mic.reverb.tail.keyDucked': 'Пока вы говорите',
  'mic.reverb.tail.voice': 'голос',
  'mic.reverb.tail.mix': '{db} dB',
  'mic.reverb.tail.decay': '−60 dB через {time}',
  'mic.reverb.tail.ducked': '−{db} dB, пока вы говорите',
  'mic.preset.reverb.plate': 'Пластина',
  'mic.preset.reverb.vocalPlate': 'Вокальная пластина',
  'mic.preset.reverb.intimate': 'Уютная комната',
  'mic.preset.reverb.chamber': 'Камера',
  'mic.preset.reverb.hall': 'Концертный зал',
  'mic.preset.reverb.streamAir': 'Воздух для стрима',
  'mic.profile.group.singing': 'Пение',
  'mic.profile.group.fx': 'Голосовые эффекты',
  'mic.profile.singPlate': 'Пение · Пластина',
  'mic.profile.singPlate.hint': 'Пение с яркой пластиной позади',
  'mic.profile.singHall': 'Пение · Зал',
  'mic.profile.singHall.hint': 'Пение в большом зале с длинным хвостом',
  'mic.profile.singRoom': 'Пение · Комната',
  'mic.profile.singRoom.hint': 'Пение в уютной комнате',
  'mic.profile.streamAir': 'Стрим · Воздух',
  'mic.profile.streamAir.hint':
    'Стрим с небольшой комнатой, которая отступает, пока вы говорите',
  'mic.profile.radio': 'AM-радио',
  'mic.profile.radio.hint': 'Старый приёмник: полоса AM и сжатый уровень',
  'mic.profile.phone': 'Телефон',
  'mic.profile.phone.hint': 'Телефонная полоса, узкая с обоих концов',
  'mic.profile.whisper': 'Шёпот',
  'mic.profile.whisper.hint': 'Шёпот, выдвинутый вперёд, с воздухом сверху',
  'mic.profile.megaphone': 'Мегафон',
  'mic.profile.megaphone.hint':
    'Узкая выдвинутая середина и короткий хлопок комнаты',
  'mic.stage.own': 'Собственные эффекты микрофона',
  'mic.own.title': 'Собственные эффекты микрофона',
  'mic.own.description':
    'Обработка, которую производитель микрофона накладывает до того, как FluidEQ услышит ваш голос. Выключите её, и голос обрабатывает только FluidEQ; включите обратно, и всё будет точно как было.',
  'mic.own.group.brings': 'Что есть у вашего микрофона',
  'mic.own.group.taken': 'Выключены',
  'mic.own.group.how': 'Что меняется',
  'mic.own.how':
    'Windows каждый раз просит разрешения, и звук на мгновение пропадает, пока она перезапускается. Изменение услышат все приложения, использующие этот микрофон.',
  'mic.own.none':
    'У этого микрофона нет собственных эффектов: его обрабатывает только FluidEQ.',
  'mic.own.unknown':
    'Обновите FluidEQ Engine, чтобы увидеть собственные эффекты этого микрофона.',
  'mic.own.unnamed': 'Эффект без названия',
  'mic.own.kind.stream': 'Работает на записи каждого приложения',
  'mic.own.kind.mode': 'Работает на одном виде записи, например на звонках',
  'mic.own.kind.endpoint': 'Работает на всём, что записывает этот микрофон',
  'mic.own.windows': 'Часть Windows',
  'mic.own.makerUnknown': 'Производитель не указан',
  'mic.own.fileVersion': '{file}, версия {version}',
  'mic.own.source':
    'Названия, производители и файлы — так, как их записал Windows.',
  'mic.own.stateOn': 'Вкл.',
  'mic.own.stateOff': 'Выкл.',
  'mic.own.prompt': 'Windows запросит разрешение.',
  'mic.own.working': 'Ждём Windows…',
  'mic.own.declined':
    'Windows не дала разрешения, поэтому ничего не изменилось.',
  'mic.own.failed': 'Не удалось изменить на этом микрофоне.',
  'mic.around.group': 'В Windows, вокруг этого микрофона',
  'mic.around.warn': 'Windows: проверить — {count}',
  'mic.around.asking': 'Спрашиваем Windows…',
  'mic.around.unread': 'Не удалось спросить Windows об этом микрофоне.',
  'mic.around.source':
    'Это собственные параметры Windows. FluidEQ читает их и ни один не меняет.',
  'mic.around.again': 'Посмотреть снова',
  'mic.around.muted': 'Звук отключён в Windows',
  'mic.around.muted.body':
    'Windows ничего не записывает с этого микрофона. Включите его в параметрах звука Windows.',
  'mic.around.silent': 'Уровень 0 в Windows',
  'mic.around.silent.body':
    'Windows записывает этот микрофон с нулевым уровнем. Поднимите его в параметрах звука Windows.',
  'mic.around.handsFree': 'Режим звонка Bluetooth',
  'mic.around.handsFree.body':
    'Это микрофон Bluetooth-гарнитуры. Пока его записывает любое приложение, гарнитура переходит в режим звонка: микрофон звучит узко, а наушники падают до качества звонка, что бы ни делал FluidEQ. С отдельным микрофоном наушники сохраняют полное качество.',
  'mic.around.listen': '«Прослушивать с данного устройства» включено',
  'mic.around.listen.body':
    'Windows воспроизводит этот микрофон через ваши динамики или наушники, и вы слышите себя с задержкой.',
  'mic.around.boost': 'Усиление микрофона: +{db} дБ',
  'mic.around.boost.body':
    'Драйвер добавляет его раньше всего остального, и оно поднимает шум комнаты вместе с голосом. Убавьте его, если микрофон шипит.',
  'mic.around.automaticGain': 'Автоматическое усиление драйвера включено',
  'mic.around.automaticGain.body':
    'Драйвер сам двигает уровень, до «Уровня голоса» FluidEQ. Два выравнивателя «качают» звук: оставьте один.',
  'mic.around.apps': 'Сейчас записывают: {apps}',
  'mic.around.apps.body':
    'Каждое слышит ваш голос после FluidEQ. Собственное шумоподавление, эхоподавление или автоусиление приложения тогда работает второй раз: выключите их там.',
  'mic.around.callsMute': 'Звонки отключают все остальные звуки',
  'mic.around.callsMute.body':
    'Windows заглушает игры и музыку, пока обнаруживает звонок. Это на вкладке «Связь» в параметрах звука Windows.',
  'mic.around.callsDown': 'Звонки убавляют все остальные звуки на {percent} %',
  'mic.around.callsDown.body':
    'Windows убавляет игры и музыку, пока обнаруживает звонок. Это на вкладке «Связь» в параметрах звука Windows.',
  'mic.around.exclusive': 'Приложение может забрать этот микрофон себе',
  'mic.around.exclusive.body':
    'Пока приложение записывает его в монопольном режиме, Windows не применяет к нему ни одного эффекта, включая эффекты FluidEQ. Это в дополнительных параметрах микрофона в Windows.',
  'mic.around.inside': 'Внутри микрофона или в приложении его производителя',
  'mic.around.inside.body':
    'Шумовой гейт или эквалайзер, который микрофон применяет сам или который в него отправляет приложение производителя, недоступен ничему в Windows.',
  'mic.empty.title': 'Микрофон не найден',
  'mic.empty.body':
    'Подключите микрофон или обновите FluidEQ Engine, чтобы он мог их показать.',
  'mic.stage.lowCut': 'Срез низких',
  'mic.stage.cleaner': 'Шумоподавление',
  'mic.stage.gate': 'Гейт',
  'mic.stage.deEsser': 'Де-эссер',
  'mic.stage.eq': 'EQ',
  'mic.stage.compressor': 'Компрессор',
  'mic.stage.limiter': 'Лимитер',
  'mic.lowCut.title': 'Срез низких',
  'mic.lowCut.description':
    'Убирает гул, стук по столу и вентилятор ниже голоса — до того, как их услышит очистка.',
  'mic.lowCut.group.below': 'Ниже голоса',
  'mic.lowCut.group.belowHint':
    '«Эффект близости» убирает лишний бас, который голос набирает в нескольких сантиметрах от капсюля.',
  'mic.lowCut.cut': 'Частота среза',
  'mic.lowCut.proximity': 'Эффект близости',
  'mic.lowCut.group.pops': 'Взрывные',
  'mic.lowCut.group.popsHint':
    'Смягчает удар «П» или «Б» и не трогает ровный голос.',
  'mic.lowCut.plosive': 'Поп-фильтр',
  'mic.gate.title': 'Гейт',
  'mic.gate.description':
    'Закрывает микрофон между словами, чтобы комната, вентилятор и клавиатура не попадали в звук. При небольшой глубине работает как мягкий экспандер.',
  'mic.gate.group.level': 'Когда открывается',
  'mic.gate.group.levelHint':
    'Следите за пунктирной линией на графике: голос должен подниматься выше неё, а шум комнаты — оставаться ниже.',
  'mic.gate.threshold': 'Порог',
  'mic.gate.range': 'Глубина',
  'mic.gate.group.time': 'Скорость',
  'mic.gate.group.timeHint':
    'Удержание не даёт гейту закрыться между слогами, поэтому окончания слов никогда не обрезаются.',
  'mic.gate.attack': 'Открытие',
  'mic.gate.hold': 'Удержание',
  'mic.gate.release': 'Закрытие',
  'mic.monitor.on': 'Звучит итоговый звук',
  'mic.delay.label': 'Задержка',
  'mic.delay.measured':
    'измерена движком на этом микрофоне, от капсюля до каждого приложения',
  'mic.delay.unknown': 'движок ещё не измерил этот микрофон',
  'mic.rail.master': 'Обработка микрофона',
  'mic.rail.cleanGroup': 'Очистка',
  'mic.rail.shapeGroup': 'Обработка',
  'mic.rail.finishGroup': 'Завершение',
  'mic.rail.windowsGroup': 'Windows',
  'mic.rail.note':
    'Каждый переключатель выключает свою ступень полностью: звук не меняется, задержки нет. Число рядом со ступенью — задержка, которую она добавляет.',
  'mic.meter.noise': 'Убрано шума',
  'mic.cleaner.description':
    'Убирает клавиатуру, вентиляторы и комнату из-под голоса, пока вы говорите.',
  'mic.cleaner.strength': 'Сила',
  'mic.gate.live.title': 'Ваш голос и гейт',
  'mic.gate.live.hint':
    'Перетащите линию вверх или вниз. Серые участки — там, где гейт приглушал комнату.',
  'mic.gate.live.opens': 'открывается на {db} дБ',
  'mic.live.ago': '−{seconds} с',
  'mic.live.now': 'сейчас',
  'mic.gate.live.stateOpen': 'Открыт',
  'mic.gate.live.stateClosed': 'Закрыт',
  'mic.gate.live.waiting': 'Ждём ваш голос',
  'mic.gate.live.keyLevel': 'Что слышит гейт',
  'mic.gate.live.keyClosed': 'Приглушено',
  'mic.gate.live.keyOpens': 'Открывается',
  'mic.gate.live.keyCloses': 'Закрывается',
  'mic.gate.live.label':
    'Уровень, который гейт слышит за последние пять секунд, на фоне линий открытия и закрытия',
  'mic.gate.live.openShare': 'Открыт, последние {seconds} с',
  'mic.lowCut.live.title': 'Где ваш голос',
  'mic.lowCut.live.keyKept': 'Ваш голос, сохранённый',
  'mic.lowCut.live.keyTaken': 'Убрано',
  'mic.lowCut.live.keyCut': 'Срез',
  'mic.lowCut.live.label':
    'Ваш голос, как он приходит, и то, что убирает срез низких',
  'mic.lowCut.live.chip': '{hz} Гц · {slope} дБ/окт',
  'mic.lowCut.live.hum': 'фон {hz} Гц',
  'mic.lowCut.live.taken': 'Убрано гула сейчас',
  'mic.lowCut.live.lowest': 'Самая низкая нота вашего голоса',
  'mic.lowCut.live.hint':
    'Перетащите точку влево или вправо и держите её ниже вашей самой низкой ноты.',
  'mic.cleaner.live.title': 'Голос и комната, сейчас',
  'mic.cleaner.live.keyBefore': 'Что слышит микрофон',
  'mic.cleaner.live.keyAfter': 'После очистки',
  'mic.cleaner.live.label': 'Ваш голос и ваша комната до и после очистки',
  'mic.cleaner.live.roomBefore': 'Комната до',
  'mic.cleaner.live.roomAfter': 'Комната после',
  'mic.cleaner.live.taken': 'Убрано комнаты',
  'mic.cleaner.live.over': 'Голос над комнатой',
  'mic.cleaner.live.hint':
    'Серое — ваша комната, как её слышит микрофон; цвет — то, что оставляет очистка.',
  'mic.cleaner.strengthHint':
    'Сколько комнаты убирает очистка. Выше 80% голос начинает звучать обработанным.',
  'mic.preset.limiter.catch': 'Срезать пики',
  'mic.preset.limiter.calls': 'Звонки',
  'mic.preset.limiter.stream': 'Стриминг',
  'mic.preset.limiter.loud': 'Громко поверх игры',
  'mic.preset.dynamics.gentle': 'Мягкий голос',
  'mic.preset.dynamics.broadcast': 'Голос эфира',
  'mic.preset.dynamics.callouts': 'Команды в игре',
  'mic.preset.dynamics.singing': 'Пение',
  'mic.preset.deEsser.soft': 'Мягко',
  'mic.preset.deEsser.podcast': 'Подкаст',
  'mic.preset.deEsser.bright': 'Яркий микрофон',
  'mic.preset.eq.warm': 'Тёплый голос',
  'mic.preset.eq.clear': 'Чёткий голос',
  'mic.preset.eq.radio': 'Радио',
  'mic.preset.eq.headset': 'Коррекция гарнитуры',
  'mic.preset.eq.thin': 'Наполнить тонкий микрофон',
};
