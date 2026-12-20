/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The Curve filter's card, on the DSP page and in the Gaming Lab alike
 * (Ivan, 2026-12-02, "One Curve filter"), and the rail's mark on a filter
 * changed since its preset was picked. In a file of its own, as the other
 * stages' are: `dsp.ts` is past the size this project allows.
 */
export default {
  'dsp.curve.title': '커브',
  'dsp.curve.startFrom': '시작점',
  'dsp.curve.startFromHint':
    '장르 프리셋, 게이밍 프로필 또는 내 곡선 중 하나의 커브를 불러옵니다',
  'dsp.curve.group.presets': '장르 프리셋',
  'dsp.curve.group.saved': '내 프리셋',
  'dsp.curve.group.gaming': '게이밍 프로필',
  'dsp.curve.group.mine': '내 곡선',
  'dsp.curve.changedFrom': '{name}에서 변경됨',
  'dsp.curve.putBack': '{name}의 커브를 원래대로 되돌리기',
  'dsp.curve.strength': '강도',
  'dsp.curve.addBand': '밴드 추가',
  'dsp.curve.removeBand': '밴드 제거',
  'dsp.curve.bands': '커브의 밴드',
  'dsp.curve.empty':
    '재생 중인 커브가 없습니다. 장르 프리셋, 게이밍 프로필 또는 내 곡선 중 하나에서 시작하세요.',
  'dsp.curve.descPlaying':
    '{name}의 톤이 내 EQ 위에서 재생됩니다. 점을 끌어 바꾸세요.',
  'dsp.curve.descChanged':
    '{name}의 톤이 바뀌었습니다. 점선은 원래의 {name}입니다.',
  'dsp.curve.descDraft':
    '사본의 커브입니다. 프리셋 저장을 누르기 전에는 아무것도 저장되지 않습니다.',
  'dsp.curve.descGame':
    '{name}, 이 게임의 사본. 여기서 바꾼 것은 {game}에 남습니다.',
  'dsp.curve.descNone': '프리셋이나 게임의 톤이 내 EQ 위에서 재생됩니다.',
  'dsp.rail.changed': '프리셋을 고른 뒤 바뀌었습니다',
};
