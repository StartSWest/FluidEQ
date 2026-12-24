/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { Dictionary } from '../en';

const troubleshoot = {
  'troubleshoot.title': '修復音訊問題',
  'troubleshoot.description':
    '從清單上方開始依序嘗試，有效就停下來。越往下影響越大，而第一項就能解決大多數問題。',
  'troubleshoot.footer':
    '全部試過還是不行？請使用同一選單中的 **{report}**：它會收集記錄，移除任何可識別您身分的內容，並在傳送之前讓您看到全部內容。',
  'troubleshoot.tried': '已試過',
  'troubleshoot.restart.title': '重新啟動 Windows 音訊',
  'troubleshoot.restart.when':
    '聲音停止了，或播放時圖表變成一條平線。這幾乎能解決所有情況，也是應該最先嘗試的方法。',
  'troubleshoot.restart.cost': '會有幾秒鐘沒有聲音。Windows 會要求權限。',
  'troubleshoot.apo.reselect.title': '在 Equalizer APO 中重新選擇您的裝置',
  'troubleshoot.apo.reselect.when':
    '某個裝置有等化效果，另一個卻沒有，或剛接上的耳機沒有作用。Equalizer APO 會個別附加到每個輸出，新裝置要等您勾選後才會附加。',
  'troubleshoot.apo.reselect.cost':
    '會開啟 Equalizer APO 的 Device Selector，之後需要重新啟動電腦。',
  'troubleshoot.apo.openSelector': '開啟 Device Selector',
  'troubleshoot.apo.mode.title': '嘗試其他安裝模式',
  'troubleshoot.apo.mode.when':
    '已在 Device Selector 中勾選裝置卻仍然沒有效果，或勾選後該裝置完全沒有聲音。Equalizer APO 可以用兩種方式附加到 Windows 音訊，有些硬體只支援其中一種。',
  'troubleshoot.apo.mode.cost':
    '需要重新啟動電腦。可以還原：用同樣的方式切換回來即可。',
  'troubleshoot.apo.mode.detail':
    '在 Device Selector 中開啟 **Troubleshooting options**。預設是安裝為 **APO**，適用於大多數電腦。另一種是 **Install as SFX/EFX**，適合驅動程式自帶效果的裝置，許多筆電和電競音效都屬於這類。如果裝置在勾選後停止運作，請先試試另一種模式，再判斷它是否無法等化。',
  'troubleshoot.apo.reinstall.title': '重新安裝 Equalizer APO',
  'troubleshoot.apo.reinstall.when':
    '前兩項都沒有作用，或 Windows 更新後等化器就不再運作。它的安裝程式也是修復工具：會重新註冊音訊元件，並再次開啟裝置清單。',
  'troubleshoot.apo.reinstall.cost':
    '需要系統管理員權限，之後需要重新啟動電腦。您的 FluidEQ 設定檔和預設組不受影響。',
  'troubleshoot.apo.readd.title': '移除裝置、重新啟動，再加回來',
  'troubleshoot.apo.readd.when':
    '僅在重新安裝後某個裝置仍不正常時使用。在 Device Selector 中取消勾選它，重新啟動電腦，再重新勾選並再次重新啟動。',
  'troubleshoot.apo.readd.cost': '需要重新啟動兩次。',
  'troubleshoot.apo.readd.detail':
    '重新啟動兩次並非迷信。Equalizer APO 是在電腦啟動時附加到音訊端點的，因此在 Windows 執行期間解除的裝置，會一直處於半附加狀態，直到重新啟動為止；若在那之前就加回來，等於把損壞的狀態原封不動地放回去。',
  'troubleshoot.engine.enable.title': '將 FluidEQ 引擎重新放回您的輸出',
  'troubleshoot.engine.enable.when':
    '某個裝置有等化效果，另一個卻沒有，或剛接上的耳機沒有作用。引擎會個別附加到每個輸出，而 Windows 更新可能會讓它從原本的輸出上脫離。',
  'troubleshoot.engine.permission':
    'Windows 會要求權限，音訊會短暫重新啟動。不需要重新開機。',
  'troubleshoot.engine.remove.title': '從此輸出移除 FluidEQ 引擎',
  'troubleshoot.engine.remove.when':
    '只有這個輸出有問題，而且以上方法都無法解決，或您想把它交還給其他音訊程式時使用。引擎會從 Windows 目前播放的輸出上移除，並恢復它所取代的內容。',
  'troubleshoot.engine.remove.cost':
    'Windows 會要求權限，音訊會短暫重新啟動。其他輸出不受影響，用上面的步驟即可將它放回。',
  'troubleshoot.engine.remove.action': '從此輸出移除',
} satisfies Partial<Dictionary>;

export default troubleshoot;
