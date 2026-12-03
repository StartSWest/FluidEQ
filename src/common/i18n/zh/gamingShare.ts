/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/** Sharing Gaming profiles. See `en/gamingShare.ts`. */
export default {
  'gaming.profile.kind.community': '社区',
  'gaming.profiles.picks': '来自大家 · 精选',
  'gaming.profiles.community': '来自大家 · 社区',

  'gaming.pick.forGame': '专为此游戏',
  'gaming.pick.community': '社区',
  'gaming.pick.featured': '精选',

  'gaming.people.by': '作者 {author}',
  'gaming.people.roomOn': '房间：{room}',
  'gaming.people.roomCustom': '自定义房间',
  'gaming.people.roomOff': '无房间',
  'gaming.people.empty': '还没有人分享游戏配置。分享一个你自己的，成为第一人。',
  'gaming.people.emptyWeek': '本周没有新的分享。',
  'gaming.people.noMatch': '没有与搜索匹配的分享配置。',
  'gaming.people.offline': '无法加载社区。请检查网络后重试。',

  'gaming.trying.mark': '试听中',
  'gaming.trying.chip': '试听中',
  'gaming.trying.text':
    '{author} 的 {name} 正在 {game} 上播放。在你使用之前不会保存任何内容。',
  'gaming.trying.stop': '停止试听',
  'gaming.trying.use': '用于 {game}',

  'gaming.details.label': '关于 {name}',
  'gaming.details.close': '关闭',
  'gaming.details.pick': 'FluidEQ 精选',
  'gaming.details.ready': 'FluidEQ · 现成',
  'gaming.details.madeFor': '适用游戏',
  'gaming.details.switches': '它会开启什么',
  'gaming.details.add': '添加到你的',
  'gaming.details.inYours': '已在你的',
  'gaming.details.tryOn': '在 {game} 上试听',
  'gaming.details.tryingOn': '正在 {game} 上试听',

  'gamingShare.menu.label': '分享',
  'gamingShare.menu.show': '在社区中展示',
  'gamingShare.menu.showDetail':
    '以你的 GitHub 名称发布到论坛的 Gaming presets 版块。',
  'gamingShare.menu.forum': '发布到论坛…',
  'gamingShare.menu.forumDetail':
    '打开一个附带此配置的新主题，可先写几句介绍。',
  'gamingShare.menu.link': '复制链接',
  'gamingShare.menu.linkSoon': '游戏配置的短链接即将推出。',
  'gamingShare.menu.export': '导出为文件',
  'gamingShare.menu.exportDetail':
    '一个 .fluideq-gaming 文件，任何有 FluidEQ 的人都能导入。',
  'gamingShare.menu.exported': '已保存',
  'gamingShare.menu.update': '在社区中更新',
  'gamingShare.menu.updateDetail': '发布后你修改过它。按现在的声音更新帖子。',
  'gamingShare.menu.takeOut': '从社区撤下',
  'gamingShare.menu.takeOutDetail':
    '关闭你的帖子。再次展示时，点赞和评论都会保留。',

  'gamingShare.import.button': '导入',
  'gamingShare.import.hint': '从论坛帖子、代码或文件添加游戏配置',
  'gamingShare.import.title': '导入游戏配置',
  'gamingShare.import.dialogHint':
    '粘贴论坛帖子或游戏配置代码，或选择一个 .fluideq-gaming 文件。只读取其中的配置。',
  'gamingShare.import.placeholder': '粘贴到这里…',
  'gamingShare.import.noCode': '这段文字中没有游戏配置。请粘贴整个帖子或代码。',
  'gamingShare.import.newer':
    '此配置由更新版本的 FluidEQ 制作。请更新 FluidEQ 后再读取。',
  'gamingShare.import.damaged': '配置代码不完整或已损坏。请从头到尾重新复制。',

  'gamingShare.error.newer': '此游戏配置由更新版本的 FluidEQ 制作。',
  'gamingShare.error.damaged': '此游戏配置的代码已损坏。',

  'gamingShare.forum.attached': '已附加的游戏配置',
  'gamingShare.forum.remove': '移除配置',
  'gamingShare.forum.reading': '正在读取配置…',
  'gamingShare.forum.failed': '无法读取配置。请移除后重新附加。',
  'gamingShare.forum.madeFor': '适用游戏',
  'gamingShare.forum.madeForPlaceholder': '游戏名称，用逗号分隔',
  'gamingShare.forum.madeForHint':
    '显示在卡片上，游戏也靠它在配置列表中找到它。',
  'gamingShare.forum.includeRoom': '包含房间',
  'gamingShare.forum.includeRoomHint':
    '用耳机播放时所在的房间。用音箱的话请不要包含。',
  'gamingShare.forum.includeCorrection': '包含我的耳机校正',
  'gamingShare.forum.includeCorrectionHint':
    '默认关闭：它适合你的耳机，不适合别人的。',
  'gamingShare.forum.template': '适用游戏：\n试听设备：\n\n它的作用：',

  'gamingShare.card.kind': '游戏配置',
  'gamingShare.card.madeFor': '适用于 {games}',
  'gamingShare.card.footsteps': '脚步声 {db}',
  'gamingShare.card.correction': '耳机校正',
  'gamingShare.card.add': '添加到我的游戏配置',
  'gamingShare.card.added': '已在你的',

  'gamingShare.text.title': '{name} · FluidEQ 游戏配置',
  'gamingShare.text.madeFor': '适用游戏：{games}',
  'gamingShare.text.pasteHint':
    '任何有 FluidEQ 的人都能把它粘贴到 Gaming Lab 的导入中。',

  'files.title.exportGaming': '导出游戏配置',
  'files.type.gamingProfile': 'FluidEQ 游戏配置',
} as const;
