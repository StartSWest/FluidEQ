/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */
import type en from '../en/controls';

const controls: Record<keyof typeof en, string> = {
  'controls.title': '控件',
  'controls.open': '选择滑块把手和旋钮',
  'controls.back': '返回',
  'controls.knobs': '旋钮',
  'controls.fromStore': '来自商店',
  'controls.size': '大小',
  'controls.size.s': '小',
  'controls.size.m': '中',
  'controls.size.l': '大',
  'controls.size.xl': '特大',
  'controls.pane': '纹理',
  'controls.pane.pack': '自带',
  'controls.pane.app': '应用默认',
  'controls.pane.none': '此滑块没有自带纹理。',
  'controls.note': '完整界面和迷你播放器各自保存自己的选择。',
  'controls.store': '在商店里看更多旋钮和滑块',
  'controls.look.classic': '经典',
};

export default controls;
