/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The main menu's Features column and the first launch's choice of parts
 * (`common/features.ts`): which parts of FluidEQ run, and what each one
 * stops when it is switched off.
 */
export default {
  'features.title': 'Fonctions',
  'features.preset.everything': 'Tout',
  'features.preset.audio': 'Traitement audio seulement',
  'features.preset.headphone': 'Égaliseur du casque seulement',
  'features.preset.own': 'Votre propre choix',
  'features.fixed': 'Égaliseur et moteur audio',
  'features.always': 'Toujours actifs',
  'features.stops.dsp': 'Désactivé : les effets DSP ne traitent plus le son',
  'features.stops.mic': 'Désactivé : votre micro s’entend sans ses effets',
  'features.stops.games': 'Désactivé : rien ne surveille quel jeu est ouvert',
  'features.stops.library':
    'Désactivé : aucune analyse des dossiers de musique, aucun lecteur',
  'features.stops.karaoke':
    'Désactivé : aucune séparation des morceaux, aucune scène',
  'features.stops.video':
    'Désactivé : son navigateur intégré ne démarre jamais',
  'features.stops.share':
    'Désactivé : aucune connexion réseau, aucun service de partage',
  'features.offFree': 'Désactivé : ne coûte rien',
  'features.welcome.eyebrow': 'Bienvenue dans {product}',
  'features.welcome.title': 'À quoi allez-vous l’utiliser ?',
  'features.welcome.body':
    'Ce que vous laissez désactivé n’occupe ni onglet, ni mémoire, ni temps processeur. L’égaliseur et le moteur audio sont toujours actifs. Vous pouvez changer cela à tout moment depuis le menu principal.',
  'features.welcome.each': 'Choisir une par une',
  'features.welcome.start': 'Commencer',
  'features.preset.player': 'Son et lecteur',
  'features.presetFor.everything':
    'Pour tout FluidEQ : toutes les parties actives',
  'features.presetFor.player':
    'Pour écouter votre musique : tout le son, la Bibliothèque et le Karaoké',
  'features.presetFor.audio':
    'Pour régler le son de chaque programme : Égaliseur, DSP, Micro et Labo gaming',
  'features.presetFor.headphone':
    'Pour un casque corrigé, rien de plus : l’égaliseur seul',
  'features.dspOff.hint': 'DSP désactivé : {rack}',
  'features.dspOff.notes':
    'Le DSP est désactivé : le rack de ce preset ne joue pas. Sa courbe joue toujours dans l’égaliseur principal.',
  'features.dspOff.turnOn': 'Activer le DSP pour le son complet',
  'features.dspOff.editing':
    'Le DSP est désactivé : vous modifiez seulement la courbe. Le rack reste tel quel, pour quand le DSP sera actif.',
  'features.dspOff.browse': 'Parcourir les presets',
};
