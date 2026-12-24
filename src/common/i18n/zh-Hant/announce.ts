/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { Dictionary } from '../en';

const announce = {
  'announce.news.title': '應用程式消息',
  'announce.news.description': 'FluidEQ 的公告，隨時可以在這裡檢視。',
  'announce.news.read': '閱讀消息',
  'announce.news.offline': '目前離線。正在顯示仍然有效的已儲存消息。',
  'announce.news.empty': '目前沒有有效公告。',

  'announce.eyebrow': '場景新內容 · {count} 個場景',
  'announce.try': '立即嘗試',
  'announce.later': '稍後',
} satisfies Partial<Dictionary>;

export default announce;
