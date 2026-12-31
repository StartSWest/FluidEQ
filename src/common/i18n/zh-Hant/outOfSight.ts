/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */
import type en from '../en/outOfSight';

const outOfSight: Record<keyof typeof en, string> = {
  'outOfSight.menu': '不在眼前時',
  'outOfSight.title': '當 {product} 不在眼前時',
  'outOfSight.system.name': '系統聲音和媒體庫',
  'outOfSight.system.why':
    '整個 EQ、每條曲線和 DSP 機架，與視窗開啟時完全一樣。',
  'outOfSight.always': '一律播放',
  'outOfSight.video.why': '影片需要視窗。',
  'outOfSight.karaoke.why': '歌詞和音高需要視窗。',
  'outOfSight.ask': '詢問我',
  'outOfSight.keep': '繼續播放',
  'outOfSight.free': '停止並釋放記憶體',
  'outOfSight.foot':
    '最小化或在系統匣中時，{product} 會歸還視窗的記憶體，並在你開啟它時重新取回。',
  'outOfSight.card.what': '{name} · {product} 不在眼前',
  'outOfSight.card.video.title': '影片繼續播放',
  'outOfSight.card.video.detail':
    '影片需要 {product} 的視窗，所以視窗留在記憶體中：{mb} MB。停止影片即可釋放。它會停在你離開的位置。',
  'outOfSight.card.karaoke.title': '歌曲繼續播放',
  'outOfSight.card.karaoke.detail':
    '歌詞和你的音高需要 {product} 的視窗，所以視窗留在記憶體中：{mb} MB。停止歌曲即可釋放。它會停在你離開的位置。',
  'outOfSight.card.free': '停止並釋放 {mb} MB',
  'outOfSight.card.always': '不再詢問',
  'outOfSight.card.foot': '可隨時在選單的「不在眼前時」中變更。',
};

export default outOfSight;
