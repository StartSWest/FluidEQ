/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

// The scene store: credits, packs, and a scene kept for good (premium 0055,
// 0057). Credit counts are said through `creditsText` (`plus/credits.ts`),
// which picks the `store.credit.*` form the language's plural rules ask for;
// every locale writes all four forms, or a missing one falls back to English.
const store = {
  'store.credit.one': '{count} credit',
  'store.credit.few': '{count} credits',
  'store.credit.many': '{count} credits',
  'store.credit.other': '{count} credits',
  'store.credits.unit.one': 'credit',
  'store.credits.unit.few': 'credits',
  'store.credits.unit.many': 'credits',
  'store.credits.unit.other': 'credits',
  'store.credits.title': 'Credits',
  'store.credits.buyTitle': 'Get credits',
  'store.credits.lead':
    'One credit keeps one scene for good. You pay once, and nothing renews.',
  'store.credits.what':
    'Each credit keeps one scene from the gallery for good: on the graph and your lights, and on your desktop in FluidWallpapers.',
  'store.credits.half':
    'Half a credit is waiting: the next scene of yours got with a paid credit makes it whole.',
  'store.credits.buy': 'Get more credits',
  'store.credits.getFree': 'Claim your free credit',
  'store.error.offline':
    "Couldn't reach FluidEQ. Check your connection and try again.",
  'store.error.signedOut': 'Sign in again to use your credits.',
  'store.error.unavailable': "The scene store isn't open yet. Try again later.",
  'store.error.server':
    'Something went wrong on our side. Nothing was spent; try again in a moment.',
  'store.error.unconfirmed':
    'Confirm your email address first. The code is in your inbox.',
  'store.error.notOnSale': "That pack isn't on sale right now. Choose another.",
  'store.error.noCredits': "You're out of credits.",
  'store.error.alreadyOwned': 'This scene is already yours.',
  'store.error.gone': 'This scene is no longer in the gallery.',
  'store.error.negative':
    'A refund left your balance below zero. A pack brings it back.',
  'store.error.banned': "This account can't get scenes.",
  'store.notice.refundedBody':
    'A purchase of {name} was refunded; what you earned from it was taken off.',
  'store.notice.refunded': 'A purchase was refunded',
  'store.notice.restored': '{name} is back in the gallery.',
  'store.notice.blockScene': 'You can’t publish it again for {count} days.',
  'store.notice.blockAccount': 'You can’t publish for {count} days.',
  'store.notice.takenDownBody':
    'We took {name} out of the gallery because it breaks the rules. Whoever bought it got their credit back, and what you earned from those buys was taken off.',
  'store.notice.takenDown': '{name} left the gallery',
  'store.notice.returnedBody': 'Your credit for it has been returned.',
  'store.notice.returned': 'This scene is no longer available.',
  'store.pack.each': '{price} a credit',
  'store.pack.best': 'Best price',
  'store.buy.title': 'Keep {name} for good?',
  'store.buy.lead':
    'It becomes yours: on the graph and your lights, and on your desktop in FluidWallpapers, on every computer you sign in to.',
  'store.buy.keep': 'Yours for good, with every update its maker publishes.',
  'store.buy.balance': 'You have {credits}. After this: {after}.',
  'store.buy.final':
    "This can't be undone. The credit is spent the moment you confirm.",
  'store.buy.buying': 'Getting it…',
  'store.buy.use': 'Use {credits}',
  'store.loading': 'Reading your credits…',
  'store.packs.title': 'You need a credit',
  'store.packs.lead':
    'Each credit keeps one scene for good. Get a pack, and {name} is one click away.',
  'store.packs.negative':
    'A refund took back credits you had already used, so your balance is {credits}. A pack brings it back above zero.',
  'store.packs.choose': 'Choose a pack',
  'store.packs.waiting':
    'Finish paying in your browser. Your credits appear here as soon as the payment goes through.',
  'store.packs.fine':
    'Paid securely through Stripe. One payment; nothing renews. Credits have no cash value. Paying means you agree to FluidEQ’s terms.',
  'store.packs.arrived': '{credits} added. Thank you!',
  'store.celebration.line': '+{credits}',
  'store.packs.again': 'Open the payment page again',
  'store.packs.pay': 'Pay {price}',
  'store.packs.none': 'No packs are on sale right now. Try again later.',
  'store.cancel': 'Cancel',
  'store.starter.title': '{credits} free to start',
  'store.starter.body': 'Once per account, for a confirmed email address.',
  'store.starter.claim': 'Claim {credits}',
  'store.welcome.title.one': 'You have {count} free credit',
  'store.welcome.title.few': 'You have {count} free credits',
  'store.welcome.title.many': 'You have {count} free credits',
  'store.welcome.title.other': 'You have {count} free credits',
  'store.welcome.claimedTitle.one': '{count} credit is yours',
  'store.welcome.claimedTitle.few': '{count} credits are yours',
  'store.welcome.claimedTitle.many': '{count} credits are yours',
  'store.welcome.claimedTitle.other': '{count} credits are yours',
  'store.welcome.cardTitle.one': '{count} free credit is waiting for you',
  'store.welcome.cardTitle.few': '{count} free credits are waiting for you',
  'store.welcome.cardTitle.many': '{count} free credits are waiting for you',
  'store.welcome.cardTitle.other': '{count} free credits are waiting for you',
  'store.welcome.cardClaimedTitle.one': '{count} credit ready to spend',
  'store.welcome.cardClaimedTitle.few': '{count} credits ready to spend',
  'store.welcome.cardClaimedTitle.many': '{count} credits ready to spend',
  'store.welcome.cardClaimedTitle.other': '{count} credits ready to spend',
  'store.welcome.eyebrow': 'Welcome to FluidEQ',
  'store.welcome.body':
    'A credit gets you one scene to keep for good, from the {visualizers} tab. Claim it now and pick your first scene.',
  'store.welcome.fine':
    'Once per account. You can watch every scene for a few seconds before you spend a credit.',
  'store.welcome.later': 'Later',
  'store.welcome.claimedBody':
    'Pick your first scene. {notMine} is on, so the {visualizers} tab shows only scenes you don’t have.',
  'store.welcome.pick': 'Pick my first scene',
  'store.welcome.cardBody': 'Claim it and pick your first scene to keep.',
  'store.welcome.cardClaimedBody':
    'Showing scenes you don’t have yet. Watch any of them for a few seconds, then get it for one credit.',
  'store.welcome.gotIt': 'Got it',
  'store.get': 'Get · {credits}',
  'store.scene.tasted':
    'That was a {seconds}-second taste. Get it to keep watching, for good.',
  'store.scene.locked': 'Get it to see it play here on your music.',
  'store.scene.yours': 'Yours for good',
  'store.scene.keep': 'Keep it for good',
  'store.scene.fine':
    'A scene you get is yours for good, on your account. Nobody can resell it.',
  'store.official.fine':
    'Part of the FluidEQ collection: yours for good once you get it.',
  'store.like.ownersOnly': '{count} likes. Get the scene to like it.',
  'store.error.termsOutdated':
    'The terms have changed. Update FluidEQ to read the new version before buying credits.',
  // The server's daily download allowance (server 0117): {time} is when
  // downloads come back, on the reader's clock (`SceneDownloadsPausedNotice`).
  'store.download.limit':
    "You've reached today's limit for scene downloads. They start again at {time}.",
  'store.download.limitTomorrow':
    "You've reached today's limit for scene downloads. They start again tomorrow at {time}.",
  'store.download.busy':
    'Scene previews are paused for the rest of the day while the gallery is very busy. Scenes you own still download.',
};

export default store;
