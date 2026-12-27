/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */
import type en from '../en/outOfSight';

const outOfSight: Record<keyof typeof en, string> = {
  'outOfSight.menu': '보이지 않을 때',
  'outOfSight.title': '{product}이(가) 보이지 않을 때',
  'outOfSight.system.name': '시스템 소리와 라이브러리',
  'outOfSight.system.why':
    'EQ 전체, 모든 곡선과 DSP 랙이 창을 열어 둔 때와 똑같습니다.',
  'outOfSight.always': '항상 재생',
  'outOfSight.video.why': '동영상에는 창이 필요합니다.',
  'outOfSight.karaoke.why': '가사와 음정에는 창이 필요합니다.',
  'outOfSight.ask': '물어보기',
  'outOfSight.keep': '계속 재생',
  'outOfSight.free': '멈추고 메모리 비우기',
  'outOfSight.foot':
    '최소화했거나 트레이에 있을 때 {product}은(는) 창의 메모리를 돌려주고, 열면 다시 가져옵니다.',
  'outOfSight.card.what': '{name} · {product}이(가) 보이지 않습니다',
  'outOfSight.card.video.title': '동영상이 계속 재생됩니다',
  'outOfSight.card.video.detail':
    '동영상에는 {product}의 창이 필요하므로 창이 메모리에 남습니다: {mb} MB. 메모리를 비우려면 동영상을 멈추세요. 멈춘 자리에 그대로 있습니다.',
  'outOfSight.card.karaoke.title': '노래가 계속 재생됩니다',
  'outOfSight.card.karaoke.detail':
    '가사와 내 음정에는 {product}의 창이 필요하므로 창이 메모리에 남습니다: {mb} MB. 메모리를 비우려면 노래를 멈추세요. 멈춘 자리에 그대로 있습니다.',
  'outOfSight.card.free': '멈추고 {mb} MB 비우기',
  'outOfSight.card.always': '다시 묻지 않기',
  'outOfSight.card.foot':
    '메뉴의 “보이지 않을 때”에서 언제든 바꿀 수 있습니다.',
};

export default outOfSight;
