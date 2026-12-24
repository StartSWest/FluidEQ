/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/** 共享預設的評分、評價和檢舉。見 `en/presetRating.ts`。 */
export default {
  'presetRating.reportPreset': '檢舉預設組',
  'presetRating.reportedPreset': '你已檢舉此預設組',

  'presetRating.cancel': '取消',

  'presetRating.error.suspended': '此帳戶目前不能評分或檢舉。',
  'presetRating.error.own': '這是你自己的預設組。',
  'presetRating.error.takenDown': '你對此預設組的評分已被移除。',
  'presetRating.error.rateLimited': '這一小時內次數太多，請稍後再試。',
  'presetRating.error.hasLink': '請移除連結：評價中不能包含網址。',
  'presetRating.error.tooLong': '最多 280 個字元。',
  'presetRating.error.missing': '此預設組已不再分享。',
  'presetRating.error.offline': 'FluidEQ 伺服器沒有回應。',

  'presetRating.reportTitle': '檢舉 {name}',
  'presetRating.reportReviewTitle': '檢舉這則評價',
  'presetRating.reportLead': '告訴我們哪裡有問題。作者看不到是誰檢舉的。',
  'presetRating.reason.loud': '太大聲或刺耳',
  'presetRating.reason.loudHint': '聽著難受，或嚴重削波失真',
  'presetRating.reason.offensive': '名稱或文字令人不適',
  'presetRating.reason.offensiveHint': '仇恨、騷擾或成人內容',
  'presetRating.reason.copied': '抄襲他人',
  'presetRating.reason.copiedHint': '把別人的預設組當作自己的發布',
  'presetRating.reason.spam': '垃圾訊息或廣告',
  'presetRating.reason.spamHint': '推銷東西的名稱或評價',
  'presetRating.reportNote': '三次檢舉會將其隱藏，直到審核完成。',
  'presetRating.send': '送出檢舉',
  'presetRating.sending': '正在送出…',
} as const;
