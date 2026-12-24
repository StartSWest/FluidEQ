/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { Dictionary } from '../en';

const engineHealth = {
  'engineHealth.offTitle': 'FluidEQ 引擎未在 {device} 上執行',
  'engineHealth.offBody':
    '此輸出的聲音目前沒有經過您的 EQ。重新啟動 Windows 音訊通常就能讓引擎恢復，期間 FluidEQ 的其他功能仍可繼續使用。',
  'engineHealth.neverRanTitle': 'Windows 從未啟動過 FluidEQ 引擎',
  'engineHealth.neverRanBody':
    '引擎已安裝在 {device} 上，但 Windows 從未在那裡載入過它，因此重新啟動音訊也無法讓它恢復。FluidEQ 能處理的部分都已修正；如果仍然如此，就是您的安全軟體或音效卡驅動程式阻擋了它。這段期間由 Equalizer APO 處理您的聲音。',
  'engineHealth.bypassedTitle': '{device} 上的聲音沒有經過 FluidEQ',
  'engineHealth.bypassedBody':
    '引擎已安裝並為此輸出開啟，但 Windows 播放音樂時繞過了它，引擎完全沒有收到聲音。一個輸出有好幾個位置可以放置效果，Windows 會依串流類型選用不同的位置；FluidEQ 目前所在的位置，這段音樂不會經過。移到另一個位置需要一次 Windows 權限，聲音會中斷約一秒。',
  'engineHealth.tryAnotherSlot': '試試其他位置',
  'engineHealth.partlyOff': '部分關閉',
  'engineHealth.problemsTitle': '部分聲音沒有送達 {device}',
  'engineHealth.problem.convolution':
    '卷積已關閉：引擎無法載入脈衝響應。請試試其他檔案。',
  'engineHealth.problem.eq-phase':
    '線性相位 EQ 無法啟動；原本的濾波器會繼續運作。',
  'engineHealth.problem.graphic-eq': '圖形等化器已關閉：引擎無法建立它的曲線。',
  'engineHealth.problem.dsp-rack': 'DSP 效果已關閉：引擎無法啟動它們。',
  'engineHealth.problem.reload-failed':
    '您最近的變更未能載入，目前仍在使用前一次的設定。',
  'engineHealth.problem.unwatched': '引擎看不到您對此輸出所做的變更。',
  'engineHealth.problem.other': '引擎被要求執行的其他項目沒有在運作。',
  'engineHealth.engineIsOld':
    '這台電腦上安裝的 FluidEQ 引擎，並不是此版本 FluidEQ 所附的引擎。',
  'engineHealth.rackNeedsEngine':
    'DSP 效果在引擎內部執行，因此重新啟動 Windows 音訊只會再次啟動同一個引擎。改用 FluidEQ 自己的引擎才能修復：需要一次 Windows 權限，聲音會中斷約一秒。',
  'engineHealth.useApo': '使用 Equalizer APO…',
} satisfies Partial<Dictionary>;

export default engineHealth;
