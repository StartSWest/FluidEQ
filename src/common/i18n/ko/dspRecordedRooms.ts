/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Recorded rooms in the Room's page: the menu's group, its two dialogs, and
 * why a file somebody picked is no room (`dsp.room.recorded.*`).
 */
export default {
  'dsp.room.recorded.title': '녹음된 룸',
  'dsp.room.recorded.mine': '내 룸',
  'dsp.room.recorded.library': '룸 라이브러리',
  'dsp.room.recorded.hint':
    '실제 방에 앉은 사람의 귀에 들린 스피커 소리 그대로입니다.',
  'dsp.room.recorded.stereo': '스테레오',
  'dsp.room.recorded.count': '스피커 {count}개',
  'dsp.room.recorded.own': '내 녹음',
  'dsp.room.recorded.where': '장소',
  'dsp.room.recorded.speakers': '스피커',
  'dsp.room.recorded.reverb': '잔향',
  'dsp.room.recorded.recordedWith': '녹음에 쓴 것',
  'dsp.room.recorded.credit': '제작',
  'dsp.room.recorded.adapted': '{names}. FluidEQ에 맞게 조정됨.',
  'dsp.room.recorded.licence': '라이선스',
  'dsp.room.recorded.use': '이 룸 사용',
  'dsp.room.recorded.pickFiles': '파일 선택',
  'dsp.room.recorded.pickFolder': '폴더 선택',
  'dsp.room.recorded.pickHint':
    'WAV 파일, WAV가 든 폴더, HeSuVi 또는 Impulcifer 파일, Equalizer APO 설정을 열 수 있습니다.',
  'dsp.room.recorded.empty': '아직 내 룸이 없습니다',
  'dsp.room.recorded.mirrored': '반대쪽 스피커로 만듦',
  'dsp.room.recorded.leftOut':
    '이 설정의 이퀄라이저는 룸의 일부가 아니어서 제외했습니다.',
  'dsp.room.recorded.name': '이름',
  'dsp.room.recorded.dummyHead': '더미 헤드',
  'dsp.room.recorded.ownEars': '내 귀(헤드폰 보정 포함)',
  'dsp.room.recorded.save': '저장하고 사용',
  'dsp.room.recorded.remove': '제거',
  'dsp.room.recorded.doubled':
    '이 룸은 이미 헤드폰을 보정하는데 헤드폰 보정도 켜져 있습니다.',
  'dsp.room.recorded.resting':
    '거리, 크기, 벽, 머리, 스피커 위치는 녹음에 정해져 있습니다.',
  'dsp.room.recorded.missing': '이 룸의 녹음을 찾을 수 없습니다',
  'dsp.room.recorded.engineOld':
    '녹음된 룸에는 최신 FluidEQ Engine이 필요합니다. 엔진을 업데이트하면 룸이 시작됩니다.',
  'dsp.room.recorded.refused.oneEar':
    '이 파일은 스피커마다 채널이 하나뿐입니다. 룸에는 양쪽 귀에 하나씩 두 개가 필요합니다.',
  'dsp.room.recorded.refused.channels':
    '이 파일의 채널 수는 FluidEQ가 아는 룸 형식과 맞지 않습니다.',
  'dsp.room.recorded.refused.mixed':
    '이 파일들은 한 룸의 것이 아닙니다. 샘플레이트나 채널이 다릅니다.',
  'dsp.room.recorded.refused.noFront':
    '이 녹음에는 앞쪽 스피커 한 쌍이 없습니다.',
  'dsp.room.recorded.refused.noRoom': '이 설정은 룸이 되지 않습니다.',
  'dsp.room.recorded.refused.network':
    '이 설정은 네트워크에 있는 파일을 가리키며, FluidEQ는 그런 파일을 열지 않습니다.',
  'dsp.room.recorded.refused.missingFile':
    '이 룸에 필요한 파일이 제자리에 없습니다.',
  'dsp.room.recorded.refused.noFiles': '여기에는 WAV 파일이 없습니다.',
  'dsp.room.recorded.refused.tooLarge': '룸이라고 하기에는 너무 큽니다.',
};
