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
  'dsp.dialogue.title': '對白',
  'dsp.dialogue.description':
    '讓電影的人聲始終蓋過爆炸、音樂和音效，以人聲本身為基準，你不用再來回調音量。',
  'dsp.dialogue.engineOld':
    '對白需要最新的 FluidEQ Engine。機架的其餘部分正在播放；引擎更新後此濾鏡即開始運作。',
  'dsp.dialogue.picture': '旋鈕對一分鐘電影的作用',
  'dsp.dialogue.voices': '人聲',
  'dsp.dialogue.ceiling': '最響 +{db} dB',
  'dsp.dialogue.asMixed': '原始混音',
  'dsp.dialogue.asHeard': '你聽到的',
  'dsp.dialogue.clarity': '清晰度',
  'dsp.dialogue.clarityTitle': '有人說話時',
  'dsp.dialogue.clarityHint': '其餘聲音都會讓開',
  'dsp.dialogue.clarityFigure': '−{db} dB',
  'dsp.dialogue.guard': '壓制',
  'dsp.dialogue.guardTitle': '響亮的瞬間',
  'dsp.dialogue.guardHint': '超過人聲絕不多於此值',
  'dsp.dialogue.guardFigure': '+{db} dB',
  'dsp.dialogue.ai': 'AI 人聲',
  'dsp.dialogue.aiHint':
    '用語音模型找出人聲，讓音樂和爆炸讓開兩倍，而不會把人聲一起壓下去。會使用更多處理器，聲音約延遲 90 ms。',
  'dsp.dialogue.aiMissing':
    '需要語音模型，即去噪的「語音」模組所用的 10 MB 下載。它在這台電腦上執行，不會傳送任何內容。',
  'dsp.dialogue.isolate': '僅人聲',
  'dsp.dialogue.isolateHint': '只聽此濾鏡找到的人聲',
  'dsp.dialoguePreset.movie': '電影',
  'dsp.dialoguePreset.dubbed': '配音電影',
  'dsp.dialoguePreset.night': '夜間',
  'dsp.dialoguePreset.gentle': '影集',
  'help.dsp.dialogue': '讓電影的人聲始終蓋過爆炸和音樂。',
};
