/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */
import type en from '../en/controls';

const controls: Record<keyof typeof en, string> = {
  'controls.title': 'Controles',
  'controls.open': 'Escolher as alças dos deslizantes e os botões giratórios',
  'controls.back': 'Voltar',
  'controls.knobs': 'Botões giratórios',
  'controls.fromStore': 'Da Loja',
  'controls.size': 'Tamanho',
  'controls.size.s': 'Pequeno',
  'controls.size.m': 'Médio',
  'controls.size.l': 'Grande',
  'controls.size.xl': 'Muito grande',
  'controls.pane': 'Textura',
  'controls.pane.pack': 'A dele',
  'controls.pane.app': 'A do app',
  'controls.pane.none': 'Este deslizante não traz textura própria.',
  'controls.note': 'O app e o player compacto guardam cada um a sua escolha.',
  'controls.store': 'Mais botões e deslizantes na Loja',
  'controls.look.classic': 'Clássico',
};

export default controls;
