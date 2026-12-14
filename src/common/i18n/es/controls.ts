/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */
import type en from '../en/controls';

const controls: Record<keyof typeof en, string> = {
  'controls.title': 'Controles',
  'controls.open': 'Elegir los tiradores de los deslizadores y las perillas',
  'controls.back': 'Atrás',
  'controls.knobs': 'Perillas',
  'controls.fromStore': 'De la Tienda',
  'controls.size': 'Tamaño',
  'controls.size.s': 'Pequeño',
  'controls.size.m': 'Mediano',
  'controls.size.l': 'Grande',
  'controls.size.xl': 'Muy grande',
  'controls.pane': 'Textura',
  'controls.pane.pack': 'La suya',
  'controls.pane.app': 'La de la app',
  'controls.pane.none': 'Este deslizador no trae textura propia.',
  'controls.note':
    'La app y el reproductor compacto guardan cada uno su elección.',
  'controls.store': 'Más perillas y deslizadores en la Tienda',
  'controls.look.classic': 'Clásico',
};

export default controls;
