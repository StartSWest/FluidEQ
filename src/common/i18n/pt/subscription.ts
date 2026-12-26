/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { Dictionary } from '../en';

const subscription: Partial<Dictionary> = {
  'subscription.name': 'Plus',
  'subscription.get': 'Assinar o Plus',
  'subscription.getAgain': 'Assinar o Plus de novo',
  'subscription.manage': 'Gerenciar Plus',
  'subscription.included': 'Incluída no Plus',
  'subscription.veil.withPlus': 'Toca com o seu Plus',

  'subscription.plan.monthly': 'Mensal',
  'subscription.plan.yearly': 'Anual',
  'subscription.plan.perMonth': '{price} por mês',
  'subscription.plan.perYear': '{price} por ano',
  'subscription.plan.both': '{monthly} por mês ou {yearly} por ano',
  'subscription.plan.cancelAnytime': 'Cancele quando quiser.',
  'subscription.plan.monthlyEquivalent': 'Sai por {price} por mês.',
  'subscription.plan.save': 'Economize {percent}%',

  'subscription.status.grace':
    'O FluidEQ não conseguiu verificar seu Plus com o servidor. Ele continua tocando até {date}.',
  'subscription.status.waiting':
    'Aguardando a Stripe confirmar seu pagamento. O Plus é ativado aqui sozinho.',

  'subscription.ways.title': 'Plus ou créditos?',
  'subscription.ways.credits.each': 'Uma cena por vez, {credits} cada',
  'subscription.ways.credits.keep': 'Sua para sempre, mesmo sem o Plus',
  'subscription.ways.plus.every': 'Todas as cenas e os looks do Plus',
  'subscription.ways.plus.while': 'Enquanto você for membro',

  'subscription.scene.twoWays': 'Duas formas de tê-la',
  'subscription.scene.keep.title': 'Fique com esta cena',
  'subscription.scene.keep.body':
    'Sua para sempre, com cada atualização. {credits}.',
  'subscription.scene.plus.title': 'Todas as cenas e os looks do Plus',
  'subscription.scene.plus.body':
    'Esta e todas as outras, enquanto você for membro. {prices}.',
  'subscription.scene.member.note':
    'Toca no seu gráfico e nas suas luzes, e na sua área de trabalho com o FluidWallpapers, enquanto você tiver o Plus.',
  'subscription.scene.member.keep':
    'Quer ficar com ela mesmo se o Plus terminar? Fique com ela com um crédito, sua para sempre.',
  'subscription.scene.member.keepButton': 'Ficar para sempre · {credits}',

  'subscription.lapse.title': 'Sua assinatura Plus terminou',
  'subscription.lapse.body':
    'Estas cenas tocavam com o Plus, e os downloads delas foram removidos deste computador. Obtenha uma com um crédito para ficar com ela para sempre, ou assine o Plus de novo para ter todas.',
  'subscription.lapse.more': '+{count} outras',
  'subscription.lapse.find': 'Procurar',
  'subscription.lapse.notNow': 'Agora não',

  'subscription.sheet.eyebrow': 'Cenas e looks',
  'subscription.sheet.description':
    'Todas as cenas de Cenas, as do FluidEQ e as da comunidade, e os looks da Loja (temas de janela, skins do DSP, botões giratórios, controles deslizantes, estilos de gráfico, ondas do topo e medidores), cada um a partir do seu dia no Plus.',
  'subscription.sheet.heading':
    'Todas as cenas e os looks do Plus, enquanto você tiver',
  'subscription.sheet.lead':
    'As cenas tocam aqui no seu gráfico e nas suas luzes, e na sua área de trabalho no FluidWallpapers; os looks vestem o próprio FluidEQ. Em cada computador em que você entrar.',
  'subscription.sheet.choose': 'Como pagar',
  'subscription.sheet.renews':
    'O Plus é renovado até você cancelar. Cancele quando quiser na página da Stripe.',
  'subscription.sheet.ends':
    'Quando o Plus termina, as cenas e os looks que ele dava param, e os downloads são removidos deste computador.',
  'subscription.sheet.pay': 'Continuar para o pagamento · {price}',
  'subscription.sheet.again': 'Abrir a página da Stripe de novo',
  'subscription.sheet.waiting':
    'Conclua na página da Stripe no seu navegador. O Plus é ativado aqui sozinho.',
  'subscription.sheet.fine':
    'Ao continuar, fica registrado que você aceita os termos. Você paga na página da Stripe; o FluidEQ nunca vê o seu cartão.',
  'subscription.sheet.notNow': 'Agora não',
  'subscription.sheet.done.title': 'O Plus está ativo',
  'subscription.sheet.done.body':
    'Todas as cenas e os looks do Plus agora são seus.',
  'subscription.sheet.done.see': 'Ver as cenas',

  'subscription.error.termsChanged':
    'Os termos foram atualizados. Leia-os e depois continue.',
  'subscription.error.needsEmail':
    'Confirme seu e-mail primeiro e tente de novo.',
  'subscription.error.needsUpdate': 'Atualize o FluidEQ para assinar o Plus.',
  'subscription.error.alreadySubscribed': 'Esta conta já tem o Plus.',
  'subscription.error.notOnSale': 'O Plus não está à venda agora.',
  'subscription.error.banned': 'Esta conta não pode ter o Plus agora.',
  'subscription.error.signedOut': 'Entre de novo para assinar o Plus.',
  'subscription.error.failed':
    'Não foi possível abrir a página da Stripe. Verifique sua conexão e tente de novo.',

  'subscription.manage.opened': 'A página da Stripe abriu no seu navegador.',
  'subscription.manage.none':
    'Esta conta não tem uma assinatura Plus para gerenciar.',
  'subscription.manage.signedOut': 'Entre de novo para gerenciar o Plus.',
  'subscription.manage.failed':
    'Não foi possível abrir a página da Stripe. Verifique sua conexão e tente de novo.',

  'subscription.cardGet': 'Obter',
  'subscription.makeScenes': 'Crie suas próprias cenas no FluidWallpapers',
  'subscription.banner.title': 'Plus: cenas e looks, uma assinatura',
  'subscription.banner.body':
    'Uma assinatura para FluidEQ e FluidWallpapers: todas as cenas, as novas também, e os looks (temas de janela, skins do DSP, botões giratórios, controles deslizantes, estilos de gráfico, ondas do topo e medidores), cada um a partir do seu dia no Plus.',
  'subscription.banner.credit':
    'Quer uma cena ou um look mesmo sem o Plus? Pegue com créditos e fica seu para sempre.',
  'subscription.banner.or': 'ou {price}',
  'subscription.line.renews':
    'Todas as cenas e os looks do Plus são seus · renova em {date} · funciona também no FluidWallpapers',
  'subscription.line.ends':
    'Todas as cenas e os looks do Plus são seus até {date} · funciona também no FluidWallpapers',
  'subscription.line.plain':
    'Todas as cenas e os looks do Plus são seus · funciona também no FluidWallpapers',
  'subscription.sheet.both':
    'Uma assinatura para o FluidEQ e o FluidWallpapers: assine em qualquer um e vale nos dois.',
  'subscription.sheet.keepOne':
    'Ou fique só com {name} para sempre, mesmo sem o Plus:',

  'subscription.account.yours': 'Todas as cenas e os looks do Plus são seus',
  'subscription.includes':
    'Cenas, temas de janela, skins do DSP, botões giratórios, controles deslizantes, estilos de gráfico, ondas do topo e medidores: cada look a partir do seu dia no Plus.',
  'subscription.account.renews': 'Renova em {date} · também no FluidWallpapers',
  'subscription.account.ends': 'Termina em {date} · também no FluidWallpapers',
  'subscription.welcome.title': 'Ou tudo, com o Plus',
  'subscription.welcome.body':
    'Uma assinatura, no FluidEQ e no FluidWallpapers: todas as cenas, as novas também, e os looks (temas de janela, skins do DSP, botões giratórios, controles deslizantes, estilos de gráfico, ondas do topo e medidores), cada um a partir do seu dia no Plus.',
  'subscription.welcome.signIn': 'Entre para assinar o Plus',
  'subscription.welcome.trial':
    'Novo no Plus? Experimente grátis por {days} dias: sem cartão, e nada é cobrado no final.',
  'subscription.renew': 'Renovar o Plus',
  'subscription.pass.member': 'Membro',
  'subscription.pass.ending': 'Cancelado · continua seu até lá',
  'subscription.everyScene.title': 'Todas as cenas são suas',
  'subscription.everyScene.body':
    'Esta conta é dona de todas as cenas da galeria, então o Plus não acrescenta nada a ela.',
  'subscription.chip.until': 'Plus até {date}',
  'subscription.trial.button': 'Experimente o Plus grátis por {days} dias',
  'subscription.trial.dialFree': 'dias grátis',
  'subscription.trial.title': 'Plus, grátis por {days} dias',
  'subscription.trial.lead':
    'Todas as cenas e os looks do Plus, no FluidEQ e no FluidWallpapers, por uma semana inteira.',
  'subscription.trial.noCard': 'Sem cartão',
  'subscription.trial.noCardDetail': 'Nada para preencher e nada é cobrado.',
  'subscription.trial.ends': 'Ela simplesmente termina',
  'subscription.trial.endsDetail':
    'Em {date}, a menos que você escolha o Plus antes.',
  'subscription.trial.kept': 'O que você comprou fica',
  'subscription.trial.keptDetail':
    'As cenas e os looks que você comprou com créditos são seus para sempre.',
  'subscription.trial.start': 'Começar minha semana grátis',
  'subscription.trial.starting': 'Começando…',
  'subscription.trial.plans': 'Ver os planos',
  'subscription.trial.once':
    'Uma semana grátis por pessoa. Ao começá-la, você aceita os',
  'subscription.trial.startedTitle': 'Sua semana grátis começou',
  'subscription.trial.startedBody':
    'Todas as cenas e os looks do Plus são seus até {date}. Nada será cobrado.',
  'subscription.trial.explore': 'Explorar cenas',
  'subscription.trial.daysLeft': 'Semana grátis · faltam {count} dias',
  'subscription.trial.lastDay': 'Semana grátis · último dia',
  'subscription.trial.lineEnds': 'Termina em {date}. Nada é cobrado.',
  'subscription.trial.keep': 'Ficar com o Plus',
  'subscription.trial.during':
    'Você está na sua semana grátis. Escolha um plano para continuar com o Plus depois de {date}.',
  'subscription.trial.reminderTitle': 'Sua semana grátis termina em {date}',
  'subscription.trial.reminderBody':
    'Escolha o Plus para manter todas as cenas e os looks do Plus. Senão, ele simplesmente termina, e nada é cobrado.',
  'subscription.trial.reminderDismiss': 'Ocultar',
  'subscription.trial.endedTitle': 'Sua semana grátis terminou',
  'subscription.trial.endedBody':
    'Nada foi cobrado. As cenas e os looks que você comprou com créditos continuam seus.',
  'subscription.trial.endedDismiss': 'Agora não',
  'subscription.trial.exitTitle': 'O que impediu você de ficar com o Plus?',
  'subscription.trial.exitHint': 'Opcional, um toque.',
  'subscription.trial.exitThanks': 'Obrigado, isso ajuda.',
  'subscription.trial.reasonPrice': 'O preço',
  'subscription.trial.reasonNotEnough': 'Poucas cenas de que eu gosto',
  'subscription.trial.reasonFreeIsEnough': 'As cenas grátis me bastam',
  'subscription.trial.reasonNoTime': 'Não tive tempo de experimentar',
  'subscription.trial.reasonProblems': 'Algo não funcionou',
  'subscription.trial.reasonPayment': 'Não consegui pagar',
  'subscription.trial.reasonOther': 'Outra coisa',
  'subscription.trial.ineligible': 'Esta conta já teve sua semana grátis.',
  'subscription.trial.unavailable':
    'A semana grátis não está disponível agora.',
  // A gift of Plus (premium 0144).
  'subscription.pass.gift': 'Um presente',
  'subscription.gift.lineUntil':
    'Todas as cenas e os looks do Plus são seus, um presente até {date} · funciona também no FluidWallpapers',
  'subscription.gift.line':
    'Todas as cenas e os looks do Plus são seus, um presente · funciona também no FluidWallpapers',
  'subscription.gift.accountUntil':
    'Um presente até {date} · também no FluidWallpapers',
  'subscription.gift.account':
    'Um presente sem data de fim · também no FluidWallpapers',
};

export default subscription;
