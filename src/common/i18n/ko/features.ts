/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The main menu's Features column and the first launch's choice of parts
 * (`common/features.ts`): which parts of FluidEQ run, and what each one
 * stops when it is switched off.
 */
export default {
  'features.title': '기능',
  'features.preset.everything': '전부',
  'features.preset.audio': '오디오 처리만',
  'features.preset.headphone': '헤드폰 EQ만',
  'features.preset.own': '직접 선택',
  'features.fixed': 'EQ와 오디오 엔진',
  'features.always': '항상 켜짐',
  'features.stops.dsp': '꺼짐: DSP 효과가 소리를 처리하지 않습니다',
  'features.stops.mic': '꺼짐: 마이크가 효과 없이 들립니다',
  'features.stops.games': '꺼짐: 어떤 게임이 열려 있는지 확인하지 않습니다',
  'features.stops.library': '꺼짐: 음악 폴더 검색도, 플레이어도 없습니다',
  'features.stops.karaoke': '꺼짐: 곡 분리도, 무대도 없습니다',
  'features.stops.video': '꺼짐: 내장 브라우저가 시작되지 않습니다',
  'features.stops.share': '꺼짐: 네트워크 연결도, 공유 서비스도 없습니다',
  'features.stops.community':
    '꺼짐: 스토어와 갤러리 업데이트가 없습니다. 모양은 그대로입니다',
  'features.offFree': '꺼짐: 자원을 쓰지 않습니다',
  'features.welcome.eyebrow': '{product}에 오신 것을 환영합니다',
  'features.welcome.title': '어디에 사용하시겠어요?',
  'features.welcome.body':
    '꺼 둔 것은 탭도, 메모리도, 프로세서 시간도 쓰지 않습니다. EQ와 오디오 엔진은 항상 켜져 있습니다. 언제든지 메인 메뉴에서 바꿀 수 있습니다.',
  'features.welcome.says.everything': '모든 부분, 처음 그대로',
  'features.welcome.says.audio': 'EQ, DSP, 마이크, 게이밍 랩',
  'features.welcome.says.headphone': 'EQ와 헤드폰 보정',
  'features.welcome.each': '하나씩 선택',
  'features.welcome.start': '시작',
};
