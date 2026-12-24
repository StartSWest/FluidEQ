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
  'dsp.knobEq.title': '旋鈕等化器',
  'dsp.knobEq.description':
    '憑耳朵調整的等化器：低音、中音和高音各用旋鈕，另有「紋理」增添類比音色。不增加延遲。',
  'dsp.knobEq.engineOld':
    '旋鈕等化器需要最新的 FluidEQ Engine。效果架的其餘部分正在播放；引擎更新後此濾波器即可運作。',
  'dsp.knobEq.focus': '聚焦',
  'dsp.knobEq.meters': '輸出電平，左與右',
  'dsp.knobEq.voices': '聲音紋理',
  'dsp.knobEq.voice.valve': '真空管',
  'dsp.knobEq.voice.tape': '磁帶',
  'dsp.knobEq.voice.iron': '鐵芯',
  'dsp.knobEq.voice.transistor': '電晶體',
  'dsp.knobEq.voice.silk': '絲綢',
  'dsp.knobEq.voiceHint.valve': '溫暖圓潤：讓人聲和低音更厚實。',
  'dsp.knobEq.voiceHint.tape': '柔化峰值和生硬的高音，讓混音更凝聚。',
  'dsp.knobEq.voiceHint.iron': '低音更有分量和衝擊力，中音更密實。',
  'dsp.knobEq.voiceHint.transistor': '清晰有衝擊：更多臨場感和稜角。',
  'dsp.knobEq.voiceHint.silk': '最高頻上一層細膩光澤：通透而不刺耳。',
  'dsp.knobEqPreset.warmVinyl': '溫暖黑膠',
  'dsp.knobEqPreset.tapeDeck': '磁帶卡座',
  'dsp.knobEqPreset.bigIron': '厚重鐵芯',
  'dsp.knobEqPreset.radioVoice': '電台人聲',
  'dsp.knobEqPreset.openAir': '開闊空氣感',
  'dsp.knobEqPreset.loudness': '響度',
  'dsp.knobEqPreset.punchyBass': '有力低音',
};
