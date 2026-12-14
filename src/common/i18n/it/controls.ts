/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */
import type en from '../en/controls';

const controls: Record<keyof typeof en, string> = {
  'controls.title': 'Controlli',
  'controls.open': 'Scegli le maniglie dei cursori e le manopole',
  'controls.back': 'Indietro',
  'controls.knobs': 'Manopole',
  'controls.fromStore': 'Dal Negozio',
  'controls.size': 'Dimensione',
  'controls.size.s': 'Piccola',
  'controls.size.m': 'Media',
  'controls.size.l': 'Grande',
  'controls.size.xl': 'Molto grande',
  'controls.pane': 'Texture',
  'controls.pane.pack': 'La sua',
  'controls.pane.app': 'Quella dell’app',
  'controls.pane.none': 'Questo cursore non porta una texture propria.',
  'controls.note':
    'L’app e il lettore compatto conservano ciascuno la propria scelta.',
  'controls.store': 'Altre manopole e cursori nel Negozio',
  'controls.look.classic': 'Classico',
};

export default controls;
