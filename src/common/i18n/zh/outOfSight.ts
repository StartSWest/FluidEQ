/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */
import type en from '../en/outOfSight';

const outOfSight: Record<keyof typeof en, string> = {
  'outOfSight.menu': '不在眼前时',
  'outOfSight.title': '当 {product} 不在眼前时',
  'outOfSight.system.name': '系统声音和媒体库',
  'outOfSight.system.why':
    '整个 EQ、每条曲线和 DSP 机架，与窗口打开时完全一样。',
  'outOfSight.always': '始终播放',
  'outOfSight.video.why': '视频需要窗口。',
  'outOfSight.karaoke.why': '歌词和音高需要窗口。',
  'outOfSight.ask': '询问我',
  'outOfSight.keep': '继续播放',
  'outOfSight.free': '停止并释放内存',
  'outOfSight.foot':
    '最小化或在托盘中时，{product} 会归还窗口的内存，并在你打开它时重新取回。',
  'outOfSight.card.what': '{name} · {product} 不在眼前',
  'outOfSight.card.video.title': '视频继续播放',
  'outOfSight.card.video.detail':
    '视频需要 {product} 的窗口，所以窗口留在内存中：{mb} MB。停止视频即可释放。它会停在你离开的位置。',
  'outOfSight.card.karaoke.title': '歌曲继续播放',
  'outOfSight.card.karaoke.detail':
    '歌词和你的音高需要 {product} 的窗口，所以窗口留在内存中：{mb} MB。停止歌曲即可释放。它会停在你离开的位置。',
  'outOfSight.card.free': '停止并释放 {mb} MB',
  'outOfSight.card.always': '不再询问',
  'outOfSight.card.foot': '可随时在菜单的“不在眼前时”中更改。',
};

export default outOfSight;
