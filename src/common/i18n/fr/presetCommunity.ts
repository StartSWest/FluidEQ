/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/** À la une et Communauté dans l’onglet Préréglage. Voir `en/presetCommunity.ts`. */
export default {
  'presetCommunity.fromPeople': 'Partagés par des gens',
  'presetCommunity.featured': 'À la une',
  'presetCommunity.community': 'Communauté',
  'presetCommunity.pick': 'Choix de FluidEQ',
  'presetCommunity.member': 'Un membre de FluidEQ',

  'presetCommunity.sort.label': 'Ordre',
  'presetCommunity.sort.top': 'Les plus aimés',
  'presetCommunity.sort.new': 'Nouveaux',
  'presetCommunity.sort.week': 'Cette semaine',

  'presetCommunity.likes':
    'J’aime : {count}. Un j’aime est une note de quatre ou cinq étoiles.',
  'presetCommunity.byline': 'Partagé par {author} · {date}',
  'presetCommunity.trying':
    'Il joue maintenant. Votre son revient quand vous en choisissez un autre.',
  'presetCommunity.cantTry':
    'Votre égaliseur a été modifié dans le fichier propre d’Equalizer APO, et l’essayer le perdrait. Ajoutez le préréglage pour l’écouter.',
  'presetCommunity.inYours': 'Déjà dans Les vôtres',
  'presetCommunity.copyLink': 'Copier le lien',
  'presetCommunity.linkCopied': 'Lien copié',
  'presetCommunity.report': 'Signaler ce préréglage',
  'presetCommunity.reported': 'Signalé',
  'presetCommunity.more': 'Plus',
  'presetCommunity.searching': 'Recherche dans Communauté…',

  'presetCommunity.loading': 'Récupération des préréglages de FluidEQ…',
  'presetCommunity.offline':
    'FluidEQ n’a pas pu joindre son serveur. Vérifiez la connexion et réessayez.',
  'presetCommunity.retry': 'Réessayer',
  'presetCommunity.empty':
    'Rien ici pour l’instant. Partagez l’un des vôtres : dans Les vôtres, ouvrez son menu ⋯ et choisissez Afficher dans Communauté.',
  'presetCommunity.emptyWeek':
    'Rien de partagé cette semaine pour l’instant. Les plus aimés et Nouveaux ont le reste.',

  'presetCommunity.list': 'Afficher dans Communauté',
  'presetCommunity.unlist': 'Retirer de Communauté',
  'presetCommunity.listed': 'Dans Communauté',
  'presetCommunity.listedHint':
    'Les membres le trouvent dans Communauté, avec votre nom. Retirez-le quand vous voulez.',
  'presetCommunity.notListed':
    'Seuls ceux qui ont son lien le voient. Affichez-le dans Communauté pour que tous les membres le trouvent.',
  'presetCommunity.listing': 'Enregistrement…',
  'presetCommunity.unlisted': 'Retiré de Communauté',
  'presetCommunity.notYours':
    'Il vient du lien d’un autre membre : c’est à cette personne de le partager.',
  'presetCommunity.hidden':
    'Masqué pendant que FluidEQ examine des signalements. Il revient s’il est conservé.',
} as const;
