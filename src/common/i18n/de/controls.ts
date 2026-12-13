/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */
import type en from '../en/controls';

const controls: Record<keyof typeof en, string> = {
  'controls.title': 'Bedienelemente',
  'controls.open': 'Griffe der Schieberegler und Drehregler auswählen',
  'controls.back': 'Zurück',
  'controls.knobs': 'Drehregler',
  'controls.fromStore': 'Aus dem Shop',
  'controls.size': 'Größe',
  'controls.size.s': 'Klein',
  'controls.size.m': 'Mittel',
  'controls.size.l': 'Groß',
  'controls.size.xl': 'Sehr groß',
  'controls.note':
    'Die App und der kompakte Player merken sich jeweils ihre eigene Auswahl.',
  'controls.store': 'Weitere Drehregler und Schieberegler im Shop',
  'controls.look.classic': 'Klassisch',
};

export default controls;
