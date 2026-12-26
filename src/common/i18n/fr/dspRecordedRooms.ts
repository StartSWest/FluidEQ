/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Recorded rooms in the Room's page: the menu's group, its two dialogs, and
 * why a file somebody picked is no room (`dsp.room.recorded.*`).
 */
export default {
  'dsp.room.recorded.title': 'Salles enregistrées',
  'dsp.room.recorded.mine': 'Mes salles',
  'dsp.room.recorded.library': 'Bibliothèque de salles',
  'dsp.room.recorded.hint':
    'De vraies salles, telles qu’une personne assise à l’intérieur entendait leurs enceintes.',
  'dsp.room.recorded.stereo': 'Stéréo',
  'dsp.room.recorded.count': '{count} enceintes',
  'dsp.room.recorded.own': 'Votre propre enregistrement',
  'dsp.room.recorded.where': 'Lieu',
  'dsp.room.recorded.speakers': 'Enceintes',
  'dsp.room.recorded.reverb': 'Réverbération',
  'dsp.room.recorded.recordedWith': 'Enregistrée avec',
  'dsp.room.recorded.credit': 'Auteurs',
  'dsp.room.recorded.adapted': '{names}. Adaptée pour FluidEQ.',
  'dsp.room.recorded.licence': 'Licence',
  'dsp.room.recorded.use': 'Utiliser cette salle',
  'dsp.room.recorded.pickFiles': 'Choisir des fichiers',
  'dsp.room.recorded.pickFolder': 'Choisir un dossier',
  'dsp.room.recorded.pickHint':
    'Des fichiers WAV, un dossier qui en contient, un fichier HeSuVi ou Impulcifer, ou une configuration Equalizer APO.',
  'dsp.room.recorded.empty': 'Vous n’avez pas encore de salle',
  'dsp.room.recorded.mirrored': 'créée à partir de l’enceinte opposée',
  'dsp.room.recorded.leftOut':
    'L’égaliseur de cette configuration ne fait pas partie de la salle et a été laissé de côté.',
  'dsp.room.recorded.name': 'Nom',
  'dsp.room.recorded.dummyHead': 'Une tête artificielle',
  'dsp.room.recorded.ownEars': 'Mes propres oreilles, casque déjà corrigé',
  'dsp.room.recorded.save': 'Enregistrer et utiliser',
  'dsp.room.recorded.remove': 'Retirer',
  'dsp.room.recorded.doubled':
    'Cette salle corrige déjà votre casque, et la correction du casque est aussi activée.',
  'dsp.room.recorded.resting':
    'Distance, Taille, Murs, Tête et la place des enceintes viennent de l’enregistrement.',
  'dsp.room.recorded.missing':
    'L’enregistrement de cette salle est introuvable',
  'dsp.room.recorded.engineOld':
    'Les salles enregistrées demandent le FluidEQ Engine le plus récent. La Salle démarre dès que le moteur est à jour.',
  'dsp.room.recorded.refused.oneEar':
    'Ce fichier n’a qu’un canal par enceinte. Une salle en demande deux : un pour chaque oreille.',
  'dsp.room.recorded.refused.channels':
    'Le nombre de canaux de ce fichier ne correspond à aucun type de salle connu de FluidEQ.',
  'dsp.room.recorded.refused.mixed':
    'Ces fichiers ne viennent pas d’une même salle : leurs fréquences d’échantillonnage ou leurs canaux diffèrent.',
  'dsp.room.recorded.refused.noFront':
    'Cet enregistrement n’a pas de paire d’enceintes devant.',
  'dsp.room.recorded.refused.noRoom':
    'Cette configuration ne forme pas une salle.',
  'dsp.room.recorded.refused.network':
    'Cette configuration renvoie à un fichier sur un réseau, que FluidEQ n’ouvre pas.',
  'dsp.room.recorded.refused.missingFile':
    'Un fichier dont cette salle a besoin n’est pas à sa place.',
  'dsp.room.recorded.refused.noFiles': 'Il n’y a pas de fichiers WAV ici.',
  'dsp.room.recorded.refused.tooLarge':
    'C’est trop volumineux pour être une salle.',
};
