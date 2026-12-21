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
  'help.dialogue.title': '대사: 영화 속 목소리 듣기',
  'help.dialogue.intro':
    '대사는 영화의 목소리를 폭발음, 음악, 효과음보다 위에 유지합니다. 큰 장면을 목소리 자체를 기준으로 재기 때문에 볼륨을 계속 조절할 필요가 없습니다.',
  'help.dialogue.steps':
    'DSP → 대사를 열어 켜고 프로필을 고르세요: 영화, 더빙 영화, 야간, 시리즈. 영화와 영화 · 룸 프리셋은 이 필터를 알아서 켭니다.\n모든 말이 편하게 들릴 때까지 명료도를 올리세요. 누군가 말하는 동안 나머지 소리가 얼마나 물러날지 정합니다.\n폭발음이 여전히 튀면 억제를 올리세요. 큰 장면이 목소리보다 얼마나 커도 되는지 정합니다.\n목소리만을 켜서 필터가 목소리로 여기는 소리를 들어 보고 다시 끄세요.\n더 깔끔하게 나누려면 음성 모델을 내려받아 AI 목소리를 켜세요. 프로세서를 더 쓰고 소리가 약 90ms 늦어집니다.',
  'help.dialogue.tip':
    '배경이 숨 쉬듯 출렁이면 명료도를 낮추세요. 대사는 영화와 시리즈를 위한 필터입니다. 음악에는 꺼 두세요.',
  'help.dialogue.keywords':
    '대사, 목소리, 말소리, 영화, 더빙, 폭발음, 효과음, 볼륨, 야간, 시리즈, 명료도, 억제, ai 목소리, dialogue',
};
