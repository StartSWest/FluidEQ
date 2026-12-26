/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { Dictionary } from '../en';

const songEq = {
  'songEq.noticeTitle': '이 노래에 저장된 EQ 사용하기',
  'songEq.noticeBody': '{title} — {plays}회 재생하며 학습함',
  'songEq.noticeBodyOnce': '{title} — 한 번 재생하며 학습함',
  'songEq.undo': '실행 취소',
  'songEq.forget': '이 노래 잊기',
  'songEq.badgeAria': '스마트 보정이 이 노래를 학습하고 있습니다',
} satisfies Partial<Dictionary>;

export default songEq;
