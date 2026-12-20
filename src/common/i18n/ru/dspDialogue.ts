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
};
