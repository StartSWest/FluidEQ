/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/** Sharing Gaming profiles. See `en/gamingShare.ts`. */
export default {
  'gaming.profile.kind.community': 'Communauté',
  'gaming.profiles.picks': 'De la communauté · À la une',
  'gaming.profiles.community': 'De la communauté · Communauté',

  'gaming.pick.forGame': 'Pour ce jeu',
  'gaming.pick.community': 'Communauté',
  'gaming.pick.featured': 'À la une',

  'gaming.people.by': 'par {author}',
  'gaming.people.roomOn': 'Salle : {room}',
  'gaming.people.roomCustom': 'sa propre salle',
  'gaming.people.roomOff': 'Sans Salle',
  'gaming.people.empty':
    'Personne n’a encore partagé de profil gaming. Partagez l’un des vôtres pour être le premier.',
  'gaming.people.emptyWeek': 'Rien de nouveau n’a été partagé cette semaine.',
  'gaming.people.noMatch': 'Aucun profil partagé ne correspond à la recherche.',
  'gaming.people.offline':
    'Communauté n’a pas pu être chargée. Vérifiez la connexion et réessayez.',

  'gaming.trying.mark': 'Essai',
  'gaming.trying.chip': 'Essai',
  'gaming.trying.text':
    '{name} par {author} est joué sur {game}. Rien n’est gardé tant que vous ne l’utilisez pas.',
  'gaming.trying.stop': 'Arrêter l’essai',
  'gaming.trying.use': 'Utiliser pour {game}',

  'gaming.details.pick': 'Choix FluidEQ',
  'gaming.details.add': 'Ajouter aux vôtres',
  'gaming.details.inYours': 'Dans les vôtres',
  'gaming.details.tryOn': 'Essayer sur {game}',
  'gaming.details.tryingOn': 'Essai sur {game}',

  'gamingShare.menu.label': 'Partager',
  'gamingShare.menu.show': 'Montrer dans Communauté',
  'gamingShare.menu.showDetail':
    'Le publie sur le tableau Gaming presets du forum sous votre nom GitHub.',
  'gamingShare.menu.forum': 'Publier sur le forum…',
  'gamingShare.menu.forumDetail':
    'Ouvre un nouveau sujet avec le profil joint, pour en parler d’abord.',
  'gamingShare.menu.link': 'Copier le lien',
  'gamingShare.menu.linkDetail':
    'Un lien court vers la page de ce profil, dans le presse-papiers.',
  'gamingShare.link.title': 'Ajouter ce profil gaming ?',
  'gamingShare.link.fetching': 'Récupération du profil auprès de FluidEQ…',
  'gamingShare.link.gone':
    'Ce profil n’est plus partagé. Demandez plutôt son code.',
  'gamingShare.menu.export': 'Exporter dans un fichier',
  'gamingShare.menu.exportDetail':
    'Un fichier .fluideq-gaming que toute personne ayant FluidEQ peut importer.',
  'gamingShare.menu.exported': 'Enregistré',
  'gamingShare.menu.update': 'Mettre à jour dans Communauté',
  'gamingShare.menu.updateDetail':
    'Vous l’avez modifié depuis sa publication. Écrit le son qu’il a maintenant.',
  'gamingShare.menu.takeOut': 'Retirer de Communauté',
  'gamingShare.menu.takeOutDetail':
    'Ferme votre publication. Ses j’aime et commentaires restent si vous le remontrez.',

  'gamingShare.import.button': 'Importer',
  'gamingShare.import.hint':
    'Ajouter un profil gaming depuis une publication du forum, un code ou un fichier',
  'gamingShare.import.title': 'Importer un profil gaming',
  'gamingShare.import.dialogHint':
    'Collez une publication du forum ou un code de profil gaming, ou choisissez un fichier .fluideq-gaming. Seul le profil qu’il contient est lu.',
  'gamingShare.import.placeholder': 'Collez ici…',
  'gamingShare.import.noCode':
    'Ce texte ne contient aucun profil gaming. Collez la publication entière ou le code.',
  'gamingShare.import.newer':
    'Ce profil vient d’une version plus récente de FluidEQ. Mettez FluidEQ à jour pour le lire.',
  'gamingShare.import.damaged':
    'Le code du profil est coupé ou abîmé. Copiez-le à nouveau du début à la fin.',

  'gamingShare.error.newer':
    'Ce profil gaming vient d’une version plus récente de FluidEQ.',
  'gamingShare.error.damaged': 'Le code de ce profil gaming est abîmé.',

  'gamingShare.forum.attached': 'Profil gaming joint',
  'gamingShare.forum.remove': 'Retirer le profil',
  'gamingShare.forum.reading': 'Lecture du profil…',
  'gamingShare.forum.failed':
    'Le profil n’a pas pu être lu. Retirez-le et joignez-le à nouveau.',
  'gamingShare.forum.madeFor': 'Fait pour',
  'gamingShare.forum.madeForPlaceholder': 'Jeux, séparés par des virgules',
  'gamingShare.forum.madeForHint':
    'Affiché sur la carte, et c’est ainsi qu’un jeu le trouve dans sa liste de profils.',
  'gamingShare.forum.includeRoom': 'Inclure la Salle',
  'gamingShare.forum.includeRoomHint':
    'La salle où il joue au casque. Laissez-la de côté pour des enceintes.',
  'gamingShare.forum.includeCorrection': 'Inclure ma correction de casque',
  'gamingShare.forum.includeCorrectionHint':
    'Désactivé par défaut : elle convient à votre casque, pas au leur.',
  'gamingShare.forum.template':
    'Fait pour : \nÉcouté sur : \n\nCe qu’il fait : ',

  'gamingShare.card.kind': 'Profil gaming',
  'gamingShare.card.madeFor': 'pour {games}',
  'gamingShare.card.footsteps': 'Pas {db}',
  'gamingShare.card.correction': 'Correction de casque',
  'gamingShare.card.add': 'Ajouter à mes profils gaming',
  'gamingShare.card.added': 'Dans les vôtres',

  'gamingShare.text.title': '{name} · Profil gaming FluidEQ',
  'gamingShare.text.madeFor': 'Fait pour : {games}',
  'gamingShare.text.pasteHint':
    'Toute personne ayant FluidEQ peut le coller dans Importer du Gaming Lab.',

  'files.title.exportGaming': 'Exporter le profil gaming',
  'files.type.gamingProfile': 'Profil gaming FluidEQ',
} as const;
