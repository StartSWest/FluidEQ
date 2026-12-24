/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { Dictionary } from '../en';

const dspDeEsser = {
  'dsp.deEsser.title': '디에서',
  'dsp.deEsser.description':
    '목소리의 날카로운 S, T, SH를 그 소리가 나는 동안에만 낮추고, 심벌즈와 나머지 고음은 그대로 둡니다.',
  'dsp.deEsser.isolate': '분리 듣기',
  'dsp.deEsser.isolateHint': '디에서가 제거하는 소리만 듣습니다.',
  'dsp.deEsser.isolateOn':
    '디에서가 제거하는 소리만 재생 중입니다. 여기에 심벌즈가 들리면 너무 많이 제거하는 것입니다.',
  'dsp.deEsser.group.find': '찾기',
  'dsp.deEsser.group.findHint':
    '감도는 노래 자체의 레벨을 기준으로 측정되므로 조용한 트랙과 시끄러운 트랙이 동일하게 취급됩니다.',
  'dsp.deEsser.group.reduce': '감소',
  'dsp.deEsser.group.timing': '타이밍',
  'dsp.deEsser.group.timingHint':
    '시작 잡기는 각 S 직전에 반응해 첫 부분을 놓치지 않게 합니다. 놓아주기는 그 뒤 고음이 얼마나 빨리 돌아오는지 정합니다.',
  'dsp.deEsser.group.where': '위치',
  'dsp.deEsser.sensitivity': '감도',
  'dsp.deEsser.lowHz': '하한',
  'dsp.deEsser.highHz': '상한',
  'dsp.deEsser.rangeDb': '최대',
  'dsp.deEsser.widthOct': '폭',
  'dsp.deEsser.attackMs': '시작 잡기',
  'dsp.deEsser.releaseMs': '놓아주기',
  'dsp.deEsser.keepCymbals': '심벌 보존',
  'dsp.deEsser.mode.label': '감소 방법',
  'dsp.deEsser.mode.spectral': '스펙트럼',
  'dsp.deEsser.mode.treble': '고음',
  'dsp.deEsser.mode.whole': '전체 음성',
  'dsp.deEsser.mode.spectralHint':
    'S를 구성하는 주파수만 낮추고 S가 움직일 때 따라갑니다.',
  'dsp.deEsser.mode.trebleHint':
    '대부분의 디에서처럼 S 위의 소리를 모두 낮춥니다. 효과가 더 확실하고, 소리가 조금 더 어두워집니다.',
  'dsp.deEsser.mode.wholeHint':
    'S가 나올 때마다 그 아래 소리까지 전체를 낮추므로 음량이 출렁일 수 있습니다. 목소리만 따로 녹음한 경우에만 쓰세요.',
  'dsp.deEsser.where.label': '스테레오 이미지의 어느 부분',
  'dsp.deEsser.where.centre': '센터',
  'dsp.deEsser.where.all': '전체',
  'dsp.deEsser.where.centreHint':
    '목소리는 가운데에 있고 하이햇은 대개 옆에 있으므로, 가운데만 듣고 줄입니다.',
  'dsp.deEsser.where.allHint':
    '스테레오 전체를 듣습니다. 모노 음반, 말소리, 라이브 녹음에 알맞습니다.',
  'dsp.deEsser.graph.s': 'S 주파수',
  'dsp.deEsser.graph.cut': '컷',
  'dsp.deEsser.graph.isolate': '제거된 소리만',
  'dsp.deEsser.graph.spared': '심벌즈 통과',
  'dsp.deEsser.graph.now': '지금',
  'dsp.deEsser.graph.voice': '음성',
  'dsp.deEsser.graph.notVoice': '목소리 아님',
  'dsp.deEsser.graph.threshold': '작동 시작점',
  'dsp.deEsser.engineOld':
    '설치된 FluidEQ 엔진이 디에서보다 오래되어 이 단계는 아직 들리지 않습니다. 랙의 나머지는 전과 같이 재생됩니다.',
  'dsp.deEsser.upTo': '최대 {db}',
  'dsp.deEsser.lens.trebleNow': '현재 고음',
  'dsp.deEsser.lens.underVoice': '음성보다 {db} 아래',
  'dsp.deEsser.lens.ahead': '{ms} 먼저 감지',
  'dsp.deEsser.lens.cymbalNeeds': '심벌즈는 {db} 더 필요',
  'dsp.deEsser.lens.cymbal': '심벌즈',
  'dsp.deEsser.lens.s': 'S',
  'dsp.deEsser.lens.left': 'L',
  'dsp.deEsser.lens.right': 'R',
  'dsp.deEsserPresetGroup.music': '음악',
  'dsp.deEsserPresetGroup.speech': '음성',
  'dsp.deEsserPreset.gentle': '부드럽게',
  'dsp.deEsserPreset.vocalMusic': '보컬 음악',
  'dsp.deEsserPreset.brightHeadphones': '밝은 헤드폰',
  'dsp.deEsserPreset.harshStreams': '거친 스트리밍',
  'dsp.deEsserPreset.live': '라이브 녹음',
  'dsp.deEsserPreset.podcast': '팟캐스트와 음성',
} satisfies Partial<Dictionary>;

export default dspDeEsser;
