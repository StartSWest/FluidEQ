/**
 * The notice that tells a signed-in account the terms changed since the
 * version it agreed to. Not the terms themselves — those are `terms.ts`, and
 * a word changed here raises no version.
 *
 * One sentence per version, saying what that version changed, in words a
 * member takes in at a glance; the terms carry the detail. Raising
 * PLUS_TERMS_VERSION means writing its sentence here and in every language,
 * and adding it to PLUS_TERMS_CHANGES in `common/plusTermsNotice.ts`.
 */
const termsNotice = {
  'termsNotice.title': 'The terms have changed',
  'termsNotice.read': 'Read the terms',
  'termsNotice.gotIt': 'Got it',

  'termsNotice.change.2':
    'You now need to be 18 to have an account, up from 16, because Buy Me a Coffee, which takes the payment, requires it.',
  'termsNotice.change.3':
    'Scenes you make in the Studio stay yours: sharing one by file lets other members play it, and likes on it earn you leaderboard points.',
  'termsNotice.change.4':
    'Visualizers, the new gallery: a scene you publish there is shown to Plus members until you unpublish it, and the terms list what browsing, adding and reporting sends.',
  'termsNotice.change.5':
    'Plus can now be paid yearly as well as monthly, and a membership renews at the end of whichever period you paid for. A scene you publish in Visualizers is now seen by anyone signed in, who can watch it play for a few seconds; only Plus members play it in full and add it. Plus runs on up to 5 computers at a time, and the leaderboard adds up your computers’ listening without letting a day grow faster than the clock.',
  'termsNotice.change.6':
    'The terms now also cover what a free account can try — FluidEQ’s sample scenes, not members’ scenes — reports and takedowns, sharing limits, the check against copies of FluidEQ’s scenes, version notes, gifts of Plus, and every other place FluidEQ connects to.',
  'termsNotice.change.7':
    'The leaderboard now ranks an account only while it has Plus, and Report a problem can also open a private email to FluidEQ’s maker.',
  'termsNotice.change.8':
    'The fourteen-day refund is withdrawn. Cancelling still keeps Plus on to the end of the period you paid for, and nothing more is charged.',
  'termsNotice.change.9':
    'Every scene published in Visualizers is now read by FluidEQ’s maker before anyone else sees it. And Plus can arrive without a payment: a free trial a new account can take once, and a month earned by a scene that is approved. Neither renews, and nothing is ever charged for either.',
  'termsNotice.change.10':
    'FluidEQ can also announce new scenes in the app. What’s new can also play short films of the app from fluideq.com, with nothing about you.',
  'termsNotice.change.11':
    'Scenes are now yours for good: one credit each, from packs paid once on Stripe, and a confirmed account gets some credits free to start. Every scene can be watched for a few seconds first. The Studio and publishing are free for every account, and your own scenes play everywhere once they are published. FluidEQ can also make some of its own scenes free for everyone. The Plus membership is no longer sold: one already running keeps working until FluidEQ moves its members to credits, and the scenes a member added then stay theirs.',
  'termsNotice.change.12':
    'A scene its maker unpublishes now stays with everyone who got it. A scene taken down or deleted for breaking the terms gives its buyers their credit back, and its maker gives back what those buys earned. Bans are replaced by suspension: a suspended account can ask for a refund of what it paid shortly before, and is deleted soon after. When declining or taking down a scene, FluidEQ’s maker can also stop that scene, or all of a maker’s scenes, being published for a while.',
  'termsNotice.change.13':
    'FluidEQ now counts how many computers use each audio engine, once a day, as anonymous totals: only the engine’s name is sent, with nothing that ties it to you, your account or your computer.',
  'termsNotice.change.14':
    'New accounts now get one free credit to start, instead of three.',
  'termsNotice.change.15':
    'Plus is now a subscription, monthly or yearly, that plays every scene in Scenes, in FluidEQ and FluidWallpapers, while it lasts. When it ends, the scenes you had only through Plus stop playing and their downloads are deleted; scenes you got with credits stay yours for good. A preset you share as a link is kept on FluidEQ’s service so the link opens, and each account’s scene downloads are counted per day to hold an allowance.',
  'termsNotice.change.16':
    'An account that has never had Plus may be offered a free trial of it, once: seven days, with no card, that simply ends unless you get Plus. Nothing is ever charged for it.',
  'termsNotice.change.17':
    'FluidEQ no longer sets desktop backgrounds, so it keeps none on your computer. Wallpapers live in FluidWallpapers, with the same account.',
  'termsNotice.change.18':
    'The Plus tab sells looks for FluidEQ, such as DSP skins and window themes, for credits. A look never changes what you hear, and everything FluidEQ had before stays free. Each look may also join Plus on a date shown on it, and a window theme’s looks join with it. A look can be got before the day it comes out and comes on that day; taken off sale before it, its credits come back.',
  'termsNotice.change.19':
    'Tune with AI is listed among what leaves your computer: the AI assistant you sign in to receives numbers about your music and the names of what you ask it to tune, never the audio.',
  'termsNotice.change.20':
    'FluidEQ’s service now keeps, with your account, which looks you wear, when and how many times you put them on, and where in the app you started each purchase or free trial; only FluidEQ’s maker sees it. The Plus tab also counts, as anonymous daily totals, how many times each look and scene is opened, previewed or taken to Buy or Get Plus. What you play, what you search for and how long you use FluidEQ are never kept.',
  'termsNotice.change.21':
    'Looks in the Plus tab can be liked now. Your like is kept with your account until you take it back; everybody signed in sees how many likes a look has, never who gave them.',
  'termsNotice.change.23':
    'You can now ask for emails about what is new in Plus: up to three after your free week, only if you tick the box, and each has a link that stops them. One Plus member earns a maker at most 5 credits in any 30 days, and the free week is once per person. The terms now also name the Gaming profiles you share as links, the answer you can give when the free week ends, and what the AI you sign in to receives. The free week brings up to 40 scenes and 40 looks in all. If a renewal cannot be paid, Plus goes on for 7 days. And if a pack is refunded, or its dispute is lost, what you got with its credits goes back, and so does its maker’s part. The terms also say what stays after an account is deleted: a record of its payments, without email or name, and a fingerprint of the email so that the free week is once per person.',
} as const;

export default termsNotice;
