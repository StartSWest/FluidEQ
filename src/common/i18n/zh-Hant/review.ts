/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { Dictionary } from '../en';

const review = {
  'review.sent': '{date} 送出',
  'review.reason.flashing': '閃爍或頻閃',
  'review.reason.rights': '他人的作品',
  'review.reason.offensive': '內容令人反感',
  'review.reason.broken': '損壞或太重，無法播放',
  'review.reason.quality': '尚未達到畫廊的水準',
  'review.reason.other': '其他原因',
  'review.state.pending': '審核中',
  'review.state.pendingUpdate': '版本 {version} 審核中',
  'review.state.rejected': '未通過審核',
  'review.state.rejectedUpdate': '版本 {version} 未通過審核',
  'review.withdraw': '撤回',
  'review.withdrawConfirm': '要從審核中撤回嗎？',
  'review.remove': '移除',
  'review.removeConfirm': '要從清單中移除嗎？',
  'review.withdrawn': '已撤回 {name}。',
  'review.notice.approved': '{name} 已進入畫廊',
  'review.notice.approvedBody':
    '已通過審核。你現在可以在任何地方免費播放它，任何人也都能取得。',
  'review.notice.approvedUpdate': '{name} 的版本 {version} 已進入畫廊',
  'review.notice.approvedUpdateBody':
    '已通過審核。擁有此場景的人都會收到新版本。',
  'review.notice.rejected': '{name} 未通過審核',
  'review.notice.rejectedUpdate': '{name} 的版本 {version} 未通過審核',
  'review.notice.keepsLive': '擁有它的人會保留版本 {version}。',
  'review.notice.blockAccount': '{count} 天內你不能將場景送審。',
  'review.notice.blockScene': '{count} 天內你不能再次將它送審。',
  'review.notice.gotIt': '知道了',
  'review.notice.openStudio': '開啟工作室',
  'review.notice.openMine': '你的場景',
  'review.next': '修改後重新發布。',
  'review.mark.rejected': '未獲准進入藝廊',
  'review.mark.rejectedOn': '{date} 未獲核准',
  'review.mark.pending': '等待審核',
  'review.mark.suggestion': '已獲核准，附審核建議',
  'review.suggestion.label': '審核給出的建議',
  'review.suggestion.approvedOn': '{date} 已獲核准',
  'review.suggestion.aside':
    '你的場景已照原樣進入藝廊。這只是給下一個版本的一個想法。',
  'review.suggestion.short': '建議',
} satisfies Partial<Dictionary>;

export default review;
