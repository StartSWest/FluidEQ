/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */
import type en from '../en/supportNote';

const supportNote: Record<keyof typeof en, string> = {
  'supportNote.eyebrow': 'Слово от автора',
  'supportNote.title': 'FluidEQ бесплатен. Помогите ему жить дальше.',
  'supportNote.from': 'От {author}, автора FluidEQ.',
  'supportNote.portrait': '{author} за рабочим столом',
  'supportNote.fact.years': 'лет пишу программы',
  // An abbreviation, because the count changes every day and "день",
  // "дня" and "дней" each fit only some of its values.
  'supportNote.fact.days': 'дн. работы над FluidEQ',
  'supportNote.fact.languages': 'языков',
  'supportNote.pitch':
    'FluidEQ — замечательная программа, и она полностью бесплатна. Каждая сборка подписана, готова к работе и одинакова для всех. Если она заслужила место в вашей системе, пожалуйста, поддержите работу, чтобы я мог и дальше делать удивительные вещи.',
  'supportNote.why':
    'Я сделал FluidEQ как личный проект, бесплатный для всех. Это ещё и то, на что я содержу семью и детей в наши первые годы в Соединённых Штатах — новой замечательной стране, которая нас приняла. Ваша поддержка помогает моей семье держаться.',
  'supportNote.story': 'Как я к этому пришёл',
  'supportNote.story.1.when': 'В 12 лет',
  'supportNote.story.1.what':
    'Мои первые программы рассчитывали трансформаторы для отца — на ПК с однострочным дисплеем и термопринтером.',
  'supportNote.story.2.when': 'MSX · BASIC',
  'supportNote.story.2.what':
    'Мини-игры, сделанные переопределением символов самой машины.',
  'supportNote.story.3.when': 'Школа',
  'supportNote.story.3.what':
    'Победа в школьном конкурсе с игрой и программой для рисования, которая сохраняла картинки на кассету.',
  'supportNote.story.4.when': 'Pascal · UCI',
  'supportNote.story.4.what':
    'Национальные олимпиады по программированию, затем учёба на инженера-информатика в UCI, 2003–2009.',
  'supportNote.story.5.when': '28+ лет',
  'supportNote.story.5.what':
    'Корпоративные системы на C++, Java и .NET; руководил мобильными командами на Swift и React Native.',
  'supportNote.story.6.when': '2024 · США',
  'supportNote.story.6.what':
    'Переехал в США с семьёй, чтобы двое моих сыновей росли свободными и строили своё будущее.',
  'supportNote.story.7.when': '2026 · FluidEQ',
  'supportNote.story.7.what':
    'С августа 2026 года: собственный аудиодвижок и {languages} языков. Один человек за всем этим.',
  'supportNote.ways': 'Как поддержать',
  'supportNote.github.hint': 'Ежемесячно или разово, через ваш аккаунт GitHub.',
  'supportNote.qr.github': 'QR-код страницы GitHub Sponsors',
  'supportNote.share': 'Не можете поддержать деньгами? Поделитесь',
  'supportNote.share.hint':
    'Поделиться FluidEQ — это тоже помощь: каждый, кто узнаёт о нём от вас, помогает ему расти. Когда поделитесь, кнопка «Я уже поддерживаю FluidEQ» уберёт это сообщение навсегда.',
  'supportNote.shareOpen': 'Поделиться FluidEQ',
  'supportNote.shareWindow.eyebrow': 'Расскажите другим',
  'supportNote.shareWindow.description':
    'Не можете поддержать деньгами? Публикация помогает не меньше.',
  'supportNote.shareWindow.hint':
    'Скопируйте карточку, откройте свою сеть и вставьте её в публикацию.',
  'supportNote.shareWindow.note':
    'X получает и текст, а LinkedIn и Facebook — только ссылку, поэтому вставьте карточку и текст.',
  'supportNote.card.free': 'Бесплатно',
  'supportNote.card.openSource': 'Открытый код',
  'supportNote.hire': 'Работайте со мной',
  'supportNote.hire.body':
    'Я создавал FluidEQ с заботой и любовью, внимательно к каждой мелочи: как кривая читается с одного взгляда, что делает ручка, когда её медленно крутишь, какие слова стоят на кнопке. Если вашей компании нужен человек, который строит так, от аудиодвижка до последнего пикселя, давайте поговорим.',
  'supportNote.note':
    'Это сообщение возвращается раз в неделю, пока вы на него не ответите.',
  'supportNote.already': 'Я уже поддерживаю FluidEQ',
  'supportNote.support': 'Поддержать FluidEQ',
  'supportNote.later': 'Напомнить через неделю',
  'supportNote.thanks.title': 'Спасибо!',
  'supportNote.thanks.body':
    'Страница открыта в браузере. Когда закончите, скажите мне здесь — и это сообщение больше не появится.',
  'supportNote.thanks.notYet': 'Пока нет',
  'supportNote.thanks.done': 'Готово, я поддерживаю FluidEQ',
  'supportNote.tour.name': 'Сделано одним человеком',
  'supportNote.tour.subtitle': 'Поддержать работу',
  'supportNote.tour.title': 'Сделано одним человеком',
};

export default supportNote;
