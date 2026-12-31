import type { TranslationKey } from 'common/i18n/en';
import type { TCommunityGlyph } from '../community/Glyph';

/**
 * The shape of the Plus terms: which sections, in which order, with which
 * picture, and which sentences each holds. The words are in the `terms.*`
 * dictionaries; this is only the order they are read in.
 *
 * What the app sends is its own kind of section — a row per thing sent, each
 * with when and who can see it — because that is the part a person comes back
 * to, and a table answers "does it send X" faster than any paragraph.
 */

export interface ITermsHighlight {
  glyph: TCommunityGlyph;
  title: TranslationKey;
  body: TranslationKey;
}

/** The four facts that matter most, on top, before a word of the rest. */
export const TERMS_HIGHLIGHTS: readonly ITermsHighlight[] = [
  {
    glyph: 'credit',
    title: 'terms.short.credits.title',
    body: 'terms.short.credits.body',
  },
  {
    glyph: 'monitor',
    title: 'terms.short.free.title',
    body: 'terms.short.free.body',
  },
  {
    glyph: 'shield',
    title: 'terms.short.choice.title',
    body: 'terms.short.choice.body',
  },
  {
    glyph: 'headphones',
    title: 'terms.short.music.title',
    body: 'terms.short.music.body',
  },
];

export interface ITermsSentRow {
  id: string;
  glyph: TCommunityGlyph;
  what: TranslationKey;
  when: TranslationKey;
  who: TranslationKey;
}

/**
 * Everything the app sends, in the order a person meets it. `payoutsOpen` is
 * `CREATOR_PAYOUTS_OPEN`: closed, nothing about paying creators is said.
 */
