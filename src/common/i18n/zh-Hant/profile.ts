/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { Dictionary } from '../en';

const profile = {
  'profile.name.title': '選擇您在畫廊中的顯示方式',
  'profile.name.body':
    '一個使用者名稱和一個顯示名稱。場景畫廊會用它們標示您的場景。所有登入的人都看得到，但沒有人看得到您的電子郵件。',
  'profile.name.handle': '使用者名稱',
  'profile.name.handleHint': '3 至 20 個字母、數字或 _',
  'profile.name.name': '顯示名稱',
  'profile.name.previewName': '你的名字',
  'profile.name.save': '儲存',
  'profile.name.choose': '選擇你的名字',
  'profile.name.error.handleTaken': '這個使用者名稱已被使用。請換一個。',
  'profile.name.error.reserved': '此名稱保留給 FluidEQ。請選擇其他名稱。',
  'profile.name.error.unreadable': '這個名稱含有看不見的字元。請重新輸入。',
  'profile.name.error.signedOut': '您已登出。請重新登入。',
  'profile.name.error.network': '無法連線到伺服器。請檢查您的連線並再試一次。',
  'profile.name.error.rejected': '伺服器拒絕了該名稱。請換一個。',
} satisfies Partial<Dictionary>;

export default profile;
