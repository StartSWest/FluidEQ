const account = {
  'account.validation.passwordRequired': 'Digite sua senha.',
  'account.validation.passwordShort': 'Use pelo menos {count} caracteres.',
  'account.validation.passwordLong': 'Use no máximo 128 caracteres.',
  'account.validation.nameLong': 'Use no máximo 80 caracteres.',
  'account.validation.code': 'Digite o código de seis dígitos.',
  'account.menu': 'Conta',
  'account.eyebrow': 'FluidEQ',
  'account.title': 'Conta',
  'account.checking': 'Verificando sua conta…',
  'account.close': 'Fechar',

  'account.optional':
    'Entrar na conta é opcional. O FluidEQ funciona exatamente como sempre sem conta — tudo roda nesta máquina e nada é rastreado. A conta existe apenas para as partes que realmente precisam dela.',

  'account.signIn': 'Entrar',
  'account.signUp': 'Criar conta',
  'account.working': 'Um momento…',
  'account.signOut': 'Sair',
  'account.signOut.confirm': 'Sair desta conta?',
  'account.signOut.detail': 'Você pode entrar de novo quando quiser.',
  'account.suspended.failed':
    'Não foi possível pedir o reembolso. Tente de novo.',
  'account.suspended.until': 'até {date}',
  'account.suspended.daysLeft.other': 'Faltam {count} dias',
  'account.suspended.daysLeft.many': 'Faltam {count} dias',
  'account.suspended.daysLeft.few': 'Faltam {count} dias',
  'account.suspended.daysLeft.one': 'Falta {count} dia',
  'account.suspended.asked':
    'Reembolso pedido: {amount}. Ele chegará em {date}, quando a conta for apagada.',
  'account.suspended.ask': 'Pedir reembolso',
  'account.suspended.maker':
    'Suas cenas não estão mais na galeria, e o que você tinha a receber foi cancelado.',
  'account.suspended.paid': 'Você pagou nesses dias',
  'account.suspended.bodyAsked':
    'Sua conta está suspensa por violar as regras. Você não pode mais usá-la nem comprar.',
  'account.suspended.bodyNothing':
    'Sua conta está suspensa por violar as regras. Você não pode mais usá-la nem comprar. Em {until}, sua conta será apagada.',
  'account.suspended.body':
    'Sua conta está suspensa por violar as regras. Você não pode mais usá-la nem comprar. Você pode pedir o reembolso do que pagou entre {from} e {to} até {until}. Nesse dia, sua conta será apagada.',
  'account.suspended.title': 'Conta suspensa',
  'account.suspended.eyebrow': 'Conta',
  'account.signOut.detailPlus':
    'Suas cenas ficam bloqueadas aqui até você entrar de novo.',
  'account.signOut.kept': 'Nada é apagado deste computador.',
  'account.cover.onGraph': '{name} no gráfico',
  'account.stats.owned': 'Suas',
  'account.stats.likes': 'Curtidas',
  'account.scenes.title': 'Sua coleção',
  'account.scenes.openGallery': 'Abrir a galeria',
  'account.scenes.empty':
    'As cenas que você obtiver ficam suas para sempre e tocam no gráfico a partir daqui.',
  'account.scenes.playing': 'Tocando',
  'account.scenes.unpublished': 'Despublicada',
  'account.scenes.unpublishedHint':
    'Quem a criou tirou-a da galeria. Continua sendo sua.',
  'account.scenes.play': 'Tocar {name} no gráfico',
  'account.published.title': 'Publicadas',
  'account.published.live': 'Na galeria',
  'account.name.change': 'Mudar nome',
  'account.name.changeTitle': 'Mude como você aparece',
  'account.name.changeBody':
    'Seu nome de usuário e seu nome nas cenas que você publicou. Mudam em todo lugar ao mesmo tempo; seu email continua privado.',
  'account.name.cancel': 'Cancelar',
  'account.backToSignIn': 'Voltar para o login',

  'account.field.email': 'Email',
  'account.field.emailHint':
    'nunca é mostrado a ninguém — só para entrar e para os códigos',
  'account.field.password': 'Senha',
  'account.field.passwordHint': 'pelo menos {count} caracteres',
  'account.field.showPassword': 'Mostrar senha',
  'account.field.hidePassword': 'Ocultar senha',
  'account.field.code': 'Código do email',

  'account.code.sent': 'Enviamos um código de seis dígitos para {email}.',
  'account.code.sendAgain': 'Enviar o código de novo',
  'account.code.sentAgain': 'Enviado de novo',
  'account.code.otherEmail': 'Usar outro email',
  'account.code.hint':
    'Não chegou nada? Veja a pasta de spam. E se você já tinha uma conta com este endereço, nenhum código é enviado: entre em vez disso.',

  'account.forgot.link': 'Esqueceu a senha?',
  'account.forgot.title': 'Redefina sua senha',
  'account.forgot.lead':
    'Digite o endereço com que você se cadastrou e um código segue para lá.',
  'account.forgot.submit': 'Enviar código de redefinição',
  'account.reset.title': 'Escolha uma nova senha',
  'account.reset.sent':
    'Enviamos um código de seis dígitos para {email}. Digite-o aqui com sua nova senha.',
  'account.reset.submit': 'Definir nova senha',

  'account.macKeychainTitle': 'Permita o acesso às Chaves para entrar',
  'account.macKeychainHint':
    'O FluidEQ não conseguiu acessar as Chaves do Mac. Reinicie o FluidEQ para tentar novamente e escolha Permitir na solicitação do macOS. Seus dados salvos continuam criptografados.',
  'account.macKeychainRestart': 'Reiniciar FluidEQ',
  'account.macKeychainRestarting': 'Reiniciando o FluidEQ…',
  'account.macKeychainManual':
    'Encerre o FluidEQ completamente e abra-o novamente para tentar acessar as Chaves.',

  'account.unavailable': 'O login não está disponível neste sistema',
  'account.unavailableHint':
    'Não há um lugar seguro para armazenar uma sessão nesta máquina, por isso o FluidEQ não a armazena. Todo o resto funciona normalmente.',

  'account.error.network':
    'Não foi possível contatar o serviço de contas. Verifique sua conexão e tente de novo.',
  'account.error.rejected':
    'O serviço de contas recusou isso. Tente de novo daqui a um momento.',
  'account.error.expired': 'Essa sessão não é mais válida. Entre de novo.',
  'account.error.signedOutElsewhere':
    'Este computador saiu da conta porque ela entrou em outro. Uma conta fica conectada em até 5 computadores ao mesmo tempo: entre de novo para usá-la aqui, e o computador usado há mais tempo sai no lugar dele.',
  'account.error.malformed':
    'O serviço de contas enviou algo que o FluidEQ não conseguiu ler.',
  'account.error.wrongCredentials': 'Email ou senha errados.',
  'account.error.unconfirmed':
    'Essa conta ainda não foi confirmada. Digite o código do email para terminar.',
  'account.error.weakPassword':
    'Essa senha é fácil demais de adivinhar. Tente uma mais longa, e que você não tenha usado antes.',
  'account.error.badCode': 'Esse código está errado ou expirou. Peça um novo.',
  'account.error.rateLimited':
    'Muitas tentativas em pouco tempo. Espere um minuto e tente de novo.',
  'account.error.invalidEmail': 'Isso não parece um endereço de email.',
  'account.error.alreadyRegistered':
    'Já existe uma conta com esse endereço. Entre em vez disso.',

  'account.plus.eyebrow': 'FluidEQ',

  // Signing in with Google, in the browser (main/account/googleSignIn.ts).
  'account.google': 'Continuar com o Google',
  'account.google.waitingTitle': 'Conclua no seu navegador',
  'account.google.waitingBody':
    'O Google está aberto no seu navegador. O FluidEQ faz você entrar sozinho assim que você terminar lá.',
  'account.google.cancel': 'Cancelar',
  // The sign-in screens Ivan approved on 2026-11-13 (`AccountWelcome`).
  'account.welcome.createTitle.one': 'Sua cena grátis está esperando',
  'account.welcome.createTitle.few': 'Suas {count} cenas estão esperando',
  'account.welcome.createTitle.many': 'Suas {count} cenas estão esperando',
  'account.welcome.createTitle.other': 'Suas {count} cenas estão esperando',
  'account.welcome.createLine.one':
    'Uma conta grátis começa com {count} crédito. Ele vale uma cena para você guardar para sempre.',
  'account.welcome.createLine.few':
    'Uma conta grátis começa com {count} créditos. Cada um vale uma cena para você guardar para sempre.',
  'account.welcome.createLine.many':
    'Uma conta grátis começa com {count} créditos. Cada um vale uma cena para você guardar para sempre.',
  'account.welcome.createLine.other':
    'Uma conta grátis começa com {count} créditos. Cada um vale uma cena para você guardar para sempre.',
  'account.welcome.step.create': 'Crie sua conta',
  'account.welcome.step.confirm': 'Confirme seu email',
  'account.welcome.step.pick.one': 'Escolha sua cena',
  'account.welcome.step.pick.few': 'Escolha suas {count} cenas',
  'account.welcome.step.pick.many': 'Escolha suas {count} cenas',
  'account.welcome.step.pick.other': 'Escolha suas {count} cenas',
  'account.welcome.backTitle': 'Que bom ver você de novo',
  'account.welcome.backLine':
    'Suas cenas, seus créditos e seus projetos do Estúdio estão onde você deixou.',
  'account.welcome.back.scenes':
    'Suas cenas tocam em todo computador em que você entrar',
  'account.welcome.back.credits': 'Seus créditos, prontos para usar',
  'account.welcome.back.studio': 'Suas cenas do Estúdio e a galeria',
  'account.welcome.free':
    'O equalizador e o áudio do FluidEQ continuam grátis, com ou sem conta.',
  'account.google.note':
    'O mais rápido: um clique, nenhuma senha para lembrar.',
  'account.or.email': 'ou com seu email',
  'account.signUp.withEmail': 'Criar conta com email',
  'account.signIn.withEmail': 'Entrar com email',
  'account.signUp.terms':
    'Ao criar uma conta, você aceita os Termos e a Política de privacidade.',
  'account.code.step': 'Passo 2 de 3',
  'account.code.title': 'Veja seu email',
  'account.code.confirmEmail': 'Confirmar meu email',
  'account.error.googleUnfinished':
    'A entrada com o Google não foi concluída. Tente de novo ou use seu e-mail.',
  'account.google.doneTitle': 'Você entrou',
  'account.google.doneBody': 'Você pode fechar esta aba e voltar ao FluidEQ.',
  'account.google.doneInvite.one':
    'Contas novas começam com {count} crédito grátis para cenas no FluidEQ.',
  'account.google.doneInvite.few':
    'Contas novas começam com {count} créditos grátis para cenas no FluidEQ.',
  'account.google.doneInvite.many':
    'Contas novas começam com {count} créditos grátis para cenas no FluidEQ.',
  'account.google.doneInvite.other':
    'Contas novas começam com {count} créditos grátis para cenas no FluidEQ.',
  'account.google.failedTitle': 'A entrada não foi concluída',
  'account.google.failedBody':
    'Volte ao FluidEQ para tentar de novo ou entre com seu e-mail.',
} as const;

export default account;
