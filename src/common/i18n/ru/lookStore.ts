/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/** The Store's looks; see `../en/lookStore.ts`. */
const lookStore = {
  'lookStore.place.featured': 'Избранное',
  'lookStore.place.featured.blurb': 'Новое в Магазине',
  'lookStore.place.scenes': 'Сцены',
  'lookStore.place.graphs': 'Стили графика',
  'lookStore.place.graphs.blurb': 'Стили, которыми рисуется график',
  'lookStore.place.knobs': 'Регуляторы',
  'lookStore.place.knobs.blurb': 'Ручки для эквалайзера, усилителя и DSP',
  'lookStore.place.sliders': 'Ползунки',
  'lookStore.place.sliders.blurb': 'Ручки для каждого ползунка',
  'lookStore.place.waves': 'Верхние волны',
  'lookStore.place.waves.blurb': 'Что строка заголовка рисует из музыки',
  'lookStore.place.meters': 'Индикаторы уровня',
  'lookStore.place.meters.blurb':
    'Индикатор выходного уровня рядом с эквалайзером',
  'lookStore.waves.lead':
    'Волна, которую строка заголовка рисует из того, что играет, в собственных цветах',
  'lookStore.meters.lead':
    'Индикатор выходного уровня на боковой панели, в собственной форме и цветах',
  'lookStore.part.wave': 'Верхняя волна',
  'lookStore.part.meter': 'Индикатор уровня',
  'lookStore.page.what.wave':
    'Меняет волну, которую строка заголовка рисует из музыки.',
  'lookStore.page.what.meter':
    'Меняет индикатор выходного уровня на боковой панели.',
  'lookStore.place.rack': 'Скины DSP',
  'lookStore.place.rack.blurb': 'Рамка и материал каждой карточки DSP',
  'lookStore.place.theme': 'Темы окна',
  'lookStore.place.theme.blurb': 'Всё окно сразу',
  'lookStore.place.yours': 'Ваши',
  'lookStore.place.yours.blurb': 'Ваши стили и сцены, на любом компьютере',
  'lookStore.kind.rack': 'Скин DSP',
  'lookStore.kind.theme': 'Тема окна',
  'lookStore.kind.newer': 'Новый стиль',
  'lookStore.newer.chip': 'Нужен более новый FluidEQ',
  'lookStore.newer.note':
    'Этот стиль рисует более новый FluidEQ. Обновите приложение, чтобы надеть его; он остаётся вашим.',
  'lookStore.brings': 'Что входит',
  'lookStore.part.colours': 'Цвета окна',
  'lookStore.part.surfaces': 'Текстуры окна',
  'lookStore.part.frame': 'Рамка окна',
  'lookStore.part.hand': 'Собственные цифры, заголовки и значки',
  'lookStore.part.ornaments': 'Украшения окна',
  'lookStore.part.pet': 'Наряд для питомца',
  'lookStore.part.amp': 'Компактный плеер',
  'lookStore.part.rack': 'Скин DSP',
  'lookStore.part.knob': 'Регулятор',
  'lookStore.part.slider': 'Ползунок',
  'lookStore.part.pane': 'Текстура под ползунками',
  'lookStore.part.graph': 'Стиль графика',
  'lookStore.featured.title': 'Избранное',
  'lookStore.graphs.lead': 'Стили для графика, движущиеся с музыкой',
  'lookStore.knobs.lead':
    'Ручки для эквалайзера с регуляторами, усилителя и каждой карточки DSP',
  'lookStore.sliders.lead': 'Ручки для ползунков эквалайзера и всех остальных',
  'lookStore.rack.lead':
    'Рамка и материал каждой карточки с ручками на странице DSP',
  'lookStore.theme.lead': 'Цвета, скин DSP и элементы управления вместе',
  'lookStore.default.chip': 'Тема по умолчанию',
  'lookStore.default.while':
    'Тема, с которой открывается FluidEQ: пока это так, её может носить любой, у кого есть аккаунт. Купите её, чтобы оставить навсегда.',
  'lookStore.owned': 'Ваше навсегда',
  'lookStore.plus.included': 'Входит в Plus',
  'lookStore.plus.yours': 'В вашем Plus',
  'lookStore.plus.while':
    'Ваш, пока действует ваш Plus. Купите, чтобы он остался у вас навсегда.',
  'lookStore.plus.joins': 'Войдёт в Plus {date}',
  'lookStore.plus.joinsIn.one': 'Войдёт в Plus через {count} день',
  'lookStore.plus.joinsIn.few': 'Войдёт в Plus через {count} дня',
  'lookStore.plus.joinsIn.many': 'Войдёт в Plus через {count} дней',
  'lookStore.plus.joinsIn.other': 'Войдёт в Plus через {count} дня',
  'lookStore.plus.soonIn.one':
    'Получите его сейчас, и он ваш навсегда, или он войдёт в Plus через {count} день.',
  'lookStore.plus.soonIn.few':
    'Получите его сейчас, и он ваш навсегда, или он войдёт в Plus через {count} дня.',
  'lookStore.plus.soonIn.many':
    'Получите его сейчас, и он ваш навсегда, или он войдёт в Plus через {count} дней.',
  'lookStore.plus.soonIn.other':
    'Получите его сейчас, и он ваш навсегда, или он войдёт в Plus через {count} дня.',
  'lookStore.page.plusNote':
    'Он в Plus: с Plus или его бесплатной неделей вы надеваете его сразу. За кредиты он ваш навсегда.',
  'lookStore.band.eyebrow': 'Темы окна · Plus',
  'lookStore.band.title': 'Все темы — с Plus',
  'lookStore.band.body':
    'Они одевают всё окно: заголовок, панель, области, ручки, ползунки, верхнюю волну и индикатор уровня. С Plus вы носите их все.',
  'lookStore.band.credits': 'Или оставьте одну навсегда, за кредиты',
  'lookStore.plusBand.eyebrow': '{kind} · Plus',
  'lookStore.plusBand.title.knob': 'Все регуляторы — с Plus',
  'lookStore.plusBand.title.slider': 'Все ползунки — с Plus',
  'lookStore.plusBand.title.wave': 'Все верхние волны — с Plus',
  'lookStore.plusBand.title.meter': 'Все индикаторы уровня — с Plus',
  'lookStore.plusBand.title.rack': 'Все скины DSP — с Plus',
  'lookStore.plusBand.title.graph': 'Все стили графика — с Plus',
  'lookStore.plusBand.body':
    'С Plus всё ваше, а каждая новинка — с того дня, как она попадает в Plus.',
  'lookStore.plusBand.credits': 'Или купите навсегда за кредиты, на карточке.',
  'lookStore.parade.body':
    'Самая новая сцена и новинки каждого вида стиля, от тем окна до индикаторов уровня.',
  'lookStore.parade.scenes': 'Смотреть сцены',
  'lookStore.parade.themes': 'Смотреть темы окна',
  'lookStore.parade.previous': 'Назад',
  'lookStore.parade.next': 'Вперёд',
  'lookStore.band.trialNote':
    'Без карты. Она заканчивается сама, и ничего не списывается.',
  'lookStore.band.previous': 'Предыдущая тема',
  'lookStore.band.next': 'Следующая тема',
  'lookStore.arrival.title': 'Сейчас на вас: {name}',
  'lookStore.arrival.back': 'Назад в «Магазин»',
  'lookStore.soon.title': 'Скоро',
  'lookStore.soon.on': 'Выходит {date}',
  'lookStore.soon.yours': 'Ваш · придёт {date}',
  'lookStore.soon.note':
    'Выходит {date}. Получите его сейчас — он ваш и придёт в этот день.',
  'lookStore.soon.mine': 'Он ваш. Придёт {date}.',
  'lookStore.plus.soon':
    'Купите сейчас, чтобы он остался у вас навсегда, или он войдёт в Plus {date}.',
  'lookStore.shelfParade.title.theme': 'Новые темы окна',
  'lookStore.shelfParade.title.rack': 'Новые скины DSP',
  'lookStore.shelfParade.title.knob': 'Новые регуляторы',
  'lookStore.shelfParade.title.slider': 'Новые ползунки',
  'lookStore.shelfParade.title.graph': 'Новые стили графика',
  'lookStore.shelfParade.title.wave': 'Новые верхние волны',
  'lookStore.shelfParade.title.meter': 'Новые индикаторы уровня',
  'lookStore.shelfParade.title.scene': 'Новые сцены',
  'lookStore.shelfParade.body.scene':
    'Последние сцены от FluidEQ и сообщества, сначала самые новые.',
  'lookStore.new': 'Новое',
  'lookStore.notice.title': 'Новое в Магазине: {name}',
  'lookStore.notice.yours': 'Он в вашем Plus: наденьте его прямо сейчас.',
  'lookStore.notice.see': 'Посмотреть',
  'lookStore.notice.manyTitle': 'Новое в Магазине ({count})',
  'lookStore.notice.manyMore': '{names} и ещё {count}',
  'lookStore.notice.seeAll': 'Посмотреть',
  'lookStore.open': 'Открыть {name}',
  'lookStore.kind.scene': 'Сцена',
  'lookStore.featured.seeAll': 'Смотреть все',
  'lookStore.coming.title': 'Стили уже в пути',
  'lookStore.coming.body':
    'Эта полка заполнится, как только «Магазин» её откроет. Сцены уже здесь.',
  'lookStore.coming.scenes': 'Смотреть сцены',
  'lookStore.search': 'Поиск по названию',
  'lookStore.search.clear': 'Очистить поиск',
  'lookStore.failed':
    'Не удалось связаться с Магазином. Проверьте подключение и попробуйте снова.',
  'lookStore.retry': 'Повторить',
  'lookStore.worn.title': 'Оформление',
  'lookStore.worn.own': 'Свой у FluidEQ',
  'lookStore.worn.choose': 'Выбрать',
  'lookStore.worn.takeOff': 'Снять {name}',
  'lookStore.worn.themePart': 'Вернуть из темы {name}',
  'lookStore.worn.themeBrightness': 'Вернуть яркость темы {name}',
  'lookStore.worn.themeKeepsDark': 'Тема {name} оставляет окно тёмным',
  'lookStore.worn.themeKeepsLight': 'Тема {name} оставляет окно светлым',
  'lookStore.worn.themeTint': 'Вернуть оттенок темы {name}',
  'lookStore.page.back': 'Назад',
  'lookStore.page.photos':
    'Снимки собственного окна FluidEQ с этим стилем. Стиль приходит на ваш компьютер, когда становится вашим.',
  'lookStore.page.photo': 'Снимок {number} из {count}',
  'lookStore.page.what.theme': 'Одно нажатие — и всё окно уже в другом месте.',
  'lookStore.page.what.rackWhole':
    'Рисует каждый фильтр отдельным прибором: фильтры DSP, микрофона и ваших игр.',
  'lookStore.page.what.rack':
    'Оформляет каждую карточку DSP: её рамку и материал.',
  'lookStore.page.what.knob':
    'Меняет все регуляторы: эквалайзера, усилителя и каждого эффекта.',
  'lookStore.page.what.slider':
    'Меняет ручку каждого ползунка: эквалайзера и каждого эффекта.',
  'lookStore.page.what.graph':
    'Меняет то, как рисуется график эквалайзера: его полосы, цвет и свечение.',
  'lookStore.page.sides': 'В вашем окне',
  'lookStore.page.pictures': 'Изображения',
  'lookStore.page.side.dark': 'Тёмное окно',
  'lookStore.page.side.light': 'Светлое окно',
  'lookStore.page.buy': 'Купить · {credits}',
  'lookStore.page.wear': 'Надеть',
  'lookStore.card.wear': 'Надеть {name}',
  'lookStore.card.buy': 'Купить',
  'lookStore.card.buyName': 'Купить {name} · {credits}',
  'lookStore.page.worn': 'Надето сейчас',
  'lookStore.page.takeOff': 'Снять',
  'lookStore.page.downloading': 'Загружается на этот компьютер…',
  'lookStore.page.fetchFailed': 'Не удалось загрузить на этот компьютер.',
  'lookStore.page.fetchPaused':
    'Загрузки на сегодня приостановлены. Загрузится, как только они возобновятся.',
  'lookStore.page.offSale': 'Больше не продаётся. Ваш остаётся вашим.',
  'lookStore.buy.title': 'Купить {name}',
  'lookStore.buy.lead':
    'Стиль для FluidEQ, ваш навсегда на каждом компьютере, где вы входите в аккаунт.',
  'lookStore.buy.keep': 'Ваш навсегда, на любом компьютере',
  'lookStore.buy.notPlus': 'Это не Plus: вы покупаете один раз, и он ваш.',
  'lookStore.packs.title': 'Кредиты для «{name}»',
  'lookStore.packs.lead':
    '«{name}» стоит {price}, у вас {balance}. С пакетом кредитов он ваш, и останется много на другие сцены и образы.',
  'lookStore.buy.use': 'Купить · {credits}',
  'lookStore.buy.buying': 'Покупка…',
  'lookStore.buy.priceChanged':
    'Цена только что изменилась. Посмотрите ещё раз перед покупкой.',
  'lookStore.buy.gone': 'Этот стиль больше не продаётся.',
  'lookStore.yours.title': 'Ваши',
  'lookStore.yours.lead':
    'Все ваши стили и сцены, готовые на каждом компьютере, где вы входите в аккаунт',
  'lookStore.yours.none': 'Стили и сцены, которые вы получите, появятся здесь.',
  'lookStore.yours.kinds': 'Виды',
  'lookStore.yours.allKinds': 'Все виды',
  'lookStore.sort.liked': 'По лайкам',
  'lookStore.sort.new': 'Новые',
  'lookStore.liked.lead':
    'Что нравится больше всего и что только что появилось',
  'lookStore.liked.eyebrow': 'Больше всего лайков',
  'lookStore.liked.title': 'Что нравится больше всего',
  'lookStore.liked.body':
    'Самое популярное за последние 30 дней, по одному каждого вида.',
  'lookStore.arrivals.title': 'Только что появились',
  'lookStore.like.offline':
    'Ваш лайк не сохранён. Проверьте подключение и попробуйте снова.',
  'lookStore.scenes.create': 'Создать сцену',
  'lookStore.scenes.createHint': 'Создайте свою сцену в Studio',
};

export default lookStore;
