/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { Dictionary } from '../en';

const studioStarter = {
  'studioStarter.labels': '라벨',
  'studioStarter.labelsHint': '장면의 각 부분이 듣는 소리',
  'studioStarter.spectrum': '스펙트럼',
  'studioStarter.label.mids': '하늘이 따뜻한 색으로 물듦',
  'studioStarter.label.treble': '불꽃이 반짝임',
  'studioStarter.label.bass': '구체가 부풀며 빛남',
  'studioStarter.label.spectrum': '링: 아래는 저음, 위는 고음',
  'studioStarter.label.beat': '잔물결이 바닥을 가로지름',
  'studioStarter.label.drop': '링이 열리고 색이 바뀜',
  'studioStarter.label.bars': '막대는 각자의 주파수에, 저음은 왼쪽',
  'studioStarter.label.barsDrop': '막대가 환하게 빛나고, 색깔이 변해요',
  'studioStarter.title': '여기서 시작하기',
  'studioStarter.count': '{total}개 중 {done}개',
  'studioStarter.close': '가이드 닫기',
  'studioStarter.step.heard': '노래 재생',
  'studioStarter.step.heardHint':
    '어떤 플레이어에서든 됩니다. 무대가 알아서 반응합니다.',
  'studioStarter.step.dial': '다이얼 돌려 보기',
  'studioStarter.step.dialHint':
    '튜닝에 있습니다. 다이얼은 사람들이 내 장면에서 바꿀 수 있는 부분입니다.',
  'studioStarter.step.asked': 'AI에게 하나 바꿔 달라고 하기',
  'studioStarter.step.askedHint': '아이디어를 고르거나, 내 방식대로 말하세요.',
  'studioStarter.step.publish': '게시',
  'studioStarter.step.publishHint':
    '완성해서 내 그래프에서 시험해 봤다면 게시하세요. 다른 사람들이 갤러리에서 찾을 수 있습니다.',
  'studioStarter.ideas': '요청해 볼 아이디어',
  'studioStarter.idea.line': '막대를 빛나는 선으로 바꿔 줘',
  'studioStarter.idea.peaks': '막대에 머물렀다가 천천히 떨어지는 캡을 달아 줘',
  'studioStarter.idea.led': '막대를 LED 미터 세그먼트로 만들어 줘',
  'studioStarter.idea.mirror': '막대를 위아래로 비친 파형으로 바꿔 줘',
  'studioStarter.idea.sunset': '하늘을 노을빛으로 바꿔 줘',
  'studioStarter.idea.calm': '느린 노래에서는 더 차분하게 해 줘',
} satisfies Partial<Dictionary>;

export default studioStarter;
