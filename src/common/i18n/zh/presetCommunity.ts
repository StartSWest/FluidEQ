/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/** 预设标签页里的精选和社区。见 `en/presetCommunity.ts`。 */
export default {
  'presetCommunity.fromPeople': '来自用户',
  'presetCommunity.featured': '精选',
  'presetCommunity.community': '社区',
  'presetCommunity.pick': 'FluidEQ 精选',

  'presetCommunity.sort.label': '排序',
  'presetCommunity.sort.top': '最受欢迎',
  'presetCommunity.sort.new': '最新',
  'presetCommunity.sort.week': '本周',

  'presetCommunity.likes': '点赞：{count}。点赞就是在它的论坛帖子上点 👍。',
  'presetCommunity.byline': '{author} 发布 · {date}',
  'presetCommunity.trying': '正在播放。选择其他预设时，你的声音就会回来。',
  'presetCommunity.cantTry':
    '你的均衡器在 Equalizer APO 自己的文件里改过，试听这个会把它丢掉。添加这个预设再听。',
  'presetCommunity.inYours': '已在“我的”中',
  'presetCommunity.report': '在 GitHub 上举报',
  'presetCommunity.more': '更多',

  'presetCommunity.loading': '正在从论坛获取预设…',
  'presetCommunity.offline': 'FluidEQ 无法连接到论坛。请检查网络后重试。',
  'presetCommunity.retry': '重试',
  'presetCommunity.empty':
    '这里还没有内容。分享一个你的预设：在“我的”中打开它的 ⋯ 菜单，选择“在社区中展示”。',
  'presetCommunity.emptyWeek':
    '本周还没有人分享。其余的在“最受欢迎”和“最新”里。',

  'presetCommunity.onForum': '论坛上',
  'presetCommunity.yourPost': '你在论坛上的帖子',
  'presetCommunity.comments': '{count} 条评论',
  'presetCommunity.comments.one': '1 条评论',
  'presetCommunity.noComments': '还没有评论。',
  'presetCommunity.countsLater': '论坛列表更新后，点赞和评论会显示在这里。',
  'presetCommunity.gone': '这个帖子已不在论坛上。',
  'presetCommunity.like': '点赞',
  'presetCommunity.liked': '已点赞',
  'presetCommunity.likeElsewhere':
    '在论坛中打开帖子，在那里登录 GitHub 即可点赞。',
  'presetCommunity.review': '在论坛评价',
  'presetCommunity.openPost': '打开帖子',

  'presetCommunity.list': '在社区中展示',
  'presetCommunity.unlist': '从社区撤下',
  'presetCommunity.update': '在社区中更新',
  'presetCommunity.listed': '已在社区',
  'presetCommunity.listedHint':
    '这是你以 GitHub 名字发在论坛 Presets 版块的帖子。随时可以撤下。',
  'presetCommunity.notListed':
    '在社区中展示，就会以你的 GitHub 名字发到论坛的 Presets 版块，任何人都能试听。',
  'presetCommunity.changed': '发布后你修改过它。更新帖子，分享它现在的声音。',
  'presetCommunity.listing': '请稍候…',
  'presetCommunity.unlisted': '已从社区撤下',
  'presetCommunity.updated': '已在社区中更新',
  'presetCommunity.compose':
    '论坛已打开你的帖子：在那里登录 GitHub 并点击“发布话题”。',
  'presetCommunity.notYours': '它来自其他成员的帖子，分享权属于对方。',
  'presetCommunity.signedOut': '请先在论坛中登录 GitHub。',
  'presetCommunity.rateLimited': 'GitHub 要求稍等片刻。请稍后再试。',
  'presetCommunity.nameTaken':
    '社区中另一个预设已使用此名称。请重命名你的预设，然后再次展示。',
  'presetCommunity.unconfigured': '此版本的 FluidEQ 无法在论坛发帖。',
  'presetCommunity.failed': '论坛没有响应。请重试。',
} as const;
