/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The knob EQ's page (`dsp.knobEq.*`), its five sound textures and its
 * profiles' names, in a file of their own as the Dynamics stage's are. Its
 * ranges, Gain, Freq and Texture are the words the rack already has
 * (`eq.tone.*`, `dsp.eq.gain`, `dsp.exciter.bandFreq`,
 * `dsp.exciter.texture`).
 */
export default {
  'dsp.knobEq.title': '旋钮均衡器',
  'dsp.knobEq.description':
    '凭耳朵调节的均衡器：低音、中音和高音各用旋钮，另有“质感”增添模拟音色。不增加延迟。',
  'dsp.knobEq.engineOld':
    '旋钮均衡器需要最新的 FluidEQ Engine。机架的其余部分正在播放；引擎更新后此滤波器即可工作。',
  'dsp.knobEq.focus': '聚焦',
  'dsp.knobEq.meters': '输出电平，左与右',
  'dsp.knobEq.voices': '声音质感',
  'dsp.knobEq.voice.valve': '电子管',
  'dsp.knobEq.voice.tape': '磁带',
  'dsp.knobEq.voice.iron': '铁芯',
  'dsp.knobEq.voice.transistor': '晶体管',
  'dsp.knobEq.voice.silk': '丝绸',
  'dsp.knobEq.voiceHint.valve': '温暖圆润：让人声和低音更厚实。',
  'dsp.knobEq.voiceHint.tape': '柔化峰值和生硬的高音，让混音更凝聚。',
  'dsp.knobEq.voiceHint.iron': '低音更有分量和冲击力，中音更密实。',
  'dsp.knobEq.voiceHint.transistor': '清晰有冲击：更多临场感和棱角。',
  'dsp.knobEq.voiceHint.silk': '最高频上一层细腻光泽：通透而不刺耳。',
  'dsp.knobEqPreset.warmVinyl': '温暖黑胶',
  'dsp.knobEqPreset.tapeDeck': '磁带卡座',
  'dsp.knobEqPreset.bigIron': '厚重铁芯',
  'dsp.knobEqPreset.radioVoice': '电台人声',
  'dsp.knobEqPreset.openAir': '开阔空气感',
  'dsp.knobEqPreset.loudness': '响度',
  'dsp.knobEqPreset.punchyBass': '有力低音',
};
