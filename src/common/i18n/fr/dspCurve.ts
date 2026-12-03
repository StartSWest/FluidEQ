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
  'dsp.curve.title': 'Courbe',
  'dsp.curve.startFrom': 'Partir de',
  'dsp.curve.startFromHint':
    'Charger la courbe d’un préréglage de genre, d’un profil gaming ou de l’une de Mes courbes',
  'dsp.curve.group.presets': 'Préréglages de genre',
  'dsp.curve.group.saved': 'Vos préréglages',
  'dsp.curve.group.gaming': 'Profils gaming',
  'dsp.curve.group.mine': 'Mes courbes',
  'dsp.curve.changedFrom': 'Modifiée depuis {name}',
  'dsp.curve.putBack': 'Remettre la courbe de {name} telle qu’elle était',
  'dsp.curve.strength': 'Intensité',
  'dsp.curve.addBand': 'Ajouter une bande',
  'dsp.curve.removeBand': 'Retirer la bande',
  'dsp.curve.bands': 'Bandes de la courbe',
  'dsp.curve.empty':
    'Aucune courbe ne joue. Partez d’un préréglage de genre, d’un profil gaming ou de l’une de Mes courbes.',
  'dsp.curve.descPlaying':
    'La couleur de {name}, jouée par-dessus Votre égaliseur. Faites glisser un point pour la changer.',
  'dsp.curve.descChanged':
    'La couleur de {name}, modifiée. La ligne en pointillés montre {name} d’origine.',
  'dsp.curve.descDraft':
    'La courbe de votre copie. Rien n’est gardé avant d’appuyer sur Enregistrer le préréglage.',
  'dsp.curve.descGame':
    '{name}, la copie de ce jeu. Ce que vous changez ici reste avec {game}.',
  'dsp.curve.descNone':
    'La couleur d’un préréglage ou d’un jeu, jouée par-dessus Votre égaliseur.',
  'dsp.rail.changed': 'Modifié depuis le choix du préréglage',
};
