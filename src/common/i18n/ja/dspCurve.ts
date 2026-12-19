/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The Curve filter's card, on the DSP page and in the Gaming Lab alike
 * (Ivan, 2026-12-02, "One Curve filter"), and the rail's mark on a filter
 * changed since its preset was picked. In a file of its own, as the other
 * stages' are: `dsp.ts` is past the size this project allows.
 */
export default {
  'dsp.curve.title': 'カーブ',
  'dsp.curve.startFrom': 'ここから始める',
  'dsp.curve.startFromHint':
    'ジャンルプリセット、ゲーミングプロファイル、マイカーブのいずれかのカーブを読み込みます',
  'dsp.curve.group.presets': 'ジャンルプリセット',
  'dsp.curve.group.saved': 'あなたのプリセット',
  'dsp.curve.group.gaming': 'ゲーミングプロファイル',
  'dsp.curve.group.mine': 'マイカーブ',
  'dsp.curve.changedFrom': '{name} から変更',
  'dsp.curve.putBack': '{name} のカーブを元に戻す',
  'dsp.curve.strength': '強さ',
  'dsp.curve.addBand': 'バンドを追加',
  'dsp.curve.removeBand': 'バンドを削除',
  'dsp.curve.bands': 'カーブのバンド',
  'dsp.curve.empty':
    '再生中のカーブはありません。ジャンルプリセット、ゲーミングプロファイル、マイカーブのいずれかから始めてください。',
  'dsp.curve.descPlaying':
    '{name} の音色を、あなたの EQ の上に重ねて再生。点をドラッグして変更できます。',
  'dsp.curve.descChanged': '{name} の音色を変更済み。破線は元の {name} です。',
  'dsp.curve.descDraft':
    'コピーのカーブです。「プリセットを保存」を押すまで何も保存されません。',
  'dsp.curve.descGame':
    '{name}、このゲームのコピー。ここでの変更は {game} に残ります。',
  'dsp.curve.descNone':
    'プリセットやゲームの音色を、あなたの EQ の上に重ねて再生します。',
  'dsp.rail.changed': 'プリセットを選んでから変更されています',
};
