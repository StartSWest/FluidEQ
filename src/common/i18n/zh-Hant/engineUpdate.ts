/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { Dictionary } from '../en';

const engineUpdate = {
  'engineUpdate.title': '新的 FluidEQ 引擎已準備就緒',
  'engineUpdate.body':
    '此版本的 FluidEQ 附有更新的音訊引擎。安裝時 Windows 會要求權限，音訊會重新啟動，中斷幾秒鐘。',
  'engineUpdate.action': '更新引擎',
  'engineUpdate.running': '正在更新引擎…',
  'engineUpdate.doneTitle': 'FluidEQ 引擎已是最新版本',
  'engineUpdate.doneBody':
    'Windows 音訊已使用新引擎重新啟動，您的輸出和 EQ 都保持原樣。如有應用程式仍然沒有聲音，請重新開啟它。',
  'engineUpdate.declined':
    'Windows 權限被拒絕，因此仍由原本的引擎播放您的 EQ。',
  'engineUpdate.failed': '無法更新引擎，因此仍由原本的引擎播放您的 EQ。',
} satisfies Partial<Dictionary>;

export default engineUpdate;
