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
  'features.offFree': '꺼짐: 자원을 쓰지 않습니다',
  'features.welcome.eyebrow': '{product}에 오신 것을 환영합니다',
  'features.welcome.title': '어디에 사용하시겠어요?',
  'features.welcome.body':
    '꺼 둔 것은 탭도, 메모리도, 프로세서 시간도 쓰지 않습니다. EQ와 오디오 엔진은 항상 켜져 있습니다. 언제든지 메인 메뉴에서 바꿀 수 있습니다.',
  'features.welcome.each': '하나씩 선택',
  'features.welcome.start': '시작',
  'features.preset.player': '사운드와 플레이어',
  'features.presetFor.everything': 'FluidEQ 전체: 모든 기능 켜짐',
  'features.presetFor.player': '음악 감상용: 모든 사운드, 라이브러리와 노래방',
  'features.presetFor.audio':
    '모든 프로그램의 소리 조정용: EQ, DSP, 마이크, 게이밍 랩',
  'features.presetFor.headphone': '보정된 헤드폰만: EQ 하나',
  'features.dspOff.hint': 'DSP 꺼짐: {rack}',
  'features.dspOff.notes':
    'DSP가 꺼져 있어 이 프리셋의 랙은 재생되지 않습니다. 커브는 메인 EQ에서 계속 재생됩니다.',
  'features.dspOff.turnOn': '완전한 사운드를 위해 DSP 켜기',
  'features.dspOff.editing':
    'DSP가 꺼져 있습니다: 커브만 편집합니다. 랙은 DSP를 켤 때를 위해 그대로 둡니다.',
  'features.dspOff.browse': '프리셋 둘러보기',
};
