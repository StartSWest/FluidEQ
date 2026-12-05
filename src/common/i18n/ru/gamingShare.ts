/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/** Sharing Gaming profiles. See `en/gamingShare.ts`. */
export default {
  'gaming.profile.kind.community': 'Сообщество',
  'gaming.profiles.picks': 'От людей · Рекомендуемые',
  'gaming.profiles.community': 'От людей · Сообщество',

  'gaming.pick.forGame': 'Для этой игры',
  'gaming.pick.community': 'Сообщество',
  'gaming.pick.featured': 'Рекомендуемые',

  'gaming.people.by': 'от {author}',
  'gaming.people.roomOn': 'Комната: {room}',
  'gaming.people.roomCustom': 'своя комната',
  'gaming.people.roomOff': 'Без комнаты',
  'gaming.people.empty':
    'Игровыми профилями ещё никто не поделился. Поделитесь своим первым.',
  'gaming.people.emptyWeek': 'На этой неделе ничего нового не появилось.',
  'gaming.people.noMatch': 'Ни один общий профиль не подходит под поиск.',
  'gaming.people.offline':
    'Не удалось загрузить сообщество. Проверьте подключение и попробуйте снова.',

  'gaming.trying.mark': 'Проба',
  'gaming.trying.chip': 'Проба',
  'gaming.trying.text':
    '{name} от {author} звучит в {game}. Ничего не сохраняется, пока вы его не выберете.',
  'gaming.trying.stop': 'Закончить пробу',
  'gaming.trying.use': 'Использовать для {game}',

  'gaming.details.pick': 'Выбор FluidEQ',
  'gaming.details.add': 'Добавить в ваши',
  'gaming.details.inYours': 'В ваших',
  'gaming.details.tryOn': 'Попробовать в {game}',
  'gaming.details.tryingOn': 'Проба в {game}',

  'gamingShare.menu.label': 'Поделиться',
  'gamingShare.menu.show': 'Показать в сообществе',
  'gamingShare.menu.showDetail':
    'Публикует его на доске Gaming presets форума под вашим именем GitHub.',
  'gamingShare.menu.forum': 'Опубликовать на форуме…',
  'gamingShare.menu.forumDetail':
    'Открывает новую тему с профилем во вложении, чтобы сначала о нём написать.',
  'gamingShare.menu.link': 'Копировать ссылку',
  'gamingShare.menu.linkDetail':
    'Короткая ссылка на страницу этого профиля, в буфере обмена.',
  'gamingShare.link.title': 'Добавить этот игровой профиль?',
  'gamingShare.link.fetching': 'Получаем профиль из FluidEQ…',
  'gamingShare.link.gone':
    'Этим профилем больше не делятся. Попросите его код.',
  'gamingShare.menu.export': 'Экспорт в файл',
  'gamingShare.menu.exportDetail':
    'Файл .fluideq-gaming, который может импортировать любой пользователь FluidEQ.',
  'gamingShare.menu.exported': 'Сохранено',
  'gamingShare.menu.update': 'Обновить в сообществе',
  'gamingShare.menu.updateDetail':
    'Вы изменили его после публикации. Записывает, как он звучит сейчас.',
  'gamingShare.menu.takeOut': 'Убрать из сообщества',
  'gamingShare.menu.takeOutDetail':
    'Закрывает вашу публикацию. Лайки и комментарии сохранятся, если показать его снова.',

  'gamingShare.import.button': 'Импорт',
  'gamingShare.import.hint':
    'Добавить игровой профиль из сообщения на форуме, кода или файла',
  'gamingShare.import.title': 'Импорт игрового профиля',
  'gamingShare.import.dialogHint':
    'Вставьте сообщение с форума или код игрового профиля либо выберите файл .fluideq-gaming. Читается только профиль внутри.',
  'gamingShare.import.placeholder': 'Вставьте сюда…',
  'gamingShare.import.noCode':
    'В этом тексте нет игрового профиля. Вставьте сообщение целиком или код.',
  'gamingShare.import.newer':
    'Этот профиль сделан в более новой версии FluidEQ. Обновите FluidEQ, чтобы прочитать его.',
  'gamingShare.import.damaged':
    'Код профиля обрезан или повреждён. Скопируйте его заново от начала до конца.',

  'gamingShare.error.newer':
    'Этот игровой профиль сделан в более новой версии FluidEQ.',
  'gamingShare.error.damaged': 'Код этого игрового профиля повреждён.',

  'gamingShare.forum.attached': 'Вложенный игровой профиль',
  'gamingShare.forum.remove': 'Убрать профиль',
  'gamingShare.forum.reading': 'Профиль читается…',
  'gamingShare.forum.failed':
    'Не удалось прочитать профиль. Уберите его и вложите снова.',
  'gamingShare.forum.madeFor': 'Сделан для',
  'gamingShare.forum.madeForPlaceholder': 'Игры через запятую',
  'gamingShare.forum.madeForHint':
    'Видно на карточке, и так игра находит его в своём списке профилей.',
  'gamingShare.forum.includeRoom': 'Включить комнату',
  'gamingShare.forum.includeRoomHint':
    'Комната, в которой он звучит в наушниках. Для колонок не включайте.',
  'gamingShare.forum.includeCorrection': 'Включить мою коррекцию наушников',
  'gamingShare.forum.includeCorrectionHint':
    'По умолчанию выключено: она подходит вашим наушникам, а не чужим.',
  'gamingShare.forum.template': 'Сделан для: \nСлушал на: \n\nЧто делает: ',

  'gamingShare.card.kind': 'Игровой профиль',
  'gamingShare.card.madeFor': 'для {games}',
  'gamingShare.card.footsteps': 'Шаги {db}',
  'gamingShare.card.correction': 'Коррекция наушников',
  'gamingShare.card.add': 'Добавить в мои игровые профили',
  'gamingShare.card.added': 'В ваших',

  'gamingShare.text.title': '{name} · игровой профиль FluidEQ',
  'gamingShare.text.madeFor': 'Сделан для: {games}',
  'gamingShare.text.pasteHint':
    'Любой с FluidEQ может вставить это в Импорт в Gaming Lab.',

  'files.title.exportGaming': 'Экспорт игрового профиля',
  'files.type.gamingProfile': 'Игровой профиль FluidEQ',
} as const;
