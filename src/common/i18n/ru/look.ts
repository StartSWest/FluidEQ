/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
GNU General Public License for more details.

You should have received a copy of the GNU General Public License
along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/

/** The Look Designer, the support panel, the creature and its game. */
import { Dictionary } from '../en';

const look: Partial<Dictionary> = {
  'look.textureStyle': 'Текстура',
  'look.texture.none': 'Без узора',
  'look.texture.hatch': 'Штриховка',
  'look.texture.crosshatch': 'Перекрёстная штриховка',
  'look.texture.rules': 'Линии',
  'look.texture.pinstripe': 'Полоски',
  'look.texture.dots': 'Точки',
  'look.texture.grid': 'Сетка',
  'look.texture.weave': 'Плетение',
  'look.texture.scales': 'Чешуя',
  'look.texture.chevron': 'Шеврон',
  'look.texture.static': 'Зерно',
  'look.texture.bricks': 'Кирпичи',
  'look.texture.honeycomb': 'Соты',
  'look.texture.waves': 'Волны',
  'look.texture.speakers': 'Динамики',
  'look.texture.image': 'Картинка',
  'look.texture.replace': 'Заменить картинку',
  'look.texture.fit': 'Размещение',
  'look.texture.fit.cover': 'Картинка целиком',
  'look.texture.fit.tile': 'Плиткой',
  'look.texture.tileSize': 'Размер плитки',
  'look.texture.motion': 'Двигается с музыкой',
  'look.texture.motionHint':
    'Слегка дрейфует, быстрее, когда музыка нарастает, и на каждой доле. Стоит на месте, пока движение уменьшено.',
  'look.texture.tooBig':
    'Эта картинка слишком большая, чтобы её сохранить. Выберите поменьше.',
  'look.texture.unreadable': 'Не удалось прочитать этот файл как картинку.',
  'look.channels': 'Каналы',
  'look.channels.joined': 'Вместе',
  'look.channels.split': 'Левый и правый',
  'look.fineDetail': 'Мелкие детали',
  'look.fineDetailHint':
    'Каждая нота и каждый обертон отдельно, самые громкие подписаны.',
  'look.edit': 'Изменить оформление',
  'look.close': 'Закрыть редактор оформления',
  'look.closeHint': 'Закрыть без сохранения (Esc)',
  'look.pickForm': 'Выберите форму сверху или нажмите Пробел.',
  'look.colourBy': 'Раскрашивать по',
  'look.palette.cycle': 'Раскраска',
  'look.palette.needsSecond':
    'Выберите второй цвет в разделе «Оттенок» в меню, чтобы раскрашивать вид по частоте, уровню или нагреву',
  'look.palette.flat': 'Однотонно',
  'look.palette.flatHint': 'Один цвет для всей фигуры',
  'look.palette.frequency': 'Частота',
  'look.palette.frequencyHint':
    'Цвет идёт вдоль оси и показывает положение каждой полосы.',
  'look.palette.level': 'Уровень',
  'look.palette.levelHint':
    'Цвет идёт вверх по оси и показывает громкость каждой полосы.',
  'look.palette.heat': 'Нагрев',
  'look.palette.heatHint':
    'Цвет следует за громкостью, от первого цвета к последнему.',
  'look.palette.auto': 'Авто',
  'look.palette.autoHint':
    'Каждая форма в своей раскраске: дорога — по громкости, столбики — по положению.',
  'look.colours': 'Цвета',
  'look.coloursFollowWindow':
    'Следует цветам окна. Измените один, чтобы они стали цветами этого стиля.',
  'look.colourValue': 'Цвет {number}: {colour}',
  'look.removeColour': 'Удалить цвет {number}',
  'look.custom': 'Свой',
  'look.customColour': 'Другой цвет',
  'look.gradients': 'Градиенты',
  'look.windowColours': 'Цвета окна',
  'look.gradientHint':
    'Щёлкните по полосе, чтобы добавить цвет. Перетащите цвет, чтобы сдвинуть его.',
  'look.gradientFull': 'В градиенте может быть до {count} цветов.',
  'look.axis.bass': 'Басы',
  'look.axis.treble': 'Верха',
  'look.axis.quiet': 'Тихо',
  'look.axis.loud': 'Громко',
  'look.pieces': 'Части',
  'look.gap': 'Зазор',
  'look.attack': 'Атака',
  'look.release': 'Спад',
  'look.releaseHint': 'Сколько пик держится перед спадом',
  'look.drawnAs': 'Отображение',
  'look.filled': 'Заливка',
  'look.stroked': 'Контур',
  'look.fill': 'Заполнение',
  'look.weight': 'Толщина',
  'look.glow': 'Свечение',
  'look.off': 'Выкл.',
  'look.glowHint': 'Насколько фигура увеличивается и светится в такт.',
  'look.rainbowBorder': 'Цветная рамка',
  'look.rainbowBorderHint':
    'Обводит график цветом, проходящим через цвета окна.',
  'look.borderWeight': 'Толщина рамки',
  'look.litPeaks': 'Светящиеся пики',
  'look.cut': 'Тело',
  'look.cut.none': 'Целое',
  'look.cut.segments': 'Сегменты',
  'look.cut.pixels': 'Пиксели',
  'look.cut.lamps': 'Лампы',
  'look.cut.strata': 'Слои',
  'look.cutSize': 'Размер ячейки',
  'look.finish': 'Свет',
  'look.finish.flat': 'Плоский',
  'look.finish.glass': 'Стекло',
  'look.finish.satin': 'Сатин',
  'look.finish.sheen': 'Блик',
  'look.pulse': 'Пульс ритма',
  'look.pulseHint':
    'Насколько фигура вспыхивает своими цветами на каждый удар.',
  'look.particles': 'Частицы',
  'look.particles.none': 'Нет',
  'look.particles.sparks': 'Искры',
  'look.particles.motes': 'Пылинки',
  'look.particles.flakes': 'Снежинки',
  'look.particleAmount': 'Количество',
  'look.name': 'Название',
  'look.resetAll': 'Сбросить все настройки',
  'look.resetAllHint': 'Вернуть исходные настройки этой формы',
  'look.export': 'Экспортировать оформление в файл',
  'look.exportHint': 'Сохранить оформление в файл для обмена',
  'look.import': 'Импортировать оформление из файла',
  'look.delete': 'Удалить это оформление',
  'look.save': 'Сохранить',
  'look.saveHint': 'Сохранить изменения в этом оформлении',
  'look.saveCopy': 'Сохранить копию',
  'look.saveCopyHint': 'Оставить изменения как своё оформление',
  'look.copyName': 'Название копии',
  'look.restore': 'Вернуть исходное',
  'look.restoreHint': 'Вернуть этот стиль точно таким, каким он идёт в FluidEQ',
  'look.full': 'Список заполнен — удалите оформление, чтобы освободить место',
  'look.error.emptyFile': 'В этом файле не найдено оформлений.',
  'look.error.readFile': 'FluidEQ не удалось прочитать файл оформления.',
  'look.meter.bar': 'Полоса',
  'look.meter.segments': 'Сегменты',
  'look.meter.leds': 'LED',
  'look.meter.fluid': 'Жидкость',
  'look.meter.mercury': 'Ртуть',
  'look.meter.needle': 'Стрелка',
  'look.meter.pulse': 'Пульс',
  'look.meter.stack': 'Стопка',
  'look.meter.flow': 'Поток',
  'look.meter.center': 'Центр',
  'look.meter.off': 'Выкл.',
  'share.save': 'Сохранить карточку',
  'share.copyCard': 'Копировать карточку',
  'share.post.x':
    '{name}: бесплатный эквалайзер с открытым кодом для всей системы на Windows, macOS и Linux. Настройте выход один раз, и все приложения на нём последуют.',
  'share.post.linkedin':
    '{name}: бесплатный эквалайзер с открытым кодом для всей системы на Windows, macOS и Linux. Каждая настройка принадлежит выходу, на котором её сделали, поэтому нужная настройка следует за нужным устройством без переключений вручную: опубликованное измерение именно ваших наушников, подобранные кривые звучания и Auto EQ, который помнит звук каждой песни, всё поверх живой АЧХ.',
  'share.post.facebook':
    'Если ваши наушники звучат не так в половине приложений, это исправит всё сразу. {name}: бесплатный эквалайзер с открытым кодом для всей системы на Windows, macOS и Linux. Настройте каждый выход один раз, с коррекцией под точную модель наушников, кривыми звучания и Auto EQ, который помнит звук каждой песни, и настройка сама следует за этим устройством.',
  'share.post.copy':
    '{name}: бесплатный эквалайзер с открытым кодом для всей системы на Windows, macOS и Linux. Настройте каждый выход один раз, с коррекцией наушников, кривыми звучания и Auto EQ, который помнит звук каждой песни, и нужная настройка сама следует за нужным устройством.',
  'share.cardCopied': 'Скопировано — вставьте',
  'share.copyText': 'Копировать текст',
  'share.copied': 'Скопировано',
  'share.linkOnly': 'Передаётся только ссылка — текст вставьте сами',
  'support.close': 'Закрыть',
  'support.coffee': 'Купить мне кофе',
  'support.github': 'Поддержать на GitHub',
  'support.coffee.hint':
    'Разовая благодарность, аккаунт не нужен. Нажмите, чтобы открыть в браузере, или отсканируйте код телефоном.',
  'support.pet.title': 'Поддержать работу',
  'support.pet.thanks': 'Спасибо, что поддерживаете FluidEQ',
  'support.qr.coffee': 'QR-код страницы Buy me a coffee',
};

export default look;
