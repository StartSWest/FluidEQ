/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/** The Gaming Lab. See `en/gaming.ts`. */
export default {
  'gaming.tab': 'Игровая лаборатория',
  'gaming.view.games': 'Игры',
  'gaming.view.profiles': 'Игровые профили',
  'gaming.switch': 'Переключать, когда игра на переднем плане',
  'gaming.switch.hint':
    'Если выключено, ваши игры звучат вашим музыкальным звуком и ничего не переключается само.',
  'gaming.add': 'Добавить игру',
  'gaming.list.count': 'Ваши игры · {count}',
  'gaming.list.from': 'Из профиля {profile}',
  'gaming.list.tuned': 'настроено',
  'gaming.list.playing': 'Запущена',
  'gaming.empty.title': 'Игр пока нет',
  'gaming.empty.more':
    'Добавьте игру, и у неё будет свой звук, скопированный из игрового профиля, сделанного для неё. Здесь вы настраиваете копию; профиль остаётся прежним.',
  'gaming.game.where': '{source} · на {output}',
  'gaming.profile.label': 'Игровой профиль',
  'gaming.profile.kind.title': 'Для этой игры',
  'gaming.profile.kind.kind': 'По типу',
  'gaming.profile.kind.yours': 'Ваши',
  'gaming.profile.kind.chain': 'Пресет DSP',
  'gaming.profile.gone': 'Профиль, которого больше нет',
  'gaming.profile.pickHint':
    'Выбор другого профиля даёт этой игре его свежую копию.',
  'gaming.save': 'Сохранить как профиль',
  'gaming.save.new': 'Сохранить как новый профиль…',
  'gaming.save.newHint':
    'Попадает в «Ваши», чтобы другие игры могли начинать с него. {game} затем начинает с него.',
  'gaming.save.update': 'Обновить {profile}',
  'gaming.save.updateHint':
    'Ваш профиль принимает эти изменения. Игры, начавшие с него, сохраняют свои копии.',
  'gaming.save.reset': 'Вернуть к {profile}',
  'gaming.save.resetHint':
    'Отбрасывает настройку этой игры и начинает заново с профиля.',
  'gaming.save.rename': 'Переименовать эту копию…',
  'gaming.save.renameProfile': 'Переименовать {profile}…',
  'gaming.save.renameProfileHint':
    'Все игры, которые начинаются с него, покажут новое имя.',
  'gaming.save.share': 'Поделиться {profile}',
  'gaming.save.shareHint': 'Ссылка, файл, сообщество или форум.',
  'gaming.save.shareTuned':
    'Делится {profile} в сохранённом виде. Настройка этой игры попадёт туда, когда вы обновите профиль.',
  'gaming.save.back': 'Назад',
  'gaming.save.delete': 'Удалить эту копию',
  'gaming.save.deleteHint':
    'Убирает эту игру и её настройку. Профиль остаётся как есть.',
  'gaming.edit.copy': 'Изменить копию {profile}',
  'gaming.edit.copyHint':
    'Настройте здесь и сохраните как свой профиль. «Отменить» вернёт эту игру как было.',
  'gaming.edit.own': 'Изменить {profile}',
  'gaming.edit.ownHint':
    'Меняет сам профиль, а не только копию этой игры. «Отменить» вернёт и то и другое.',
  'gaming.edit.save': 'Сохранить профиль',
  'gaming.edit.descCopy':
    'Кривая копии вашего профиля. «Сохранить профиль» сохраняет её как ваш профиль, и эта игра начинает с него.',
  'gaming.edit.descOwn':
    'Кривая вашего профиля. «Сохранить профиль» сохраняет её в профиле; игры, начатые с него, сохраняют свои копии.',
  'gaming.action.unload': 'Выгрузить',
  'gaming.action.unloadHint': 'Ваш музыкальный звук вернётся сейчас.',
  'gaming.action.try': 'Попробовать сейчас',
  'gaming.action.tryHint':
    'Включает сейчас собственный звук {game}, чтобы вы могли его послушать и настроить.',
  'gaming.status.tuned':
    'Копия профиля {profile} для этой игры. Настроено: {parts}. Сам профиль не тронут.',
  'gaming.status.tunedNamed':
    '{copy}: копия профиля {profile} для этой игры. Настроено: {parts}. Сам профиль не тронут.',
  'gaming.status.gone':
    'Профиль, с которого начиналась эта игра, удалён. Её звук остаётся у этой игры; «Сохранить как новый профиль» снова сделает из него профиль.',
  'gaming.status.sameNamed':
    '{copy}: так же, как в профиле. Всё, что вы меняете здесь, остаётся у этой игры; сам профиль не меняется никогда.',
  'gaming.status.same':
    'Так же, как в профиле. Всё, что вы меняете здесь, остаётся у этой игры; сам профиль не меняется никогда.',
  'gaming.rail.game': 'Игра',
  'gaming.rail.dsp': 'DSP',
  'gaming.rail.tuned': 'настроено',
  'gaming.stage.footsteps': 'Фильтр «Игра»',
  'gaming.stage.headset': 'Коррекция гарнитуры',
  'gaming.headset.playing':
    'Под кривой этой игры звучит эта коррекция наушников. Выключите её, выберите ниже другую или уберите её кнопкой ×.',
  'gaming.headset.none':
    'Под кривой этой игры не звучит коррекция наушников. Выберите ниже одну из «Моих кривых» или из коррекций наушников.',
  'dsp.headset.playing':
    'Под вашей кривой звучит эта коррекция наушников. Выключите её, выберите ниже другую или уберите её кнопкой ×.',
  'dsp.headset.none':
    'Под вашей кривой не звучит коррекция наушников. Выберите ниже одну из «Моих кривых» или из коррекций наушников.',
  'gaming.stage.mainEq': 'EQ',
  'gaming.stage.curve': 'Кривая',
  'gaming.curve.any': 'Любая игра',
  'gaming.curve.own': 'Ваша кривая',
  'gaming.editor.notLoaded': 'Собственный звук {game} сейчас не играет',
  'gaming.sheet.lead':
    'Сейчас играет ваш музыкальный звук. Ниже — то, что играет {game}: нажмите «Попробовать сейчас» или «Настроить» у любой части, чтобы услышать и настроить прямо здесь.',
  'gaming.sheet.tune': 'Настроить',
  'gaming.sheet.tuneHint':
    'Включает собственный звук {game} и открывает раздел «{part}».',
  'gaming.sheet.tuneRackHint':
    'Включает собственный звук {game} и открывает его ступени DSP.',
  'gaming.sheet.off': 'Выкл.',
  'gaming.sheet.asMixed': 'Как сведено',
  'gaming.sheet.filterOff': 'В звуке этой игры фильтр «Игра» выключен.',
  'gaming.sheet.footstepsOn': 'Тихий шаг поднимается, пока звучит',
  'gaming.sheet.footstepsOff': 'Шаги остаются такими, как их свела игра',
  'gaming.sheet.dialogueOn': 'Голос выходит вперёд, пока кто-то говорит',
  'gaming.sheet.dialogueOff': 'Голоса остаются там, где их поставила игра',
  'gaming.sheet.environmentDown': 'Дождь, ветер и гул тише',
  'gaming.sheet.environmentUp': 'Дождь, ветер и гул громче',
  'gaming.sheet.environmentAsMixed':
    'Дождь, ветер и гул такие, как сделала игра',
  'gaming.sheet.calm': 'Смягчение до {db}',
  'gaming.sheet.alsoOn': 'Также включено: {parts}',
  'gaming.sheet.correction': 'Вместе с ней играет коррекция наушников.',
  'gaming.sheet.rackOff': 'Все ступени рэка выключены.',
  'gaming.sheet.gameMode': 'Игровой режим включён',
  'gaming.sheet.restOff': 'Выключены: {stages}',
  'gaming.sheet.dbUnit': 'дБ',
  'gaming.saveDialog.title': 'Сохранить как игровой профиль',
  'gaming.saveDialog.hint':
    'Другие игры смогут начинать с него, в списке игровых профилей.',
  'gaming.saveDialog.placeholder': 'Название профиля',
  'gaming.renameDialog.title': 'Переименовать эту копию',
  'gaming.renameDialog.hint': 'Название получает только копия этой игры.',
  'gaming.renameDialog.placeholder': 'Название копии',
  'gaming.addDialog.title': 'Добавить игру',
  'gaming.addDialog.intro':
    'Выберите игру. Она начинает с игрового профиля и получает свою копию: вы настраиваете копию для этой игры, сам профиль не меняется никогда.',
  'gaming.addDialog.running': 'Запущены сейчас',
  'gaming.addDialog.installed': 'Найдены на этом ПК',
  'gaming.addDialog.startsFrom': 'Начинает с',
  'gaming.addDialog.browse': 'Нет в списке? Найдите программу игры…',
  'gaming.addDialog.later':
    'Другой игровой профиль для неё можно выбрать в любой момент.',
  'gaming.addDialog.add': 'Добавить {game}',
  'gaming.addDialog.cancel': 'Отмена',
  'gaming.addDialog.loading': 'Ищем ваши игры…',
  'gaming.addDialog.none':
    'Ни один из ваших лаунчеров не знает игры, которой здесь ещё нет. Найдите программу игры вручную.',
  'gaming.addDialog.close': 'Закрыть',
  'gaming.profiles.intro':
    'Игра получает свою копию профиля. Вы настраиваете копию; профиль не меняется никогда.',
  'gaming.profiles.search': 'Поиск профилей и игр',
  'gaming.profiles.searchClear': 'Очистить поиск',
  'gaming.profiles.noMatch': 'Нет игровых профилей по запросу «{query}».',
  'gaming.profiles.filterLabel': 'Показать',
  'gaming.profiles.noCurve': 'Без кривой: как игра сведена',
  'gaming.profiles.filter.all': 'Все',
  'gaming.profiles.filter.yours': 'Ваши',
  'gaming.profiles.yours': 'Ваши · сохранены из копии игры',
  'gaming.profiles.yoursEmpty':
    'Пока нет. Настройте игру и нажмите «Сохранить как профиль», чтобы сохранить её звук здесь.',
  'gaming.profiles.readyGroup': 'Готовые · {group}',
  'gaming.profiles.savedFrom': 'Сохранён из копии {game}',
  'gaming.profiles.usedBy': 'С него начинает: {games}',
  'gaming.profiles.use': 'Для игры',
  'gaming.profiles.rename': 'Переименовать',
  'gaming.profiles.delete': 'Удалить',
  'gaming.profiles.confirmDelete': 'Удалить? Игры сохранят свои копии.',
  'gaming.profiles.keep': 'Оставить',
  'gaming.profiles.renameTitle': 'Переименовать игровой профиль',
  'gaming.profiles.renameHint':
    'Игры, начавшие с него, сохраняют свои копии; меняется только название.',
  'gaming.toast.loaded': 'Игровой профиль загружен',
  'gaming.toast.restored': 'Музыкальный профиль восстановлен',
  'gaming.paused.notice': 'Пауза: играет собственный звук {game}',
  'gaming.paused.tune': 'Настроить {game}',
  'gaming.paused.title': 'Ваша музыкальная стойка ждёт',
  'gaming.paused.body':
    'Пока идёт {game}, включён собственный звук игры, а эта стойка на паузе. Она вернётся точно такой, какой была, когда игра закроется, или сейчас по кнопке «Выгрузить».',
  'gaming.paused.stages': '{preset} · что вернётся',
  'gaming.paused.none': 'Все этапы в ней выключены.',
  'gaming.profileSelect.game': '{game} · звук игры',
  'gaming.preset.tuned': '{game} (настроено)',
  'gaming.preset.openHint':
    'Загружен собственный звук {game}. Его пресет меняется в игровой лаборатории.',
  'gaming.now.hint': 'Играет собственный звук {game}. Показать игру.',
} as const;
