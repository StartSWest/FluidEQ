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
  'dsp.curve.title': '曲线',
  'dsp.curve.startFrom': '起点',
  'dsp.curve.startFromHint': '载入类型预设、游戏配置或我的曲线中的一条曲线',
  'dsp.curve.group.presets': '类型预设',
  'dsp.curve.group.saved': '你的预设',
  'dsp.curve.group.gaming': '游戏配置',
  'dsp.curve.group.mine': '我的曲线',
  'dsp.curve.changedFrom': '改自 {name}',
  'dsp.curve.putBack': '把 {name} 的曲线恢复原样',
  'dsp.curve.strength': '强度',
  'dsp.curve.addBand': '添加频段',
  'dsp.curve.removeBand': '移除频段',
  'dsp.curve.bands': '曲线的频段',
  'dsp.curve.empty': '当前没有曲线在播放。从类型预设、游戏配置或我的曲线开始。',
  'dsp.curve.descPlaying':
    '{name} 的音色，叠在你的均衡 之上播放。拖动圆点即可修改。',
  'dsp.curve.descChanged': '{name} 的音色，已修改。虚线是 {name} 原来的样子。',
  'dsp.curve.descDraft': '你副本的曲线。按下“保存预设”之前不会保留任何内容。',
  'dsp.curve.descGame': '{name}，这个游戏的副本。在这里的修改会留在 {game}。',
  'dsp.curve.descNone': '预设或游戏的音色，叠在你的均衡 之上播放。',
  'dsp.rail.changed': '选择预设后已修改',
};