const sentRows = (payoutsOpen: boolean): readonly ITermsSentRow[] => [
  {
    id: 'sign-in',
    glyph: 'person',
    what: 'terms.sent.signIn.what',
    when: 'terms.sent.signIn.when',
    who: 'terms.sent.signIn.who',
  },
  {
    // The name each request carries (main/account/clientAgent.ts).
    id: 'app-version',
    glyph: 'monitor',
    what: 'terms.sent.appVersion.what',
    when: 'terms.sent.appVersion.when',
    who: 'terms.sent.appVersion.who',
  },
  {
    // Plus, the scene subscription (revision 15; premium 0122): whether the
    // account has it, read on the same events as the store.
    id: 'subscription',
    glyph: 'refresh',
    what: 'terms.sent.subscription.what',
    when: 'terms.sent.subscription.when',
    who: 'terms.sent.subscription.who',
  },
  {
    // Its checkout and Stripe's page for it, and what Stripe tells the
    // server about it.
    id: 'subscription-payment',
    glyph: 'card',
    what: 'terms.sent.subscriptionPayment.what',
    when: 'terms.sent.subscriptionPayment.when',
    who: 'terms.sent.subscriptionPayment.who',
  },
  {
    // Credits and the scenes owned, read on the same events as Plus
    // (`plus/sceneOwnership.ts`).
    id: 'store',
    glyph: 'credit',
    what: 'terms.sent.store.what',
    when: 'terms.sent.store.when',
    who: 'terms.sent.store.who',
  },
  {
    // A pack paid for on Stripe: the checkout the app asks for, and the
    // signed events Stripe sends the server (premium 0057).
    id: 'credits',
    glyph: 'card',
    what: 'terms.sent.credits.what',
    when: 'terms.sent.credits.when',
    who: 'terms.sent.credits.who',
  },
  {
    // Notices about an account's scenes, read with the store and marked seen
    // on the server, and a suspended account's refund (premium 0105).
    id: 'notices',
    glyph: 'mail',
    what: 'terms.sent.notices.what',
    when: 'terms.sent.notices.when',
    who: 'terms.sent.notices.who',
  },
  ...(payoutsOpen
    ? [
        {
          // Creator payouts (premium 0064): the card's status read, the
          // sign-up, and what Stripe reports back about the creator's account.
          id: 'payouts',
          glyph: 'card' as const,
          what: 'terms.sent.payouts.what' as const,
          when: 'terms.sent.payouts.when' as const,
          who: 'terms.sent.payouts.who' as const,
        },
      ]
    : []),
  {
    id: 'scene-get',
    glyph: 'check',
    what: 'terms.sent.sceneGet.what',
    when: 'terms.sent.sceneGet.when',
    who: payoutsOpen
      ? 'terms.sent.sceneGet.whoPayouts'
      : 'terms.sent.sceneGet.who',
  },
  {
    // The Store's looks (revision 18, premium 0156): the list, each look's
    // pictures as it is seen and the owned looks' signed files, read with
    // the same token; then each look got with credits.
    id: 'look-store',
    glyph: 'credit',
    what: 'terms.sent.lookStore.what',
    when: 'terms.sent.lookStore.when',
    who: 'terms.sent.lookStore.who',
  },
  {
    id: 'look-get',
    glyph: 'check',
    what: 'terms.sent.lookGet.what',
    when: 'terms.sent.lookGet.when',
    who: 'terms.sent.lookGet.who',
  },
  {
    // A like on a theme or a piece of the Store (revision 21, premium 0216).
    id: 'look-like',
    glyph: 'heart',
    what: 'terms.sent.lookLike.what',
    when: 'terms.sent.lookLike.when',
    who: 'terms.sent.lookLike.who',
  },
  {
    // The looks a signed-in member wears, kept for FluidEQ's maker as a
    // scene added is (revision 20, premium 0179): told only when it changes.
    id: 'look-worn',
    glyph: 'theme',
    what: 'terms.sent.lookWorn.what',
    when: 'terms.sent.lookWorn.when',
    who: 'terms.sent.lookWorn.who',
  },
  {
    // The Store's anonymous daily counts (revision 20, premium 0194).
    id: 'store-steps',
    glyph: 'store',
    what: 'terms.sent.storeSteps.what',
    when: 'terms.sent.storeSteps.when',
    who: 'terms.sent.storeSteps.who',
  },
  {
    // A Plus member's first deliberate set, install or add of a member's
    // scene, which earns its maker half a credit once (premium 0122).
    id: 'subscription-claim',
    glyph: 'check',
    what: 'terms.sent.subscriptionClaim.what',
    when: 'terms.sent.subscriptionClaim.when',
    who: 'terms.sent.subscriptionClaim.who',
  },
  {
    // Recorded by the checkout, the export and the publish alike, and kept
    // whether or not a payment follows.
    id: 'agreement',
    glyph: 'check',
    what: 'terms.sent.agreement.what',
    when: 'terms.sent.agreement.when',
    who: 'terms.sent.agreement.who',
  },
  {
    id: 'looks',
    glyph: 'looks',
    what: 'terms.sent.looks.what',
    when: 'terms.sent.looks.when',
    who: 'terms.sent.looks.who',
  },
  {
    // Since premium 0117 every scene file, picture and clip comes from R2
    // through a link the scene-media function signs for two minutes, and
    // each account's links are counted per UTC day for its allowance
    // (scene_media_days, kept 90 days; scene_media_marks past half of it).
    id: 'scene-downloads',
    glyph: 'download',
    what: 'terms.sent.downloads.what',
    when: 'terms.sent.downloads.when',
    who: 'terms.sent.downloads.who',
  },
  {
    id: 'catalogue',
    glyph: 'lock',
    what: 'terms.sent.catalogue.what',
    when: 'terms.sent.catalogue.when',
    who: 'terms.sent.catalogue.who',
  },
  {
    id: 'profile',
    glyph: 'mention',
    what: 'terms.sent.profile.what',
    when: 'terms.sent.profile.when',
    who: 'terms.sent.profile.who',
  },
  {
    id: 'scene-export',
    glyph: 'studio',
    what: 'terms.sent.sceneExport.what',
    when: 'terms.sent.sceneExport.when',
    who: 'terms.sent.sceneExport.who',
  },
  {
    id: 'scene-like',
    glyph: 'heart',
    what: 'terms.sent.sceneLike.what',
    when: 'terms.sent.sceneLike.when',
    who: 'terms.sent.sceneLike.who',
  },
  {
    // The free week's emails, asked for by a box (premium 0215).
    id: 'plus-news',
    glyph: 'mail',
    what: 'terms.sent.plusNews.what',
    when: 'terms.sent.plusNews.when',
    who: 'terms.sent.plusNews.who',
  },
  {
    // One tap on why the free week ended without Plus (premium 0054): one
    // answer an account, a listed reason and never a note.
    id: 'trial-exit',
    glyph: 'history',
    what: 'terms.sent.trialExit.what',
    when: 'terms.sent.trialExit.when',
    who: 'terms.sent.trialExit.who',
  },
  {
    id: 'announcements',
    glyph: 'mail',
    what: 'terms.sent.announcements.what',
    when: 'terms.sent.announcements.when',
    who: 'terms.sent.announcements.who',
  },
  // Revision 13 (premium 0110): the one anonymous count, beside the other
  // thing the app sends on its own while signed in.
  {
    id: 'engine-count',
    glyph: 'server',
    what: 'terms.sent.engine.what',
    when: 'terms.sent.engine.when',
    who: 'terms.sent.engine.who',
  },
  {
    id: 'scene-publish',
    glyph: 'upload',
    what: 'terms.sent.scenePublish.what',
    when: 'terms.sent.scenePublish.when',
    who: 'terms.sent.scenePublish.who',
  },
  {
    id: 'gallery',
    glyph: 'plus',
    what: 'terms.sent.gallery.what',
    when: 'terms.sent.gallery.when',
    who: 'terms.sent.gallery.who',
  },
  {
    // Copy share link (premium 0116, share_preset): the preset's name and its
    // share code are kept under an eight-character id, with the author's id;
    // shared_preset answers the name, the code and the author's display name
    // to anyone, never the author's id.
    id: 'preset-link',
    glyph: 'link',
    what: 'terms.sent.presetLink.what',
    when: 'terms.sent.presetLink.when',
    who: 'terms.sent.presetLink.who',
  },
  {
    // Opening a link reads shared_preset with the public key alone.
    id: 'preset-open',
    glyph: 'eye',
    what: 'terms.sent.presetOpen.what',
    when: 'terms.sent.presetOpen.when',
    who: 'terms.sent.presetOpen.who',
  },
  {
    // Ratings and reviews of shared presets (premium 0128): one per account
    // per preset, never the author's own, words cleaned and link-free; the
    // reader answers counts, the average from three ratings, and the newest
    // reviews with each reviewer's display name, never an account id.
    id: 'preset-rate',
    glyph: 'text-mark',
    what: 'terms.sent.presetRate.what',
    when: 'terms.sent.presetRate.when',
    who: 'terms.sent.presetRate.who',
  },
  {
    // Four reasons and nothing to type; three reports hide the item until
    // the admin keeps it, takes it down or restores it.
    id: 'preset-report',
    glyph: 'report',
    what: 'terms.sent.presetReport.what',
    when: 'terms.sent.presetReport.when',
    who: 'terms.sent.presetReport.who',
  },
  {
    // Copy link on a Gaming profile, and opening one (premium 0145): the
    // presets' short links again, in a table of their own.
    id: 'gaming-link',
    glyph: 'link',
    what: 'terms.sent.gamingLink.what',
    when: 'terms.sent.gamingLink.when',
    who: 'terms.sent.gamingLink.who',
  },
  {
    // Not Plus, but not only GitHub either: reading and posting go to GitHub
    // directly, while signing in, renewing and signing out pass through this
    // server's `github-token` function, which holds the app's secret.
    id: 'forum',
    glyph: 'general',
    what: 'terms.sent.forum.what',
    when: 'terms.sent.forum.when',
    who: 'terms.sent.forum.who',
  },
];

