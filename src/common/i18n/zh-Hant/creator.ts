/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { Dictionary } from '../en';

const creator = {
  'creator.title': '創作者收款',
  'creator.badge.active': '已啟用',
  'creator.badge.checking': '審核中',
  'creator.invite':
    '將場景發布到畫廊，會員購買時您就能獲得收入：每筆銷售的 {share}%，由 Stripe 匯入您的銀行帳戶。',
  'creator.unfinished': '您的 Stripe 註冊尚未完成。請從上次停下的地方繼續。',
  'creator.newTerms': '創作者條款已變更。請閱讀並接受，以便繼續收款。',
  'creator.checking': 'Stripe 正在審核您的資料。通常需要幾分鐘，有時需要幾天。',
  'creator.paidLine': '到目前為止，您的場景已售出 {sales}。',
  'creator.sales.one': '{count} 筆',
  'creator.sales.few': '{count} 筆',
  'creator.sales.many': '{count} 筆',
  'creator.sales.other': '{count} 筆',
  'creator.ready': '可撥款',
  'creator.held': '保留中',
  'creator.paid': '目前已撥款',
  'creator.paidHint':
    '每筆銷售會保留 {days} 天，以備退款。累積到 {amount} 後，每 {every} 天向創作者撥款一次。',
  'creator.opened':
    'Stripe 的頁面已在您的瀏覽器中開啟。請在那裡完成；回來後這張卡片就會更新。',
  'creator.setUp': '設定收款',
  'creator.finish': '完成設定',
  'creator.readTerms': '閱讀新條款',
  'creator.checkAgain': '再次檢查',
  'creator.dashboard': 'Stripe 管理面板',
  'creator.dialog.title': '用您的場景獲得收入',
  'creator.dialog.lead':
    '由 Stripe 向您付款，並保管您的身分、銀行和稅務資料。FluidEQ 絕不會看到這些資料。',
  'creator.dialog.step1': '選擇您的國家/地區，並在這裡接受條款。',
  'creator.dialog.step2': '在瀏覽器中到 Stripe 的頁面註冊。',
  'creator.dialog.step3': '回到 FluidEQ：您的收入會顯示在這裡。',
  'creator.dialog.country': '您居住的國家/地區',
  'creator.dialog.search': '搜尋國家',
  'creator.dialog.choose': '選擇一個國家',
  'creator.dialog.countryHint':
    'Stripe 可以向美國、英國、加拿大、瑞士和歐洲經濟區的創作者付款，國家/地區之後無法更改。不在清單中嗎？會員仍然可以購買您的場景，每售出兩次，您會改為獲得一個點數。',
  'creator.dialog.cancel': '取消',
  'creator.dialog.go': '同意並前往 Stripe',
  'creator.dialog.opening': '正在開啟 Stripe…',
  'creator.terms.title': '創作者條款',
  'creator.terms.share':
    '您的場景每售出一次，您可獲得扣除 Stripe 手續費後金額的 {share}%，其餘歸 FluidEQ。',
  'creator.terms.paidCredits':
    '只有以付費點數購買的場景才會產生收入。免費點數以及 FluidEQ 自己的場景不會產生收入。',
  'creator.terms.hold':
    '每筆收入會保留 {days} 天，期間仍可能因退款或爭議而取消。若在撥款後才取消，會從您下次的撥款中扣除。',
  'creator.terms.minimum':
    '累積到 {amount} 以上後，FluidEQ 每 {every} 天向創作者撥款一次，再由 Stripe 依您設定的時程匯入您的銀行。',
  'creator.terms.stripe':
    'Stripe 會要求您提供身分、銀行和稅務資料，並顯示它自己的條款。如果 Stripe 無法再向您付款，撥款就會停止。',
  'creator.terms.rights':
    '場景中的一切都必須是您有權販售的內容。場景仍須經過審核，違反條款的場景可能會被下架。',
  'creator.terms.taxes': '您收入的稅款，由您自行在居住地申報。',
  'creator.terms.changes':
    '這些條款可能會變更。屆時會在應用程式中通知您，並請您在下次撥款之前接受新條款。',
  'creator.error.signedOut': '請重新登入以管理您的收款。',
  'creator.error.unconfirmed':
    '請先驗證您的電子郵件地址。驗證碼在您的收件匣中。',
  'creator.error.offline': '無法連線到 FluidEQ。請檢查您的連線並再試一次。',
  'creator.error.unavailable': '創作者收款功能尚未開放。請稍後再試。',
  'creator.error.agreementOutdated': '創作者條款已變更。請重新閱讀並接受。',
  'creator.error.country': 'Stripe 目前還無法向該國的創作者付款。',
  'creator.error.banned': '此帳戶無法收取場景的收入。',
  'creator.error.server': '我們這邊出了點問題。沒有任何變更，請稍後再試。',
} satisfies Partial<Dictionary>;

export default creator;
