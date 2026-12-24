/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { Dictionary } from '../en';

const genre = {
  'genre.notes.eyebrow': '장르 노트',
  'genre.notes.fixedMaximizer':
    '원래 소스 레벨에 고정 게인을 적용하고 피크를 −1 dBTP로 제한합니다.',
  'genre.notes.about': '{name} 소개',
  'genre.notes.aboutShort': '소개',
  'genre.notes.full': '전체 노트',
  'genre.notes.close': '닫기',
  'genre.notes.sound': '사운드',
  'genre.notes.curve': '이 곡선을 쓰는 이유',
  'genre.notes.rack': '랙이 하는 일',
  'genre.notes.on': '켜짐',
  'genre.notes.leftOff': '꺼 둠',
  'genre.notes.measured': '{count}곡에서 측정',
  'genre.notes.louder': 'DSP를 껐을 때보다 큼',
  'genre.notes.quieter': 'DSP를 껐을 때보다 작음',
  'genre.notes.peak': '최고 피크, 클리핑 없음',
  'genre.notes.none': '없음',
  'genre.notes.distortion': '추가되는 왜곡',
  'genre.notes.byDesign': '의도된 결과',
  'genre.notes.harmonics': '{stage}의 고조파',
  'genre.notes.listen': '이런 점을 들어 보세요',
  'genre.notes.research': '출처: {sources}',
  'genre.notes.curveLabel': '{name}의 곡선',
  'genre.notes.pinOpen': '{name}의 전체 노트를 보려면 클릭하세요',
  'genre.notes.hint': '장르를 가리키면 왜 그런 소리가 나는지 보여 줍니다.',
} satisfies Partial<Dictionary>;

export default genre;