export interface ITermsSection {
  id: string;
  glyph: TCommunityGlyph;
  title: TranslationKey;
  /**
   * Paragraphs, or — for a section that is a list of separate facts — the
   * points of a list. A section that is the table of what is sent has none.
   */
  body: 'paragraphs' | 'points' | 'sent';
  lines: readonly TranslationKey[];
}

const sections = (payoutsOpen: boolean): readonly ITermsSection[] => [
  {
    // First: how a scene becomes the reader's, which is now how most of
    // what follows is reached (revision 11).
    id: 'credits',
    glyph: 'credit',
    title: 'terms.credits.title',
    body: 'paragraphs',
    lines: [
      'terms.credits.p1',
      'terms.credits.p2',
      'terms.credits.p3',
      'terms.credits.p4',
      'terms.credits.p5',
      'terms.credits.p6',
      'terms.credits.p7',
    ],
  },
  {
    // Looks sold in the Store (revision 18): beside the credits that buy
    // them, before Plus, which opens graph styles alone among them.
    id: 'store',
    glyph: 'looks',
    title: 'terms.store.title',
    body: 'paragraphs',
    lines: [
      'terms.store.p1',
      'terms.store.p2',
      // A look bought before its day (premium 0166), beside buying.
      'terms.store.early',
      'terms.store.p3',
      'terms.store.p4',
      'terms.store.p5',
      'terms.store.p6',
      'terms.store.p7',
    ],
  },
  {
    // Plus, the scene subscription (revision 15), where the old membership
    // of that name stood: the other way to play scenes.
    id: 'subscription',
    glyph: 'card',
    title: 'terms.subscription.title',
    body: 'paragraphs',
    lines: [
      'terms.subscription.p1',
      'terms.subscription.p2',
      'terms.subscription.p3',
      'terms.subscription.p4',
      'terms.subscription.p5',
      'terms.subscription.p6',
    ],
  },
  {
    id: 'account',
    glyph: 'person',
    title: 'terms.account.title',
    body: 'paragraphs',
    lines: [
      'terms.account.p1',
      'terms.account.p2',
      'terms.account.plusNews',
      'terms.account.p3',
      'terms.account.p4',
    ],
  },
  {
    id: 'sent',
    glyph: 'upload',
    title: 'terms.sent.title',
    body: 'sent',
    lines: ['terms.sent.intro'],
  },
  {
    id: 'never',
    glyph: 'monitor',
    title: 'terms.never.title',
    body: 'points',
    lines: [
      'terms.never.p1',
      'terms.never.p2',
      'terms.never.p3',
      'terms.never.p4',
      'terms.never.p5',
    ],
  },
  {
    id: 'protect',
    glyph: 'lock',
    title: 'terms.protect.title',
    body: 'points',
    lines: [
      'terms.protect.p1',
      'terms.protect.p2',
      'terms.protect.p3',
      'terms.protect.p4',
      payoutsOpen ? 'terms.protect.p5Payouts' : 'terms.protect.p5',
      'terms.protect.p6',
      'terms.protect.p7',
    ],
  },
  {
    // What may be published, now that a scene is the only thing a member
    // puts in front of the others: the forum is GitHub's, under its rules.
    id: 'rules',
    glyph: 'report',
    title: 'terms.rules.title',
    body: 'paragraphs',
    lines: [
      'terms.rules.p1',
      'terms.rules.p2',
      'terms.rules.p3',
      'terms.rules.p6',
      'terms.rules.p4',
      payoutsOpen ? 'terms.rules.p5Payouts' : 'terms.rules.p5',
    ],
  },
  {
    id: 'keep',
    glyph: 'delete',
    title: 'terms.keep.title',
    body: 'points',
    lines: [
      'terms.keep.p2',
      'terms.keep.p3',
      'terms.keep.p4',
      'terms.keep.p5',
      'terms.keep.p10',
      'terms.keep.p12',
      'terms.keep.p7',
      'terms.keep.p11',
      // What payouts keep: said only while creators can be paid.
      ...(payoutsOpen ? ['terms.keep.p8' as const] : []),
      'terms.keep.p9',
      'terms.keep.p6',
    ],
  },
  {
    id: 'looks',
    glyph: 'looks',
    title: 'terms.looks.title',
    body: 'paragraphs',
    lines: ['terms.looks.p1', 'terms.looks.p2', 'terms.looks.p3'],
  },
  {
    // The member's own work, and the one permission sharing it gives. Beside
    // the Plus looks, because the two are the same question asked from each
    // side: whose is it, and what may the other side do with it.
    id: 'scenes',
    glyph: 'studio',
    title: 'terms.scenes.title',
    body: 'points',
    lines: [
      'terms.scenes.p1',
      'terms.scenes.p2',
      'terms.scenes.p3',
      payoutsOpen ? 'terms.scenes.p4Payouts' : 'terms.scenes.p4',
      'terms.scenes.p6',
      'terms.scenes.p7',
      'terms.scenes.p8',
      'terms.scenes.p9',
      'terms.scenes.p10',
      'terms.scenes.p11',
    ],
  },
  ...(payoutsOpen
    ? [
        {
          // Getting paid: the creator terms the sign-up dialog shows, quoted
          // from its own keys so the two can never say different things.
          id: 'payouts',
          glyph: 'credit' as const,
          title: 'terms.payouts.title' as const,
          body: 'points' as const,
          lines: [
            'terms.payouts.p1',
            'creator.terms.share',
            'creator.terms.paidCredits',
            'creator.terms.hold',
            'creator.terms.minimum',
            'creator.terms.stripe',
            'creator.terms.rights',
            'creator.terms.taxes',
            'creator.terms.changes',
          ] as const,
        },
      ]
    : []),
  {
    // Everything FluidEQ reaches that is not its own service, so the table
    // above can promise to be complete about the service without the rest of
    // the app going unmentioned.
    id: 'elsewhere',
    glyph: 'send',
    title: 'terms.elsewhere.title',
    body: 'points',
    lines: [
      'terms.elsewhere.p1',
      'terms.elsewhere.p2',
      // The Help video, written after p9 and read beside the other things
      // FluidEQ fetches: the numbers are identifiers, this list is the order.
      'terms.elsewhere.p10',
      'terms.elsewhere.p3',
      // The Studio's AI link, written after p8 and read beside the models:
      // the numbers are identifiers, this list is the order.
      'terms.elsewhere.p9',
      // Tune with AI's assistant, written after p10 and read beside the
      // Studio's: the numbers are identifiers, this list is the order.
      'terms.elsewhere.p11',
      // The Studio's chat and, through it, Higgsfield.
      'terms.elsewhere.p12',
      'terms.elsewhere.p4',
      'terms.elsewhere.p5',
      'terms.elsewhere.p6',
      'terms.elsewhere.p7',
      payoutsOpen ? 'terms.elsewhere.p8Payouts' : 'terms.elsewhere.p8',
      // An album looked up on the web, another thing the browser opens.
      'terms.elsewhere.p13',
    ],
  },
  {
    id: 'changes',
    glyph: 'refresh',
    title: 'terms.changes.title',
    body: 'paragraphs',
    lines: ['terms.changes.p1', 'terms.changes.p2'],
  },
  {
    id: 'contact',
    glyph: 'mail',
    title: 'terms.contact.title',
    body: 'paragraphs',
    lines: ['terms.contact.p1'],
  },
];

export interface ITermsLayout {
  intro: TranslationKey;
  sentRows: readonly ITermsSentRow[];
  sections: readonly ITermsSection[];
}

/**
 * The whole document, with or without what concerns paying creators.
 *
 * Takes the switch rather than importing it, because the site lays its /terms
 * out from this module as plain data (`import-app-terms.mjs`) and reads the
 * switch beside it. Every sentence that mentions payouts has a twin without
 * them, so turning `CREATOR_PAYOUTS_OPEN` on brings the text back unchanged.
 */
export const termsLayout = (payoutsOpen: boolean): ITermsLayout => ({
  intro: payoutsOpen ? 'terms.introPayouts' : 'terms.intro',
  sentRows: sentRows(payoutsOpen),
  sections: sections(payoutsOpen),
});
