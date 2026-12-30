/**
 * The FluidEQ terms: linked beside the credit packs and Plus before anybody
 * pays, and readable from the Account panel at any time.
 *
 * Written to be read rather than clicked past — short paragraphs, plain
 * words, and every piece of information the app sends listed with when it
 * goes and who can see it. The numbers are placeholders filled from
 * `common/plusTerms.ts` and the code that keeps them, so the text cannot
 * promise what the code does not do. Changing what this says means raising
 * PLUS_TERMS_VERSION, in every language at once.
 *
 * Revision 15: Plus is the scene subscription, and the old membership of that
 * name — Buy Me a Coffee, gifts, free trials, earned months — is gone from the
 * text, because nobody holds it (Ivan, 2026-11-27). The same account's terms
 * are FluidWallpapers', which vendors this file: its words are the ones
 * FluidWallpapers wrote for revision 15, word for word.
 *
 * Revision 16: a free trial of Plus, once per account that never had it —
 * seven days, no card, ending by itself (premium 0141). Plus's second
 * paragraph says what it is; the payment and agreement rows say when a
 * start sends something.
 *
 * Revision 17: FluidEQ sets no desktop backgrounds any more, so they are
 * gone from what it remembers on the computer and from the lighting line.
 *
 * Revision 19: Tune with AI is listed among what leaves the computer: the
 * AI assistant the member signs in to receives numbers about the music and
 * the names of what it is asked to tune, never the audio; the line on what
 * never leaves says so (Ivan, 2026-12-18: "Sí, así").
 *
 * Revision 20: the looks a signed-in member wears are kept with the account,
 * as a scene added is (premium 0179): their row among what is sent, the
 * looks worn among what goes with the account, and the times each was put
 * on among the only counts. Amended before any release carried it (Ivan,
 * 2026-12-21; premium 0194): the Store's anonymous daily counts have their
 * own row and stand among the only counts, where a purchase or a trial was
 * started from joins the two payment rows and what goes with the account,
 * and "there is no tracking" says instead what is never recorded.
 */
