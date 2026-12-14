/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */
import type en from '../en/controls';

const controls: Record<keyof typeof en, string> = {
  'controls.title': 'Элементы управления',
  'controls.open': 'Выбрать ручки ползунков и регуляторы',
  'controls.back': 'Назад',
  'controls.knobs': 'Регуляторы',
  'controls.fromStore': 'Из магазина',
  'controls.size': 'Размер',
  'controls.size.s': 'Маленький',
  'controls.size.m': 'Средний',
  'controls.size.l': 'Большой',
  'controls.size.xl': 'Очень большой',
  'controls.pane': 'Текстура',
  'controls.pane.pack': 'Своя',
  'controls.pane.app': 'Как в приложении',
  'controls.pane.none': 'У этого ползунка нет своей текстуры.',
  'controls.note': 'Приложение и компактный плеер хранят каждый свой выбор.',
  'controls.store': 'Больше регуляторов и ползунков в «Магазине»',
  'controls.look.classic': 'Классика',
};

export default controls;
