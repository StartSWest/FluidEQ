/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/** Notes, avis et signalements des presets partagés. Voir `en/presetRating.ts`. */
export default {
  'presetRating.title': 'Notes',
  'presetRating.count': '{count} notes',
  'presetRating.count.one': '1 note',
  'presetRating.new': 'Nouveau',
  'presetRating.outOfFive': '{value} sur 5 étoiles',
  'presetRating.spreadRow': '{stars} étoiles : {count}',
  'presetRating.notRated': 'Pas encore noté',
  'presetRating.none': 'Aucune note pour l’instant',
  'presetRating.noneHint': 'Notez-le une fois que vous l’avez écouté.',
  'presetRating.ownHint':
    'Vous avez partagé ce preset. Ceux qui l’ajoutent depuis votre lien le notent ici.',
  'presetRating.yours': 'Votre note',
  'presetRating.rate': 'Noter',
  'presetRating.change': 'Modifier',
  'presetRating.hidden': 'Votre avis est masqué le temps d’être examiné.',
  'presetRating.you': 'Vous',
  'presetRating.member': 'Un membre FluidEQ',
  'presetRating.report': 'Signaler',
  'presetRating.reported': 'Signalé',
  'presetRating.reportPreset': 'Signaler le preset',
  'presetRating.reportedPreset': 'Vous avez signalé ce preset',
  'presetRating.allReviews': 'Les {count} avis',
  'presetRating.fewerReviews': 'Moins d’avis',
  'presetRating.gone':
    'Ce preset n’est plus partagé, il ne peut donc pas être noté.',
  'presetRating.offline': 'Les notes ne se sont pas chargées.',
  'presetRating.retry': 'Réessayer',

  'presetRating.rateTitle': 'Noter {name}',
  'presetRating.rateLead':
    'Vos étoiles et vos mots s’affichent à côté du nom de votre compte, ici et sur la page du preset.',
  'presetRating.star.1': 'Mauvais',
  'presetRating.star.2': 'Passable',
  'presetRating.star.3': 'Bien',
  'presetRating.star.4': 'Très bien',
  'presetRating.star.5': 'Excellent',
  'presetRating.pickStars': 'Choisissez les étoiles',
  'presetRating.words': 'Quelques mots (facultatif)',
  'presetRating.wordsPlaceholder': 'Que fait-il bien, et sur quoi ?',
  'presetRating.noLinks': 'Pas de liens',
  'presetRating.wordsCount': '{count} / {max}',
  'presetRating.post': 'Publier la note',
  'presetRating.update': 'Mettre à jour la note',
  'presetRating.remove': 'Retirer ma note',
  'presetRating.cancel': 'Annuler',
  'presetRating.changeLater':
    'Vous pourrez la modifier plus tard au même endroit.',

  'presetRating.error.suspended':
    'Ce compte ne peut ni noter ni signaler pour le moment.',
  'presetRating.error.own': 'C’est votre propre preset.',
  'presetRating.error.takenDown': 'Votre note de ce preset a été retirée.',
  'presetRating.error.rateLimited': 'Trop cette heure-ci. Réessayez plus tard.',
  'presetRating.error.hasLink':
    'Retirez le lien : un avis ne contient pas d’adresse.',
  'presetRating.error.tooLong': '280 caractères au maximum.',
  'presetRating.error.missing': 'Ce preset n’est plus partagé.',
  'presetRating.error.offline': 'Pas de réponse du serveur de FluidEQ.',

  'presetRating.reportTitle': 'Signaler {name}',
  'presetRating.reportReviewTitle': 'Signaler cet avis',
  'presetRating.reportLead':
    'Dites-nous ce qui ne va pas. L’auteur ne verra pas qui l’a envoyé.',
  'presetRating.reason.loud': 'Trop fort ou douloureux',
  'presetRating.reason.loudHint': 'Il fait mal à écouter, ou sature fortement',
  'presetRating.reason.offensive': 'Nom ou propos offensants',
  'presetRating.reason.offensiveHint':
    'Haine, harcèlement ou contenu pour adultes',
  'presetRating.reason.copied': 'Copié sur quelqu’un d’autre',
  'presetRating.reason.copiedHint':
    'Le preset de quelqu’un présenté comme le sien',
  'presetRating.reason.spam': 'Spam ou publicité',
  'presetRating.reason.spamHint': 'Un nom ou un avis qui vend quelque chose',
  'presetRating.reportNote': 'Trois signalements le masquent jusqu’à examen.',
  'presetRating.send': 'Envoyer le signalement',
  'presetRating.sending': 'Envoi…',
} as const;
