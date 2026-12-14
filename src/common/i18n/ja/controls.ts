/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */
import type en from '../en/controls';

const controls: Record<keyof typeof en, string> = {
  'controls.title': 'コントロール',
  'controls.open': 'スライダーのつまみとノブを選ぶ',
  'controls.back': '戻る',
  'controls.knobs': 'ノブ',
  'controls.fromStore': 'ストアから',
  'controls.size': 'サイズ',
  'controls.size.s': '小',
  'controls.size.m': '中',
  'controls.size.l': '大',
  'controls.size.xl': '特大',
  'controls.pane': 'テクスチャ',
  'controls.pane.pack': '付属',
  'controls.pane.app': 'アプリ標準',
  'controls.pane.none': 'このスライダーには専用のテクスチャがありません。',
  'controls.note':
    'アプリとコンパクトプレーヤーは、それぞれの選択を保持します。',
  'controls.store': 'ストアでノブとスライダーをもっと見る',
  'controls.look.classic': 'クラシック',
};

export default controls;
