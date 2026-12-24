/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { Dictionary } from '../en';

const account = {
  'account.validation.passwordRequired': '輸入你的密碼。',
  'account.validation.passwordShort': '請至少輸入 {count} 個字元。',
  'account.validation.passwordLong': '最多 128 個字元。',
  'account.validation.nameLong': '最多 80 個字元。',
  'account.validation.code': '輸入六位數驗證碼。',
  'account.menu': '帳戶',
  'account.eyebrow': 'FluidEQ',
  'account.title': '帳戶',
  'account.checking': '正在檢查你的帳戶…',
  'account.close': '關閉',
  'account.optional':
    '登入並非必要。沒有帳戶，FluidEQ 也能照常運作：一切都在這台電腦上執行，不會追蹤任何內容。只有真正需要帳戶的功能才會用到它。',
  'account.signIn': '登入',
  'account.signUp': '建立帳戶',
  'account.working': '請稍候…',
  'account.signOut': '登出',
  'account.signOut.confirm': '要登出這個帳戶嗎？',
  'account.signOut.detail': '你可以隨時重新登入。',
  'account.suspended.failed': '無法申請退款。請再試一次。',
  'account.suspended.until': '至 {date}',
  'account.suspended.daysLeft.other': '還剩 {count} 天',
  'account.suspended.daysLeft.many': '還剩 {count} 天',
  'account.suspended.daysLeft.few': '還剩 {count} 天',
  'account.suspended.daysLeft.one': '還剩 {count} 天',
  'account.suspended.asked':
    '已申請退款：{amount}。將在 {date} 帳戶刪除時退還給你。',
  'account.suspended.ask': '申請退款',
  'account.suspended.maker': '你的場景已不在藝廊中，待支付給你的款項已取消。',
  'account.suspended.paid': '這段時間的付款',
  'account.suspended.bodyAsked':
    '你的帳戶因違反規則已被暫停。你不能再使用它或購買任何東西。',
  'account.suspended.bodyNothing':
    '你的帳戶因違反規則已被暫停。你不能再使用它或購買任何東西。你的帳戶將在 {until} 被刪除。',
  'account.suspended.body':
    '你的帳戶因違反規則已被暫停。你不能再使用它或購買任何東西。在 {until} 之前，你可以申請退還 {from} 至 {to} 期間支付的款項。到那天，你的帳戶將被刪除。',
  'account.suspended.title': '帳戶已被暫停',
  'account.suspended.eyebrow': '帳戶',
  'account.signOut.detailPlus': '在你重新登入之前，你的場景會在這裡保持鎖定。',
  'account.signOut.kept': '這台電腦上的任何內容都不會被刪除。',
  'account.cover.onGraph': '圖表上的 {name}',
  'account.stats.owned': '已擁有',
  'account.stats.likes': '讚',
  'account.scenes.title': '你的收藏',
  'account.scenes.openGallery': '開啟畫廊',
  'account.scenes.empty': '你取得的場景永遠屬於你，可以從這裡在圖表上播放。',
  'account.scenes.playing': '正在播放',
  'account.scenes.unpublished': '已取消發佈',
  'account.scenes.unpublishedHint': '製作者已將它從展廊中移除。它仍然屬於你。',
  'account.scenes.play': '在圖表上播放 {name}',
  'account.published.title': '已發布',
  'account.published.live': '已在畫廊中',
  'account.name.change': '更改名稱',
  'account.name.changeTitle': '更改你的顯示方式',
  'account.name.changeBody':
    '顯示在你已發布場景上的使用者名稱和名稱。變更後所有地方會同時更新；你的電子郵件不會公開。',
  'account.name.cancel': '取消',
  'account.backToSignIn': '返回登入',
  'account.field.email': '電子郵件',
  'account.field.emailHint': '絕不會顯示給任何人，僅用於登入和驗證碼',
  'account.field.password': '密碼',
  'account.field.passwordHint': '至少 {count} 個字元',
  'account.field.showPassword': '顯示密碼',
  'account.field.hidePassword': '隱藏密碼',
  'account.field.code': '電子郵件中的驗證碼',
  'account.code.sent': '我們已將六位數驗證碼傳送到 {email}。',
  'account.code.sendAgain': '重新傳送驗證碼',
  'account.code.sentAgain': '已重新傳送',
  'account.code.otherEmail': '使用其他電子郵件',
  'account.code.hint':
    '沒有收到嗎？請檢查垃圾郵件資料夾。如果這個地址已經有帳戶，就不會傳送驗證碼，請直接登入。',
  'account.forgot.link': '忘記密碼？',
  'account.forgot.title': '重設密碼',
  'account.forgot.lead': '輸入你註冊時使用的地址，我們會將驗證碼寄到那裡。',
  'account.forgot.submit': '傳送重設驗證碼',
  'account.reset.title': '設定新密碼',
  'account.reset.sent':
    '我們已將六位數驗證碼傳送到 {email}。請在這裡輸入驗證碼和新密碼。',
  'account.reset.submit': '設定新密碼',
  'account.unavailable': '此系統無法登入',
  'account.unavailableHint':
    '這台電腦沒有可安全保存登入資訊的地方，因此 FluidEQ 不會儲存。其他功能都照常運作。',
  'account.error.network': '無法連線到帳戶服務。請檢查你的連線並再試一次。',
  'account.error.rejected': '帳戶服務拒絕了這項要求。請稍後再試。',
  'account.error.expired': '登入已失效。請重新登入。',
  'account.error.signedOutElsewhere':
    '因為你的帳戶在另一台電腦上登入，這台電腦已被登出。一個帳戶最多可同時在 5 台電腦上保持登入：再次登入即可在此使用，並改為登出最久未使用的那一台。',
  'account.error.malformed': '帳戶服務發送了 FluidEQ 無法讀取的內容。',
  'account.error.wrongCredentials': '電子郵件或密碼錯誤。',
  'account.error.unconfirmed':
    '該帳戶尚未驗證。請輸入電子郵件中的驗證碼以完成。',
  'account.error.weakPassword':
    '這個密碼太容易猜到。請使用更長、且從未用過的密碼。',
  'account.error.badCode': '驗證碼錯誤或已過期。請重新索取。',
  'account.error.rateLimited': '短時間內嘗試次數過多。請稍等一分鐘再試。',
  'account.error.invalidEmail': '這不像是電子郵件地址。',
  'account.error.alreadyRegistered': '這個地址已經有帳戶了，請直接登入。',
  'account.plus.eyebrow': 'FluidEQ',
  'account.google': '使用 Google 繼續',
  'account.google.waitingTitle': '請在瀏覽器中完成',
  'account.google.waitingBody':
    'Google 已在瀏覽器中開啟。你在那裡完成後，FluidEQ 會自動為你登入。',
  'account.google.cancel': '取消',
  // The sign-in screens Ivan approved on 2026-11-13 (`AccountWelcome`).
  'account.welcome.createTitle.one': '你的 {count} 個場景正在等你',
  'account.welcome.createTitle.few': '你的 {count} 個場景正在等你',
  'account.welcome.createTitle.many': '你的 {count} 個場景正在等你',
  'account.welcome.createTitle.other': '你的 {count} 個場景正在等你',
  'account.welcome.createLine.one':
    '免費帳戶一開始就有 {count} 個點數。每個點數可換一個永久屬於你的場景。',
  'account.welcome.createLine.few':
    '免費帳戶一開始就有 {count} 個點數。每個點數可換一個永久屬於你的場景。',
  'account.welcome.createLine.many':
    '免費帳戶一開始就有 {count} 個點數。每個點數可換一個永久屬於你的場景。',
  'account.welcome.createLine.other':
    '免費帳戶一開始就有 {count} 個點數。每個點數可換一個永久屬於你的場景。',
  'account.welcome.step.create': '建立帳戶',
  'account.welcome.step.confirm': '確認電子郵件',
  'account.welcome.step.pick.one': '挑選你的 {count} 個場景',
  'account.welcome.step.pick.few': '挑選你的 {count} 個場景',
  'account.welcome.step.pick.many': '挑選你的 {count} 個場景',
  'account.welcome.step.pick.other': '挑選你的 {count} 個場景',
  'account.welcome.backTitle': '歡迎回來',
  'account.welcome.backLine': '你的場景、點數和工作室專案都還在原處。',
  'account.welcome.back.scenes': '你的場景在你登入的每台電腦上都能播放',
  'account.welcome.back.credits': '你的點數，隨時可用',
  'account.welcome.back.studio': '你的工作室場景和畫廊',
  'account.welcome.free':
    '無論有沒有帳戶，FluidEQ 的等化器和音訊處理都保持免費。',
  'account.google.note': '最快：一鍵完成，無需記住密碼。',
  'account.or.email': '或使用電子郵件',
  'account.signUp.withEmail': '用電子郵件建立帳戶',
  'account.signIn.withEmail': '用電子郵件登入',
  'account.signUp.terms': '建立帳戶即表示你同意條款和隱私權政策。',
  'account.code.step': '第 2 步，共 3 步',
  'account.code.title': '查看你的電子郵件',
  'account.code.confirmEmail': '確認我的電子郵件',
  'account.error.googleUnfinished':
    '使用 Google 登入未完成。再試一次，或使用你的電子郵件。',
  'account.google.doneTitle': '你已登入',
  'account.google.doneBody': '你可以關閉此分頁並返回 FluidEQ。',
  'account.google.doneInvite.one':
    '新帳戶附有 {count} 個免費點數，可用於 FluidEQ 的場景。',
  'account.google.doneInvite.few':
    '新帳戶附有 {count} 個免費點數，可用於 FluidEQ 的場景。',
  'account.google.doneInvite.many':
    '新帳戶附有 {count} 個免費點數，可用於 FluidEQ 的場景。',
  'account.google.doneInvite.other':
    '新帳戶附有 {count} 個免費點數，可用於 FluidEQ 的場景。',
  'account.google.failedTitle': '登入未完成',
  'account.google.failedBody': '返回 FluidEQ 重試，或使用你的電子郵件登入。',
} satisfies Partial<Dictionary>;

export default account;
