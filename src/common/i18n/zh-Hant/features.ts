/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The main menu's Features column and the first launch's choice of parts
 * (`common/features.ts`): which parts of FluidEQ run, and what each one
 * stops when it is switched off.
 */
export default {
  'features.title': '功能',
  'features.preset.everything': '全部',
  'features.preset.audio': '僅音訊處理',
  'features.preset.headphone': '僅耳機 EQ',
  'features.preset.own': '你的自訂選擇',
  'features.fixed': 'EQ 與音訊引擎',
  'features.always': '永遠開啟',
  'features.stops.dsp': '關閉：DSP 效果不再處理聲音',
  'features.stops.mic': '關閉：你的麥克風聲音不帶效果',
  'features.stops.games': '關閉：不再監看開啟了哪個遊戲',
  'features.stops.library': '關閉：不掃描音樂資料夾，也沒有播放器',
  'features.stops.karaoke': '關閉：不分離歌曲，也沒有舞台',
  'features.stops.video': '關閉：內建瀏覽器不會啟動',
  'features.stops.share': '關閉：沒有網路連線，也沒有分享服務',
  'features.offFree': '關閉：不佔用任何資源',
  'features.welcome.eyebrow': '歡迎使用 {product}',
  'features.welcome.title': '你打算用它做什麼？',
  'features.welcome.body':
    '關閉的部分不佔用分頁、記憶體或處理器時間。EQ 與音訊引擎永遠開啟。你可以隨時在主選單中更改。',
  'features.welcome.each': '逐一選擇',
  'features.welcome.start': '開始',
  'features.preset.player': '聲音與播放器',
  'features.presetFor.everything': '完整的 FluidEQ：所有部分開啟',
  'features.presetFor.player': '用於聽音樂：全部聲音、媒體庫和卡拉 OK',
  'features.presetFor.audio':
    '用於調整每個程式的聲音：EQ、DSP、麥克風和遊戲實驗室',
  'features.presetFor.headphone': '只為校正耳機：僅 EQ',
  'features.dspOff.hint': 'DSP 已關閉：{rack}',
  'features.dspOff.notes':
    'DSP 已關閉，所以此預設組的效果架沒有播放。它的曲線仍在主 EQ 中播放。',
  'features.dspOff.turnOn': '開啟 DSP 以獲得完整聲音',
  'features.dspOff.editing':
    'DSP 已關閉：你只在編輯曲線。效果架保持不變，留待 DSP 開啟時使用。',
  'features.dspOff.browse': '瀏覽預設組',
};
