/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/** 共享预设的评分、评价和举报。见 `en/presetRating.ts`。 */
export default {
  'presetRating.reportPreset': '举报预设',
  'presetRating.reportedPreset': '你已举报此预设',

  'presetRating.cancel': '取消',

  'presetRating.error.suspended': '此账号目前不能评分或举报。',
  'presetRating.error.own': '这是你自己的预设。',
  'presetRating.error.takenDown': '你对此预设的评分已被移除。',
  'presetRating.error.rateLimited': '这一小时内次数太多，请稍后再试。',
  'presetRating.error.hasLink': '请去掉链接：评价中不能包含网址。',
  'presetRating.error.tooLong': '最多 280 个字符。',
  'presetRating.error.missing': '此预设已不再分享。',
  'presetRating.error.offline': 'FluidEQ 服务器没有响应。',

  'presetRating.reportTitle': '举报 {name}',
  'presetRating.reportReviewTitle': '举报这条评价',
  'presetRating.reportLead': '告诉我们哪里有问题。作者看不到是谁举报的。',
  'presetRating.reason.loud': '太响或刺耳',
  'presetRating.reason.loudHint': '听着难受，或严重削波失真',
  'presetRating.reason.offensive': '名称或文字令人不适',
  'presetRating.reason.offensiveHint': '仇恨、骚扰或成人内容',
  'presetRating.reason.copied': '抄袭他人',
  'presetRating.reason.copiedHint': '把别人的预设当作自己的发布',
  'presetRating.reason.spam': '垃圾信息或广告',
  'presetRating.reason.spamHint': '推销东西的名称或评价',
  'presetRating.reportNote': '三次举报会将其隐藏，直到审核完成。',
  'presetRating.send': '发送举报',
  'presetRating.sending': '正在发送…',
} as const;
