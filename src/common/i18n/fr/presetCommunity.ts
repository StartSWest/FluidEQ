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

  'presetCommunity.sort.label': 'Ordre',
  'presetCommunity.sort.top': 'Les plus aimés',
  'presetCommunity.sort.new': 'Nouveaux',
  'presetCommunity.sort.week': 'Cette semaine',

  'presetCommunity.likes':
    'J’aime : {count}. Un j’aime est un 👍 sur sa publication du forum.',
  'presetCommunity.byline': 'Publié par {author} · {date}',
  'presetCommunity.trying':
    'Il joue maintenant. Votre son revient quand vous en choisissez un autre.',
  'presetCommunity.cantTry':
    'Votre égaliseur a été modifié dans le fichier propre d’Equalizer APO, et l’essayer le perdrait. Ajoutez le préréglage pour l’écouter.',
  'presetCommunity.inYours': 'Déjà dans Les vôtres',
  'presetCommunity.report': 'Signaler sur GitHub',
  'presetCommunity.more': 'Plus',

  'presetCommunity.loading': 'Récupération des presets du forum…',
  'presetCommunity.offline':
    'FluidEQ n’a pas pu joindre le forum. Vérifiez la connexion et réessayez.',
  'presetCommunity.retry': 'Réessayer',
  'presetCommunity.empty':
    'Rien ici pour l’instant. Partagez l’un des vôtres : dans Les vôtres, ouvrez son menu ⋯ et choisissez Afficher dans Communauté.',
  'presetCommunity.emptyWeek':
    'Rien de partagé cette semaine pour l’instant. Les plus aimés et Nouveaux ont le reste.',

  'presetCommunity.onForum': 'Sur le forum',
  'presetCommunity.yourPost': 'Votre publication sur le forum',
  'presetCommunity.comments': '{count} commentaires',
  'presetCommunity.comments.one': '1 commentaire',
  'presetCommunity.noComments': 'Aucun commentaire pour l’instant.',
  'presetCommunity.countsLater':
    'Ses j’aime et commentaires s’affichent ici dès que la liste du forum est à jour.',
  'presetCommunity.gone': 'Cette publication n’est plus sur le forum.',
  'presetCommunity.like': 'J’aime',
  'presetCommunity.liked': 'Aimé',
  'presetCommunity.likeElsewhere':
    'Ouvre la publication dans le Forum, où vous vous connectez à GitHub pour l’aimer.',
  'presetCommunity.review': 'Donner son avis sur le forum',
  'presetCommunity.openPost': 'Ouvrir la publication',

  'presetCommunity.list': 'Afficher dans Communauté',
  'presetCommunity.unlist': 'Retirer de Communauté',
  'presetCommunity.update': 'Mettre à jour dans Communauté',
  'presetCommunity.listed': 'Dans Communauté',
  'presetCommunity.listedHint':
    'C’est votre publication dans la section Presets du forum, sous votre nom GitHub. Retirez-le quand vous voulez.',
  'presetCommunity.notListed':
    'Affichez-le dans Communauté pour le publier dans la section Presets du forum sous votre nom GitHub, pour que tout le monde l’essaie.',
  'presetCommunity.changed':
    'Vous l’avez modifié depuis sa publication. Mettez la publication à jour pour partager le son actuel.',
  'presetCommunity.listing': 'Un instant…',
  'presetCommunity.unlisted': 'Retiré de Communauté',
  'presetCommunity.updated': 'Mis à jour dans Communauté',
  'presetCommunity.compose':
    'Le Forum est ouvert sur votre publication : connectez-vous à GitHub et appuyez sur Créer le sujet.',
  'presetCommunity.notYours':
    'Il vient de la publication d’un autre membre : c’est à cette personne de le partager.',
  'presetCommunity.signedOut': 'Connectez-vous d’abord à GitHub dans le Forum.',
  'presetCommunity.rateLimited':
    'GitHub demande de patienter un peu. Réessayez plus tard.',
  'presetCommunity.nameTaken':
    'Un autre préréglage de Communauté porte déjà ce nom. Renommez le vôtre, puis affichez-le à nouveau.',
  'presetCommunity.unconfigured':
    'Cette version de FluidEQ ne peut pas publier sur le forum.',
  'presetCommunity.failed': 'Le forum n’a pas répondu. Réessayez.',
} as const;
