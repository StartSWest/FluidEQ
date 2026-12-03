/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The Curve filter's card, on the DSP page and in the Gaming Lab alike
 * (Ivan, 2026-12-02, "One Curve filter"), and the rail's mark on a filter
 * changed since its preset was picked. In a file of its own, as the other
 * stages' are: `dsp.ts` is past the size this project allows.
 */
export default {
  'dsp.curve.title': '曲線',
  'dsp.curve.startFrom': '起點',
  'dsp.curve.startFromHint': '載入類型預設組、遊戲設定檔或我的曲線中的一條曲線',
  'dsp.curve.group.presets': '類型預設組',
  'dsp.curve.group.saved': '你的預設組',
  'dsp.curve.group.gaming': '遊戲設定檔',
  'dsp.curve.group.mine': '我的曲線',
  'dsp.curve.changedFrom': '改自 {name}',
  'dsp.curve.putBack': '把 {name} 的曲線恢復原樣',
  'dsp.curve.strength': '強度',
  'dsp.curve.addBand': '新增頻段',
  'dsp.curve.removeBand': '移除頻段',
  'dsp.curve.bands': '曲線的頻段',
  'dsp.curve.empty':
    '目前沒有曲線在播放。從類型預設組、遊戲設定檔或我的曲線開始。',
  'dsp.curve.descPlaying':
    '{name} 的音色，疊在你的 EQ 之上播放。拖曳圓點即可修改。',
  'dsp.curve.descChanged': '{name} 的音色，已修改。虛線是 {name} 原本的樣子。',
  'dsp.curve.descDraft':
    '你副本的曲線。按下「儲存預設組」之前不會保留任何內容。',
  'dsp.curve.descGame': '{name}，這個遊戲的副本。在這裡的修改會留在 {game}。',
  'dsp.curve.descNone': '預設組或遊戲的音色，疊在你的 EQ 之上播放。',
  'dsp.rail.changed': '選擇預設組後已修改',
};
