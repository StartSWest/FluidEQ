/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { Dictionary } from '../en';

const subscription: Partial<Dictionary> = {
  'subscription.name': 'Plus',
  'subscription.get': 'Passa a Plus',
  'subscription.getAgain': 'Riattiva Plus',
  'subscription.manage': 'Gestisci Plus',
  'subscription.included': 'Inclusa in Plus',
  'subscription.veil.withPlus': 'Si riproduce con il tuo Plus',

  'subscription.plan.monthly': 'Mensile',
  'subscription.plan.yearly': 'Annuale',
  'subscription.plan.perMonth': '{price} al mese',
  'subscription.plan.perYear': '{price} all’anno',
  'subscription.plan.both': '{monthly} al mese o {yearly} all’anno',
  'subscription.plan.cancelAnytime': 'Disdici quando vuoi.',
  'subscription.plan.monthlyEquivalent': 'Sono {price} al mese.',
  'subscription.plan.save': 'Risparmi il {percent}%',

  'subscription.status.grace':
    'FluidEQ non è riuscito a verificare il tuo Plus con il server. Continua a funzionare fino al {date}.',
  'subscription.status.waiting':
    'In attesa che Stripe confermi il pagamento. Plus si attiva qui da solo.',

  'subscription.ways.title': 'Plus o crediti?',
  'subscription.ways.credits.each': 'Una scena alla volta, {credits} ciascuna',
  'subscription.ways.credits.keep': 'Tua per sempre, anche senza Plus',
  'subscription.ways.plus.every': 'Tutte le scene e i look di Plus',
  'subscription.ways.plus.while': 'Finché sei membro',

  'subscription.scene.twoWays': 'Due modi per averla',
  'subscription.scene.keep.title': 'Tieni questa scena',
  'subscription.scene.keep.body':
    'Tua per sempre, con ogni aggiornamento. {credits}.',
  'subscription.scene.plus.title': 'Tutte le scene e i look di Plus',
  'subscription.scene.plus.body':
    'Questa e tutte le altre, finché sei membro. {prices}.',
  'subscription.scene.member.note':
    'Suona sul grafico e sulle tue luci, e sul desktop con FluidWallpapers, finché hai Plus.',
  'subscription.scene.member.keep':
    'La vuoi anche se Plus finisce? Tienila con un credito, tua per sempre.',
  'subscription.scene.member.keepButton': 'Tienila per sempre · {credits}',

  'subscription.lapse.title': 'Il tuo abbonamento Plus è terminato',
  'subscription.lapse.body':
    'Queste scene funzionavano con Plus e i loro download sono stati rimossi da questo computer. Ottienine una con un credito per tenerla per sempre, o riattiva Plus per averle tutte.',
  'subscription.lapse.more': 'altre {count}',
  'subscription.lapse.find': 'Cercala',
  'subscription.lapse.notNow': 'Non ora',

  'subscription.sheet.eyebrow': 'Scene e look',
  'subscription.sheet.description':
    'Tutte le scene di Scene, quelle di FluidEQ e quelle della community, e i look dello Store (temi della finestra, skin DSP, manopole, cursori, stili del grafico, onde in alto e misuratori), ognuno dal suo giorno in Plus.',
  'subscription.sheet.heading':
    'Tutte le scene e i look di Plus, finché lo hai',
  'subscription.sheet.lead':
    'Le scene suonano qui sul tuo grafico e sulle tue luci, e sul tuo desktop in FluidWallpapers; i look vestono FluidEQ stesso. Su ogni computer in cui accedi.',
  'subscription.sheet.choose': 'Come pagare',
  'subscription.sheet.renews':
    'Plus si rinnova finché non lo disdici. Disdici quando vuoi sulla pagina di Stripe.',
  'subscription.sheet.ends':
    'Quando Plus finisce, le scene e i look che dava si fermano, e i loro download vengono tolti da questo computer.',
  'subscription.sheet.pay': 'Continua al pagamento · {price}',
  'subscription.sheet.again': 'Riapri la pagina di Stripe',
  'subscription.sheet.waiting':
    'Completa sulla pagina di Stripe nel browser. Plus si attiva qui da solo.',
  'subscription.sheet.fine':
    'Continuando registri il tuo consenso ai termini. Paghi sulla pagina di Stripe; FluidEQ non vede mai la tua carta.',
  'subscription.sheet.notNow': 'Non ora',
  'subscription.sheet.done.title': 'Plus è attivo',
  'subscription.sheet.done.body':
    'Tutte le scene e i look di Plus ora sono tuoi.',
  'subscription.sheet.done.see': 'Vedi le scene',

  'subscription.error.termsChanged':
    'I termini sono stati aggiornati. Leggili, poi continua.',
  'subscription.error.needsEmail':
    'Conferma prima il tuo indirizzo email, poi riprova.',
  'subscription.error.needsUpdate': 'Aggiorna FluidEQ per passare a Plus.',
  'subscription.error.alreadySubscribed': 'Questo account ha già Plus.',
  'subscription.error.notOnSale': 'Plus non è in vendita al momento.',
  'subscription.error.banned': 'Questo account non può avere Plus al momento.',
  'subscription.error.signedOut': 'Accedi di nuovo per passare a Plus.',
  'subscription.error.failed':
    'Impossibile aprire la pagina di Stripe. Controlla la connessione e riprova.',

  'subscription.manage.opened': 'La pagina di Stripe si è aperta nel browser.',
  'subscription.manage.none':
    'Questo account non ha un abbonamento Plus da gestire.',
  'subscription.manage.signedOut': 'Accedi di nuovo per gestire Plus.',
  'subscription.manage.failed':
    'Impossibile aprire la pagina di Stripe. Controlla la connessione e riprova.',

  'subscription.cardGet': 'Ottieni',
  'subscription.makeScenes': 'Crea le tue scene in FluidWallpapers',
  'subscription.banner.title': 'Plus: scene e look, un abbonamento',
  'subscription.banner.body':
    'Un abbonamento per FluidEQ e FluidWallpapers: tutte le scene, anche le nuove, e i look (temi della finestra, skin DSP, manopole, cursori, stili del grafico, onde in alto e misuratori), ognuno dal suo giorno in Plus.',
  'subscription.banner.credit':
    'Vuoi una scena o un look anche senza Plus? Prendilo con i crediti e resta tuo per sempre.',
  'subscription.banner.or': 'o {price}',
  'subscription.line.renews':
    'Tutte le scene e i look di Plus sono tuoi · si rinnova il {date} · funziona anche in FluidWallpapers',
  'subscription.line.ends':
    'Tutte le scene e i look di Plus sono tuoi fino al {date} · funziona anche in FluidWallpapers',
  'subscription.line.plain':
    'Tutte le scene e i look di Plus sono tuoi · funziona anche in FluidWallpapers',
  'subscription.sheet.both':
    'Un solo abbonamento per FluidEQ e FluidWallpapers: preso in una delle due app, vale in entrambe.',
  'subscription.sheet.keepOne':
    'Oppure tieni solo {name} per sempre, anche senza Plus:',

  'subscription.account.yours': 'Tutte le scene e i look di Plus sono tuoi',
  'subscription.includes':
    'Scene, temi della finestra, skin DSP, manopole, cursori, stili del grafico, onde in alto e misuratori: ogni look dal suo giorno in Plus.',
  'subscription.account.renews':
    'Si rinnova il {date} · anche in FluidWallpapers',
  'subscription.account.ends': 'Termina il {date} · anche in FluidWallpapers',
  'subscription.welcome.title': 'Oppure tutto, con Plus',
  'subscription.welcome.body':
    'Un abbonamento, in FluidEQ e FluidWallpapers: tutte le scene, anche le nuove, e i look (temi della finestra, skin DSP, manopole, cursori, stili del grafico, onde in alto e misuratori), ognuno dal suo giorno in Plus.',
  'subscription.welcome.signIn': 'Accedi per passare a Plus',
  'subscription.welcome.trial':
    'Nuovo su Plus? Provalo gratis per {days} giorni: senza carta, e alla fine non si paga nulla.',
  'subscription.renew': 'Rinnova Plus',
  'subscription.pass.member': 'Membro',
  'subscription.pass.ending': 'Disdetto · resta tuo fino ad allora',
  'subscription.everyScene.title': 'Tutte le scene sono tue',
  'subscription.everyScene.body':
    'Questo account possiede tutte le scene della galleria, quindi Plus non gli aggiunge nulla.',
  'subscription.chip.until': 'Plus fino al {date}',
  'subscription.trial.button': 'Prova Plus gratis per {days} giorni',
  'subscription.trial.dialFree': 'giorni gratis',
  'subscription.trial.title': 'Plus, gratis per {days} giorni',
  'subscription.trial.lead':
    'Tutte le scene e i look di Plus, in FluidEQ e in FluidWallpapers, per una settimana intera.',
  'subscription.trial.noCard': 'Nessuna carta',
  'subscription.trial.noCardDetail': 'Niente da inserire, niente da pagare.',
  'subscription.trial.ends': 'Finisce e basta',
  'subscription.trial.endsDetail':
    'Il {date}, a meno che tu non scelga Plus prima.',
  'subscription.trial.kept': 'Quello che hai comprato resta',
  'subscription.trial.keptDetail':
    'Le scene e i look comprati con i crediti sono tuoi per sempre.',
  'subscription.trial.start': 'Inizia la mia settimana gratis',
  'subscription.trial.starting': 'Avvio…',
  'subscription.trial.plans': 'Vedi invece i piani',
  'subscription.trial.once':
    'Una settimana gratis per account. Iniziandola accetti i',
  'subscription.trial.startedTitle': 'La tua settimana gratis è iniziata',
  'subscription.trial.startedBody':
    'Tutte le scene e i look di Plus sono tuoi fino al {date}. Non verrà addebitato nulla.',
  'subscription.trial.explore': 'Esplora le scene',
  'subscription.trial.daysLeft': 'Settimana gratis · {count} giorni rimasti',
  'subscription.trial.lastDay': 'Settimana gratis · ultimo giorno',
  'subscription.trial.lineEnds': 'Finisce il {date}. Nessun addebito.',
  'subscription.trial.keep': 'Tieni Plus',
  'subscription.trial.during':
    'Sei nella tua settimana gratis. Scegli un piano per tenere Plus dopo il {date}.',
  'subscription.trial.reminderTitle':
    'La tua settimana gratis finisce il {date}',
  'subscription.trial.reminderBody':
    'Scegli Plus per tenere tutte le scene e i look di Plus. Altrimenti finisce e basta, e non viene addebitato nulla.',
  'subscription.trial.reminderDismiss': 'Nascondi',
  'subscription.trial.endedTitle': 'La tua settimana gratis è finita',
  'subscription.trial.endedBody':
    'Non è stato addebitato nulla. Le scene e i look comprati con i crediti restano tuoi.',
  'subscription.trial.endedDismiss': 'Non ora',
  'subscription.trial.exitTitle': 'Cosa ti ha frenato da Plus?',
  'subscription.trial.exitHint': 'Facoltativo, un tocco.',
  'subscription.trial.exitThanks': 'Grazie, ci aiuta.',
  'subscription.trial.reasonPrice': 'Il prezzo',
  'subscription.trial.reasonNotEnough': 'Poche scene che mi piacciono',
  'subscription.trial.reasonFreeIsEnough': 'Mi bastano le scene gratuite',
  'subscription.trial.reasonNoTime': 'Non ho avuto tempo di provarlo',
  'subscription.trial.reasonProblems': 'Qualcosa non ha funzionato',
  'subscription.trial.reasonPayment': 'Non sono riuscito a pagare',
  'subscription.trial.reasonOther': 'Altro',
  'subscription.trial.ineligible':
    'Questo account ha già avuto la sua settimana gratis.',
  'subscription.trial.unavailable':
    'La settimana gratis non è disponibile in questo momento.',
  // A gift of Plus (premium 0144).
  'subscription.pass.gift': 'Un regalo',
  'subscription.gift.lineUntil':
    'Tutte le scene e i look di Plus sono tuoi, un regalo fino al {date} · funziona anche in FluidWallpapers',
  'subscription.gift.line':
    'Tutte le scene e i look di Plus sono tuoi, un regalo · funziona anche in FluidWallpapers',
  'subscription.gift.accountUntil':
    'Un regalo fino al {date} · anche in FluidWallpapers',
  'subscription.gift.account':
    'Un regalo senza data di fine · anche in FluidWallpapers',
};

export default subscription;
