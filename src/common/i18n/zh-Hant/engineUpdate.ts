/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { Dictionary } from '../en';

const engineUpdate = {
  'engineUpdate.title': '請更新 FluidEQ 的音訊引擎',
  'engineUpdate.body':
    '音訊引擎是 FluidEQ 中真正改變聲音的部分，而這台電腦上的並不是此版本的引擎。更新之前，部分聲音功能可能無法使用。Windows 會要求權限，聲音會中斷幾秒鐘。',
  'engineUpdate.action': '更新音訊引擎',
  'engineUpdate.running': '正在更新音訊引擎…',
  'engineUpdate.doneTitle': 'FluidEQ 的音訊引擎已是最新版本',
  'engineUpdate.doneBody':
    'Windows 音訊已使用新引擎重新啟動，你的輸出和 EQ 都保持原樣。如有應用程式仍然沒有聲音，請重新開啟它。',
  'engineUpdate.declined':
    'Windows 權限被拒絕，音訊引擎未更新。更新之前，部分聲音功能可能無法使用。',
  'engineUpdate.failed':
    '無法更新音訊引擎。更新之前，部分聲音功能可能無法使用。',
} satisfies Partial<Dictionary>;

export default engineUpdate;
