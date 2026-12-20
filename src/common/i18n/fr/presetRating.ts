/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/** Notes, avis et signalements des presets partagés. Voir `en/presetRating.ts`. */
export default {
  'presetRating.reportPreset': 'Signaler le preset',
  'presetRating.reportedPreset': 'Vous avez signalé ce preset',

  'presetRating.cancel': 'Annuler',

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
