/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */
import type en from '../en/outOfSight';

const outOfSight: Record<keyof typeof en, string> = {
  'outOfSight.menu': '見えないとき',
  'outOfSight.title': '{product} が見えないとき',
  'outOfSight.system.name': 'システムの音とライブラリ',
  'outOfSight.system.why':
    'EQ のすべて、すべてのカーブと DSP ラックが、ウィンドウを開いているときとまったく同じです。',
  'outOfSight.always': '常に再生',
  'outOfSight.video.why': '動画にはウィンドウが必要です。',
  'outOfSight.karaoke.why': '歌詞とピッチにはウィンドウが必要です。',
  'outOfSight.ask': '確認する',
  'outOfSight.keep': '再生を続ける',
  'outOfSight.free': '停止してメモリを解放',
  'outOfSight.foot':
    '最小化中またはトレイにあるとき、{product} はウィンドウのメモリを返し、開いたときに取り戻します。',
  'outOfSight.card.what': '{name} · {product} は見えていません',
  'outOfSight.card.video.title': '動画は再生を続けます',
  'outOfSight.card.video.detail':
    '動画には {product} のウィンドウが必要なため、ウィンドウはメモリに残ります: {mb} MB。解放するには動画を停止してください。停止した位置から再開できます。',
  'outOfSight.card.karaoke.title': '曲は再生を続けます',
  'outOfSight.card.karaoke.detail':
    '歌詞とあなたのピッチには {product} のウィンドウが必要なため、ウィンドウはメモリに残ります: {mb} MB。解放するには曲を停止してください。停止した位置から再開できます。',
  'outOfSight.card.free': '停止して {mb} MB を解放',
  'outOfSight.card.always': '今後は確認しない',
  'outOfSight.card.foot': 'メニューの「見えないとき」でいつでも変更できます。',
};

export default outOfSight;
