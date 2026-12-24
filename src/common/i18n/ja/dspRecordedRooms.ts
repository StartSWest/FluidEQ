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
  'dsp.room.recorded.title': '録音されたルーム',
  'dsp.room.recorded.mine': 'マイルーム',
  'dsp.room.recorded.library': 'ルームライブラリ',
  'dsp.room.recorded.hint':
    '実在の部屋を、そこに座った人の耳に届いたスピーカーの音のまま。',
  'dsp.room.recorded.stereo': 'ステレオ',
  'dsp.room.recorded.count': 'スピーカー {count} 本',
  'dsp.room.recorded.own': '自分の録音',
  'dsp.room.recorded.where': '場所',
  'dsp.room.recorded.speakers': 'スピーカー',
  'dsp.room.recorded.reverb': '残響',
  'dsp.room.recorded.recordedWith': '録音に使ったもの',
  'dsp.room.recorded.credit': '作者',
  'dsp.room.recorded.adapted': '{names}。FluidEQ 用に調整。',
  'dsp.room.recorded.licence': 'ライセンス',
  'dsp.room.recorded.use': 'このルームを使う',
  'dsp.room.recorded.pickFiles': 'ファイルを選ぶ',
  'dsp.room.recorded.pickFolder': 'フォルダーを選ぶ',
  'dsp.room.recorded.pickHint':
    'WAV ファイル、それが入ったフォルダー、HeSuVi や Impulcifer のファイル、または Equalizer APO の設定。',
  'dsp.room.recorded.empty': '自分のルームはまだありません',
  'dsp.room.recorded.mirrored': '反対側のスピーカーから作成',
  'dsp.room.recorded.leftOut':
    'この設定のイコライザーはルームの一部ではないため、含めていません。',
  'dsp.room.recorded.name': '名前',
  'dsp.room.recorded.dummyHead': 'ダミーヘッド',
  'dsp.room.recorded.ownEars': '自分の耳（ヘッドホン補正済み）',
  'dsp.room.recorded.save': '保存して使う',
  'dsp.room.recorded.remove': '削除',
  'dsp.room.recorded.doubled':
    'このルームにはすでにヘッドホンの補正が入っていますが、ヘッドホン補正もオンになっています。',
  'dsp.room.recorded.resting':
    '距離、サイズ、壁、頭、スピーカーの位置は録音で決まっています。',
  'dsp.room.recorded.missing': 'このルームの録音が見つかりません',
  'dsp.room.recorded.engineOld':
    '録音されたルームには最新の FluidEQ Engine が必要です。エンジンを更新するとルームが始まります。',
  'dsp.room.recorded.refused.oneEar':
    'このファイルはスピーカーごとに 1 チャンネルしかありません。ルームには左右の耳用に 2 つ必要です。',
  'dsp.room.recorded.refused.channels':
    'このファイルのチャンネル数は、FluidEQ が扱えるルームの形式に合いません。',
  'dsp.room.recorded.refused.mixed':
    'これらのファイルは同じルームのものではありません。サンプルレートかチャンネルが違います。',
  'dsp.room.recorded.refused.noFront':
    'この録音には前方のスピーカーのペアがありません。',
  'dsp.room.recorded.refused.noRoom': 'この設定はルームになりません。',
  'dsp.room.recorded.refused.network':
    'この設定はネットワーク上のファイルを指しています。FluidEQ はそれを開きません。',
  'dsp.room.recorded.refused.missingFile':
    'このルームに必要なファイルが、あるべき場所にありません。',
  'dsp.room.recorded.refused.noFiles': 'ここに WAV ファイルはありません。',
  'dsp.room.recorded.refused.tooLarge': 'ルームとしては大きすぎます。',
};
