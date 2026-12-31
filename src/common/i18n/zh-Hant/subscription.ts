/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { Dictionary } from '../en';

const subscription = {
  'subscription.name': 'Plus',
  'subscription.get': '開通 Plus',
  'subscription.getAgain': '重新開通 Plus',
  'subscription.manage': '管理 Plus',
  'subscription.included': 'Plus 包含',
  'subscription.veil.withPlus': '用你的 Plus 播放',

  'subscription.plan.monthly': '按月',
  'subscription.plan.yearly': '按年',
  'subscription.plan.perMonth': '每月 {price}',
  'subscription.plan.perYear': '每年 {price}',
  'subscription.plan.both': '每月 {monthly} 或每年 {yearly}',
  'subscription.plan.cancelAnytime': '隨時可取消。',
  'subscription.plan.monthlyEquivalent': '相當於每月 {price}。',
  'subscription.plan.save': '省 {percent}%',

  'subscription.status.grace':
    'FluidEQ 無法在伺服器上確認你的 Plus。它會繼續使用到 {date}。',
  'subscription.status.waiting':
    '正在等待 Stripe 確認付款。Plus 會在這裡自動開啟。',

  'subscription.ways.title': 'Plus 還是點數？',
  'subscription.ways.credits.each': '一次一個場景，每個 {credits}',
  'subscription.ways.credits.keep': '永遠屬於你，即使沒有 Plus',
  'subscription.ways.plus.every': '所有場景和 Plus 中的外觀',
  'subscription.ways.plus.while': '會員期間',

  'subscription.scene.twoWays': '兩種取得方式',
  'subscription.scene.keep.title': '保留這個場景',
  'subscription.scene.keep.body': '永遠屬於你，包含每次更新。{credits}。',
  'subscription.scene.plus.title': '所有場景和 Plus 中的外觀',
  'subscription.scene.plus.body':
    '這個和其他所有場景，會員期間都可以。{prices}。',
  'subscription.scene.member.note':
    '只要你有 Plus，就能在圖表和燈光上播放，並在 FluidWallpapers 中於桌面播放。',
  'subscription.scene.member.keep':
    '希望 Plus 結束後也能保留？用一個點數保留它，永遠屬於你。',
  'subscription.scene.member.keepButton': '永久保留 · {credits}',

  'subscription.lapse.title': '你的 Plus 會員已結束',
  'subscription.lapse.body':
    '這些場景透過 Plus 播放，其下載內容已從這台電腦上刪除。用點數取得一個即可永久保留，或重新開通 Plus 取得所有場景。',
  'subscription.lapse.more': '還有 {count} 個',
  'subscription.lapse.find': '尋找',
  'subscription.lapse.notNow': '暫不',

  'subscription.sheet.eyebrow': '場景和外觀',
  'subscription.sheet.description':
    '「場景」中的所有場景，包括 FluidEQ 自己的和社群的，以及 Plus 中的外觀（視窗主題、DSP 外觀、旋鈕、滑桿、圖表樣式、頂部波形和音量表），每個從其加入 Plus 的那天起。',
  'subscription.sheet.heading': '只要你有 Plus，所有場景和 Plus 中的外觀都歸你',
  'subscription.sheet.lead':
    '場景在這裡的圖形和燈光上播放，也在 FluidWallpapers 的桌面上播放；外觀裝扮 FluidEQ 本身。在你登入的每台電腦上都可以。',
  'subscription.sheet.choose': '付款方式',
  'subscription.sheet.renews':
    'Plus 會一直續訂，直到你取消。隨時可在 Stripe 頁面上取消。',
  'subscription.sheet.ends':
    'Plus 結束後，它提供的場景和外觀會停止，下載的內容也會從這台電腦上移除。',
  'subscription.sheet.pay': '繼續付款 · {price}',
  'subscription.sheet.again': '再次開啟 Stripe 頁面',
  'subscription.sheet.waiting':
    '請在瀏覽器的 Stripe 頁面上完成。Plus 會在這裡自動開啟。',
  'subscription.sheet.fine':
    '繼續即記錄你同意條款。你在 Stripe 頁面上付款；FluidEQ 永遠看不到你的信用卡。',
  'subscription.sheet.notNow': '暫不',
  'subscription.sheet.done.title': 'Plus 已開啟',
  'subscription.sheet.done.body': '所有場景和 Plus 中的外觀現在都歸你了。',
  'subscription.sheet.done.see': '查看場景',

  'subscription.error.termsChanged': '條款已更新。請閱讀後再繼續。',
  'subscription.error.needsEmail': '請先確認你的電子郵件地址，然後重試。',
  'subscription.error.needsUpdate': '請更新 FluidEQ 以開通 Plus。',
  'subscription.error.alreadySubscribed': '此帳戶已開通 Plus。',
  'subscription.error.notOnSale': 'Plus 目前未開賣。',
  'subscription.error.banned': '此帳戶目前無法開通 Plus。',
  'subscription.error.signedOut': '請重新登入以開通 Plus。',
  'subscription.error.failed': '無法開啟 Stripe 頁面。請檢查網路連線後重試。',

  'subscription.manage.opened': 'Stripe 頁面已在瀏覽器中開啟。',
  'subscription.manage.none': '此帳戶沒有可管理的 Plus 會員。',
  'subscription.manage.signedOut': '請重新登入以管理 Plus。',
  'subscription.manage.failed': '無法開啟 Stripe 頁面。請檢查網路連線後重試。',

  'subscription.cardGet': '取得',
  'subscription.makeScenes': '在 FluidWallpapers 中製作你自己的場景',
  'subscription.banner.title': 'Plus：場景和外觀，一個訂閱',
  'subscription.banner.body':
    'FluidEQ 和 FluidWallpapers 共用一個訂閱：所有場景，包括新場景，以及各種外觀（視窗主題、DSP 外觀、旋鈕、滑桿、圖表樣式、頂部波形和音量表），每個從其加入 Plus 的那天起。',
  'subscription.banner.credit':
    '沒有 Plus 也想要某個場景或外觀？用點數取得，它就永遠歸你。',
  'subscription.banner.or': '或 {price}',
  'subscription.line.renews':
    '所有場景和 Plus 中的外觀都可使用 · {date} 續訂 · 也適用於 FluidWallpapers',
  'subscription.line.ends':
    '{date} 前所有場景和 Plus 中的外觀都可使用 · 也適用於 FluidWallpapers',
  'subscription.line.plain':
    '所有場景和 Plus 中的外觀都可使用 · 也適用於 FluidWallpapers',
  'subscription.sheet.both':
    'FluidEQ 和 FluidWallpapers 共用一個訂閱：在任一應用程式中開通，兩個都有效。',
  'subscription.sheet.keepOne': '或者只永久保留 {name}，即使沒有 Plus：',

  'subscription.account.yours': '所有場景和 Plus 中的外觀都可使用',
  'subscription.includes':
    '場景、視窗主題、DSP 外觀、旋鈕、滑桿、圖表樣式、頂部波形和音量表：每個外觀從其加入 Plus 的那天起。',
  'subscription.account.renews': '{date} 續訂 · FluidWallpapers 中同樣可用',
  'subscription.account.ends': '{date} 結束 · FluidWallpapers 中同樣可用',
  'subscription.welcome.title': '或者用 Plus，全部擁有',
  'subscription.welcome.body':
    '一個訂閱，適用於 FluidEQ 和 FluidWallpapers：所有場景，包括新場景，以及各種外觀（視窗主題、DSP 外觀、旋鈕、滑桿、圖表樣式、頂部波形和音量表），每個從其加入 Plus 的那天起。',
  'subscription.welcome.signIn': '登入以開通 Plus',
  'subscription.welcome.trial':
    '第一次用 Plus？免費試用 {days} 天：不需信用卡，到期也不收取任何費用。',
  'subscription.renew': '續訂 Plus',
  'subscription.pass.member': '會員',
  'subscription.pass.ending': '已取消 · 到期前仍可使用',
  'subscription.everyScene.title': '所有場景都屬於你',
  'subscription.everyScene.body':
    '此帳戶擁有畫廊中的所有場景，因此 Plus 不會為它增加任何內容。',
  'subscription.chip.until': 'Plus 至 {date}',
  'subscription.trial.button': '免費試用 Plus {days} 天',
  'subscription.trial.dialFree': '天免費',
  'subscription.trial.title': 'Plus 免費 {days} 天',
  'subscription.trial.lead':
    '最多 40 個 Plus 場景和 40 個 Plus 外觀，在 FluidEQ 和 FluidWallpapers 中，整整一週。',
  'subscription.trial.noCard': '不需信用卡',
  'subscription.trial.noCardDetail': '不需填寫，不會扣款。',
  'subscription.trial.ends': '到期就結束',
  'subscription.trial.endsDetail': '{date} 結束，除非你在那之前選擇 Plus。',
  'subscription.trial.kept': '你買的會保留',
  'subscription.trial.keptDetail': '用點數購買的場景和外觀永遠歸你。',
  'subscription.trial.start': '開始免費一週',
  'subscription.trial.starting': '正在開始…',
  'subscription.trial.plans': '改為查看方案',
  'subscription.trial.once': '每人可免費試用一週。開始即表示你同意',
  'subscription.trial.startedTitle': '你的免費一週已開始',
  'subscription.trial.startedBody':
    '在 {date} 前，你可以使用最多 40 個 Plus 場景和 40 個 Plus 外觀。不會收取任何費用。',
  'subscription.trial.explore': '瀏覽場景',
  'subscription.trial.daysLeft': '免費試用 · 還剩 {count} 天',
  'subscription.trial.lastDay': '免費試用 · 最後一天',
  'subscription.trial.lineEnds': '{date} 結束。不會扣款。',
  'subscription.trial.keep': '繼續使用 Plus',
  'subscription.trial.during':
    '你正在免費試用中。選擇一個方案，{date} 之後繼續使用 Plus。',
  'subscription.trial.reminderTitle': '你的免費一週將於 {date} 結束',
  'subscription.trial.reminderBody':
    '選擇 Plus 即可使用所有場景和 Plus 中的外觀。否則它會直接結束，不會收取任何費用。',
  'subscription.trial.reminderDismiss': '收起',
  'subscription.trial.endedTitle': '你的免費一週已結束',
  'subscription.trial.endedBody':
    '沒有收取任何費用。用點數購買的場景和外觀仍歸你。',
  'subscription.trial.endedDismiss': '以後再說',
  'subscription.trial.exitTitle': '是什麼讓你沒有選擇 Plus？',
  'subscription.trial.exitHint': '可選，點一下即可。',
  'subscription.trial.exitThanks': '謝謝，這很有幫助。',
  'subscription.trial.reasonPrice': '價格',
  'subscription.trial.reasonNotEnough': '喜歡的場景不夠多',
  'subscription.trial.reasonFreeIsEnough': '免費場景就夠了',
  'subscription.trial.reasonNoTime': '沒時間試用',
  'subscription.trial.reasonProblems': '有些功能不正常',
  'subscription.trial.reasonPayment': '無法付款',
  'subscription.trial.reasonOther': '其他',
  'subscription.trial.ineligible': '這個帳戶已用過免費一週。',
  'subscription.trial.unavailable': '免費一週目前無法使用。',
  // A gift of Plus (premium 0144).
  'subscription.pass.gift': '贈禮',
  'subscription.gift.lineUntil':
    '所有場景和 Plus 中的外觀都可使用，{date} 前的禮物 · 也適用於 FluidWallpapers',
  'subscription.gift.line':
    '所有場景和 Plus 中的外觀都可使用，禮物 · 也適用於 FluidWallpapers',
  'subscription.gift.accountUntil':
    '贈禮至 {date} · 在 FluidWallpapers 中同樣有效',
  'subscription.gift.account':
    '贈禮，無結束日期 · 在 FluidWallpapers 中同樣有效',
} satisfies Partial<Dictionary>;

export default subscription;
