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
  'dsp.dialogue.title': '对白',
  'dsp.dialogue.description':
    '让电影的人声始终盖过爆炸、音乐和音效，以人声本身为基准，你不用再来回调音量。',
  'dsp.dialogue.engineOld':
    '对白需要最新的 FluidEQ Engine。机架的其余部分正在播放；引擎更新后此滤镜即开始工作。',
  'dsp.dialogue.picture': '旋钮对一分钟电影的作用',
  'dsp.dialogue.voices': '人声',
  'dsp.dialogue.ceiling': '最响 +{db} dB',
  'dsp.dialogue.asMixed': '原始混音',
  'dsp.dialogue.asHeard': '你听到的',
  'dsp.dialogue.clarity': '清晰度',
  'dsp.dialogue.clarityTitle': '有人说话时',
  'dsp.dialogue.clarityHint': '其余声音都会让开',
  'dsp.dialogue.clarityFigure': '−{db} dB',
  'dsp.dialogue.guard': '压制',
  'dsp.dialogue.guardTitle': '响亮的瞬间',
  'dsp.dialogue.guardHint': '超过人声绝不多于此值',
  'dsp.dialogue.guardFigure': '+{db} dB',
  'dsp.dialogue.ai': 'AI 人声',
  'dsp.dialogue.aiHint':
    '用人声模型找出人声，让音乐和爆炸让开两倍，而不会把人声一起压下去。会占用更多处理器，声音约延迟 90 ms。',
  'dsp.dialogue.aiMissing':
    '需要人声模型，即降噪的“人声”模块所用的 10 MB 下载。它在这台电脑上运行，不会发送任何内容。',
  'dsp.dialogue.isolate': '仅人声',
  'dsp.dialogue.isolateHint': '只听此滤镜找到的人声',
  'dsp.dialoguePreset.movie': '影院',
  'dsp.dialoguePreset.dubbed': '配音电影',
  'dsp.dialoguePreset.night': '夜间',
  'dsp.dialoguePreset.gentle': '剧集',
  'help.dsp.dialogue': '让电影的人声始终盖过爆炸和音乐。',
};