const terms = {
  'terms.eyebrow': 'FluidEQ account',
  'terms.title': 'Terms and privacy',
  'terms.meta': 'Version {version} · In effect since {date}',
  'terms.intro':
    'These terms cover your FluidEQ account: credits and the scenes and looks you get with them, the Plus subscription, the Plus tab, the presets you share as links, the Studio, and the scenes you share. They list everything the app sends to FluidEQ’s service, when it goes and who can see it, and, near the end, every other place FluidEQ connects to.',
  'terms.introPayouts':
    'These terms cover your FluidEQ account: credits and the scenes and looks you get with them, the Plus subscription, the Plus tab, the presets you share as links, the Studio, and the scenes you share and getting paid for them. They list everything the app sends to FluidEQ’s service, when it goes and who can see it, and, near the end, every other place FluidEQ connects to.',
  'terms.link': 'Terms and privacy',

  'terms.short.title': 'The short version',
  'terms.short.free.title': 'The equaliser, the rack and the players stay free',
  'terms.short.free.body':
    'FluidEQ keeps working offline and without an account, as it always has. The Studio and publishing are free too.',
  'terms.short.choice.title': 'You choose what is shared',
  'terms.short.choice.body':
    'Nothing you make leaves your computer unless you share, export or publish it.',
  'terms.short.music.title': 'Never your music',
  'terms.short.music.body':
    'FluidEQ’s service never receives your audio or your track names. It receives your EQ only as a preset or a Gaming profile you choose to share as a link.',

  'terms.subscription.title': 'Plus',
  'terms.subscription.p1':
    'Plus is the subscription that plays every scene, by the month or by the year. It plays every scene in Scenes — FluidEQ’s own and the ones members publish — in FluidEQ and in FluidWallpapers, on every computer you sign in to with this account, for as long as it lasts: on the graph, your desktop, your lights and as live wallpapers, each in its current version, and every look in the Plus tab that has joined Plus. Earlier versions, and scenes no longer in the Plus tab, are not part of it.',
  'terms.subscription.p2':
    'It is sold by the month or by the year, at the price and in the currency shown before you pay and again on Stripe’s page, and paid through Stripe under its own terms; FluidEQ never sees your card or bank details. It renews at the end of each period you paid for until you cancel it. An account has one Plus subscription at a time: a second one is refused. Somebody who has never had Plus may be offered one free trial of Plus, once, whatever account or spelling of their email address they use: seven days, with no card. Starting it charges nothing, and it never turns into a paid Plus subscription by itself: when the seven days end, it simply ends, unless you get Plus. During the trial Plus works as described here, except that it earns members nothing for their scenes; when it ends, the scenes it played stop and their downloads are deleted, as when Plus ends, and the scenes you got with credits stay yours. It also has a total, counted in FluidEQ and in FluidWallpapers together: up to 40 different scenes and 40 different looks, until your first payment. What it has brought keeps working while it lasts; past the total, nothing new is added. What you made or got with credits does not count. If you get Plus during the trial, the days left may be kept before your first payment, as Stripe’s page shows before you pay. The trial may stop being offered at any time; one already started keeps its days.',
  'terms.subscription.p3':
    'You can cancel at any time, change your card, or switch between monthly and yearly on Stripe’s page for Plus, which Manage Plus opens. Plus, once cancelled, keeps working until the end of the period you paid for, and nothing more is charged. If a renewal cannot be paid, Plus keeps working for 7 days from the first payment that fails, and then stops. Stripe goes on trying for up to about two weeks, and Plus comes back by itself as soon as it is paid; if it is not, Plus ends. If the payment that fails is the first one after a free trial, there are no such days: Plus stops when the trial ends and comes back when it is paid.',
  'terms.subscription.p4':
    'Scenes you play with Plus are licensed to you only while you have Plus. When it ends — cancelled, unpaid, or a payment refunded in full or disputed, which ends it at once — every scene and look you had only through Plus stops playing at once in FluidEQ and in FluidWallpapers, and its copies downloaded to your computers are deleted from them. The scenes you got with credits, your own scenes and everything you made are never touched: a scene you got with a credit stays yours for good. Get Plus again and the scenes play again, downloading once more the next time you choose them.',
  'terms.subscription.p5':
    'Any scene or look can still be got with credits to keep for good, whether you have Plus or not, and what you got with credits never depends on Plus.',
  'terms.subscription.p6':
    'Without a connection, Plus keeps working until the end of the period last confirmed, and for up to {graceDays} days after the app last confirmed it if a renewal could not be checked. Plus, cancelled to end with its period, ends then, with no days after it.',

  'terms.account.title': 'Your account',
  'terms.account.p1':
    'An account is an email address, a password and, if you give one, a name, and you need to be at least {age} to create one. The password travels encrypted to the sign-in service and is stored there only as a one-way hash, which nobody can read back, the maker included.',
  'terms.account.p2':
    'Your email receives the codes that confirm your address and reset your password. It is never shown to other members: in Scenes you appear by the handle and display name you choose.',
  'terms.account.plusNews':
    'If you tick the box that asks for it, your email also receives up to three messages about what is new in Plus after your free week. Nobody is written to without that tick, and each message has a link that stops them.',
  'terms.account.p3':
    'On your computer, the app keeps your session encrypted by the operating system. Accounts are personal, so keep your password to yourself.',
  'terms.account.p4':
    'An account stays signed in on up to {computers} computers at a time — at home and at work, or the computers Share Audio plays between. Signing in on one more signs out the computer used least recently, within the hour.',

  'terms.sent.title': 'What the app sends, and when',
  'terms.sent.intro':
    'Everything the app sends to FluidEQ’s service, always over an encrypted connection. The other places FluidEQ connects to are listed further down.',
  'terms.sent.when': 'When',
  'terms.sent.who': 'Who can see it',
  'terms.sent.signIn.what':
    'Your email and password, and the name you give when you sign up',
  'terms.sent.signIn.when':
    'When you create an account, sign in, confirm your address or reset your password',
  'terms.sent.signIn.who':
    'The sign-in service keeps your email and name, and the password only as a hash nobody can read.',
  'terms.sent.appVersion.what':
    'FluidEQ’s name and version, and whether it runs on Windows, macOS or Linux',
  'terms.sent.appVersion.when': 'With requests to FluidEQ’s service',
  'terms.sent.appVersion.who':
    'FluidEQ’s maker, who sees the version beside your account. It is kept with the session of each signed-in computer and, the version alone, in daily totals that name nobody.',
  'terms.sent.subscription.what':
    'Your sign-in token and account id, to read whether your account has Plus, on which plan and until when',
  'terms.sent.subscription.when':
    'When the app starts, when you sign in, when you come back to the computer (at most every few hours, and every time after you open Stripe’s checkout or its page for Plus, until it changes), and when the service says your Plus changed',
  'terms.sent.subscription.who':
    'Only you and the maker. Your computer keeps the answer encrypted, so Plus keeps working without a connection for as long as it may.',
  'terms.sent.subscriptionPayment.what':
    'The plan you choose, the app you get Plus from, where in it you pressed Get Plus and on which look or scene, your language and the terms version you agreed to; then, from Stripe: the email you pay with, your Plus subscription’s plan, status and period, whether it renews, and Stripe’s ids for you as a customer, your Plus subscription and its payments',
  'terms.sent.subscriptionPayment.when':
    'When you choose a plan and continue to payment, when you start the free trial, when you open Manage Plus, and when Stripe confirms, renews, changes, cancels, refunds or disputes it',
  'terms.sent.subscriptionPayment.who':
    'The maker, to turn your Plus on and off, and to see which parts of the app lead to Plus. Your card goes only to Stripe.',
  'terms.sent.subscriptionClaim.what':
    'Which member’s scene you set as a wallpaper, install or add while you have Plus',
  'terms.sent.subscriptionClaim.when':
    'The first time you set, install or add a member’s scene you do not own, while you have Plus',
  'terms.sent.subscriptionClaim.who':
    'Kept with your account, so it counts once. While your Plus is paid, the scene’s maker earns half a credit from it, and never learns who.',
  'terms.sent.agreement.what':
    'Which version of these terms you agreed to, and when',
  'terms.sent.agreement.when':
    'When you continue to payment for credits or Plus, start the free trial, export a scene or publish one',
  'terms.sent.agreement.who':
    'The maker. It is kept with your account, even if you do not go on to pay.',
  'terms.sent.looks.what':
    'Your sign-in token, and the ids of the FluidEQ scenes you have installed that have a new version, to download them',
  'terms.sent.looks.when':
    'When the app starts, when you come back to the computer and when you open the list of looks, to fetch new versions and to learn which shared scenes were taken down',
  'terms.sent.looks.who':
    'Nothing is kept beyond the daily download count. Every look is signed, and your computer checks the signature before playing it.',
  'terms.sent.downloads.what':
    'Your sign-in token and which scene, picture or clip to download',
  'terms.sent.downloads.when':
    'When FluidEQ downloads a scene you play, or a scene’s picture or clip in Scenes. A file already on your computer is never downloaded again',
  'terms.sent.downloads.who':
    'The files come from Cloudflare, through links that work for two minutes. To hold a daily allowance, FluidEQ’s service counts how many files and bytes each account downloads each day and keeps the count 90 days; a day on which an account uses half its allowance or more is noted with the time and the scenes it asked for. Only the maker sees them.',
  'terms.sent.catalogue.what': 'Nothing about you',
  'terms.sent.catalogue.when':
    'When FluidEQ starts, at most every few hours, to show which of FluidEQ’s scenes exist, with or without an account',
  'terms.sent.catalogue.who':
    'Nothing is kept. The request only fetches the public list of looks and, for somebody not signed in, the scenes’ public pictures and clips.',
  'terms.sent.profile.what': 'The handle and display name you choose',
  'terms.sent.profile.when':
    'When you choose or change them in the Account panel',
  'terms.sent.profile.who':
    'Every signed-in account: on the scenes you publish and on your maker page in Scenes, where they can be searched. Names that pose as FluidEQ or its staff are refused. Your display name also shows on the presets you share as links, to anyone with the link.',
  'terms.sent.sceneExport.what':
    'A scene you export: its code, settings, pictures, 3D models and ambient elements',
  'terms.sent.sceneExport.when': 'When you press Export in the Studio',
  'terms.sent.sceneExport.who':
    'The service checks the scene, removes the comments from its code and signs it, adding your display name and account id to the file. It keeps a record of which scene and version you exported, when, and a fingerprint of the file. Whoever you send the file to sees your display name and account id; the scene plays for them once they own it.',
  'terms.sent.sceneLike.what':
    'Which member’s scene is on screen, and your like on it',
  'terms.sent.sceneLike.when':
    'When a member’s scene plays, to show its likes, and when you press the heart or take a like back',
  'terms.sent.sceneLike.who':
    'Your like is kept with your account. Members see how many likes a scene has, never who gave them.',
  'terms.sent.plusNews.what':
    'Your yes or no to emails about what is new in Plus, and your language',
  'terms.sent.plusNews.when':
    'When you tick or untick that box: in the reminder of what is new, when you start the free week, or in the Account panel',
  'terms.sent.plusNews.who':
    'Kept with your account until it is deleted, with which of those emails you were sent and whether you pressed something in them. FluidEQ’s maker sees it. Whether you opened one is not known.',
  'terms.sent.trialExit.what':
    'Your answer to “What kept you from Plus?”, if you give one: one of the reasons listed there, with FluidEQ’s name and version',
  'terms.sent.trialExit.when':
    'When you press a reason, after a free trial that ended without Plus',
  'terms.sent.trialExit.who':
    'Kept with your account until it is deleted. Only FluidEQ’s maker sees it.',
  'terms.sent.announcements.what':
    'Your sign-in token, or nothing about you if you are not signed in, to ask whether FluidEQ has announced new scenes or other news',
  'terms.sent.announcements.when':
    'When FluidEQ starts, when you sign in and when you come back to the computer',
  'terms.sent.announcements.who':
    'Nothing is kept. Which announcements you have already seen stays on your computer.',
  'terms.sent.engine.what':
    'Which audio engine you chose — the FluidEQ Engine, Equalizer APO or none yet — as one word, with nothing about you or this computer',
  'terms.sent.engine.when':
    'At most once a day while you are signed in, once you have been shown these terms',
  'terms.sent.engine.who':
    'Only daily totals are kept: one number per engine per day. Nothing ties it to you, your account or your computer, and FluidEQ’s maker sees only how many.',
  'terms.sent.scenePublish.what':
    'A scene you publish, as for an export, with one cover picture, up to two categories and a note about what is new, if you write one',
  'terms.sent.scenePublish.when': 'When you press Publish in the Studio',
  'terms.sent.scenePublish.who':
    'Once FluidEQ’s maker approves it, in Scenes, until you unpublish it, anyone signed in to FluidEQ sees its picture, name, categories, version notes, likes and adds, with your display name, handle and maker page, and can watch it for {tasteSeconds} seconds. Members who got it with a credit play it and add it, and Plus members play it while they have Plus. FluidEQ’s maker keeps the scene and the record that you published it, as for an export.',
  'terms.sent.gallery.what':
    'In Scenes: what you search for, the scenes and makers you open, the scenes you add, and any scene you report with its reason',
  'terms.sent.gallery.when':
    'When you browse Scenes or press Add or Report, and when the app looks for new versions of the scenes you added by asking for their makers’ scenes',
  'terms.sent.gallery.who':
    'Searches are not kept. What you open is kept only in the Plus tab’s daily totals, which say nothing about who. An add is kept with your account; members see how many added a scene, never who. A report is kept with your account and a fingerprint of the scene as it was; FluidEQ’s maker sees how many reports a scene has and why, never who sent them.',
  'terms.sent.presetLink.what':
    'A preset of yours you share as a link: its name and its settings, the curve and the rack it plays',
  'terms.sent.presetLink.when':
    'When you press Copy share link on the preset’s card',
  'terms.sent.presetLink.who':
    'Anyone with the link, on fluideq.com and in FluidEQ: they see the preset’s name, its settings and your display name, never your email or account id. The link keeps working until it is taken down or your account is deleted.',
  'terms.sent.presetOpen.what':
    'The eight letters and digits of a preset link you open',
  'terms.sent.presetOpen.when':
    'When you open a preset link in FluidEQ, to fetch that preset; nothing is added until you say so',
  'terms.sent.presetOpen.who':
    'Nothing is kept. Opening a link needs no account.',
  'terms.sent.presetRate.what':
    'Your stars for a preset someone shared, from one to five, and the words of your review if you write any, up to 280 characters and no links',
  'terms.sent.presetRate.when':
    'When you rate a shared preset, change your rating or take it back. You cannot rate your own',
  'terms.sent.presetRate.who':
    'Anyone who opens the preset, on fluideq.com and in FluidEQ: how many rated it, how many gave each star, the average once three have rated, and the newest reviews with words, each with its reviewer’s display name. Never your email or account id.',
  'terms.sent.presetReport.what':
    'A shared preset or a review you report, with one of four reasons: too loud, offensive, copied or spam',
  'terms.sent.presetReport.when':
    'When you press Report on a shared preset or a review',
  'terms.sent.presetReport.who':
    'Kept with your account. FluidEQ’s maker sees how many reports an item has and why, never who sent them. Three reports from different accounts hide the item until the maker has looked at it.',
  'terms.sent.gamingLink.what':
    'A Gaming profile of yours you share as a link: its name, its settings, that is, the curve and the rack it plays, and the games you say it is for; or the eight letters and digits of one you open',
  'terms.sent.gamingLink.when':
    'When you press Copy link on a Gaming profile, or open such a link in FluidEQ; nothing is added until you say so',
  'terms.sent.gamingLink.who':
    'Anyone with the link, on fluideq.com and in FluidEQ: they see the profile and your display name, never your email or account id. It is kept with your account and deleted with it, and FluidEQ’s maker can take it down, as with a preset’s link. Opening one needs no account, and nothing is kept.',
  'terms.sent.forum.what':
    'In the Forum: your GitHub sign-in, and then what you read, search, preview, post, edit or react to',
  'terms.sent.forum.when':
    'Opening the Forum downloads its public topics from GitHub, which carries nothing about you; the rest only after you sign in with GitHub',
  'terms.sent.forum.who':
    'GitHub, under its own terms; posts are public in the project’s GitHub Discussions. Signing in, staying signed in and signing out pass your GitHub sign-in through FluidEQ’s service, which adds FluidEQ’s key and keeps nothing.',

  'terms.never.title': 'What FluidEQ’s service never receives',
  'terms.never.p1':
    'Your audio, and anything about what you play: track names, artists, files, folders and playlists, except what Tune with AI receives when you use it (below).',
  'terms.never.p2':
    'Your EQ settings, presets and profiles, unless you share a preset or a Gaming profile as a link.',
  'terms.never.p3':
    'Your audio devices, monitors and RGB lights, their names, and the other apps on your computer.',
  'terms.never.p4':
    'Your Studio projects, their photos, their 3D models and your notes, unless you export or publish a scene. The prompt you copy for your AI assistant, and the lyrics the Karaoke Maker copies for one, go only where you paste them.',
  'terms.never.p5':
    'What FluidEQ remembers on your computer to work: your lighting, your Library — the folders you added, what it read from the files in them, and their cover pictures — the scene versions you have seen, and any scene that made your graphics driver reset.',

  'terms.protect.title': 'How it is protected',
  'terms.protect.p1': 'Every request is encrypted on its way.',
  'terms.protect.p2':
    'The rules live on the server, not in the app: each account can change only its own data, and a modified copy of FluidEQ gets exactly the same answers.',
  'terms.protect.p3':
    'Scenes shows handles and display names, never email addresses. Account ids are never shown, but they are inside scene files and in what Scenes sends to the app.',
  'terms.protect.p4':
    'The maker runs the service and can see what it stores, to keep it working, to match payments and to moderate what members publish and share. Nothing is sold or used for advertising, beyond the emails about Plus you ask for, and FluidEQ’s service never keeps what you play, what you search for or how long you use FluidEQ. The only counts are how many computers ran each audio engine each day, and how many times each look and scene in the Plus tab was opened, previewed or taken to Buy or Get Plus each day, both kept only as anonymous totals; how many scene files each account downloads each day, kept to hold its allowance; how many times each account has put on each of its looks, kept with the account (see What the app sends, and when); and how many accounts were seen each day, and on which version of the app, kept only as totals that name nobody.',
  'terms.protect.p5':
    'The service runs on Supabase (sign-in, database and files), serves scene files from Cloudflare and sends email through Resend; credits and Plus are paid through Stripe, and the Forum goes through GitHub. Mail you write to {contact} arrives through Cloudflare and is read in Gmail, Google’s mail service, and replies go out through Resend. Each receives only what its part needs.',
  'terms.protect.p5Payouts':
    'The service runs on Supabase (sign-in, database and files), serves scene files from Cloudflare and sends email through Resend; credits and Plus are paid through Stripe, which also pays creators, and the Forum goes through GitHub. Mail you write to {contact} arrives through Cloudflare and is read in Gmail, Google’s mail service, and replies go out through Resend. Each receives only what its part needs.',
  'terms.protect.p6':
    'FluidEQ keeps no IP addresses. Supabase records the address of each request in short-lived logs, and keeps the address and app details of each signed-in computer with that computer’s session and in Supabase’s own sign-in security log, to keep sign-in working and safe. When you create an account with an email, the internet address you do it from is turned into a fingerprint nobody can read back and kept with the account’s id for about two days, to limit how many accounts one address makes. When the service emails you a code, only the time is kept with your account, for about a day, to limit how many are sent.',
  'terms.protect.p7':
    'Scenes are signed, and your computer checks the signature before playing one. An app update installs only after FluidEQ’s own signature on it has been checked.',

  'terms.rules.title': 'Rules for what you publish',
  'terms.rules.p1':
    'Be kind. No harassment, hate, threats, spam, illegal content, or anyone’s personal information — in a scene, its name, its picture or its note, or in the name of a preset you share. Everyone signed in can see what you publish, and anyone with a link sees a preset you share, so share only what you are happy to have seen.',
  'terms.rules.p2':
    'Take ideas from FluidEQ’s scenes, but make your own: a scene that is mostly a copy of one of them is refused when you export or publish it.',
  'terms.rules.p3':
    'You can unpublish your own scenes at any time. Anyone signed in can report a published scene. FluidEQ’s maker can take a scene down, which stops it opening everywhere and marks it as taken down in your scenes. When declining a scene sent for review, or taking down or deleting a published one, FluidEQ’s maker can also stop that scene, or every scene of yours, being exported, published or sent for review for a period the maker chooses; the app tells you how long. An account banned before this version of the terms stays banned: its scenes are hidden, and it cannot publish, like or report. FluidEQ’s maker can also take down a shared preset link, which stops it opening for everyone and keeps it down.',
  'terms.rules.p6':
    'The rules for what you publish apply to the reviews you write. Anyone signed in can report a shared preset or a review, once each; three reports hide it until FluidEQ’s maker keeps it, takes it down or puts it back, and a review taken down goes with its stars. An account can rate up to 60 presets an hour and send up to 30 reports an hour.',
  'terms.rules.p4':
    'To keep the service working for everyone, an account can export or publish up to {sharesPerHour} scenes an hour, refused attempts included, and keep up to {maxPublished} scenes published. A scene you publish, and each new version of it, waits for FluidEQ’s maker to read it before anyone else sees it. A scene is shown in Scenes under your display name and @handle, so an account needs both to publish.',
  'terms.rules.p5':
    'FluidEQ’s maker can suspend an account that breaks these terms. From that moment the account cannot buy, export, publish, like or report, the scenes it owns and its Plus stop playing, its Plus stops renewing, and its own scenes leave Scenes; the app tells it so whenever it signs in. Until {suspensionDays} days after the suspension, the account can ask, once, for a refund of every pack it paid for in the {suspensionDays} days before it, credits already spent included. {suspensionDays} days after the suspension the account is deleted; a refund it asked for is paid then, to the card that paid, and the makers of the scenes it got with those packs give back what those buys earned them, as after a takedown. Members who got its scenes keep playing them until then, and get their credit back when it is deleted. If FluidEQ’s maker lifts a suspension before then, nothing is refunded and a Plus subscription it stopped renews again.',
  'terms.rules.p5Payouts':
    'FluidEQ’s maker can suspend an account that breaks these terms. From that moment the account cannot buy, export, publish, like or report, the scenes it owns and its Plus stop playing, its Plus stops renewing, its own scenes leave Scenes, and money its scenes earned that has not been paid out is cancelled; the app tells it so whenever it signs in. Until {suspensionDays} days after the suspension, the account can ask, once, for a refund of every pack it paid for in the {suspensionDays} days before it, credits already spent included. {suspensionDays} days after the suspension the account is deleted; a refund it asked for is paid then, to the card that paid, and the makers of the scenes it got with those packs give back what those buys earned them, as after a takedown. Members who got its scenes keep playing them until then, and get their credit back when it is deleted. If FluidEQ’s maker lifts a suspension before then, nothing is refunded, the cancelled money is restored and a Plus subscription it stopped renews again.',

  'terms.keep.title': 'What is kept, and how to delete it',
  'terms.keep.p2':
    'Your handle and display name: kept while you have an account, and deleted with it.',
  'terms.keep.p3':
    'Plus: its plan, status and period, whether it renews, and Stripe’s ids for you as a customer and for your Plus subscription are kept to give you access, and the member scenes you first set or added while you had Plus, to count each once for its maker. All of it is deleted with your account, and deleting your account ends Plus first, so nothing more is charged. The record of each Stripe event keeps only Stripe’s id and the time. While a free trial lasts, which scenes and looks it has brought are kept too, to count its total, and deleted soon after it ends or you pay for Plus. So that the free trial is once for each person, the service keeps the day you started it and a fingerprint made from your email address, which nobody can read back. Both stay after your account is deleted.',
  'terms.keep.p4':
    'Your account: ask for it to be deleted and it is gone within {deletionDays} days, together with your profile, credits, the scenes you own, your Plus subscription, agreements, likes, adds, the looks you wore, where in the app you started each purchase or trial, reports, your ratings and reviews, the presets you shared as links, and the scenes you published with their files. Credits left on an account that is deleted are gone with it.',
  'terms.keep.p5':
    'Scenes: unpublishing removes a scene from Scenes with its version history; if members already got it, FluidEQ keeps its file and picture for them, readable by them alone, until your account is deleted. Likes, adds and reports on it stay until those accounts are deleted, and count again if you publish it once more. A scene blocked for breaking these terms keeps a fingerprint made from your account id and the scene’s id, with the reason and the date, so it stays blocked.',
  'terms.keep.p10':
    'Shared presets: each preset you shared as a link, with its name, its settings and when you shared it, is kept with your account so its link keeps working, also after the link is taken down. A link stops opening when FluidEQ’s maker takes it down or while your account is suspended; to have one taken down, write to {contact}. All of it is deleted with your account.',
  'terms.keep.p12':
    'Ratings and reviews: your stars and words are kept until you take them back or your account is deleted, and a review FluidEQ’s maker takes down stays kept, hidden, until then. While an account is suspended its ratings do not count. Reports are kept until the account that sent them, or the preset, is deleted.',
  'terms.keep.p11':
    'Downloads: each day’s count of the scene files and bytes your account downloaded, and the note on a day it used half its allowance or more, are kept 90 days and deleted with your account.',
  'terms.keep.p6':
    'On your computer: FluidEQ’s scenes and the scenes you added, encrypted; your credits, the scenes you own and how your Plus stands, encrypted; the scenes downloaded with Plus, encrypted, until it ends; gallery pictures, up to 128 MB; the looks you have and what they draw with, and the Plus tab’s pictures of looks, up to 1 GB; and the list of blocked scenes. They stay until you remove them or uninstall FluidEQ.',

  'terms.looks.title': 'FluidEQ’s own scenes',
  'terms.looks.p1':
    'FluidEQ’s own scenes are the maker’s own work, licensed to you for personal use while you have Plus, or for good once you own one — got with a credit or made free. Please do not copy, share or resell them.',
  'terms.looks.p2':
    'If you own one of FluidEQ’s own scenes, you can open it in the Studio to look inside and take ideas. A copy opened that way cannot be added to your looks, exported or published.',
  'terms.looks.p3':
    'FluidEQ itself stays free software under the GPL. Nothing here changes a right the GPL gives you.',

  'terms.scenes.title': 'Scenes you make',
  'terms.scenes.p1':
    'A scene you make in the Studio is yours. FluidEQ does not own it, and the GPL that covers FluidEQ does not cover it.',
  'terms.scenes.p2':
    'Your Studio scenes stay on your computer unless you export or publish them, or choose to share them with another tool, such as your AI assistant.',
  'terms.scenes.p3':
    'When you export a scene, you let FluidEQ check it — including against FluidEQ’s own scenes — remove the comments from its code and sign it with your display name and account id, so other members who own it can play it and see that you made it. That is the whole permission: FluidEQ’s maker will not sell your scene or use it in advertising, will not make it one of FluidEQ’s own scenes without asking you first, and does not stop you doing anything else with your own work.',
  'terms.scenes.p4':
    'When an account gets a scene of yours with a credit from a pack it paid for, you earn half a credit, and every two halves are one credit — credit to get scenes with, never cash. A scene got with a free credit, or with one earned from scenes, earns nothing. When a Plus member first sets, installs or adds a scene of yours while their Plus is paid, you earn half a credit too, once per Plus member; nothing while it waits on a payment. One Plus member earns you at most 5 credits this way in any 30 days; scenes of yours they add beyond that play all the same and earn nothing. If FluidEQ’s maker takes a scene of yours down or deletes it for breaking these terms, each buyer gets their credit back, and what their buys and Plus members’ adds earned you goes with it: the credits those halves made come off your balance, never below zero. The same goes for a buy of a scene of yours when the account that made it is suspended and refunded the pack it paid with, and for a Plus member’s add when the Plus payment of that period is refunded in full or disputed. The same goes for a buy of a scene of yours when the payment for the credits it was made with is refunded or disputed; if the dispute is won, what was taken comes back to you, unless it had been lost first. Credits you have already spent cannot come off your balance, so they come off the next ones you earn. Until the marketplace opens, each scene earns you at most 3 credits in all, from buys and Plus members together, counting every version of it: credits are for getting more scenes, so one scene must not fill an account with them. This limit is removed when the marketplace opens.',
  'terms.scenes.p4Payouts':
    'When an account gets a scene of yours with a credit from a pack it paid for, you earn from it: once you have set up payouts in the Account panel, money, under the creator terms in Getting paid for your scenes; until then, or where Stripe cannot pay you, half a credit, and every two halves are one credit — credit to get scenes with, never cash. A scene got with a free credit, or with one earned from scenes, earns nothing. When a Plus member first sets, installs or adds a scene of yours while their Plus is paid, you earn half a credit, once per Plus member, and always as credit; nothing while it waits on a payment. One Plus member earns you at most 5 credits this way in any 30 days; scenes of yours they add beyond that play all the same and earn nothing. If FluidEQ’s maker takes a scene of yours down or deletes it for breaking these terms, each buyer gets their credit back, and what their buys and Plus members’ adds earned you goes with it: credits come off your balance, never below zero, and money not yet paid out is cancelled; money already paid stays yours. The same goes for a buy of a scene of yours when the account that made it is suspended and refunded the pack it paid with, and for a Plus member’s add when the Plus payment of that period is refunded in full or disputed. The same goes for a buy of a scene of yours when the payment for the credits it was made with is refunded or disputed; if the dispute is won, what was taken comes back to you, unless it had been lost first. Credits you have already spent cannot come off your balance, so they come off the next ones you earn. Earned as credits, each scene earns you at most 3 credits in all, from buys and Plus members together, counting every version of it, until the marketplace opens; this limit is removed when the marketplace opens.',
  'terms.scenes.p6':
    'Only share work you have the right to share: your own photos, drawings and 3D models, or ones whose owner allows it. The rules for what you publish apply to every scene you share. FluidEQ’s maker can stop a scene from opening if it breaks these terms or someone else’s rights.',
  'terms.scenes.p7':
    'A scene another member shares is their work, licensed to you for personal use for as long as you own it — for good, once you got it with a credit — or while you have Plus. You can play it, like it, and pass the file on unchanged; it plays for others only once they own it or have Plus. Please do not change it, present it as yours, publish it anywhere else, or sell it.',
  'terms.scenes.p8':
    'A file you have sent stays with whoever has it, and unpublishing does not take back copies members already got; they stay licensed for personal use while those members own them. If you want a scene to stop opening everywhere, ask FluidEQ’s maker, who can block it the same way as a scene that breaks the rules.',
  'terms.scenes.p9':
    'If you publish a scene to Scenes, you also let FluidEQ’s maker read it before anyone else sees it, and let FluidEQ keep it there until you unpublish it, show its picture, name, categories and version notes with your display name and handle to anyone signed in to FluidEQ, let them watch it for {tasteSeconds} seconds, let members get it with a credit, and let Plus members play it while they have Plus. The ambient elements you give it travel with it, and members who choose Ambient mode see them around their window. You can unpublish it at any time.',
  'terms.scenes.p10':
    'Publishing is optional and separate from exporting a file. A version note is public like the scene it belongs to.',

  'terms.elsewhere.title': 'Where else FluidEQ connects',
  'terms.elsewhere.p1':
    'Updates: when it starts and when you come back to the computer, FluidEQ checks its release feed for a new version, and installs one only after checking its signature. The request carries a random number the updater keeps on this computer, and nothing about you.',
  'terms.elsewhere.p2':
    'Headphone presets: when FluidEQ opens, it checks GitHub for new headphone presets, and the Convolution tab downloads AutoEq files from GitHub when you open it or choose a headphone.',
  'terms.elsewhere.p10':
    "Films in User guide and What's new: nothing is fetched until you press Play or Watch. Then the video and its timing or caption track stream from fluideq.com, FluidEQ’s own site. Requests carry no cookie and nothing about you or your account, and the site keeps no record of them. The introduction plays an older film if its own cannot load. If neither loads, Try again asks again; the written guide and the tour’s drawings remain available offline.",
  'terms.elsewhere.p11':
    'Tune with AI: when you use it, the AI assistant you sign in to yourself — your own Claude Code, or another AI you connect with Use your own AI — receives what you write to it and any picture you add, numbers about your music, its levels per band and its loudness, the sound you have on — its output, its curve and its filters, with the names of the output device and of your headphones — with your presets and their names, the title, artist, album, genre and year of the song playing and of those it looks up or measures in your Library, and the names of what you ask it to tune: a song, an album, an artist, a genre, a playlist, a folder, a preset. For a song that is not in your Library, its title and artist are those its player gives, which can be the title of a page or the name of a file, and it also receives whether the Karaoke or another program plays it. Never the audio. What it does with them is under its own terms.',
  'terms.elsewhere.p12':
    'The Studio’s chat: what you write, the pictures you add and the project you have open go to your own Claude Code, which you sign in to yourself. If you set up Higgsfield there, what you ask it to make goes to Higgsfield, and FluidEQ downloads the result from it. What they do with it is under their own terms, and FluidEQ never sees those sign-ins.',
  'terms.elsewhere.p13':
    'Album search: when you edit an album’s tags in the Library, the buttons that look for its cover or its details open Google or MusicBrainz in your browser, with only the artist and the album’s name, under those sites’ own terms.',
  'terms.elsewhere.p3':
    'Models you use: the Karaoke Maker downloads its speech, vocal and melody models from Hugging Face, and the voice denoiser its model from GitHub. Your audio is processed on your computer.',
  'terms.elsewhere.p9':
    'Your AI assistant: only while “Let your AI see the stage” is on in the Studio (copying the prompt for your AI turns it on, unless you turned it off yourself), an AI tool on this computer that has your key can ask FluidEQ for pictures of your Studio scenes, with FluidEQ’s reasons when one cannot play, and for numbers describing how the music you play moves — never the sound itself, and never which song it is. What that tool does with them is under its own terms.',
  'terms.elsewhere.p4':
    'Share Audio: the audio, what is playing and this computer’s name go only to the computer you pair with on your local network, encrypted. This computer’s name is also announced on that network, so the other computer can find it.',
  'terms.elsewhere.p5':
    'Online Media: YouTube, Bandcamp, Twitch and the other sites you open inside FluidEQ receive what you do there, under their own terms.',
  'terms.elsewhere.p6':
    'Report a problem: opens a public GitHub issue in your browser or a private email to FluidEQ’s maker in your mail app, or copies the report for you, with recent log lines you can read before you send it. FluidEQ sends nothing itself.',
  'terms.elsewhere.p7':
    'Lighting: it talks only to Razer Chroma and Windows on this computer.',
  'terms.elsewhere.p8':
    'Your browser: payment for credits and for Plus on Stripe, Stripe’s page to manage your Plus and the page it returns to, the support links, the Forum’s GitHub sign-in, and a lyrics or subtitle search, which opens LRCLIB, Genius, Musixmatch or a subtitle site with only the song’s artist and title or the video’s title, open there, under those sites’ own terms.',
  'terms.elsewhere.p8Payouts':
    'Your browser: payment for credits and for Plus on Stripe, Stripe’s page to manage your Plus and the page it returns to, Stripe’s sign-up and dashboard for creator payouts, the support links, the Forum’s GitHub sign-in, and a lyrics or subtitle search, which opens LRCLIB, Genius, Musixmatch or a subtitle site with only the song’s artist and title or the video’s title, open there, under those sites’ own terms.',

  'terms.changes.title': 'Changes, and the fine print',
  'terms.changes.p1':
    'If these terms change, the new version appears here with its date, and the app tells you before it applies to you.',
  'terms.changes.p2':
    'FluidEQ, Plus and credits are provided as they are, without warranties, as far as the law allows. The maker is not liable for more than you paid for Plus and credits in the last twelve months. Nothing here takes away the rights the law gives you as a consumer.',

  'terms.contact.title': 'Contact',
  'terms.contact.p1':
    'Questions, deleting your account, or reporting a scene that uses your work: {contact}.',

  'terms.back': 'Back',
  'terms.short.credits.title': 'A scene is yours for good',
  'terms.short.credits.body':
    'One credit each, from packs you pay for once on Stripe. Or get Plus to play every scene while it lasts; it renews until you cancel. FluidEQ never sees your card.',
  'terms.credits.title': 'Credits and your scenes',
  'terms.credits.p1':
    'A credit gets you one scene from Scenes — one of FluidEQ’s or one a member published — and the scene is then yours for good: on the graph, your desktop and your lights, on every computer you sign in to, with every new version its maker publishes. Before you get one, any scene plays on its page for {tasteSeconds} seconds. FluidEQ asks before it spends a credit, and a credit spent cannot be taken back.',
  'terms.credits.p2':
    'Credits come in packs, paid once on Stripe, under its own terms. FluidEQ never sees your card or bank details, and a pack never renews. A confirmed account gets {starterCredits} credit once, free. Credits have no cash value, cannot be sold or moved to another account, and get scenes and looks in FluidEQ, and in FluidWallpapers what its own terms list, and nothing else.',
  'terms.credits.p3':
    'If a payment for a pack is refunded in full or disputed, the pack’s credits are taken back, even ones you already spent: your balance can go below zero, and no scene can be got until a new pack brings it back up. When the payment is refunded, in full or in part, or the dispute is lost, what you got with the credits no longer paid for goes back too, scenes and looks alike: the newest first, each one whole, and every credit it cost returns to your balance. This comes before everything these terms say stays yours. Packs paid for before version 13 of these terms keep what they got you.',
  'terms.credits.p4':
    'Scenes you make are yours to play for free once they are published: after FluidEQ’s maker approves one and it is in Scenes, it plays everywhere for you. Until then it is a draft, and plays only on the Studio’s stage, marked as a draft. A scene another member makes is never free for you; you get it with a credit like any other, or play it with Plus.',
  'terms.credits.p5':
    'FluidEQ’s maker can make some of FluidEQ’s own scenes free for every account, and make one paid again. While a scene is free it plays for everyone signed in; once it is paid again, it stays yours only if you got it with a credit.',
  'terms.credits.p6':
    'A scene its maker unpublishes cannot be got by anyone new; if you already had it, it stays yours, marked unpublished, on every computer you sign in to. A scene FluidEQ’s maker takes down or deletes for breaking these terms, or one whose maker’s account is deleted, stops playing for everyone, and everyone who got it with a credit gets that credit back, as the same kind of credit it was. The app says so once, on the day it happens, and never before.',
  'terms.sent.store.what':
    'Your sign-in token, to read your credits, the scenes and looks you own, which of your own scenes are published, which of FluidEQ’s scenes are free, the prices of Plus and how your Plus stands',
  'terms.sent.store.when':
    'When the app starts, when you sign in, when you come back to the computer (at most every few hours, and every time while a payment you started is not in yet), and when you open your credits or get a scene',
  'terms.sent.store.who':
    'Only you and the maker. Your computer keeps the answer encrypted, so the scenes you own play without a connection.',
  'terms.sent.credits.what':
    'The pack you choose, where in the app you pressed it and for which look or scene, and the terms version you agreed to, and then, from Stripe: the email you pay with, the amount, the pack, and Stripe’s ids for the payment',
  'terms.sent.credits.when':
    'When you choose a pack and continue to payment, and when Stripe confirms, refunds or disputes that payment',
  'terms.sent.credits.who':
    'The maker, to give the pack’s credits to your account, to take them back if the payment is refunded or disputed, and to see which parts of the app lead to a purchase. Your card goes only to Stripe.',
  'terms.sent.sceneGet.what':
    'Which scene you get with a credit, and the starter credits when you take them',
  'terms.sent.sceneGet.when':
    'When you confirm getting a scene, and when you take the starter credits',
  'terms.sent.sceneGet.who':
    'Kept with your account, so the scene stays yours. When it was got with a paid credit, the maker of a member’s scene earns half a credit from it, and never learns who got it. Until the marketplace opens, each scene earns its maker at most 3 credits.',
  'terms.sent.sceneGet.whoPayouts':
    'Kept with your account, so the scene stays yours. When it was got with a paid credit, the maker of a member’s scene earns from it — money once Stripe can pay them, half a credit until then — and never learns who got it. Until the marketplace opens, each scene earns its maker at most 3 credits.',
  'terms.keep.p7':
    'Credits: each pack you paid for, each credit you spent and each scene and look you own are kept with your account, so your scenes and looks stay yours on every computer; Stripe’s ids for each payment are kept to give its credits and to take them back after a refund. When your account is deleted, a record of its payments stays, to account for the money and for refunds: each pack you paid for, with the amount and Stripe’s id; each credit that came in or was spent, and on what; what your scenes earned; and the days the account was created and deleted. It is kept under a number, without your email or your name. The rest is deleted with your account.',
  'terms.scenes.p11':
    'Until a scene of yours is published, it plays only on the Studio’s stage, marked as a draft. Once it is in Scenes, it plays for you everywhere, for free.',
  'terms.credits.p7':
    'Credits you have not spent are refunded if you ask within {refundDays} days of buying their pack: write to {contact}. Only those credits are taken back; a credit already spent is not refunded, and the scenes you got stay yours.',
  'terms.payouts.title': 'Getting paid for your scenes',
  'terms.payouts.p1':
    'A member who publishes scenes can be paid for them through Stripe, by setting up payouts in the Account panel. Stripe pays creators in the US, the UK, Canada, Switzerland and the European Economic Area; anywhere else, each sale earns half a credit instead, and every two make one. These are the creator terms you accept before Stripe’s page opens:',
  'terms.sent.payouts.what':
    'Your sign-in token, to read where your payouts stand; if you set up payouts, the country you live in and which version of the creator terms you accepted; and then, from Stripe, your Stripe account’s id and whether Stripe can pay you',
  'terms.sent.payouts.when':
    'When you open the Account panel, when you press Set up payouts, Finish setting up or Check again, and when you come back from Stripe’s page; Stripe tells FluidEQ’s service when your account there changes',
  'terms.sent.payouts.who':
    'Only you and the maker. You see what is held, ready to pay and paid, never who bought; the maker sees what each creator is owed, to pay it. Your identity, bank and tax details go only to Stripe.',
  'terms.sent.notices.what':
    'Your sign-in token, to read notices about your scenes or your account, to mark one as seen, and, for a suspended account, to ask for its refund',
  'terms.sent.notices.when':
    'When the app reads your credits, when you put a notice away, and when a suspended account asks for its refund',
  'terms.sent.notices.who':
    'Only you and the maker. A notice you have seen is not shown again on any computer.',
  'terms.keep.p8':
    'Payouts: your Stripe account’s id, your country, the version of the creator terms you accepted, each sale your scenes earned and each payout are kept to pay you and to account for the payments. When your account is deleted, the record of each sale and each payout, with the Stripe account it went to, stays, to account for the money; your country and the version are deleted. When a buyer’s account is deleted, the sales it made stay in the creator’s earnings, without the buyer. What Stripe keeps is under its own terms.',
  'terms.keep.p9':
    'Notices: what the app has to tell you about your scenes or your account is kept until you have seen it and for at least 30 days after, and is deleted with your account. A suspension, when its refund was asked for and each block on publishing are kept with the account and deleted with it; each refund a suspension paid keeps Stripe’s id for the payment, the amount and the account’s number, without its email or name, to account for the payment.',
  'terms.store.title': 'Looks from the Plus tab',
  'terms.store.p1':
    'The Plus tab also sells looks: knob and slider packs, skins for the DSP rack, window themes, graph style packs, top waves and meters. A look changes how FluidEQ is drawn and never what you hear: no sound, preset, chain, EQ or room is ever sold or locked.',
  'terms.store.p2':
    'A look costs the number of credits shown on it. Getting it makes it yours for good, on every computer you sign in to, with every new version of it. FluidEQ asks before it spends your credits, and credits spent on a look cannot be taken back. Your credits are the same ones in FluidEQ and in FluidWallpapers, so a credit spent on a look is spent in both.',
  'terms.store.early':
    'A look can be shown in the Plus tab before it comes out, with the day it comes out. Got before that day, the credits are spent at once and the look is yours, and it reaches your computer on its day. If its day moves, it comes on the new day. If it is taken off sale before its day, the credits you spent on it come back and it is no longer yours.',
  'terms.store.p3':
    'Before you get a look, the Plus tab shows it in pictures of FluidEQ’s own window wearing it. The look itself is sent to your computer only once it is yours.',
  'terms.store.p4':
    'Plus includes every scene for as long as it lasts. Graph style packs, knob and slider packs, rack skins, window themes, top waves and meters are got with credits, and each may join Plus on a date shown on it in the Plus tab: from that date Plus includes it too, for as long as Plus lasts. A window theme brings looks the Plus tab also sells on their own; when the theme joins Plus, they join with it, unless one joined sooner on its own date. When Plus ends, a look you had only through Plus is no longer drawn and its copy is deleted from your computers; a look you got with credits stays yours. (In FluidWallpapers, Plus also includes the element packs that have joined it, as its terms say.)',
  'terms.store.p5':
    'A look is for you to use in FluidEQ. You may not copy one out of FluidEQ to use it elsewhere, or share or sell it, changed or not.',
  'terms.store.p6':
    'A look that is no longer sold stays yours, except one taken off sale before its day, whose credits come back. If the payment for your credits is refunded in full or disputed, the credits, and the looks you got with them, go back as they do for scenes.',
  'terms.store.p7':
    'Everything FluidEQ already had before the Plus tab — its sliders, knobs and power keys, its rack and its window colours — stays free.',
  'terms.sent.lookStore.what':
    'Your sign-in token, and which looks this computer already knows, to list the looks on sale and which are yours, to fetch a look’s pictures when you see it, and to download the looks that are yours',
  'terms.sent.lookStore.when':
    'When you open the Plus tab, when the app starts, after you get a look, and, while FluidEQ’s window is open and you are signed in, when the service says that a look or a scene is new',
  'terms.sent.lookStore.who':
    'Only you and the maker. Which looks you look at is kept only in the Plus tab’s daily totals, which say nothing about who, beside the day’s count of pictures and files. Every look is signed, and your computer checks the signature before drawing it. The service says that something is new over a connection to Cloudflare, kept open while the window is, on which FluidEQ sends nothing about you.',
  'terms.sent.lookGet.what': 'Which look you get, and how many credits it cost',
  'terms.sent.lookGet.when': 'When you confirm getting it',
  'terms.sent.lookGet.who': 'Kept with your account, so the look stays yours',
  'terms.sent.lookLike.what':
    'Which look you like in the Plus tab, or that you no longer do, and your sign-in token, to show which hearts are yours',
  'terms.sent.lookLike.when':
    'When you press the heart on a look or take a like back, and when the Plus tab’s looks are listed',
  'terms.sent.lookLike.who':
    'Your like is kept with your account. Everybody signed in sees how many likes a look has, never who gave them.',
  'terms.sent.lookWorn.what':
    'Which looks you wear: for the window theme, the DSP skin, the graph style, the top wave, the meter, the sliders and the knobs, the look from the Plus tab on each, or FluidEQ’s own',
  'terms.sent.lookWorn.when':
    'When you put a look on or take one off while you are signed in, and when you sign in on a computer that has not told it yet; never while what you wear stays the same',
  'terms.sent.lookWorn.who':
    'Kept with your account: what you wear now in each place and since when, and for each look you have worn, when you first and last put it on and how many times. Only FluidEQ’s maker sees it. How long you wear a look is not kept.',
  'terms.sent.storeSteps.what':
    'How many times you opened, previewed, or pressed Buy or Get Plus on each look and scene you do not have yet, as numbers with nothing about you or this computer',
  'terms.sent.storeSteps.when':
    'Counted on your computer and sent together, at most once a day, while you are signed in, once you have been shown these terms',
  'terms.sent.storeSteps.who':
    'Only daily totals are kept, for 400 days: one number per look or scene, and per step, each day. Nothing ties them to you, your account or your computer, and FluidEQ’s maker sees only how many.',
} as const;

export default terms;
