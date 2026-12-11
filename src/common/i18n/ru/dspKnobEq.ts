/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The knob EQ's page (`dsp.knobEq.*`), its five sound textures and its
 * profiles' names, in a file of their own as the Dynamics stage's are. Its
 * ranges, Gain, Freq and Texture are the words the rack already has
 * (`eq.tone.*`, `dsp.eq.gain`, `dsp.exciter.bandFreq`,
 * `dsp.exciter.texture`).
 */
export default {
  'dsp.knobEq.title': 'Эквалайзер с ручками',
  'dsp.knobEq.description':
    'Эквалайзер, который настраивают на слух: низкие, средние и высокие на ручках и «Текстура» для аналоговой окраски. Задержки не добавляет.',
  'dsp.knobEq.engineOld':
    'Для эквалайзера с ручками нужен новейший FluidEQ Engine. Остальная часть рэка играет; этот фильтр заработает после обновления движка.',
  'dsp.knobEq.focus': 'Фокус',
  'dsp.knobEq.meters': 'Уровень на выходе, слева и справа',
  'dsp.knobEq.voices': 'Звуковая текстура',
  'dsp.knobEq.voice.valve': 'Лампа',
  'dsp.knobEq.voice.tape': 'Лента',
  'dsp.knobEq.voice.iron': 'Железо',
  'dsp.knobEq.voice.transistor': 'Транзистор',
  'dsp.knobEq.voice.silk': 'Шёлк',
  'dsp.knobEq.voiceHint.valve':
    'Тёплая и округлая: делает голоса и бас плотнее.',
  'dsp.knobEq.voiceHint.tape':
    'Смягчает пики и жёсткие высокие и связывает микс.',
  'dsp.knobEq.voiceHint.iron': 'Вес и удар в басу, более плотная середина.',
  'dsp.knobEq.voiceHint.transistor':
    'Чёткая, с атакой: больше присутствия и остроты.',
  'dsp.knobEq.voiceHint.silk':
    'Тонкий блеск на самом верху: воздух без жёсткости.',
  'dsp.knobEqPreset.warmVinyl': 'Тёплый винил',
  'dsp.knobEqPreset.tapeDeck': 'Ленточная дека',
  'dsp.knobEqPreset.bigIron': 'Тяжёлое железо',
  'dsp.knobEqPreset.radioVoice': 'Голос из радио',
  'dsp.knobEqPreset.openAir': 'Открытый воздух',
  'dsp.knobEqPreset.loudness': 'Тонкомпенсация',
  'dsp.knobEqPreset.punchyBass': 'Упругий бас',
};
