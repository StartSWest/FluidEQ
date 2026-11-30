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
  'presetCommunity.member': '一位 FluidEQ 成员',

  'presetCommunity.sort.label': '排序',
  'presetCommunity.sort.top': '最受欢迎',
  'presetCommunity.sort.new': '最新',
  'presetCommunity.sort.week': '本周',

  'presetCommunity.likes': '赞：{count}。一个赞就是一次四星或五星评分。',
  'presetCommunity.byline': '{author} 分享 · {date}',
  'presetCommunity.trying': '正在播放。选择其他预设时，你的声音就会回来。',
  'presetCommunity.cantTry':
    '你的均衡器在 Equalizer APO 自己的文件里改过，试听这个会把它丢掉。添加这个预设再听。',
  'presetCommunity.inYours': '已在“我的”中',
  'presetCommunity.copyLink': '复制链接',
  'presetCommunity.linkCopied': '链接已复制',
  'presetCommunity.report': '举报这个预设',
  'presetCommunity.reported': '已举报',
  'presetCommunity.more': '更多',
  'presetCommunity.searching': '正在社区中查找…',

  'presetCommunity.loading': '正在从 FluidEQ 获取预设…',
  'presetCommunity.offline': 'FluidEQ 无法连接到它的服务器。请检查网络后重试。',
  'presetCommunity.retry': '重试',
  'presetCommunity.empty':
    '这里还没有内容。分享一个你的预设：在“我的”中打开它的 ⋯ 菜单，选择“在社区中展示”。',
  'presetCommunity.emptyWeek':
    '本周还没有人分享。其余的在“最受欢迎”和“最新”里。',

  'presetCommunity.list': '在社区中展示',
  'presetCommunity.unlist': '从社区撤下',
  'presetCommunity.listed': '已在社区',
  'presetCommunity.listedHint':
    '成员可以在“社区”中看到它和你的名字。随时可以撤下。',
  'presetCommunity.notListed':
    '只有拿到链接的人能看到。在社区中展示，让所有成员都能找到它。',
  'presetCommunity.listing': '正在保存…',
  'presetCommunity.unlisted': '已从社区撤下',
  'presetCommunity.notYours': '它来自另一位成员的链接，分享它是对方的事。',
  'presetCommunity.hidden':
    '在 FluidEQ 处理相关举报期间已隐藏。如果保留，它会重新出现。',
} as const;
