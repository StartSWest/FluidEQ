/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Plus, the subscription of scenes and the looks in it, inside Scenes
 * (`renderer/plus/PlusGalleryHead.tsx` and the sheet, strip, card and scene parts beside it). The `plus.` keys are
 * the Scenes gallery's, from when the whole tab was called Plus; these are
 * the subscription's own. Credits and Plus are always said the same two ways:
 * a credit keeps one scene or look forever, Plus gives every scene, and each
 * look from its own day in Plus, while it lasts (Ivan, 2026-12-15: "make sure
 * plus for all things is everywhere").
 */
const subscription = {
  'subscription.name': 'Plus',
  'subscription.get': 'Get Plus',
  'subscription.getAgain': 'Get Plus again',
  'subscription.manage': 'Manage Plus',
  'subscription.included': 'Included with Plus',
  'subscription.veil.withPlus': 'Plays with your Plus',

  'subscription.plan.monthly': 'Monthly',
  'subscription.plan.yearly': 'Yearly',
  'subscription.plan.perMonth': '{price} a month',
  'subscription.plan.perYear': '{price} a year',
  'subscription.plan.both': '{monthly} a month or {yearly} a year',
  'subscription.plan.cancelAnytime': 'Cancel anytime.',
  'subscription.plan.monthlyEquivalent': "That's {price} a month.",
  'subscription.plan.save': 'Save {percent}%',

  'subscription.status.grace':
    "FluidEQ couldn't check your Plus with the server. It keeps playing until {date}.",
  'subscription.status.waiting':
    'Waiting for Stripe to confirm your payment. Plus switches on here by itself.',

  'subscription.ways.title': 'Plus or credits?',
  'subscription.ways.credits.each': 'One scene at a time, {credits} each',
  'subscription.ways.credits.keep': 'Yours forever, even without Plus',
  'subscription.ways.plus.every': 'Every scene, and the looks in Plus',
  'subscription.ways.plus.while': "While you're a member",

  'subscription.scene.twoWays': 'Two ways to play it',
  'subscription.scene.keep.title': 'Keep this scene',
  'subscription.scene.keep.body':
    'Yours forever, with every update. {credits}.',
  'subscription.scene.plus.title': 'Every scene, and the looks in Plus',
  'subscription.scene.plus.body':
    "This one and all the others, while you're a member. {prices}.",
  'subscription.scene.member.note':
    'Plays on your graph and your lights, and on your desktop in FluidWallpapers, for as long as you have Plus.',
  'subscription.scene.member.keep':
    'Want it even if Plus ends? Keep it with a credit, yours forever.',
  'subscription.scene.member.keepButton': 'Keep it forever · {credits}',

  'subscription.lapse.title': 'Your Plus membership ended',
  'subscription.lapse.body':
    'These scenes played with Plus, and their downloads were removed from this computer. Get one with a credit to keep it forever, or get Plus again for every scene.',
  'subscription.lapse.more': '+{count} more',
  'subscription.lapse.find': 'Find it',
  'subscription.lapse.notNow': 'Not now',

  'subscription.sheet.eyebrow': 'Scenes and looks',
  'subscription.sheet.description':
    "Every scene in Scenes, FluidEQ's own and the community's, and the looks in the Store (window themes, DSP skins, knobs, sliders, graph styles, top waves and meters), each from its day in Plus.",
  'subscription.sheet.heading':
    'Every scene, and the looks in Plus, while you have it',
  'subscription.sheet.lead':
    'Scenes play on your graph and your lights here, and on your desktop in FluidWallpapers; looks dress FluidEQ itself. On every computer you sign in to.',
  'subscription.sheet.choose': 'How to pay',
  'subscription.sheet.renews':
    "Plus renews until you cancel. Cancel anytime on Stripe's page.",
  'subscription.sheet.ends':
    'When Plus ends, the scenes and looks it gave stop, and their downloads are removed from this computer.',
  'subscription.sheet.pay': 'Continue to payment · {price}',
  'subscription.sheet.again': "Open Stripe's page again",
  'subscription.sheet.waiting':
    "Finish on Stripe's page in your browser. Plus switches on here by itself.",
  'subscription.sheet.fine':
    "Continuing records your agreement to the terms. You pay on Stripe's page; FluidEQ never sees your card.",
  'subscription.sheet.notNow': 'Not now',
  'subscription.sheet.done.title': 'Plus is on',
  'subscription.sheet.done.body':
    'Every scene and the looks in Plus are yours now.',
  'subscription.sheet.done.see': 'See the scenes',

  'subscription.error.termsChanged':
    'The terms were updated. Read them, then continue.',
  'subscription.error.needsEmail':
    'Confirm your email address first, then try again.',
  'subscription.error.needsUpdate': 'Update FluidEQ to get Plus.',
  'subscription.error.alreadySubscribed': 'This account already has Plus.',
  'subscription.error.notOnSale': "Plus isn't on sale right now.",
  'subscription.error.banned': "This account can't have Plus right now.",
  'subscription.error.signedOut': 'Sign in again to get Plus.',
  'subscription.error.failed':
    "Stripe's page could not be opened. Check your connection and try again.",

  'subscription.manage.opened': "Stripe's page opened in your browser.",
  'subscription.manage.none': 'This account has no Plus membership to manage.',
  'subscription.manage.signedOut': 'Sign in again to manage Plus.',
  'subscription.manage.failed':
    "Stripe's page could not be opened. Check your connection and try again.",

  'subscription.cardGet': 'Get',
  'subscription.makeScenes': 'Make your own scenes in FluidWallpapers',
  'subscription.banner.title': 'Plus: scenes and looks, one subscription',
  'subscription.banner.body':
    'One subscription for FluidEQ and FluidWallpapers: every scene, new ones too, and the looks (window themes, DSP skins, knobs, sliders, graph styles, top waves and meters), each from its day in Plus.',
  'subscription.banner.credit':
    'Want a scene or a look even without Plus? Get it with credits and it stays yours for good.',
  'subscription.banner.or': 'or {price}',
  'subscription.line.renews':
    'Every scene and the looks in Plus are yours · renews on {date} · works in FluidWallpapers too',
  'subscription.line.ends':
    'Every scene and the looks in Plus are yours until {date} · works in FluidWallpapers too',
  'subscription.line.plain':
    'Every scene and the looks in Plus are yours · works in FluidWallpapers too',
  'subscription.sheet.both':
    'One subscription for FluidEQ and FluidWallpapers: get it in either app and it counts in both.',
  'subscription.sheet.keepOne':
    'Or keep just {name} for good, even without Plus:',

  'subscription.account.yours': 'Every scene and the looks in Plus are yours',
  'subscription.includes':
    'Scenes, window themes, DSP skins, knobs, sliders, graph styles, top waves and meters: each look from its day in Plus.',
  'subscription.account.renews':
    'Renews on {date} · works in FluidWallpapers too',
  'subscription.account.ends': 'Ends on {date} · works in FluidWallpapers too',
  'subscription.welcome.title': 'Or all of it, with Plus',
  'subscription.welcome.body':
    'One subscription, in FluidEQ and FluidWallpapers: every scene, new ones too, and the looks (window themes, DSP skins, knobs, sliders, graph styles, top waves and meters), each from its day in Plus.',
  'subscription.welcome.signIn': 'Sign in to get Plus',
  'subscription.welcome.trial':
    'New to Plus? Try it free for {days} days: no card, and nothing is charged when they end.',
  'subscription.renew': 'Renew Plus',
  'subscription.pass.member': 'Member',
  'subscription.pass.ending': 'Cancelled · still yours until then',
  'subscription.everyScene.title': 'Every scene is yours',
  'subscription.everyScene.body':
    'This account owns every scene in the gallery, so Plus adds nothing to it.',
  'subscription.chip.until': 'Plus until {date}',
  'subscription.trial.button': 'Try Plus free for {days} days',
  'subscription.trial.dialFree': 'days free',
  'subscription.trial.title': 'Plus, free for {days} days',
  'subscription.trial.lead':
    'Every scene and the looks in Plus, in FluidEQ and in FluidWallpapers, for a whole week.',
  'subscription.trial.noCard': 'No card',
  'subscription.trial.noCardDetail': 'Nothing to enter and nothing is charged.',
  'subscription.trial.ends': 'It simply ends',
  'subscription.trial.endsDetail':
    'On {date}, unless you choose Plus before then.',
  'subscription.trial.kept': 'What you bought stays',
  'subscription.trial.keptDetail':
    'Scenes and looks you bought with credits are yours for good.',
  'subscription.trial.start': 'Start my free week',
  'subscription.trial.starting': 'Starting…',
  'subscription.trial.plans': 'See the plans instead',
  'subscription.trial.once':
    'One free week per account. Starting it, you agree to the',
  'subscription.trial.startedTitle': 'Your free week has started',
  'subscription.trial.startedBody':
    'Every scene and the looks in Plus are yours until {date}. Nothing will be charged.',
  'subscription.trial.explore': 'Explore scenes',
  'subscription.trial.daysLeft': 'Free week · {count} days left',
  'subscription.trial.lastDay': 'Free week · last day',
  'subscription.trial.lineEnds': 'Ends {date}. Nothing is charged.',
  'subscription.trial.keep': 'Keep Plus',
  'subscription.trial.during':
    'You are in your free week. Choose a plan to keep Plus after {date}.',
  'subscription.trial.reminderTitle': 'Your free week ends {date}',
  'subscription.trial.reminderBody':
    'Choose Plus to keep every scene and the looks in Plus. Otherwise it simply ends, and nothing is charged.',
  'subscription.trial.reminderDismiss': 'Put this away',
  'subscription.trial.endedTitle': 'Your free week has ended',
  'subscription.trial.endedBody':
    'Nothing was charged. Scenes and looks you bought with credits stay yours.',
  'subscription.trial.endedDismiss': 'Not now',
  'subscription.trial.exitTitle': 'What kept you from Plus?',
  'subscription.trial.exitHint': 'Optional, one tap.',
  'subscription.trial.exitThanks': 'Thank you, that helps.',
  'subscription.trial.reasonPrice': 'The price',
  'subscription.trial.reasonNotEnough': 'Not enough scenes I like',
  'subscription.trial.reasonFreeIsEnough': 'The free scenes are enough',
  'subscription.trial.reasonNoTime': 'No time to try it',
  'subscription.trial.reasonProblems': 'Something did not work',
  'subscription.trial.reasonPayment': 'I could not pay',
  'subscription.trial.reasonOther': 'Something else',
  'subscription.trial.ineligible': 'This account has had its free week.',
  'subscription.trial.unavailable': 'The free week is not available right now.',
  // A gift of Plus (premium 0144).
  'subscription.pass.gift': 'A gift',
  'subscription.gift.lineUntil':
    'Every scene and the looks in Plus are yours, a gift until {date} · works in FluidWallpapers too',
  'subscription.gift.line':
    'Every scene and the looks in Plus are yours, a gift · works in FluidWallpapers too',
  'subscription.gift.accountUntil':
    'A gift until {date} · works in FluidWallpapers too',
  'subscription.gift.account':
    'A gift with no end date · works in FluidWallpapers too',
};

export default subscription;
