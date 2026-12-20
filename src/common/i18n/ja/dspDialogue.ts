/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Dialogue's page (`dsp.dialogue.*`), its profiles' names and its line in
 * Help's DSP list, in a file of their own as the knob EQ's are. The voice
 * model's download says the words the Denoise card already has
 * (`dsp.denoise.voiceDownload` and the two beside it).
 */
export default {
  'dsp.dialogue.title': 'ダイアログ',
  'dsp.dialogue.description':
    '映画の声を爆発や音楽、効果音より上に保ちます。基準は声そのものなので、音量を上げ下げする必要がありません。',
  'dsp.dialogue.engineOld':
    'ダイアログには最新の FluidEQ Engine が必要です。ラックの他の部分は再生中です。エンジンを更新するとこのフィルターが動き始めます。',
  'dsp.dialogue.picture': 'ダイヤルが映画の1分間に与える効果',
  'dsp.dialogue.voices': '声',
  'dsp.dialogue.ceiling': '最大 +{db} dB',
  'dsp.dialogue.asMixed': 'ミックスのまま',
  'dsp.dialogue.asHeard': '聞こえ方',
  'dsp.dialogue.clarity': '明瞭さ',
  'dsp.dialogue.clarityTitle': '誰かが話している間',
  'dsp.dialogue.clarityHint': 'それ以外の音が下がります',
  'dsp.dialogue.clarityFigure': '−{db} dB',
  'dsp.dialogue.guard': 'ガード',
  'dsp.dialogue.guardTitle': '大きな音',
  'dsp.dialogue.guardHint': '声をこれ以上超えません',
  'dsp.dialogue.guardFigure': '+{db} dB',
  'dsp.dialogue.ai': 'AI ボイス',
  'dsp.dialogue.aiHint':
    '音声モデルで声を見つけるので、音楽や爆発を声ごと下げることなく2倍まで下げられます。プロセッサーをより多く使い、音が約90 ms遅れます。',
  'dsp.dialogue.aiMissing':
    '音声モデルが必要です。ノイズ除去の「音声」モジュールが使う10 MBのダウンロードです。このPC上で動作し、どこにも送信されません。',
  'dsp.dialogue.isolate': '声だけ',
  'dsp.dialogue.isolateHint': 'このフィルターが見つけた声だけを聞きます',
  'dsp.dialoguePreset.movie': '映画',
  'dsp.dialoguePreset.dubbed': '吹き替え映画',
  'dsp.dialoguePreset.night': '夜',
  'dsp.dialoguePreset.gentle': 'ドラマ',
  'help.dsp.dialogue': '映画の声を爆発や音楽より上に保ちます。',
};
