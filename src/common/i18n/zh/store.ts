/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { Dictionary } from '../en';

const store: Partial<Dictionary> = {
  'store.credit.one': '{count} 点数',
  'store.credit.few': '{count} 点数',
  'store.credit.many': '{count} 点数',
  'store.credit.other': '{count} 点数',
  'store.credits.unit.one': '点数',
  'store.credits.unit.few': '点数',
  'store.credits.unit.many': '点数',
  'store.credits.unit.other': '点数',
  'store.credits.title': '点数',
  'store.credits.buyTitle': '获取点数',
  'store.credits.lead': '每 1 点数可永久保留一个场景。只付一次，不会续费。',
  'store.credits.what':
    '每 1 点数都能永久保留画廊中的一个场景：在图表和灯光上，并在 FluidWallpapers 中于桌面。',
  'store.credits.half':
    '有 0.5 点数在等待：你的下一个场景被人用付费点数获取后，就会凑成 1 点数。',
  'store.credits.buy': '获取更多点数',
  'store.credits.getFree': '领取免费点数',
  'store.error.offline': '无法连接到 FluidEQ。请检查网络连接后重试。',
  'store.error.signedOut': '请重新登录以使用你的点数。',
  'store.error.unavailable': '场景商店尚未开放。请稍后再试。',
  'store.error.server': '我们这边出了问题。没有扣除任何点数；请稍后重试。',
  'store.error.unconfirmed': '请先确认你的电子邮箱。验证码在你的收件箱里。',
  'store.error.notOnSale': '该点数包目前不出售。请选择其他点数包。',
  'store.error.noCredits': '你的点数已用完。',
  'store.error.alreadyOwned': '这个场景已经是你的了。',
  'store.error.gone': '这个场景已不在画廊中。',
  'store.error.negative': '一笔退款让你的余额低于零。购买点数包即可恢复。',
  'store.error.banned': '此账户无法获取场景。',
  'store.notice.refundedBody':
    '{name} 的一笔购买已退款；你从中获得的收益已被扣回。',
  'store.notice.refunded': '一笔购买已退款',
  'store.notice.restored': '{name} 已重新回到图库。',
  'store.notice.blockScene': '{count} 天内你不能再次发布它。',
  'store.notice.blockAccount': '{count} 天内你不能发布。',
  'store.notice.takenDownBody':
    '{name} 违反了规则，我们已将它移出图库。购买过它的人已拿回点数，你从这些购买中获得的收益已被扣回。',
  'store.notice.takenDown': '{name} 已移出图库',
  'store.notice.returnedBody': '你为它花的点数已退还。',
  'store.notice.returned': '此场景已不再可用。',
  'store.pack.each': '每个场景 {price}',
  'store.pack.best': '最优价格',
  'store.buy.title': '永久保留「{name}」？',
  'store.buy.lead':
    '它归你所有：在图表和灯光上，并在 FluidWallpapers 中于桌面，在你登录的每台电脑上都可以。',
  'store.buy.keep': '永久归你，并获得作者发布的每次更新。',
  'store.buy.balance': '你有 {credits}。之后：{after}。',
  'store.buy.final': '此操作无法撤销。确认后立即扣除点数。',
  'store.buy.buying': '正在获取…',
  'store.buy.use': '使用 {credits}',
  'store.loading': '正在读取你的点数…',
  'store.packs.title': '你需要点数',
  'store.packs.lead':
    '每 1 点数可永久保留一个场景。买一个点数包，「{name}」就只差一次点击。',
  'store.packs.negative':
    '一笔退款收回了你已用掉的点数，所以你的余额是 {credits}。购买点数包可将其恢复到零以上。',
  'store.packs.choose': '选择点数包',
  'store.packs.waiting':
    '请在浏览器中完成付款。付款成功后，点数会立即显示在这里。',
  'store.packs.fine':
    '通过 Stripe 安全付款。一次付款，不会续费。点数没有现金价值。付款即表示你同意 FluidEQ 的条款。',
  'store.packs.arrived': '已添加 {credits}。谢谢！',
  'store.celebration.line': '+{credits}',
  'store.packs.again': '重新打开付款页面',
  'store.packs.pay': '支付 {price}',
  'store.packs.none': '目前没有在售的点数包。请稍后再试。',
  'store.cancel': '取消',
  'store.starter.title': '新手免费送 {credits}',
  'store.starter.body': '每个账户一次，需已确认的电子邮箱。',
  'store.starter.claim': '领取 {credits}',
  'store.welcome.title.one': '你有 {count} 个免费点数',
  'store.welcome.title.few': '你有 {count} 个免费点数',
  'store.welcome.title.many': '你有 {count} 个免费点数',
  'store.welcome.title.other': '你有 {count} 个免费点数',
  'store.welcome.claimedTitle.one': '{count} 个点数已归你',
  'store.welcome.claimedTitle.few': '{count} 个点数已归你',
  'store.welcome.claimedTitle.many': '{count} 个点数已归你',
  'store.welcome.claimedTitle.other': '{count} 个点数已归你',
  'store.welcome.cardTitle.one': '{count} 个免费点数在等你',
  'store.welcome.cardTitle.few': '{count} 个免费点数在等你',
  'store.welcome.cardTitle.many': '{count} 个免费点数在等你',
  'store.welcome.cardTitle.other': '{count} 个免费点数在等你',
  'store.welcome.cardClaimedTitle.one': '{count} 个点数可以使用',
  'store.welcome.cardClaimedTitle.few': '{count} 个点数可以使用',
  'store.welcome.cardClaimedTitle.many': '{count} 个点数可以使用',
  'store.welcome.cardClaimedTitle.other': '{count} 个点数可以使用',
  'store.welcome.eyebrow': '欢迎使用 FluidEQ',
  'store.welcome.body':
    '一个点数可以从“{visualizers}”标签页永久获得一个场景。现在领取，挑选你的第一个场景。',
  'store.welcome.fine': '每个账户一次。花点数之前，每个场景都可以先看几秒。',
  'store.welcome.later': '稍后',
  'store.welcome.claimedBody':
    '挑选你的第一个场景。“{notMine}”已开启，所以“{visualizers}”标签页只显示你还没有的场景。',
  'store.welcome.pick': '挑选我的第一个场景',
  'store.welcome.cardBody': '领取后，挑选你要永久保留的第一个场景。',
  'store.welcome.cardClaimedBody':
    '正在显示你还没有的场景。先看几秒，再用一个点数获得它。',
  'store.welcome.gotIt': '知道了',
  'store.get': '获取 · {credits}',
  'store.scene.tasted': '这是 {seconds} 秒的试看。获取它即可永久继续观看。',
  'store.scene.locked': '获取它，即可在这里随你的音乐播放。',
  'store.scene.yours': '永久归你',
  'store.scene.keep': '永久保留',
  'store.scene.fine':
    '你获取的场景永久归你，保存在你的账户中。任何人都不能转卖它。',
  'store.official.fine': 'FluidEQ 合集的一部分：获取后永久归你。',
  'store.like.ownersOnly': '{count} 个赞。获取场景后即可点赞。',
  'store.error.termsOutdated':
    '条款已更新。请先更新 FluidEQ 并阅读新版本，再购买点数。',
  'store.download.limit': '你已达到今天的场景下载上限。{time}恢复下载。',
  'store.download.limitTomorrow':
    '你已达到今天的场景下载上限。明天{time}恢复下载。',
  'store.download.busy':
    '图库目前非常繁忙，今天剩余时间内场景预览已暂停。你拥有的场景仍可下载。',
};

export default store;
