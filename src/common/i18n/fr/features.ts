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
  'features.stops.community':
    'Désactivé : aucune nouveauté de la Boutique ni de la galerie ; votre apparence reste',
  'features.offFree': 'Désactivé : ne coûte rien',
  'features.welcome.eyebrow': 'Bienvenue dans {product}',
  'features.welcome.title': 'À quoi allez-vous l’utiliser ?',
  'features.welcome.body':
    'Ce que vous laissez désactivé n’occupe ni onglet, ni mémoire, ni temps processeur. L’égaliseur et le moteur audio sont toujours actifs. Vous pouvez changer cela à tout moment depuis le menu principal.',
  'features.welcome.says.everything':
    'Toutes les parties, comme à l’installation',
  'features.welcome.says.audio': 'Égaliseur, DSP, Micro et Labo gaming',
  'features.welcome.says.headphone':
    'L’égaliseur et la correction de votre casque',
  'features.welcome.each': 'Choisir une par une',
  'features.welcome.start': 'Commencer',
};
