/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { Dictionary } from '../en';

const subscription: Partial<Dictionary> = {
  'subscription.name': 'Plus',
  'subscription.get': 'Plus holen',
  'subscription.getAgain': 'Plus wieder holen',
  'subscription.manage': 'Plus verwalten',
  'subscription.included': 'In Plus enthalten',
  'subscription.veil.withPlus': 'Läuft mit Ihrem Plus',

  'subscription.plan.monthly': 'Monatlich',
  'subscription.plan.yearly': 'Jährlich',
  'subscription.plan.perMonth': '{price} pro Monat',
  'subscription.plan.perYear': '{price} pro Jahr',
  'subscription.plan.both': '{monthly} pro Monat oder {yearly} pro Jahr',
  'subscription.plan.cancelAnytime': 'Jederzeit kündbar.',
  'subscription.plan.monthlyEquivalent': 'Das sind {price} pro Monat.',
  'subscription.plan.save': '{percent} % sparen',

  'subscription.status.grace':
    'FluidEQ konnte Ihr Plus nicht beim Server prüfen. Es läuft weiter bis zum {date}.',
  'subscription.status.waiting':
    'Warten auf die Zahlungsbestätigung von Stripe. Plus schaltet sich hier von selbst ein.',

  'subscription.ways.title': 'Plus oder Credits?',
  'subscription.ways.credits.each': 'Eine Szene nach der anderen, je {credits}',
  'subscription.ways.credits.keep': 'Für immer Ihre, auch ohne Plus',
  'subscription.ways.plus.every': 'Alle Szenen und die Looks in Plus',
  'subscription.ways.plus.while': 'Solange Sie Mitglied sind',

  'subscription.scene.twoWays': 'Zwei Wege, sie zu haben',
  'subscription.scene.keep.title': 'Diese Szene behalten',
  'subscription.scene.keep.body':
    'Für immer Ihre, mit jedem Update. {credits}.',
  'subscription.scene.plus.title': 'Alle Szenen und die Looks in Plus',
  'subscription.scene.plus.body':
    'Diese und alle anderen, solange Sie Mitglied sind. {prices}.',
  'subscription.scene.member.note':
    'Läuft im Diagramm und an Ihren Lichtern und mit FluidWallpapers auf Ihrem Desktop, solange Sie Plus haben.',
  'subscription.scene.member.keep':
    'Sie wollen sie auch nach dem Ende von Plus? Behalten Sie sie mit einem Credit, für immer Ihre.',
  'subscription.scene.member.keepButton': 'Für immer behalten · {credits}',

  'subscription.lapse.title': 'Ihre Plus-Mitgliedschaft ist beendet',
  'subscription.lapse.body':
    'Diese Szenen liefen mit Plus, und ihre Downloads wurden von diesem Computer entfernt. Holen Sie eine mit einem Credit, um sie für immer zu behalten, oder holen Sie Plus wieder für alle Szenen.',
  'subscription.lapse.more': '+{count} weitere',
  'subscription.lapse.find': 'Suchen',
  'subscription.lapse.notNow': 'Nicht jetzt',

  'subscription.sheet.eyebrow': 'Szenen und Looks',
  'subscription.sheet.description':
    'Alle Szenen unter Szenen, die von FluidEQ und die der Community, und die Looks in Plus (Fensterthemen, DSP-Skins, Drehregler, Schieberegler, Diagrammstile, obere Wellen und Pegelanzeigen), jeder ab seinem Tag in Plus.',
  'subscription.sheet.heading':
    'Alle Szenen und die Looks in Plus, solange Sie es haben',
  'subscription.sheet.lead':
    'Szenen laufen hier auf Ihrem Diagramm und Ihren Lichtern und in FluidWallpapers auf Ihrem Desktop; Looks kleiden FluidEQ selbst. Auf jedem Computer, an dem Sie sich anmelden.',
  'subscription.sheet.choose': 'Zahlweise',
  'subscription.sheet.renews':
    'Plus verlängert sich, bis Sie kündigen. Kündigen Sie jederzeit auf der Seite von Stripe.',
  'subscription.sheet.ends':
    'Endet Plus, hören die Szenen und Looks auf, die es gegeben hat, und ihre Downloads werden von diesem Computer entfernt.',
  'subscription.sheet.pay': 'Weiter zur Zahlung · {price}',
  'subscription.sheet.again': 'Seite von Stripe erneut öffnen',
  'subscription.sheet.waiting':
    'Schließen Sie den Vorgang auf der Seite von Stripe in Ihrem Browser ab. Plus schaltet sich hier von selbst ein.',
  'subscription.sheet.fine':
    'Mit dem Fortfahren wird Ihre Zustimmung zu den Bedingungen gespeichert. Sie zahlen auf der Seite von Stripe; FluidEQ sieht Ihre Karte nie.',
  'subscription.sheet.notNow': 'Nicht jetzt',
  'subscription.sheet.done.title': 'Plus ist aktiv',
  'subscription.sheet.done.body':
    'Alle Szenen und die Looks in Plus gehören jetzt Ihnen.',
  'subscription.sheet.done.see': 'Szenen ansehen',

  'subscription.error.termsChanged':
    'Die Bedingungen wurden aktualisiert. Lesen Sie sie und fahren Sie dann fort.',
  'subscription.error.needsEmail':
    'Bestätigen Sie zuerst Ihre E-Mail-Adresse und versuchen Sie es dann erneut.',
  'subscription.error.needsUpdate':
    'Aktualisieren Sie FluidEQ, um Plus zu holen.',
  'subscription.error.alreadySubscribed': 'Dieses Konto hat Plus bereits.',
  'subscription.error.notOnSale': 'Plus ist gerade nicht erhältlich.',
  'subscription.error.banned': 'Dieses Konto kann Plus gerade nicht haben.',
  'subscription.error.signedOut':
    'Melden Sie sich erneut an, um Plus zu holen.',
  'subscription.error.failed':
    'Die Seite von Stripe konnte nicht geöffnet werden. Prüfen Sie Ihre Verbindung und versuchen Sie es erneut.',

  'subscription.manage.opened':
    'Die Seite von Stripe wurde in Ihrem Browser geöffnet.',
  'subscription.manage.none':
    'Dieses Konto hat keine Plus-Mitgliedschaft zu verwalten.',
  'subscription.manage.signedOut':
    'Melden Sie sich erneut an, um Plus zu verwalten.',
  'subscription.manage.failed':
    'Die Seite von Stripe konnte nicht geöffnet werden. Prüfen Sie Ihre Verbindung und versuchen Sie es erneut.',

  'subscription.cardGet': 'Holen',
  'subscription.makeScenes': 'Eigene Szenen in FluidWallpapers erstellen',
  'subscription.banner.title': 'Plus: Szenen und Looks, ein Abo',
  'subscription.banner.body':
    'Ein Abo für FluidEQ und FluidWallpapers: alle Szenen, auch neue, und die Looks (Fensterthemen, DSP-Skins, Drehregler, Schieberegler, Diagrammstile, obere Wellen und Pegelanzeigen), jeder ab seinem Tag in Plus.',
  'subscription.banner.credit':
    'Sie möchten eine Szene oder einen Look auch ohne Plus? Holen Sie sie mit Credits, und sie gehört Ihnen für immer.',
  'subscription.banner.or': 'oder {price}',
  'subscription.line.renews':
    'Alle Szenen und die Looks in Plus gehören Ihnen · verlängert sich am {date} · funktioniert auch in FluidWallpapers',
  'subscription.line.ends':
    'Alle Szenen und die Looks in Plus gehören Ihnen bis {date} · funktioniert auch in FluidWallpapers',
  'subscription.line.plain':
    'Alle Szenen und die Looks in Plus gehören Ihnen · funktioniert auch in FluidWallpapers',
  'subscription.sheet.both':
    'Ein Abo für FluidEQ und FluidWallpapers: in einer der beiden Apps abgeschlossen, gilt es in beiden.',
  'subscription.sheet.keepOne':
    'Oder behalten Sie nur {name} für immer, auch ohne Plus:',

  'subscription.account.yours':
    'Alle Szenen und die Looks in Plus gehören Ihnen',
  'subscription.includes':
    'Szenen, Fensterthemen, DSP-Skins, Drehregler, Schieberegler, Diagrammstile, obere Wellen und Pegelanzeigen: jeder Look ab seinem Tag in Plus.',
  'subscription.account.renews':
    'Verlängert sich am {date} · auch in FluidWallpapers',
  'subscription.account.ends': 'Endet am {date} · auch in FluidWallpapers',
  'subscription.welcome.title': 'Oder alles, mit Plus',
  'subscription.welcome.body':
    'Ein Abo, in FluidEQ und FluidWallpapers: alle Szenen, auch neue, und die Looks (Fensterthemen, DSP-Skins, Drehregler, Schieberegler, Diagrammstile, obere Wellen und Pegelanzeigen), jeder ab seinem Tag in Plus.',
  'subscription.welcome.signIn': 'Melden Sie sich an, um Plus zu holen',
  'subscription.welcome.trial':
    'Neu bei Plus? {days} Tage kostenlos testen: ohne Karte, und am Ende wird nichts berechnet.',
  'subscription.renew': 'Plus verlängern',
  'subscription.pass.member': 'Mitglied',
  'subscription.pass.ending': 'Gekündigt · bis dahin weiter Ihres',
  'subscription.everyScene.title': 'Alle Szenen gehören Ihnen',
  'subscription.everyScene.body':
    'Diesem Konto gehören alle Szenen der Galerie, Plus bringt ihm also nichts hinzu.',
  'subscription.chip.until': 'Plus bis {date}',
  'subscription.trial.button': 'Plus {days} Tage gratis testen',
  'subscription.trial.dialFree': 'Tage gratis',
  'subscription.trial.title': 'Plus, {days} Tage gratis',
  'subscription.trial.lead':
    'Bis zu 40 Szenen und 40 Looks in Plus, in FluidEQ und in FluidWallpapers, eine ganze Woche lang.',
  'subscription.trial.noCard': 'Keine Karte',
  'subscription.trial.noCardDetail':
    'Nichts einzugeben, nichts wird abgebucht.',
  'subscription.trial.ends': 'Sie endet einfach',
  'subscription.trial.endsDetail': 'Am {date}, außer Sie wählen vorher Plus.',
  'subscription.trial.kept': 'Was Sie gekauft haben, bleibt',
  'subscription.trial.keptDetail':
    'Szenen und Looks, die Sie mit Credits gekauft haben, gehören Ihnen für immer.',
  'subscription.trial.start': 'Meine Gratiswoche starten',
  'subscription.trial.starting': 'Wird gestartet…',
  'subscription.trial.plans': 'Lieber die Tarife ansehen',
  'subscription.trial.once':
    'Eine Gratiswoche pro Person. Mit dem Start stimmen Sie zu:',
  'subscription.trial.startedTitle': 'Ihre Gratiswoche hat begonnen',
  'subscription.trial.startedBody':
    'Bis zu 40 Szenen und 40 Looks in Plus gehören Ihnen bis {date}. Es wird nichts berechnet.',
  'subscription.trial.explore': 'Szenen entdecken',
  'subscription.trial.daysLeft': 'Gratiswoche · noch {count} Tage',
  'subscription.trial.lastDay': 'Gratiswoche · letzter Tag',
  'subscription.trial.lineEnds': 'Endet am {date}. Nichts wird abgebucht.',
  'subscription.trial.keep': 'Plus behalten',
  'subscription.trial.during':
    'Ihre Gratiswoche läuft. Wählen Sie einen Tarif, um Plus nach dem {date} zu behalten.',
  'subscription.trial.reminderTitle': 'Ihre Gratiswoche endet am {date}',
  'subscription.trial.reminderBody':
    'Wählen Sie Plus, um alle Szenen und die Looks in Plus zu behalten. Sonst endet es einfach, und es wird nichts berechnet.',
  'subscription.trial.reminderDismiss': 'Ausblenden',
  'subscription.trial.endedTitle': 'Ihre Gratiswoche ist vorbei',
  'subscription.trial.endedBody':
    'Es wurde nichts berechnet. Szenen und Looks, die Sie mit Credits gekauft haben, bleiben Ihre.',
  'subscription.trial.endedDismiss': 'Nicht jetzt',
  'subscription.trial.exitTitle': 'Was hat Sie von Plus abgehalten?',
  'subscription.trial.exitHint': 'Freiwillig, ein Tippen.',
  'subscription.trial.exitThanks': 'Danke, das hilft.',
  'subscription.trial.reasonPrice': 'Der Preis',
  'subscription.trial.reasonNotEnough': 'Zu wenige Szenen, die mir gefallen',
  'subscription.trial.reasonFreeIsEnough': 'Die kostenlosen Szenen reichen mir',
  'subscription.trial.reasonNoTime': 'Keine Zeit zum Ausprobieren',
  'subscription.trial.reasonProblems': 'Etwas hat nicht funktioniert',
  'subscription.trial.reasonPayment': 'Ich konnte nicht bezahlen',
  'subscription.trial.reasonOther': 'Etwas anderes',
  'subscription.trial.ineligible':
    'Dieses Konto hatte seine Gratiswoche schon.',
  'subscription.trial.unavailable':
    'Die Gratiswoche ist gerade nicht verfügbar.',
  // A gift of Plus (premium 0144).
  'subscription.pass.gift': 'Ein Geschenk',
  'subscription.gift.lineUntil':
    'Alle Szenen und die Looks in Plus gehören Ihnen, ein Geschenk bis {date} · funktioniert auch in FluidWallpapers',
  'subscription.gift.line':
    'Alle Szenen und die Looks in Plus gehören Ihnen, ein Geschenk · funktioniert auch in FluidWallpapers',
  'subscription.gift.accountUntil':
    'Ein Geschenk bis {date} · auch in FluidWallpapers',
  'subscription.gift.account':
    'Ein Geschenk ohne Enddatum · auch in FluidWallpapers',
};

export default subscription;
