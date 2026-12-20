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
  'features.preset.audio': '仅音频处理',
  'features.preset.headphone': '仅耳机均衡器',
  'features.preset.own': '你的自定义选择',
  'features.fixed': '均衡器和音频引擎',
  'features.always': '始终开启',
  'features.stops.dsp': '关闭：DSP 效果不再处理声音',
  'features.stops.mic': '关闭：你的麦克风声音不带效果',
  'features.stops.games': '关闭：不再监视打开了哪个游戏',
  'features.stops.library': '关闭：不扫描音乐文件夹，也没有播放器',
  'features.stops.karaoke': '关闭：不分离歌曲，也没有舞台',
  'features.stops.video': '关闭：内置浏览器不会启动',
  'features.stops.share': '关闭：没有网络连接，也没有共享服务',
  'features.offFree': '关闭：不占用任何资源',
  'features.welcome.eyebrow': '欢迎使用 {product}',
  'features.welcome.title': '你打算用它做什么？',
  'features.welcome.body':
    '关闭的部分不占用标签页、内存或处理器时间。均衡器和音频引擎始终开启。你可以随时在主菜单中更改。',
  'features.welcome.each': '逐个选择',
  'features.welcome.start': '开始',
  'features.preset.player': '声音和播放器',
  'features.presetFor.everything': '完整的 FluidEQ：所有部分开启',
  'features.presetFor.player': '用于听音乐：全部声音、媒体库和卡拉OK',
  'features.presetFor.audio':
    '用于调整每个程序的声音：均衡器、DSP、麦克风和游戏实验室',
  'features.presetFor.headphone': '只为校正耳机：仅均衡器',
  'features.dspOff.hint': 'DSP 已关闭：{rack}',
  'features.dspOff.notes':
    'DSP 已关闭，所以此预设的效果架没有播放。它的曲线仍在主均衡器中播放。',
  'features.dspOff.turnOn': '开启 DSP 获得完整声音',
  'features.dspOff.editing':
    'DSP 已关闭：你只在编辑曲线。效果架保持不变，留待 DSP 开启时使用。',
  'features.dspOff.browse': '浏览预设',
};
