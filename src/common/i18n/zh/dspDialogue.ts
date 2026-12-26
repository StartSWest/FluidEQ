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
  'help.dialogue.title': '对白：听清电影里的人声',
  'help.dialogue.intro':
    '对白让电影的人声始终盖过爆炸、音乐和音效。它以人声本身为基准衡量响亮的场面，你不用再来回调音量。',
  'help.dialogue.steps':
    '打开 DSP → 对白，启用它并选择配置：影院、配音电影、夜间或剧集。“影院”和“影院 · 房间”预设会自动启用它。\n提高 清晰度，直到每句话都容易听懂：它决定有人说话时其他声音退后多少。\n如果爆炸声仍然突兀，提高 压制：它决定响亮的场面最多可以比人声高多少。\n打开 仅人声，听听滤镜把哪些声音当作人声，然后关闭它。\n想分离得更干净，下载人声模型并打开 AI 人声。它会占用更多处理器，并使声音延迟约 90 毫秒。',
  'help.dialogue.tip':
    '如果背景声听起来忽大忽小，降低 清晰度。对白适合电影和剧集；听音乐时请保持关闭。',
  'help.dialogue.keywords':
    '对白, 人声, 说话, 电影, 影院, 配音, 爆炸, 音效, 音量, 夜间, 剧集, 清晰度, 压制, ai 人声, dialogue',
};
