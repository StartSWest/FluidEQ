/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { Dictionary } from '../en';

const songEq = {
  'songEq.noticeTitle': '使用這首歌曲儲存的 EQ',
  'songEq.noticeBody': '{title} — 播放 {plays} 次學習而成',
  'songEq.noticeBodyOnce': '{title} — 播放一次學習而成',
  'songEq.undo': '復原',
  'songEq.forget': '忘記這首歌',
  'songEq.badgeAria': '智慧校正正在學習這首歌',
} satisfies Partial<Dictionary>;

export default songEq;
