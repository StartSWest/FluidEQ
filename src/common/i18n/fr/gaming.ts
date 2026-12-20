/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/** The Gaming Lab. See `en/gaming.ts`. */
export default {
  'gaming.tab': 'Labo gaming',
  'gaming.view.games': 'Jeux',
  'gaming.view.profiles': 'Profils gaming',
  'gaming.switch': 'Basculer quand un jeu est au premier plan',
  'gaming.switch.hint':
    'Désactivé, vos jeux gardent votre son musique et rien ne bascule tout seul.',
  'gaming.add': 'Ajouter un jeu',
  'gaming.list.count': 'Vos jeux · {count}',
  'gaming.list.from': 'Depuis {profile}',
  'gaming.list.tuned': 'ajusté',
  'gaming.list.playing': 'En cours',
  'gaming.empty.title': 'Aucun jeu pour l’instant',
  'gaming.empty.more':
    'Ajoutez un jeu et il reçoit un son à lui, copié d’un profil gaming fait pour lui. Vous ajustez la copie ici ; le profil reste tel qu’il était.',
  'gaming.game.where': '{source} · sur {output}',
  'gaming.profile.label': 'Profil gaming',
  'gaming.profile.kind.title': 'Pour ce jeu',
  'gaming.profile.kind.kind': 'Par genre',
  'gaming.profile.kind.yours': 'Les vôtres',
  'gaming.profile.kind.chain': 'Préréglage DSP',
  'gaming.profile.gone': 'Un profil qui n’existe plus',
  'gaming.profile.pickHint':
    'Choisir un autre profil donne à ce jeu une nouvelle copie de celui-ci.',
  'gaming.save': 'Enregistrer comme profil',
  'gaming.save.new': 'Enregistrer comme nouveau profil…',
  'gaming.save.newHint':
    'Il rejoint Les vôtres, pour que d’autres jeux puissent partir de lui. {game} part ensuite de lui.',
  'gaming.save.update': 'Mettre à jour {profile}',
  'gaming.save.updateHint':
    'Votre profil reprend ces changements. Les jeux partis de lui gardent leurs propres copies.',
  'gaming.save.reset': 'Revenir à {profile}',
  'gaming.save.resetHint':
    'Abandonne les réglages de ce jeu et repart du profil.',
  'gaming.save.rename': 'Renommer cette copie…',
  'gaming.save.renameProfile': 'Renommer {profile}…',
  'gaming.save.renameProfileHint':
    'Chaque jeu qui en part affiche le nouveau nom.',
  'gaming.save.share': 'Partager {profile}',
  'gaming.save.shareHint': 'Un lien, un fichier, la Communauté ou le forum.',
  'gaming.save.shareTuned':
    'Partage {profile} tel qu’il est enregistré. Les réglages de ce jeu n’y entrent qu’une fois le profil mis à jour.',
  'gaming.save.back': 'Retour',
  'gaming.save.delete': 'Supprimer cette copie',
  'gaming.save.deleteHint':
    'Retire ce jeu et ses réglages. Le profil reste tel quel.',
  'gaming.edit.copy': 'Modifier une copie de {profile}',
  'gaming.edit.copyHint':
    'Façonnez-la ici et gardez-la comme profil à vous. Abandonner remet ce jeu comme il était.',
  'gaming.edit.own': 'Modifier {profile}',
  'gaming.edit.ownHint':
    'Change le profil lui-même, pas seulement la copie de ce jeu. Abandonner remet les deux comme avant.',
  'gaming.edit.save': 'Enregistrer le profil',
  'gaming.edit.descCopy':
    'La courbe de la copie de votre profil. Enregistrer le profil la garde comme profil à vous, et ce jeu part de lui.',
  'gaming.edit.descOwn':
    'La courbe de votre profil. Enregistrer le profil la garde dans le profil ; les jeux partis de lui gardent leurs propres copies.',
  'gaming.action.unload': 'Décharger',
  'gaming.action.unloadHint': 'Votre son musique revient maintenant.',
  'gaming.action.try': 'Essayer maintenant',
  'gaming.action.tryHint':
    'Active maintenant le son propre de {game}, pour que vous puissiez l’écouter et l’ajuster.',
  'gaming.status.tuned':
    'La copie de {profile} propre à ce jeu. Ajusté : {parts}. Le profil lui-même reste intact.',
  'gaming.status.tunedNamed':
    '{copy} : la copie de {profile} propre à ce jeu. Ajusté : {parts}. Le profil lui-même reste intact.',
  'gaming.status.gone':
    'Le profil dont ce jeu est parti a été supprimé. Son son reste avec ce jeu ; Enregistrer comme nouveau profil en refait un profil.',
  'gaming.status.sameNamed':
    '{copy} : identique au profil. Ce que vous changez ici reste avec ce jeu ; le profil lui-même ne change jamais.',
  'gaming.status.same':
    'Identique au profil. Ce que vous changez ici reste avec ce jeu ; le profil lui-même ne change jamais.',
  'gaming.rail.game': 'Jeu',
  'gaming.rail.dsp': 'DSP',
  'gaming.rail.tuned': 'ajusté',
  'gaming.stage.footsteps': 'Filtre Jeu',
  'gaming.stage.headset': 'Correction du casque',
  'gaming.headset.playing':
    'Cette correction du casque joue sous la courbe de ce jeu. Désactivez-la, choisissez-en une autre ci-dessous ou retirez-la avec ×.',
  'gaming.headset.none':
    'Aucune correction du casque ne joue sous la courbe de ce jeu. Choisissez-en une ci-dessous, dans Mes courbes ou parmi les corrections de casques.',
  'dsp.headset.playing':
    'Cette correction du casque joue sous votre courbe. Désactivez-la, choisissez-en une autre ci-dessous ou retirez-la avec ×.',
  'dsp.headset.none':
    'Aucune correction du casque ne joue sous votre courbe. Choisissez-en une ci-dessous, dans Mes courbes ou parmi les corrections de casques.',
  'gaming.stage.mainEq': 'EQ',
  'gaming.stage.curve': 'Courbe',
  'gaming.curve.any': 'Tout jeu',
  'gaming.curve.own': 'Votre propre courbe',
  'gaming.editor.notLoaded': 'Le son propre de {game} n’est pas en lecture',
  'gaming.sheet.lead':
    'Votre son musique est en lecture. Voici ce que joue {game} : Essayer maintenant, ou Ajuster sur une partie, pour l’écouter et l’ajuster ici même.',
  'gaming.sheet.tune': 'Ajuster',
  'gaming.sheet.tuneHint': 'Met le son propre de {game} et ouvre {part}.',
  'gaming.sheet.tuneRackHint':
    'Met le son propre de {game} et ouvre ses étages DSP.',
  'gaming.sheet.off': 'Désactivé',
  'gaming.sheet.asMixed': 'Tel que mixé',
  'gaming.sheet.filterOff':
    'Le Filtre Jeu est désactivé dans le son de ce jeu.',
  'gaming.sheet.footstepsOn': 'Un pas discret monte pendant qu’il arrive',
  'gaming.sheet.footstepsOff': 'Les pas restent tels que le jeu les a mixés',
  'gaming.sheet.dialogueOn':
    'Une voix passe devant pendant que quelqu’un parle',
  'gaming.sheet.dialogueOff': 'Les voix restent là où le jeu les a placées',
  'gaming.sheet.environmentDown': 'Pluie, vent et bourdonnement baissés',
  'gaming.sheet.environmentUp': 'Pluie, vent et bourdonnement montés',
  'gaming.sheet.environmentAsMixed':
    'Pluie, vent et bourdonnement tels que le jeu les a faits',
  'gaming.sheet.calm': 'Apaiser jusqu’à {db}',
  'gaming.sheet.alsoOn': 'Aussi activé : {parts}',
  'gaming.sheet.correction': 'Une correction de casque joue avec.',
  'gaming.sheet.rackOff': 'Tous les étages du rack sont désactivés.',
  'gaming.sheet.gameMode': 'Mode jeu activé',
  'gaming.sheet.restOff': 'Désactivés : {stages}',
  'gaming.sheet.dbUnit': 'dB',
  'gaming.saveDialog.title': 'Enregistrer comme profil gaming',
  'gaming.saveDialog.hint':
    'D’autres jeux peuvent partir de lui, dans la liste des profils gaming.',
  'gaming.saveDialog.placeholder': 'Nom du profil',
  'gaming.renameDialog.title': 'Renommer cette copie',
  'gaming.renameDialog.hint': 'Seule la copie de ce jeu prend ce nom.',
  'gaming.renameDialog.placeholder': 'Nom de la copie',
  'gaming.addDialog.title': 'Ajouter un jeu',
  'gaming.addDialog.intro':
    'Choisissez le jeu. Il part d’un profil gaming et reçoit sa propre copie : vous ajustez la copie pour ce jeu, le profil lui-même ne change jamais.',
  'gaming.addDialog.running': 'Ouvert maintenant',
  'gaming.addDialog.installed': 'Trouvé sur ce PC',
  'gaming.addDialog.startsFrom': 'Part de',
  'gaming.addDialog.browse':
    'Absent ? Parcourir pour trouver le programme du jeu…',
  'gaming.addDialog.later':
    'Vous pouvez lui choisir un autre profil gaming à tout moment.',
  'gaming.addDialog.add': 'Ajouter {game}',
  'gaming.addDialog.cancel': 'Annuler',
  'gaming.addDialog.loading': 'Recherche de vos jeux…',
  'gaming.addDialog.none':
    'Aucun de vos lanceurs ne liste un jeu qui ne soit pas déjà ici. Parcourez plutôt pour trouver le programme du jeu.',
  'gaming.addDialog.close': 'Fermer',
  'gaming.profiles.intro':
    'Un jeu reçoit sa propre copie d’un profil. Vous ajustez la copie ; le profil ne change jamais.',
  'gaming.profiles.search': 'Rechercher des profils et des jeux',
  'gaming.profiles.searchClear': 'Effacer la recherche',
  'gaming.profiles.noMatch': 'Aucun profil gaming ne correspond à « {query} ».',
  'gaming.profiles.filterLabel': 'Afficher',
  'gaming.profiles.noCurve': 'Pas de courbe : tel que le jeu a été mixé',
  'gaming.profiles.filter.all': 'Tous',
  'gaming.profiles.filter.yours': 'Les vôtres',
  'gaming.profiles.yours': 'Les vôtres · enregistrés depuis la copie d’un jeu',
  'gaming.profiles.yoursEmpty':
    'Aucun pour l’instant. Ajustez un jeu et utilisez Enregistrer comme profil pour garder son son ici.',
  'gaming.profiles.readyGroup': 'Prêts à l’emploi · {group}',
  'gaming.profiles.savedFrom': 'Enregistré depuis la copie de {game}',
  'gaming.profiles.usedBy': '{games} est parti de lui',
  'gaming.profiles.use': 'Utiliser pour un jeu',
  'gaming.profiles.rename': 'Renommer',
  'gaming.profiles.delete': 'Supprimer',
  'gaming.profiles.confirmDelete':
    'Le supprimer ? Les jeux gardent leurs propres copies.',
  'gaming.profiles.keep': 'Garder',
  'gaming.profiles.renameTitle': 'Renommer le profil gaming',
  'gaming.profiles.renameHint':
    'Les jeux partis de lui gardent leurs copies ; seul le nom change.',
  'gaming.toast.loaded': 'Profil de jeu chargé',
  'gaming.toast.restored': 'Profil musical rétabli',
  'gaming.paused.notice': 'En pause : le son propre de {game} est en lecture',
  'gaming.paused.tune': 'Ajuster {game}',
  'gaming.paused.title': 'Votre rack musique attend',
  'gaming.paused.body':
    'Pendant que {game} tourne, son propre son est actif et ce rack est en pause. Il revient exactement tel qu’il était quand le jeu se ferme, ou maintenant avec Décharger.',
  'gaming.paused.stages': '{preset} · ce qui revient',
  'gaming.paused.none': 'Toutes ses étapes sont désactivées.',
  'gaming.profileSelect.game': '{game} · son du jeu',
  'gaming.preset.tuned': '{game} (personnalisé)',
  'gaming.preset.openHint':
    'Le son propre de {game} est chargé. Son préréglage se change dans le Labo gaming.',
  'gaming.now.hint': 'Le son propre de {game} est en cours. Afficher le jeu.',
} as const;
