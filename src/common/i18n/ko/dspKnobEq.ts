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
  'dsp.knobEq.title': '노브 EQ',
  'dsp.knobEq.description':
    '귀로 맞추는 이퀄라이저입니다. 저음, 중음, 고음을 노브로 다루고, 질감으로 아날로그 색채를 더합니다. 지연은 생기지 않습니다.',
  'dsp.knobEq.engineOld':
    '노브 EQ에는 최신 FluidEQ Engine이 필요합니다. 랙의 나머지는 재생 중이며, 엔진을 업데이트하면 이 필터가 작동합니다.',
  'dsp.knobEq.focus': '포커스',
  'dsp.knobEq.meters': '출력 레벨, 왼쪽과 오른쪽',
  'dsp.knobEq.voices': '사운드 질감',
  'dsp.knobEq.voice.valve': '진공관',
  'dsp.knobEq.voice.tape': '테이프',
  'dsp.knobEq.voice.iron': '아이언',
  'dsp.knobEq.voice.transistor': '트랜지스터',
  'dsp.knobEq.voice.silk': '실크',
  'dsp.knobEq.voiceHint.valve':
    '따뜻하고 둥근 소리: 목소리와 저음이 두터워집니다.',
  'dsp.knobEq.voiceHint.tape':
    '피크와 거친 고음을 부드럽게 하고 믹스를 하나로 묶습니다.',
  'dsp.knobEq.voiceHint.iron': '저음에 무게와 펀치, 더 촘촘한 중음.',
  'dsp.knobEq.voiceHint.transistor':
    '또렷하고 어택이 있는 소리: 존재감과 날이 더해집니다.',
  'dsp.knobEq.voiceHint.silk': '맨 위에 고운 윤기: 거칠지 않은 공기감.',
  'dsp.knobEqPreset.warmVinyl': '따뜻한 바이닐',
  'dsp.knobEqPreset.tapeDeck': '테이프 데크',
  'dsp.knobEqPreset.bigIron': '헤비 아이언',
  'dsp.knobEqPreset.radioVoice': '라디오 보이스',
  'dsp.knobEqPreset.openAir': '오픈 에어',
  'dsp.knobEqPreset.loudness': '라우드니스',
  'dsp.knobEqPreset.punchyBass': '펀치 있는 저음',
};
