/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { Dictionary } from '../en';

const engineHealth = {
  'engineHealth.offTitle':
    'FluidEQ 엔진이 {device}에서 실행되고 있지 않습니다.',
  'engineHealth.offBody':
    '이 출력의 소리가 EQ 없이 재생되고 있습니다. 대개 Windows 오디오를 다시 시작하면 엔진이 돌아오며, 그동안 FluidEQ의 나머지 기능은 계속 작동합니다.',
  'engineHealth.neverRanTitle':
    'Windows가 FluidEQ 엔진을 시작한 적이 없습니다.',
  'engineHealth.neverRanBody':
    '엔진이 {device}에 설치되어 있지만 Windows가 한 번도 불러오지 않았습니다. 그래서 오디오를 다시 시작해도 돌아오지 않습니다. FluidEQ가 고칠 수 있는 것은 이미 모두 고쳤습니다. 계속 이 상태라면 보안 소프트웨어나 사운드 카드 드라이버가 엔진을 막고 있는 것입니다. 그동안에는 Equalizer APO가 소리를 처리합니다.',
  'engineHealth.bypassedTitle':
    '{device}의 소리가 FluidEQ를 거치지 않고 있습니다',
  'engineHealth.bypassedBody':
    '이 출력에 엔진이 설치되어 켜져 있지만 Windows가 엔진을 거치지 않고 음악을 재생하고 있어, 엔진에 소리가 전혀 들어오지 않습니다. 출력에는 효과를 넣을 수 있는 자리가 여러 곳 있고 Windows는 스트림 종류마다 다른 자리를 고르는데, 지금 FluidEQ는 이 음악이 지나가지 않는 자리에 있습니다. 다른 자리로 옮기려면 Windows 권한을 한 번 허용해야 하며, 소리가 1초 정도 끊깁니다.',
  'engineHealth.tryAnotherSlot': '다른 위치 시도',
  'engineHealth.partlyOff': '부분적으로 꺼짐',
  'engineHealth.problemsTitle': '일부 소리가 {device}에 도달하지 않습니다',
  'engineHealth.problem.convolution':
    '컨볼루션이 꺼졌습니다. 엔진이 임펄스 응답을 불러올 수 없었습니다. 다른 파일을 사용해 보세요.',
  'engineHealth.problem.eq-phase':
    '선형 위상 EQ를 시작할 수 없었습니다. 원래 필터가 계속 작동합니다.',
  'engineHealth.problem.graphic-eq':
    '그래픽 EQ가 꺼졌습니다. 엔진이 곡선을 만들 수 없었습니다.',
  'engineHealth.problem.dsp-rack':
    'DSP 효과가 꺼졌습니다. 엔진이 효과를 시작할 수 없었습니다.',
  'engineHealth.problem.reload-failed':
    '마지막 변경 사항을 불러오지 못해, 그 이전 설정이 계속 재생되고 있습니다.',
  'engineHealth.problem.unwatched':
    '엔진이 이 출력에서 바꾼 내용을 인식하지 못합니다.',
  'engineHealth.problem.other':
    '엔진에 실행을 요청한 다른 항목이 작동하지 않습니다.',
  'engineHealth.engineIsOld':
    '이 PC에 설치된 FluidEQ 엔진이 이 버전의 FluidEQ에 포함된 엔진과 다릅니다.',
  'engineHealth.rackNeedsEngine':
    'DSP 효과는 엔진 안에서 실행되므로, Windows 오디오를 다시 시작해도 같은 엔진이 다시 시작될 뿐입니다. FluidEQ에 포함된 엔진을 설치하면 해결됩니다. Windows 권한을 한 번 허용해야 하며, 소리가 1초 정도 끊깁니다.',
  'engineHealth.useApo': 'Equalizer APO를 사용하세요…',
} satisfies Partial<Dictionary>;

export default engineHealth;
