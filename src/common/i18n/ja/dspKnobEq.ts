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
  'dsp.knobEq.title': 'ノブEQ',
  'dsp.knobEq.description':
    '耳で合わせるイコライザーです。低域・中域・高域をノブで操作し、質感でアナログの色づけを加えます。遅延は加わりません。',
  'dsp.knobEq.engineOld':
    'ノブEQには最新の FluidEQ Engine が必要です。ラックの他の部分は鳴っています。エンジンを更新するとこのフィルターが動き始めます。',
  'dsp.knobEq.focus': 'フォーカス',
  'dsp.knobEq.meters': '出力レベル（左右）',
  'dsp.knobEq.voices': 'サウンドの質感',
  'dsp.knobEq.voice.valve': '真空管',
  'dsp.knobEq.voice.tape': 'テープ',
  'dsp.knobEq.voice.iron': 'アイアン',
  'dsp.knobEq.voice.transistor': 'トランジスタ',
  'dsp.knobEq.voice.silk': 'シルク',
  'dsp.knobEq.voiceHint.valve': '暖かく丸い音。声と低域に厚みが出ます。',
  'dsp.knobEq.voiceHint.tape':
    'ピークと硬い高域をやわらげ、ミックスをまとめます。',
  'dsp.knobEq.voiceHint.iron': '低域に重みとパンチ、中域は密に。',
  'dsp.knobEq.voiceHint.transistor':
    'くっきりしてアタックがある音。存在感とエッジが増します。',
  'dsp.knobEq.voiceHint.silk': '最上域に細やかな艶。硬さのない空気感です。',
  'dsp.knobEqPreset.warmVinyl': 'ウォームなレコード',
  'dsp.knobEqPreset.tapeDeck': 'テープデッキ',
  'dsp.knobEqPreset.bigIron': 'ヘビーアイアン',
  'dsp.knobEqPreset.radioVoice': 'ラジオボイス',
  'dsp.knobEqPreset.openAir': 'オープンエア',
  'dsp.knobEqPreset.loudness': 'ラウドネス',
  'dsp.knobEqPreset.punchyBass': 'パンチのある低域',
};
