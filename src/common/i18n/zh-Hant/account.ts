/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { Dictionary } from '../en';

const account = {
  'account.validation.passwordRequired': '輸入您的密碼。',
  'account.validation.passwordShort': '至少使用 {count} 字元。',
  'account.validation.passwordLong': '使用不超過 128 個字元。',
  'account.validation.nameLong': '使用不超過 80 個字元。',
  'account.validation.code': '輸入六位數程式碼。',
  'account.menu': '帳戶',
  'account.eyebrow': 'FluidEQ',
  'account.title': '帳戶',
  'account.checking': '正在檢查您的帳戶...',
  'account.close': '關閉',
  'account.optional':
    '登入是可選的。 FluidEQ 的工作方式與往常一樣，無需帳戶 — 一切都在這臺電腦上執行，並且不會追蹤任何內容。帳戶僅適用於真正需要的部分。',
  'account.signIn': '登入',
  'account.signUp': '建立帳戶',
  'account.working': '一會兒…',
  'account.signOut': '退出',
  'account.signOut.confirm': '登出該帳戶？',
  'account.signOut.detail': '您可以隨時重新登入。',
  'account.suspended.failed': '無法申請退款。請再試一次。',
  'account.suspended.until': '至 {date}',
  'account.suspended.daysLeft.other': '還剩 {count} 天',
  'account.suspended.daysLeft.many': '還剩 {count} 天',
  'account.suspended.daysLeft.few': '還剩 {count} 天',
  'account.suspended.daysLeft.one': '還剩 {count} 天',
  'account.suspended.asked':
    '已申請退款：{amount}。將在 {date} 帳戶刪除時退還給您。',
  'account.suspended.ask': '申請退款',
  'account.suspended.maker': '您的場景已不在藝廊中，待支付給您的款項已取消。',
  'account.suspended.paid': '這段時間的付款',
  'account.suspended.bodyAsked':
    '您的帳戶因違反規則已被暫停。您不能再使用它或購買任何東西。',
  'account.suspended.bodyNothing':
    '您的帳戶因違反規則已被暫停。您不能再使用它或購買任何東西。您的帳戶將在 {until} 被刪除。',
  'account.suspended.body':
    '您的帳戶因違反規則已被暫停。您不能再使用它或購買任何東西。在 {until} 之前，您可以申請退還 {from} 至 {to} 期間支付的款項。到那天，您的帳戶將被刪除。',
  'account.suspended.title': '帳戶已被暫停',
  'account.suspended.eyebrow': '帳戶',
  'account.signOut.detailPlus': '您的場景將一直鎖定在此處，直到您重新登入。',
  'account.signOut.kept': '此電腦上的任何內容都不會被刪除。',
  'account.cover.onGraph': '圖表上的 {name}',
  'account.stats.owned': '擁有',
  'account.stats.likes': '喜歡',
  'account.scenes.title': '你的收藏',
  'account.scenes.openGallery': '開啟畫廊',
  'account.scenes.empty': '您獲得的場景仍屬於您自己，並從此處在圖表上播放。',
  'account.scenes.playing': '演奏',
  'account.scenes.unpublished': '已取消發佈',
  'account.scenes.unpublishedHint': '作者已將它從展廊中移除。它仍然屬於你。',
  'account.scenes.play': '在圖表上播放 {name}',
  'account.published.title': '已發表',
  'account.published.live': '在畫廊裡',
  'account.name.change': '更改姓名',
  'account.name.changeTitle': '改變你的外表',
  'account.name.changeBody':
    '您在已發布的場景中的暱稱和姓名。它們同時到處都在變化；您的電子郵件保持私密。',
  'account.name.cancel': '取消',
  'account.backToSignIn': '返回登入',
  'account.field.email': '電子郵件',
  'account.field.emailHint': '從未向任何人展示過——僅用於登入和驗證碼',
  'account.field.password': '密碼',
  'account.field.passwordHint': '至少 {count} 個字元',
  'account.field.showPassword': '顯示密碼',
  'account.field.hidePassword': '隱藏密碼',
  'account.field.code': '電子郵件中的程式碼',
  'account.code.sent': '我們向 {email} 發送了一個六位數程式碼。',
  'account.code.sendAgain': '再次傳送程式碼',
  'account.code.sentAgain': '再次傳送',
  'account.code.otherEmail': '使用不同的電子郵件',
  'account.code.hint':
    '什麼也沒到？檢查垃圾郵件資料夾 - 如果您已經擁有使用此地址的帳戶，則不會傳送程式碼：請登入。',
  'account.forgot.link': '忘記密碼？',
  'account.forgot.title': '重設密碼',
  'account.forgot.lead': '輸入您註冊時使用的地址，那裡會出現一個程式碼。',
  'account.forgot.submit': '傳送重設程式碼',
  'account.reset.title': '設定新密碼',
  'account.reset.sent':
    '我們向 {email} 發送了一個六位數程式碼。在此輸入您的新密碼。',
  'account.reset.submit': '設定新密碼',

  'account.macKeychainTitle': '允許存取鑰匙圈以登入',
  'account.macKeychainHint':
    'FluidEQ 無法存取 Mac 的鑰匙圈。請重新啟動 FluidEQ，然後在 macOS 提示中選擇「允許」。已儲存的資料仍保持加密。',
  'account.macKeychainRestart': '重新啟動 FluidEQ',
  'account.macKeychainRestarting': '正在重新啟動 FluidEQ…',
  'account.macKeychainManual':
    '請完全結束 FluidEQ，然後重新開啟，以重試存取鑰匙圈。',
  'account.unavailable': '此係統無法登入',
  'account.unavailableHint':
    '此電腦上沒有安全的位置來儲存登入資訊，因此 FluidEQ 將不會儲存登入資訊。其他一切正常。',
  'account.error.network': '無法存取帳戶服務。檢查您的連線並重試。',
  'account.error.rejected': '帳戶服務拒絕了這一點。稍後再試一次。',
  'account.error.expired': '該登入不再有效。請重新登入。',
  'account.error.signedOutElsewhere':
    '由於您的帳戶在另一臺電腦上登入，因此該電腦已登出。一個帳戶一次最多可在 5 臺電腦上保持登入狀態：再次登入即可在此使用該帳戶，而最近最少使用的電腦將被登出。',
  'account.error.malformed': '帳戶服務發送了 FluidEQ 無法讀取的內容。',
  'account.error.wrongCredentials': '電子郵件或密碼錯誤。',
  'account.error.unconfirmed':
    '該帳戶尚未得到確認。輸入電子郵件中的程式碼以完成。',
  'account.error.weakPassword':
    '這個密碼太容易猜到了。嘗試更長的，而不是您以前使用過的。',
  'account.error.badCode': '該程式碼錯誤或已過期。要求換一張新的。',
  'account.error.rateLimited': '短時間內嘗試過多。稍等一下，然後重試。',
  'account.error.invalidEmail': '這看起來不像電子郵件地址。',
  'account.error.alreadyRegistered': '已經有一個使用該地址的帳戶。請登入。',
  'account.plus.eyebrow': 'FluidEQ',
  'account.google': '繼續使用谷歌',
  'account.google.waitingTitle': '請在瀏覽器中完成',
  'account.google.waitingBody':
    'Google 已在瀏覽器中開啟。你在那裡完成後，FluidEQ 會自動為你登入。',
  'account.google.cancel': '取消',
  // The sign-in screens Ivan approved on 2026-11-13 (`AccountWelcome`).
  'account.welcome.createTitle.one': '您的 {count} 個場景正在等您',
  'account.welcome.createTitle.few': '您的 {count} 個場景正在等您',
  'account.welcome.createTitle.many': '您的 {count} 個場景正在等您',
  'account.welcome.createTitle.other': '您的 {count} 個場景正在等您',
  'account.welcome.createLine.one':
    '免費帳戶一開始就有 {count} 點數。每個點數可換一個永久屬於您的場景。',
  'account.welcome.createLine.few':
    '免費帳戶一開始就有 {count} 點數。每個點數可換一個永久屬於您的場景。',
  'account.welcome.createLine.many':
    '免費帳戶一開始就有 {count} 點數。每個點數可換一個永久屬於您的場景。',
  'account.welcome.createLine.other':
    '免費帳戶一開始就有 {count} 點數。每個點數可換一個永久屬於您的場景。',
  'account.welcome.step.create': '建立帳戶',
  'account.welcome.step.confirm': '確認電子郵件',
  'account.welcome.step.pick.one': '挑選您的 {count} 個場景',
  'account.welcome.step.pick.few': '挑選您的 {count} 個場景',
  'account.welcome.step.pick.many': '挑選您的 {count} 個場景',
  'account.welcome.step.pick.other': '挑選您的 {count} 個場景',
  'account.welcome.backTitle': '歡迎回來',
  'account.welcome.backLine': '您的場景、點數和工作室專案都還在原處。',
  'account.welcome.back.scenes': '您的場景在您登入的每台電腦上都能播放',
  'account.welcome.back.credits': '您的點數，隨時可用',
  'account.welcome.back.studio': '您的工作室場景和畫廊',
  'account.welcome.free':
    '無論有沒有帳戶，FluidEQ 的等化器和音訊處理都保持免費。',
  'account.google.note': '最快：一鍵完成，無需記住密碼。',
  'account.or.email': '或使用電子郵件',
  'account.signUp.withEmail': '用電子郵件建立帳戶',
  'account.signIn.withEmail': '用電子郵件登入',
  'account.signUp.terms': '建立帳戶即表示您同意條款和隱私權政策。',
  'account.code.step': '第 2 步，共 3 步',
  'account.code.title': '查看您的電子郵件',
  'account.code.confirmEmail': '確認我的電子郵件',
  'account.error.googleUnfinished':
    '使用 Google 登入未完成。再試一次，或使用您的電子郵件。',
  'account.google.doneTitle': '您已登入',
  'account.google.doneBody': '您可以關閉此分頁並返回 FluidEQ。',
  'account.google.doneInvite.one':
    '新帳戶附有 {count} 個免費點數，可用於 FluidEQ 的場景。',
  'account.google.doneInvite.few':
    '新帳戶附有 {count} 個免費點數，可用於 FluidEQ 的場景。',
  'account.google.doneInvite.many':
    '新帳戶附有 {count} 個免費點數，可用於 FluidEQ 的場景。',
  'account.google.doneInvite.other':
    '新帳戶附有 {count} 個免費點數，可用於 FluidEQ 的場景。',
  'account.google.failedTitle': '登入未完成',
  'account.google.failedBody': '返回 FluidEQ 重試，或使用您的電子郵件登入。',
} satisfies Partial<Dictionary>;

export default account;
