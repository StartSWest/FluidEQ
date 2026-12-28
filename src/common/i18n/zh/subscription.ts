/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { Dictionary } from '../en';

const subscription: Partial<Dictionary> = {
  'subscription.name': 'Plus',
  'subscription.get': '开通 Plus',
  'subscription.getAgain': '重新开通 Plus',
  'subscription.manage': '管理 Plus',
  'subscription.included': 'Plus 包含',
  'subscription.veil.withPlus': '用你的 Plus 播放',

  'subscription.plan.monthly': '按月',
  'subscription.plan.yearly': '按年',
  'subscription.plan.perMonth': '每月 {price}',
  'subscription.plan.perYear': '每年 {price}',
  'subscription.plan.both': '每月 {monthly} 或每年 {yearly}',
  'subscription.plan.cancelAnytime': '随时可取消。',
  'subscription.plan.monthlyEquivalent': '相当于每月 {price}。',
  'subscription.plan.save': '省 {percent}%',

  'subscription.status.grace':
    'FluidEQ 无法在服务器上确认你的 Plus。它会继续使用到 {date}。',
  'subscription.status.waiting':
    '正在等待 Stripe 确认付款。Plus 会在这里自动开启。',

  'subscription.ways.title': 'Plus 还是点数？',
  'subscription.ways.credits.each': '一次一个场景，每个 {credits}',
  'subscription.ways.credits.keep': '永久归你，即使没有 Plus',
  'subscription.ways.plus.every': '所有场景和 Plus 中的外观',
  'subscription.ways.plus.while': '会员期间',

  'subscription.scene.twoWays': '两种获取方式',
  'subscription.scene.keep.title': '保留这个场景',
  'subscription.scene.keep.body': '永久归你，包含每次更新。{credits}。',
  'subscription.scene.plus.title': '所有场景和 Plus 中的外观',
  'subscription.scene.plus.body':
    '这个和其他所有场景，会员期间都可以。{prices}。',
  'subscription.scene.member.note':
    '只要你有 Plus，就能在图表和灯光上播放，并在 FluidWallpapers 中于桌面播放。',
  'subscription.scene.member.keep':
    '希望 Plus 结束后也能保留？用一个点数保留它，永久归你。',
  'subscription.scene.member.keepButton': '永久保留 · {credits}',

  'subscription.lapse.title': '你的 Plus 会员已结束',
  'subscription.lapse.body':
    '这些场景通过 Plus 播放，其下载内容已从这台电脑上删除。用点数获取一个即可永久保留，或重新开通 Plus 获取所有场景。',
  'subscription.lapse.more': '还有 {count} 个',
  'subscription.lapse.find': '查找',
  'subscription.lapse.notNow': '暂不',

  'subscription.sheet.eyebrow': '场景和外观',
  'subscription.sheet.description':
    '“场景”中的所有场景，包括 FluidEQ 自己的和社区的，以及 Plus 中的外观（窗口主题、DSP 皮肤、旋钮、滑块、图表样式、顶部波形和电平表），每个从其加入 Plus 的那天起。',
  'subscription.sheet.heading': '只要你有 Plus，所有场景和 Plus 中的外观都归你',
  'subscription.sheet.lead':
    '场景在这里的图形和灯光上播放，也在 FluidWallpapers 的桌面上播放；外观装扮 FluidEQ 本身。在你登录的每台电脑上都可以。',
  'subscription.sheet.choose': '付款方式',
  'subscription.sheet.renews':
    'Plus 会一直续订，直到你取消。随时可在 Stripe 页面上取消。',
  'subscription.sheet.ends':
    'Plus 结束后，它提供的场景和外观会停止，下载的内容也会从这台电脑上移除。',
  'subscription.sheet.pay': '继续付款 · {price}',
  'subscription.sheet.again': '再次打开 Stripe 页面',
  'subscription.sheet.waiting':
    '请在浏览器的 Stripe 页面上完成。Plus 会在这里自动开启。',
  'subscription.sheet.fine':
    '继续即记录你同意条款。你在 Stripe 页面上付款；FluidEQ 永远看不到你的银行卡。',
  'subscription.sheet.notNow': '暂不',
  'subscription.sheet.done.title': 'Plus 已开启',
  'subscription.sheet.done.body': '所有场景和 Plus 中的外观现在都归你了。',
  'subscription.sheet.done.see': '查看场景',

  'subscription.error.termsChanged': '条款已更新。请阅读后再继续。',
  'subscription.error.needsEmail': '请先确认你的电子邮件地址，然后重试。',
  'subscription.error.needsUpdate': '请更新 FluidEQ 以开通 Plus。',
  'subscription.error.alreadySubscribed': '此账户已开通 Plus。',
  'subscription.error.notOnSale': 'Plus 目前未开售。',
  'subscription.error.banned': '此账户目前无法开通 Plus。',
  'subscription.error.signedOut': '请重新登录以开通 Plus。',
  'subscription.error.failed': '无法打开 Stripe 页面。请检查网络连接后重试。',

  'subscription.manage.opened': 'Stripe 页面已在浏览器中打开。',
  'subscription.manage.none': '此账户没有可管理的 Plus 会员。',
  'subscription.manage.signedOut': '请重新登录以管理 Plus。',
  'subscription.manage.failed': '无法打开 Stripe 页面。请检查网络连接后重试。',

  'subscription.cardGet': '获取',
  'subscription.makeScenes': '在 FluidWallpapers 中制作你自己的场景',
  'subscription.banner.title': 'Plus：场景和外观，一个订阅',
  'subscription.banner.body':
    'FluidEQ 和 FluidWallpapers 共用一个订阅：所有场景，包括新场景，以及各种外观（窗口主题、DSP 皮肤、旋钮、滑块、图表样式、顶部波形和电平表），每个从其加入 Plus 的那天起。',
  'subscription.banner.credit':
    '没有 Plus 也想要某个场景或外观？用点数获取，它就永远归你。',
  'subscription.banner.or': '或 {price}',
  'subscription.line.renews':
    '所有场景和 Plus 中的外观都可使用 · {date} 续订 · 也适用于 FluidWallpapers',
  'subscription.line.ends':
    '{date} 前所有场景和 Plus 中的外观都可使用 · 也适用于 FluidWallpapers',
  'subscription.line.plain':
    '所有场景和 Plus 中的外观都可使用 · 也适用于 FluidWallpapers',
  'subscription.sheet.both':
    'FluidEQ 和 FluidWallpapers 共用一个订阅：在任一应用中开通，两个应用都有效。',
  'subscription.sheet.keepOne': '或者只永久保留 {name}，即使没有 Plus：',

  'subscription.account.yours': '所有场景和 Plus 中的外观都可使用',
  'subscription.includes':
    '场景、窗口主题、DSP 皮肤、旋钮、滑块、图表样式、顶部波形和电平表：每个外观从其加入 Plus 的那天起。',
  'subscription.account.renews': '{date} 续订 · FluidWallpapers 中同样可用',
  'subscription.account.ends': '{date} 结束 · FluidWallpapers 中同样可用',
  'subscription.welcome.title': '或者用 Plus，全部拥有',
  'subscription.welcome.body':
    '一个订阅，适用于 FluidEQ 和 FluidWallpapers：所有场景，包括新场景，以及各种外观（窗口主题、DSP 皮肤、旋钮、滑块、图表样式、顶部波形和电平表），每个从其加入 Plus 的那天起。',
  'subscription.welcome.signIn': '登录以开通 Plus',
  'subscription.welcome.trial':
    '第一次用 Plus？免费试用 {days} 天：无需银行卡，到期也不收取任何费用。',
  'subscription.renew': '续订 Plus',
  'subscription.pass.member': '会员',
  'subscription.pass.ending': '已取消 · 到期前仍可使用',
  'subscription.everyScene.title': '所有场景都属于你',
  'subscription.everyScene.body':
    '此账户拥有图库中的所有场景，因此 Plus 不会为它增加任何内容。',
  'subscription.chip.until': 'Plus 至 {date}',
  'subscription.trial.button': '免费试用 Plus {days} 天',
  'subscription.trial.dialFree': '天免费',
  'subscription.trial.title': 'Plus 免费 {days} 天',
  'subscription.trial.lead':
    '最多 40 个 Plus 场景和 40 个 Plus 外观，在 FluidEQ 和 FluidWallpapers 中，整整一周。',
  'subscription.trial.noCard': '无需银行卡',
  'subscription.trial.noCardDetail': '无需填写，不会扣费。',
  'subscription.trial.ends': '到期即结束',
  'subscription.trial.endsDetail': '{date} 结束，除非你在此之前选择 Plus。',
  'subscription.trial.kept': '你买的会保留',
  'subscription.trial.keptDetail': '用点数购买的场景和外观永远归你。',
  'subscription.trial.start': '开始免费一周',
  'subscription.trial.starting': '正在开始…',
  'subscription.trial.plans': '改为查看方案',
  'subscription.trial.once': '每人可免费试用一周。开始即表示你同意',
  'subscription.trial.startedTitle': '你的免费一周已开始',
  'subscription.trial.startedBody':
    '在 {date} 前，你可以使用最多 40 个 Plus 场景和 40 个 Plus 外观。不会收取任何费用。',
  'subscription.trial.explore': '浏览场景',
  'subscription.trial.daysLeft': '免费试用 · 还剩 {count} 天',
  'subscription.trial.lastDay': '免费试用 · 最后一天',
  'subscription.trial.lineEnds': '{date} 结束。不会扣费。',
  'subscription.trial.keep': '继续使用 Plus',
  'subscription.trial.during':
    '你正在免费试用中。选择一个方案，{date} 之后继续使用 Plus。',
  'subscription.trial.reminderTitle': '你的免费一周将于 {date} 结束',
  'subscription.trial.reminderBody':
    '选择 Plus 即可保留所有场景和 Plus 中的外观。否则它会直接结束，不会收取任何费用。',
  'subscription.trial.reminderDismiss': '收起',
  'subscription.trial.endedTitle': '你的免费一周已结束',
  'subscription.trial.endedBody':
    '没有收取任何费用。用点数购买的场景和外观仍归你。',
  'subscription.trial.endedDismiss': '以后再说',
  'subscription.trial.exitTitle': '是什么让你没有选择 Plus？',
  'subscription.trial.exitHint': '可选，点一下即可。',
  'subscription.trial.exitThanks': '谢谢，这很有帮助。',
  'subscription.trial.reasonPrice': '价格',
  'subscription.trial.reasonNotEnough': '喜欢的场景不够多',
  'subscription.trial.reasonFreeIsEnough': '免费场景就够了',
  'subscription.trial.reasonNoTime': '没时间试用',
  'subscription.trial.reasonProblems': '有些功能不正常',
  'subscription.trial.reasonPayment': '无法付款',
  'subscription.trial.reasonOther': '其他',
  'subscription.trial.ineligible': '此账户已用过免费一周。',
  'subscription.trial.unavailable': '免费一周目前不可用。',
  // A gift of Plus (premium 0144).
  'subscription.pass.gift': '赠礼',
  'subscription.gift.lineUntil':
    '所有场景和 Plus 中的外观都可使用，{date} 前的礼物 · 也适用于 FluidWallpapers',
  'subscription.gift.line':
    '所有场景和 Plus 中的外观都可使用，礼物 · 也适用于 FluidWallpapers',
  'subscription.gift.accountUntil':
    '赠礼至 {date} · 在 FluidWallpapers 中同样有效',
  'subscription.gift.account':
    '赠礼，无结束日期 · 在 FluidWallpapers 中同样有效',
};

export default subscription;
