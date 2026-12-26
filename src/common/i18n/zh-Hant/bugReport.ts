/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { Dictionary } from '../en';

const bugReport = {
  'bugReport.title': '報告問題',
  'bugReport.descriptionLabel': '出了什麼問題？',
  'bugReport.descriptionPlaceholder': '你當時在做什麼，結果發生了什麼事？',
  'bugReport.reportLabel':
    '這就是將要傳送的全部內容。請先看過，並刪除你不想分享的部分。',
  'bugReport.logsUnreadable':
    '無法讀取記錄，因此這份報告不含記錄。它仍然值得傳送。',
  'bugReport.privacy':
    '帳戶名稱、路徑和電子郵件地址會自動移除。在你按下其中一個按鈕之前，不會傳送任何內容。Issue 是公開的。',
  'bugReport.privacyWithEmail':
    '帳戶名稱、路徑和電子郵件地址會自動移除。在你按下其中一個按鈕之前，不會傳送任何內容。電子郵件只會寄給開發者；issue 則是公開的。',
  'bugReport.openIssue': '建立 GitHub issue',
  'bugReport.email': '以電子郵件私下寄送',
  'bugReport.copy': '複製',
  'bugReport.copied': '報告已複製。',
  'bugReport.issuePaste': '報告已複製，請貼到剛剛開啟的 issue 中。',
  'bugReport.emailOpening': '報告已複製。正在開啟你的電子郵件應用程式…',
  'bugReport.emailOpened':
    '報告已複製並交給你的電子郵件應用程式。請檢查新郵件，然後寄出。',
  'bugReport.emailOpenedPartial':
    '報告已複製並交給你的電子郵件應用程式。郵件中只有開頭部分，寄出前請貼上完整的報告。',
  'bugReport.emailNotOpened':
    '報告已複製，但無法開啟電子郵件應用程式。請將它貼到郵件中，寄到：',
} satisfies Partial<Dictionary>;

export default bugReport;
