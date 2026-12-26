/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Recorded rooms in the Room's page: the menu's group, its two dialogs, and
 * why a file somebody picked is no room (`dsp.room.recorded.*`).
 */
export default {
  'dsp.room.recorded.title': '实录房间',
  'dsp.room.recorded.mine': '我的房间',
  'dsp.room.recorded.library': '房间库',
  'dsp.room.recorded.hint': '真实的房间，和坐在里面的人听到的音箱声音一样。',
  'dsp.room.recorded.stereo': '立体声',
  'dsp.room.recorded.count': '{count} 只音箱',
  'dsp.room.recorded.own': '你自己的录音',
  'dsp.room.recorded.where': '地点',
  'dsp.room.recorded.speakers': '音箱',
  'dsp.room.recorded.reverb': '混响',
  'dsp.room.recorded.recordedWith': '录音设备',
  'dsp.room.recorded.credit': '作者',
  'dsp.room.recorded.adapted': '{names}。已为 FluidEQ 调整。',
  'dsp.room.recorded.licence': '许可证',
  'dsp.room.recorded.use': '使用这个房间',
  'dsp.room.recorded.pickFiles': '选择文件',
  'dsp.room.recorded.pickFolder': '选择文件夹',
  'dsp.room.recorded.pickHint':
    'WAV 文件、装有它们的文件夹、HeSuVi 或 Impulcifer 的文件，或 Equalizer APO 的配置。',
  'dsp.room.recorded.empty': '你还没有自己的房间',
  'dsp.room.recorded.mirrored': '由对侧音箱生成',
  'dsp.room.recorded.leftOut': '这份配置里的均衡器不属于房间，没有带入。',
  'dsp.room.recorded.name': '名称',
  'dsp.room.recorded.dummyHead': '人工头',
  'dsp.room.recorded.ownEars': '我自己的耳朵，耳机已校正',
  'dsp.room.recorded.save': '保存并使用',
  'dsp.room.recorded.remove': '移除',
  'dsp.room.recorded.doubled': '这个房间已经校正了你的耳机，而耳机校正也开着。',
  'dsp.room.recorded.resting':
    '距离、大小、墙面、头部和音箱的位置都由录音决定。',
  'dsp.room.recorded.missing': '找不到这个房间的录音',
  'dsp.room.recorded.engineOld':
    '实录房间需要最新的 FluidEQ Engine。引擎更新后房间就会启用。',
  'dsp.room.recorded.refused.oneEar':
    '这个文件每只音箱只有一个声道。房间需要两个：每只耳朵一个。',
  'dsp.room.recorded.refused.channels':
    '这个文件的声道数不符合 FluidEQ 认识的任何房间格式。',
  'dsp.room.recorded.refused.mixed':
    '这些文件不属于同一个房间：采样率或声道不一致。',
  'dsp.room.recorded.refused.noFront': '这份录音里没有前方的一对音箱。',
  'dsp.room.recorded.refused.noRoom': '这份配置不构成房间。',
  'dsp.room.recorded.refused.network':
    '这份配置指向网络上的文件，FluidEQ 不会打开它。',
  'dsp.room.recorded.refused.missingFile': '这个房间需要的一个文件不在原位。',
  'dsp.room.recorded.refused.noFiles': '这里没有 WAV 文件。',
  'dsp.room.recorded.refused.tooLarge': '文件太大，不可能是房间。',
};
