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
  'dsp.dialogue.title': '대사',
  'dsp.dialogue.description':
    '영화의 목소리를 폭발음, 음악, 효과음보다 위에 유지합니다. 목소리 자체를 기준으로 하므로 볼륨을 계속 조절할 필요가 없습니다.',
  'dsp.dialogue.engineOld':
    '대사 필터에는 최신 FluidEQ Engine이 필요합니다. 랙의 나머지는 재생 중이며, 엔진을 업데이트하면 이 필터가 시작됩니다.',
  'dsp.dialogue.picture': '다이얼이 영화의 1분에 하는 일',
  'dsp.dialogue.voices': '목소리',
  'dsp.dialogue.ceiling': '가장 큰 소리 +{db} dB',
  'dsp.dialogue.asMixed': '믹스 그대로',
  'dsp.dialogue.asHeard': '들리는 소리',
  'dsp.dialogue.clarity': '명료도',
  'dsp.dialogue.clarityTitle': '누군가 말하는 동안',
  'dsp.dialogue.clarityHint': '나머지 소리가 물러납니다',
  'dsp.dialogue.clarityFigure': '−{db} dB',
  'dsp.dialogue.guard': '억제',
  'dsp.dialogue.guardTitle': '큰 소리',
  'dsp.dialogue.guardHint': '목소리보다 이 이상 커지지 않습니다',
  'dsp.dialogue.guardFigure': '+{db} dB',
  'dsp.dialogue.ai': 'AI 목소리',
  'dsp.dialogue.aiHint':
    '음성 모델로 목소리를 찾아내므로, 음악과 폭발음이 목소리를 함께 끌어내리지 않고 두 배까지 물러납니다. 프로세서를 더 쓰고 소리가 약 90 ms 늦어집니다.',
  'dsp.dialogue.aiMissing':
    '음성 모델이 필요합니다. 노이즈 제거의 음성 모듈이 쓰는 10 MB 다운로드입니다. 이 PC에서 실행되며 아무 데도 전송되지 않습니다.',
  'dsp.dialogue.isolate': '목소리만',
  'dsp.dialogue.isolateHint': '이 필터가 찾은 목소리만 듣습니다',
  'dsp.dialoguePreset.movie': '영화',
  'dsp.dialoguePreset.dubbed': '더빙 영화',
  'dsp.dialoguePreset.night': '야간',
  'dsp.dialoguePreset.gentle': '시리즈',
  'help.dsp.dialogue': '영화의 목소리를 폭발음과 음악보다 위에 유지합니다.',
};
