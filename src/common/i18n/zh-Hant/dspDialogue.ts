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
  'help.dialogue.title': '對白：聽清電影裡的人聲',
  'help.dialogue.intro':
    '對白讓電影的人聲始終蓋過爆炸、音樂和音效。它以人聲本身為基準衡量響亮的場面，你不用再來回調音量。',
  'help.dialogue.steps':
    '開啟 DSP → 對白，啟用它並選擇設定檔：電影、配音電影、夜間或影集。「電影」和「電影 · 聆聽室」預設會自動啟用它。\n提高 清晰度，直到每句話都容易聽懂：它決定有人說話時其他聲音退後多少。\n如果爆炸聲仍然突兀，提高 壓制：它決定響亮的場面最多可以比人聲高多少。\n開啟 僅人聲，聽聽濾鏡把哪些聲音當作人聲，然後關閉它。\n想分離得更乾淨，下載人聲模型並開啟 AI 人聲。它會佔用更多處理器，並使聲音延遲約 90 毫秒。',
  'help.dialogue.tip':
    '如果背景聲聽起來忽大忽小，降低 清晰度。對白適合電影和影集；聽音樂時請保持關閉。',
  'help.dialogue.keywords':
    '對白, 人聲, 說話, 電影, 配音, 爆炸, 音效, 音量, 夜間, 影集, 清晰度, 壓制, ai 人聲, dialogue',
};
