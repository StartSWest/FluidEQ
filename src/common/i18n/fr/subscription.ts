/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { Dictionary } from '../en';

const subscription: Partial<Dictionary> = {
  'subscription.name': 'Plus',
  'subscription.get': 'Passer à Plus',
  'subscription.getAgain': 'Reprendre Plus',
  'subscription.manage': 'Gérer Plus',
  'subscription.included': 'Incluse avec Plus',
  'subscription.veil.withPlus': 'Se joue avec votre Plus',

  'subscription.plan.monthly': 'Mensuel',
  'subscription.plan.yearly': 'Annuel',
  'subscription.plan.perMonth': '{price} par mois',
  'subscription.plan.perYear': '{price} par an',
  'subscription.plan.both': '{monthly} par mois ou {yearly} par an',
  'subscription.plan.cancelAnytime': 'Résiliable à tout moment.',
  'subscription.plan.monthlyEquivalent': 'Soit {price} par mois.',
  'subscription.plan.save': '{percent} % d’économie',

  'subscription.status.grace':
    'FluidEQ n’a pas pu vérifier votre Plus auprès du serveur. Il continue de jouer jusqu’au {date}.',
  'subscription.status.waiting':
    'En attente de la confirmation de votre paiement par Stripe. Plus s’active ici tout seul.',

  'subscription.ways.title': 'Plus ou crédits ?',
  'subscription.ways.credits.each': 'Une scène à la fois, {credits} chacune',
  'subscription.ways.credits.keep': 'À vous pour toujours, même sans Plus',
  'subscription.ways.plus.every': 'Toutes les scènes et les looks de Plus',
  'subscription.ways.plus.while': 'Tant que vous êtes membre',

  'subscription.scene.twoWays': 'Deux façons de l’avoir',
  'subscription.scene.keep.title': 'Garder cette scène',
  'subscription.scene.keep.body':
    'À vous pour toujours, avec chaque mise à jour. {credits}.',
  'subscription.scene.plus.title': 'Toutes les scènes et les looks de Plus',
  'subscription.scene.plus.body':
    'Celle-ci et toutes les autres, tant que vous êtes membre. {prices}.',
  'subscription.scene.member.note':
    'Joue sur votre graphique et vos lumières, et sur votre Bureau avec FluidWallpapers, tant que vous avez Plus.',
  'subscription.scene.member.keep':
    'Vous la voulez même si Plus se termine ? Gardez-la avec un crédit, à vous pour toujours.',
  'subscription.scene.member.keepButton': 'Garder pour toujours · {credits}',

  'subscription.lapse.title': 'Votre abonnement Plus est terminé',
  'subscription.lapse.body':
    'Ces scènes jouaient avec Plus, et leurs téléchargements ont été supprimés de cet ordinateur. Obtenez-en une avec un crédit pour la garder pour toujours, ou reprenez Plus pour les avoir toutes.',
  'subscription.lapse.more': '+{count} autres',
  'subscription.lapse.find': 'La chercher',
  'subscription.lapse.notNow': 'Pas maintenant',

  'subscription.sheet.eyebrow': 'Scènes et looks',
  'subscription.sheet.description':
    'Toutes les scènes de Scènes, celles de FluidEQ et celles de la communauté, et les looks de la Boutique (thèmes de fenêtre, habillages DSP, boutons rotatifs, curseurs, styles de graphique, ondes du haut et vumètres), chacun dès son jour dans Plus.',
  'subscription.sheet.heading':
    'Toutes les scènes et les looks de Plus, tant que vous l’avez',
  'subscription.sheet.lead':
    'Les scènes jouent ici sur votre graphique et vos lumières, et sur votre bureau dans FluidWallpapers ; les looks habillent FluidEQ lui-même. Sur chaque ordinateur où vous vous connectez.',
  'subscription.sheet.choose': 'Mode de paiement',
  'subscription.sheet.renews':
    'Plus se renouvelle jusqu’à ce que vous le résiliiez. Résiliez à tout moment sur la page de Stripe.',
  'subscription.sheet.ends':
    'Quand Plus prend fin, les scènes et les looks qu’il donnait s’arrêtent, et leurs téléchargements sont retirés de cet ordinateur.',
  'subscription.sheet.pay': 'Continuer vers le paiement · {price}',
  'subscription.sheet.again': 'Rouvrir la page de Stripe',
  'subscription.sheet.waiting':
    'Terminez sur la page de Stripe dans votre navigateur. Plus s’active ici tout seul.',
  'subscription.sheet.fine':
    'Continuer enregistre votre acceptation des conditions. Vous payez sur la page de Stripe ; FluidEQ ne voit jamais votre carte.',
  'subscription.sheet.notNow': 'Pas maintenant',
  'subscription.sheet.done.title': 'Plus est actif',
  'subscription.sheet.done.body':
    'Toutes les scènes et les looks de Plus sont à vous maintenant.',
  'subscription.sheet.done.see': 'Voir les scènes',

  'subscription.error.termsChanged':
    'Les conditions ont été mises à jour. Lisez-les, puis continuez.',
  'subscription.error.needsEmail':
    'Confirmez d’abord votre adresse e-mail, puis réessayez.',
  'subscription.error.needsUpdate': 'Mettez FluidEQ à jour pour passer à Plus.',
  'subscription.error.alreadySubscribed': 'Ce compte a déjà Plus.',
  'subscription.error.notOnSale': 'Plus n’est pas en vente pour le moment.',
  'subscription.error.banned':
    'Ce compte ne peut pas avoir Plus pour le moment.',
  'subscription.error.signedOut': 'Reconnectez-vous pour passer à Plus.',
  'subscription.error.failed':
    'Impossible d’ouvrir la page de Stripe. Vérifiez votre connexion et réessayez.',

  'subscription.manage.opened':
    'La page de Stripe s’est ouverte dans votre navigateur.',
  'subscription.manage.none': 'Ce compte n’a pas d’abonnement Plus à gérer.',
  'subscription.manage.signedOut': 'Reconnectez-vous pour gérer Plus.',
  'subscription.manage.failed':
    'Impossible d’ouvrir la page de Stripe. Vérifiez votre connexion et réessayez.',

  'subscription.cardGet': 'Obtenir',
  'subscription.makeScenes': 'Créez vos propres scènes dans FluidWallpapers',
  'subscription.banner.title': 'Plus : scènes et looks, un abonnement',
  'subscription.banner.body':
    'Un abonnement pour FluidEQ et FluidWallpapers : toutes les scènes, les nouvelles aussi, et les looks (thèmes de fenêtre, habillages DSP, boutons rotatifs, curseurs, styles de graphique, ondes du haut et vumètres), chacun dès son jour dans Plus.',
  'subscription.banner.credit':
    'Vous voulez une scène ou un look même sans Plus ? Obtenez-le avec des crédits et il reste à vous pour de bon.',
  'subscription.banner.or': 'ou {price}',
  'subscription.line.renews':
    'Toutes les scènes et les looks de Plus sont à vous · renouvellement le {date} · fonctionne aussi dans FluidWallpapers',
  'subscription.line.ends':
    'Toutes les scènes et les looks de Plus sont à vous jusqu’au {date} · fonctionne aussi dans FluidWallpapers',
  'subscription.line.plain':
    'Toutes les scènes et les looks de Plus sont à vous · fonctionne aussi dans FluidWallpapers',
  'subscription.sheet.both':
    'Un seul abonnement pour FluidEQ et FluidWallpapers : prenez-le dans l’une ou l’autre, il compte dans les deux.',
  'subscription.sheet.keepOne':
    'Ou gardez seulement {name} pour toujours, même sans Plus :',

  'subscription.account.yours':
    'Toutes les scènes et les looks de Plus sont à vous',
  'subscription.includes':
    'Scènes, thèmes de fenêtre, habillages DSP, boutons rotatifs, curseurs, styles de graphique, ondes du haut et vumètres : chaque look dès son jour dans Plus.',
  'subscription.account.renews':
    'Renouvelé le {date} · aussi dans FluidWallpapers',
  'subscription.account.ends':
    'Se termine le {date} · aussi dans FluidWallpapers',
  'subscription.welcome.title': 'Ou tout, avec Plus',
  'subscription.welcome.body':
    'Un abonnement, dans FluidEQ et FluidWallpapers : toutes les scènes, les nouvelles aussi, et les looks (thèmes de fenêtre, habillages DSP, boutons rotatifs, curseurs, styles de graphique, ondes du haut et vumètres), chacun dès son jour dans Plus.',
  'subscription.welcome.signIn': 'Connectez-vous pour passer à Plus',
  'subscription.welcome.trial':
    'Nouveau sur Plus ? Essayez-le gratuitement {days} jours : sans carte, et rien n’est débité à la fin.',
  'subscription.renew': 'Renouveler Plus',
  'subscription.pass.member': 'Membre',
  'subscription.pass.ending': 'Résilié · toujours à vous jusque-là',
  'subscription.everyScene.title': 'Toutes les scènes sont à vous',
  'subscription.everyScene.body':
    'Ce compte possède toutes les scènes de la galerie : Plus ne lui apporte donc rien.',
  'subscription.chip.until': 'Plus jusqu’au {date}',
  'subscription.trial.button': 'Essayer Plus gratuitement {days} jours',
  'subscription.trial.dialFree': 'jours offerts',
  'subscription.trial.title': 'Plus, gratuit {days} jours',
  'subscription.trial.lead':
    'Toutes les scènes et les looks de Plus, dans FluidEQ et dans FluidWallpapers, pendant une semaine entière.',
  'subscription.trial.noCard': 'Sans carte',
  'subscription.trial.noCardDetail': 'Rien à saisir, rien n’est débité.',
  'subscription.trial.ends': 'Elle se termine, simplement',
  'subscription.trial.endsDetail':
    'Le {date}, sauf si vous choisissez Plus avant.',
  'subscription.trial.kept': 'Ce que vous avez acheté reste',
  'subscription.trial.keptDetail':
    'Les scènes et les looks achetés avec des crédits sont à vous pour de bon.',
  'subscription.trial.start': 'Commencer ma semaine gratuite',
  'subscription.trial.starting': 'Démarrage…',
  'subscription.trial.plans': 'Voir plutôt les formules',
  'subscription.trial.once':
    'Une semaine gratuite par personne. En la commençant, vous acceptez les',
  'subscription.trial.startedTitle': 'Votre semaine gratuite a commencé',
  'subscription.trial.startedBody':
    'Toutes les scènes et les looks de Plus sont à vous jusqu’au {date}. Rien ne sera facturé.',
  'subscription.trial.explore': 'Explorer les scènes',
  'subscription.trial.daysLeft': 'Semaine gratuite · encore {count} jours',
  'subscription.trial.lastDay': 'Semaine gratuite · dernier jour',
  'subscription.trial.lineEnds': 'Se termine le {date}. Rien n’est débité.',
  'subscription.trial.keep': 'Garder Plus',
  'subscription.trial.during':
    'Vous êtes dans votre semaine gratuite. Choisissez une formule pour garder Plus après le {date}.',
  'subscription.trial.reminderTitle':
    'Votre semaine gratuite se termine le {date}',
  'subscription.trial.reminderBody':
    'Choisissez Plus pour garder toutes les scènes et les looks de Plus. Sinon, il prend simplement fin, et rien n’est facturé.',
  'subscription.trial.reminderDismiss': 'Masquer',
  'subscription.trial.endedTitle': 'Votre semaine gratuite est terminée',
  'subscription.trial.endedBody':
    'Rien n’a été facturé. Les scènes et les looks achetés avec des crédits restent à vous.',
  'subscription.trial.endedDismiss': 'Pas maintenant',
  'subscription.trial.exitTitle':
    'Qu’est-ce qui vous a retenu de prendre Plus ?',
  'subscription.trial.exitHint': 'Facultatif, un seul geste.',
  'subscription.trial.exitThanks': 'Merci, cela nous aide.',
  'subscription.trial.reasonPrice': 'Le prix',
  'subscription.trial.reasonNotEnough': 'Pas assez de scènes qui me plaisent',
  'subscription.trial.reasonFreeIsEnough': 'Les scènes gratuites me suffisent',
  'subscription.trial.reasonNoTime': 'Pas eu le temps d’essayer',
  'subscription.trial.reasonProblems': 'Quelque chose n’a pas marché',
  'subscription.trial.reasonPayment': 'Je n’ai pas pu payer',
  'subscription.trial.reasonOther': 'Autre chose',
  'subscription.trial.ineligible': 'Ce compte a déjà eu sa semaine gratuite.',
  'subscription.trial.unavailable':
    'La semaine gratuite n’est pas disponible pour le moment.',
  // A gift of Plus (premium 0144).
  'subscription.pass.gift': 'Un cadeau',
  'subscription.gift.lineUntil':
    'Toutes les scènes et les looks de Plus sont à vous, un cadeau jusqu’au {date} · fonctionne aussi dans FluidWallpapers',
  'subscription.gift.line':
    'Toutes les scènes et les looks de Plus sont à vous, un cadeau · fonctionne aussi dans FluidWallpapers',
  'subscription.gift.accountUntil':
    'Un cadeau jusqu’au {date} · aussi dans FluidWallpapers',
  'subscription.gift.account':
    'Un cadeau sans date de fin · aussi dans FluidWallpapers',
};

export default subscription;
