/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */
import type en from '../en/controls';

const controls: Record<keyof typeof en, string> = {
  'controls.title': 'Commandes',
  'controls.open': 'Choisir les poignées des curseurs et les boutons rotatifs',
  'controls.back': 'Retour',
  'controls.knobs': 'Boutons rotatifs',
  'controls.fromStore': 'De la Boutique',
  'controls.size': 'Taille',
  'controls.size.s': 'Petite',
  'controls.size.m': 'Moyenne',
  'controls.size.l': 'Grande',
  'controls.size.xl': 'Très grande',
  'controls.pane': 'Texture',
  'controls.pane.pack': 'La sienne',
  'controls.pane.app': 'Celle de l’app',
  'controls.pane.none': 'Ce curseur n’apporte pas de texture.',
  'controls.note':
    'L’application et le lecteur compact gardent chacun leur choix.',
  'controls.store': 'Plus de boutons et de curseurs dans la Boutique',
  'controls.look.classic': 'Classique',
};

export default controls;
