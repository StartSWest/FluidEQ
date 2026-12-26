/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { Dictionary } from '../en';

const genre = {
  'genre.notes.eyebrow': '曲風說明',
  'genre.notes.fixedMaximizer':
    '在原始電平上套用固定增益，並將峰值限制在 −1 dBTP。',
  'genre.notes.about': '關於 {name}',
  'genre.notes.aboutShort': '關於',
  'genre.notes.full': '完整說明',
  'genre.notes.close': '關閉',
  'genre.notes.sound': '聲音特色',
  'genre.notes.curve': '為何使用這條曲線',
  'genre.notes.rack': '效果架的作用',
  'genre.notes.on': '開啟',
  'genre.notes.leftOff': '保持關閉',
  'genre.notes.measured': '以 {count} 首歌曲測量',
  'genre.notes.louder': '比關閉 DSP 時大聲',
  'genre.notes.quieter': '比關閉 DSP 時小聲',
  'genre.notes.peak': '最高峰值，絕不削波',
  'genre.notes.none': '無',
  'genre.notes.distortion': '增加的失真',
  'genre.notes.byDesign': '刻意設計',
  'genre.notes.harmonics': '來自{stage}的諧波',
  'genre.notes.listen': '聆聽重點',
  'genre.notes.research': '參考資料：{sources}',
  'genre.notes.curveLabel': '{name} 的曲線',
  'genre.notes.pinOpen': '按一下即可查看 {name} 的完整說明',
  'genre.notes.hint': '將游標移到曲風上，看看它為何有這樣的聲音。',
} satisfies Partial<Dictionary>;

export default genre;
