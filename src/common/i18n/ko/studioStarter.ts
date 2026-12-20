/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { Dictionary } from '../en';

const studioStarter = {
  'studioStarter.labels': '라벨',
  'studioStarter.labelsHint': '장면의 각 부분이 듣는 내용',
  'studioStarter.spectrum': '스펙트럼',
  'studioStarter.label.mids': '하늘이 따뜻해진다',
  'studioStarter.label.treble': '불꽃이 반짝반짝',
  'studioStarter.label.bass': '구체가 부풀어오르며 빛난다',
  'studioStarter.label.spectrum': '링: 하단은 저음, 상단은 고음',
  'studioStarter.label.beat': '잔물결이 바닥을 가로지른다',
  'studioStarter.label.drop': '반지가 열리고, 색깔이 변해요',
  'studioStarter.label.bars': '막대는 각자의 주파수에, 저음은 왼쪽',
  'studioStarter.label.barsDrop': '막대가 환하게 빛나고, 색깔이 변해요',
  'studioStarter.title': '여기서 시작하세요',
  'studioStarter.count': '{total}의 {done}',
  'studioStarter.close': '가이드 닫기',
  'studioStarter.step.heard': '노래 재생',
  'studioStarter.step.heardHint': '어떤 플레이어에서나. 무대는 스스로 답한다.',
  'studioStarter.step.dial': '다이얼 이동',
  'studioStarter.step.dialHint':
    '튜닝 중입니다. 다이얼은 사람들이 현장에서 변경할 수 있는 것입니다.',
  'studioStarter.step.asked': 'AI에게 한 가지 변화를 요청하세요',
  'studioStarter.step.askedHint':
    '아이디어를 선택하거나 자신만의 방식으로 말해보세요.',
  'studioStarter.step.publish': '게시',
  'studioStarter.step.publishHint':
    '작업이 완료되고 그래프에서 테스트되면 다른 사람들이 갤러리에서 이를 찾습니다.',
  'studioStarter.ideas': '물어볼 아이디어',
  'studioStarter.idea.line': '막대를 빛나는 선으로 바꿔 줘',
  'studioStarter.idea.peaks': '막대에 머물렀다가 천천히 떨어지는 캡을 달아 줘',
  'studioStarter.idea.led': '막대를 LED 미터 세그먼트로 만들어 줘',
  'studioStarter.idea.mirror': '막대를 위아래로 비친 파형으로 바꿔 줘',
  'studioStarter.idea.sunset': '하늘에 일몰 색상을 부여하세요',
  'studioStarter.idea.calm': '느린 노래를 차분하게 만들어 보세요.',
} satisfies Partial<Dictionary>;

export default studioStarter;
