/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */
import type en from '../en/controls';

const controls: Record<keyof typeof en, string> = {
  'controls.title': '컨트롤',
  'controls.open': '슬라이더 핸들과 노브 선택',
  'controls.back': '뒤로',
  'controls.knobs': '노브',
  'controls.fromStore': '스토어에서',
  'controls.size': '크기',
  'controls.size.s': '작게',
  'controls.size.m': '보통',
  'controls.size.l': '크게',
  'controls.size.xl': '아주 크게',
  'controls.pane': '질감',
  'controls.pane.pack': '포함',
  'controls.pane.app': '앱 기본',
  'controls.pane.none': '이 슬라이더에는 자체 질감이 없습니다.',
  'controls.note': '앱과 컴팩트 플레이어는 각자 선택한 모양을 따로 기억합니다.',
  'controls.store': '스토어에서 노브와 슬라이더 더 보기',
  'controls.look.classic': '클래식',
};

export default controls;
