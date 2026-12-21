/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Dialogue's page (`dsp.dialogue.*`), its profiles' names and its line in
 * Help's DSP list, in a file of their own as the knob EQ's are. The voice
 * model's download says the words the Denoise card already has
 * (`dsp.denoise.voiceDownload` and the two beside it).
 */
export default {
  'dsp.dialogue.title': 'Диалоги',
  'dsp.dialogue.description':
    'Держит голоса фильма над взрывами, музыкой и эффектами, измеряя всё по самим голосам, чтобы вам не приходилось крутить громкость.',
  'dsp.dialogue.engineOld':
    'Для фильтра «Диалоги» нужен новейший FluidEQ Engine. Остальная часть рэка играет; фильтр заработает после обновления движка.',
  'dsp.dialogue.picture': 'Что ручки делают с минутой фильма',
  'dsp.dialogue.voices': 'Голоса',
  'dsp.dialogue.ceiling': 'Самое громкое +{db} дБ',
  'dsp.dialogue.asMixed': 'Как сведено',
  'dsp.dialogue.asHeard': 'Как вы слышите',
  'dsp.dialogue.clarity': 'Разборчивость',
  'dsp.dialogue.clarityTitle': 'Пока кто-то говорит',
  'dsp.dialogue.clarityHint': 'Всё остальное отступает',
  'dsp.dialogue.clarityFigure': '−{db} дБ',
  'dsp.dialogue.guard': 'Сдерживание',
  'dsp.dialogue.guardTitle': 'Громкие моменты',
  'dsp.dialogue.guardHint': 'Не больше чем на столько над голосами',
  'dsp.dialogue.guardFigure': '+{db} дБ',
  'dsp.dialogue.ai': 'Голоса с ИИ',
  'dsp.dialogue.aiHint':
    'Находит голоса с помощью голосовой модели, поэтому музыка и взрывы отступают вдвое сильнее, не унося с собой голоса. Нагружает процессор сильнее и задерживает звук примерно на 90 мс.',
  'dsp.dialogue.aiMissing':
    'Нужна голосовая модель — загрузка на 10 МБ, которую использует модуль «Голос» шумоподавления. Она работает на этом ПК; ничего никуда не отправляется.',
  'dsp.dialogue.isolate': 'Только голоса',
  'dsp.dialogue.isolateHint':
    'Слушать только голоса так, как их находит этот фильтр',
  'dsp.dialoguePreset.movie': 'Кино',
  'dsp.dialoguePreset.dubbed': 'Дублированный фильм',
  'dsp.dialoguePreset.night': 'Ночь',
  'dsp.dialoguePreset.gentle': 'Сериалы',
  'help.dsp.dialogue': 'Держит голоса фильма над взрывами и музыкой.',
  'help.dialogue.title': 'Диалоги: слышать голоса в фильме',
  'help.dialogue.intro':
    '«Диалоги» держат голоса фильма над взрывами, музыкой и эффектами. Громкие моменты измеряются по самим голосам, поэтому вам не приходится крутить громкость.',
  'help.dialogue.steps':
    'Откройте DSP → «Диалоги», включите фильтр и выберите профиль: «Кино», «Дублированный фильм», «Ночь» или «Сериалы». Пресеты «Кино» и «Кино · Комната» включают его за вас.\nПоднимайте «Разборчивость», пока каждое слово не станет понятным: она задаёт, насколько отступает всё остальное, пока кто-то говорит.\nПоднимите «Сдерживание», если взрывы всё ещё выскакивают: оно задаёт, насколько громкий момент может быть выше голосов.\nВключите «Только голоса», чтобы услышать, что фильтр считает голосами, затем выключите.\nДля более чистого разделения скачайте модель голоса и включите «Голоса с ИИ». Это сильнее нагружает процессор и задерживает звук примерно на 90 мс.',
  'help.dialogue.tip':
    'Если фон словно дышит, уменьшите «Разборчивость». «Диалоги» сделаны для фильмов и сериалов; для музыки оставьте их выключенными.',
  'help.dialogue.keywords':
    'диалоги, голоса, речь, фильм, кино, дубляж, дублированный, взрывы, эффекты, громкость, ночь, сериалы, разборчивость, сдерживание, голоса с ии',
};
