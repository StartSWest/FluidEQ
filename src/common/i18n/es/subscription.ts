/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { Dictionary } from '../en';

const subscription: Partial<Dictionary> = {
  'subscription.name': 'Plus',
  'subscription.get': 'Hazte Plus',
  'subscription.getAgain': 'Recuperar Plus',
  'subscription.manage': 'Gestionar Plus',
  'subscription.included': 'Incluida con Plus',
  'subscription.veil.withPlus': 'Se reproduce con tu Plus',

  'subscription.plan.monthly': 'Mensual',
  'subscription.plan.yearly': 'Anual',
  'subscription.plan.perMonth': '{price} al mes',
  'subscription.plan.perYear': '{price} al año',
  'subscription.plan.both': '{monthly} al mes o {yearly} al año',
  'subscription.plan.cancelAnytime': 'Cancela cuando quieras.',
  'subscription.plan.monthlyEquivalent': 'Sale a {price} al mes.',
  'subscription.plan.save': 'Ahorra un {percent}%',

  'subscription.status.grace':
    'FluidEQ no pudo comprobar tu Plus con el servidor. Sigue funcionando hasta el {date}.',
  'subscription.status.waiting':
    'Esperando a que Stripe confirme tu pago. Plus se activa aquí solo.',

  'subscription.ways.title': '¿Plus o créditos?',
  'subscription.ways.credits.each': 'Una escena a la vez, {credits} cada una',
  'subscription.ways.credits.keep': 'Tuya para siempre, incluso sin Plus',
  'subscription.ways.plus.every': 'Todas las escenas y los looks de Plus',
  'subscription.ways.plus.while': 'Mientras seas miembro',

  'subscription.scene.twoWays': 'Dos formas de tenerla',
  'subscription.scene.keep.title': 'Guarda esta escena',
  'subscription.scene.keep.body':
    'Tuya para siempre, con cada actualización. {credits}.',
  'subscription.scene.plus.title': 'Todas las escenas y los looks de Plus',
  'subscription.scene.plus.body':
    'Esta y todas las demás, mientras seas miembro. {prices}.',
  'subscription.scene.member.note':
    'Se reproduce en tu gráfica y tus luces, y en tu escritorio con FluidWallpapers, mientras tengas Plus.',
  'subscription.scene.member.keep':
    '¿La quieres aunque termine Plus? Guárdala con un crédito, tuya para siempre.',
  'subscription.scene.member.keepButton': 'Guardar para siempre · {credits}',

  'subscription.lapse.title': 'Tu membresía Plus terminó',
  'subscription.lapse.body':
    'Estas escenas se reproducían con Plus y sus descargas se borraron de este equipo. Consigue una con un crédito para guardarla para siempre, o recupera Plus para tenerlas todas.',
  'subscription.lapse.more': '+{count} más',
  'subscription.lapse.find': 'Buscarla',
  'subscription.lapse.notNow': 'Ahora no',

  'subscription.sheet.eyebrow': 'Escenas y looks',
  'subscription.sheet.description':
    'Todas las escenas de Escenas, las de FluidEQ y las de la comunidad, y los looks de la Tienda (temas de ventana, pieles del DSP, perillas, deslizadores, estilos de gráfica, ondas de arriba y medidores), cada uno desde su día en Plus.',
  'subscription.sheet.heading':
    'Todas las escenas y los looks de Plus, mientras lo tengas',
  'subscription.sheet.lead':
    'Las escenas suenan en tu gráfica y tus luces aquí, y en tu escritorio en FluidWallpapers; los looks visten el propio FluidEQ. En cada equipo donde inicies sesión.',
  'subscription.sheet.choose': 'Cómo pagar',
  'subscription.sheet.renews':
    'Plus se renueva hasta que lo canceles. Cancela cuando quieras en la página de Stripe.',
  'subscription.sheet.ends':
    'Cuando Plus termina, las escenas y los looks que daba se detienen, y sus descargas se quitan de este equipo.',
  'subscription.sheet.pay': 'Continuar al pago · {price}',
  'subscription.sheet.again': 'Abrir otra vez la página de Stripe',
  'subscription.sheet.waiting':
    'Termina en la página de Stripe en tu navegador. Plus se activa aquí solo.',
  'subscription.sheet.fine':
    'Al continuar se registra que aceptas los términos. Pagas en la página de Stripe; FluidEQ nunca ve tu tarjeta.',
  'subscription.sheet.notNow': 'Ahora no',
  'subscription.sheet.done.title': 'Plus está activo',
  'subscription.sheet.done.body':
    'Todas las escenas y los looks de Plus ya son tuyos.',
  'subscription.sheet.done.see': 'Ver las escenas',

  'subscription.error.termsChanged':
    'Los términos se actualizaron. Léelos y luego continúa.',
  'subscription.error.needsEmail':
    'Confirma primero tu correo electrónico y vuelve a intentarlo.',
  'subscription.error.needsUpdate': 'Actualiza FluidEQ para hacerte Plus.',
  'subscription.error.alreadySubscribed': 'Esta cuenta ya tiene Plus.',
  'subscription.error.notOnSale': 'Plus no está a la venta ahora.',
  'subscription.error.banned': 'Esta cuenta no puede tener Plus ahora.',
  'subscription.error.signedOut': 'Inicia sesión de nuevo para hacerte Plus.',
  'subscription.error.failed':
    'No se pudo abrir la página de Stripe. Revisa tu conexión e inténtalo de nuevo.',

  'subscription.manage.opened': 'La página de Stripe se abrió en tu navegador.',
  'subscription.manage.none':
    'Esta cuenta no tiene una membresía Plus que gestionar.',
  'subscription.manage.signedOut':
    'Inicia sesión de nuevo para gestionar Plus.',
  'subscription.manage.failed':
    'No se pudo abrir la página de Stripe. Revisa tu conexión e inténtalo de nuevo.',

  'subscription.cardGet': 'Conseguir',
  'subscription.makeScenes': 'Crea tus propias escenas en FluidWallpapers',
  'subscription.banner.title': 'Plus: escenas y looks, una suscripción',
  'subscription.banner.body':
    'Una suscripción para FluidEQ y FluidWallpapers: todas las escenas, también las nuevas, y los looks (temas de ventana, pieles del DSP, perillas, deslizadores, estilos de gráfica, ondas de arriba y medidores), cada uno desde su día en Plus.',
  'subscription.banner.credit':
    '¿Quieres una escena o un look incluso sin Plus? Consíguelo con créditos y será tuyo para siempre.',
  'subscription.banner.or': 'o {price}',
  'subscription.line.renews':
    'Todas las escenas y los looks de Plus son tuyos · se renueva el {date} · también funciona en FluidWallpapers',
  'subscription.line.ends':
    'Todas las escenas y los looks de Plus son tuyos hasta el {date} · también funciona en FluidWallpapers',
  'subscription.line.plain':
    'Todas las escenas y los looks de Plus son tuyos · también funciona en FluidWallpapers',
  'subscription.sheet.both':
    'Una sola suscripción para FluidEQ y FluidWallpapers: hazte Plus en cualquiera de las dos y vale en ambas.',
  'subscription.sheet.keepOne':
    'O quédate solo {name} para siempre, aunque no tengas Plus:',

  'subscription.account.yours':
    'Todas las escenas y los looks de Plus son tuyos',
  'subscription.includes':
    'Escenas, temas de ventana, pieles del DSP, perillas, deslizadores, estilos de gráfica, ondas de arriba y medidores: cada look desde su día en Plus.',
  'subscription.account.renews':
    'Se renueva el {date} · también en FluidWallpapers',
  'subscription.account.ends': 'Termina el {date} · también en FluidWallpapers',
  'subscription.welcome.title': 'O todo, con Plus',
  'subscription.welcome.body':
    'Una suscripción, en FluidEQ y FluidWallpapers: todas las escenas, también las nuevas, y los looks (temas de ventana, pieles del DSP, perillas, deslizadores, estilos de gráfica, ondas de arriba y medidores), cada uno desde su día en Plus.',
  'subscription.welcome.signIn': 'Inicia sesión para hacerte Plus',
  'subscription.welcome.trial':
    '¿Nuevo en Plus? Pruébalo gratis {days} días: sin tarjeta, y al terminar no se cobra nada.',
  'subscription.renew': 'Renovar Plus',
  'subscription.pass.member': 'Miembro',
  'subscription.pass.ending': 'Cancelado · sigue siendo tuyo hasta entonces',
  'subscription.everyScene.title': 'Todas las escenas son tuyas',
  'subscription.everyScene.body':
    'Esta cuenta es dueña de todas las escenas de la galería, así que Plus no le añade nada.',
  'subscription.chip.until': 'Plus hasta el {date}',
  'subscription.trial.button': 'Prueba Plus gratis {days} días',
  'subscription.trial.dialFree': 'días gratis',
  'subscription.trial.title': 'Plus, gratis {days} días',
  'subscription.trial.lead':
    'Todas las escenas y los looks de Plus, en FluidEQ y en FluidWallpapers, durante una semana entera.',
  'subscription.trial.noCard': 'Sin tarjeta',
  'subscription.trial.noCardDetail':
    'No hay nada que introducir y no se cobra nada.',
  'subscription.trial.ends': 'Simplemente termina',
  'subscription.trial.endsDetail': 'El {date}, salvo que elijas Plus antes.',
  'subscription.trial.kept': 'Lo que compraste se queda',
  'subscription.trial.keptDetail':
    'Las escenas y los looks que compraste con créditos son tuyos para siempre.',
  'subscription.trial.start': 'Empezar mi semana gratis',
  'subscription.trial.starting': 'Empezando…',
  'subscription.trial.plans': 'Ver los planes',
  'subscription.trial.once':
    'Una semana gratis por persona. Al empezarla, aceptas los',
  'subscription.trial.startedTitle': 'Tu semana gratis ha empezado',
  'subscription.trial.startedBody':
    'Todas las escenas y los looks de Plus son tuyos hasta el {date}. No se cobrará nada.',
  'subscription.trial.explore': 'Explorar escenas',
  'subscription.trial.daysLeft': 'Semana gratis · quedan {count} días',
  'subscription.trial.lastDay': 'Semana gratis · último día',
  'subscription.trial.lineEnds': 'Termina el {date}. No se cobra nada.',
  'subscription.trial.keep': 'Quedarme con Plus',
  'subscription.trial.during':
    'Estás en tu semana gratis. Elige un plan para seguir con Plus después del {date}.',
  'subscription.trial.reminderTitle': 'Tu semana gratis termina el {date}',
  'subscription.trial.reminderBody':
    'Elige Plus para seguir con todas las escenas y los looks de Plus. Si no, simplemente termina, y no se cobra nada.',
  'subscription.trial.reminderDismiss': 'Ocultar esto',
  'subscription.trial.endedTitle': 'Tu semana gratis ha terminado',
  'subscription.trial.endedBody':
    'No se cobró nada. Las escenas y los looks que compraste con créditos siguen siendo tuyos.',
  'subscription.trial.endedDismiss': 'Ahora no',
  'subscription.trial.exitTitle': '¿Qué te frenó para tener Plus?',
  'subscription.trial.exitHint': 'Opcional, un toque.',
  'subscription.trial.exitThanks': 'Gracias, nos ayuda.',
  'subscription.trial.reasonPrice': 'El precio',
  'subscription.trial.reasonNotEnough':
    'No hay bastantes escenas que me gusten',
  'subscription.trial.reasonFreeIsEnough': 'Me bastan las escenas gratis',
  'subscription.trial.reasonNoTime': 'No tuve tiempo de probarlo',
  'subscription.trial.reasonProblems': 'Algo no funcionó',
  'subscription.trial.reasonPayment': 'No pude pagar',
  'subscription.trial.reasonOther': 'Otra cosa',
  'subscription.trial.ineligible': 'Esta cuenta ya tuvo su semana gratis.',
  'subscription.trial.unavailable':
    'La semana gratis no está disponible ahora mismo.',
  // A gift of Plus (premium 0144).
  'subscription.pass.gift': 'Un regalo',
  'subscription.gift.lineUntil':
    'Todas las escenas y los looks de Plus son tuyos, un regalo hasta el {date} · también funciona en FluidWallpapers',
  'subscription.gift.line':
    'Todas las escenas y los looks de Plus son tuyos, un regalo · también funciona en FluidWallpapers',
  'subscription.gift.accountUntil':
    'Un regalo hasta el {date} · también en FluidWallpapers',
  'subscription.gift.account':
    'Un regalo sin fecha de fin · también en FluidWallpapers',
};

export default subscription;
