/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */
import type en from '../en/mac';

const mac: Record<keyof typeof en, string> = {
  'app.processes.cpuHelp.mac':
    'Parcela de todos os processadores do Mac nos últimos dois segundos.',
  'app.processes.gpuHelp.mac':
    'Parcela dos gráficos do Mac nos últimos dois segundos, como a coluna % GPU do Monitor de Atividade.',
  'app.processes.hint.mac':
    'O macOS dá a todos eles o nome do app, porque são o mesmo programa. Isto é o que cada um faz na realidade pelo FluidEQ.',
  'app.processes.ioHelp.mac':
    'O que cada processo lê do disco e grava nele por segundo, nos últimos dois segundos.',
  'app.processes.ioNote.mac':
    'E/S conta o que cada processo lê do disco e grava nele, como a aba Disco do Monitor de Atividade.',
  'app.processes.memoryHelp.mac':
    'O que cada processo ocupa sozinho na RAM, contando uma vez o que é compartilhado: a coluna Memória do Monitor de Atividade.',
  'app.processes.name.systemEngine.mac': 'Motor FluidEQ (o som do Mac)',
  'app.processes.totalWhat.mac':
    'Todas as linhas acima. Um programa que o FluidEQ só abre para você, como o seu navegador, não é o FluidEQ e não aparece.',
  'app.processes.what.devices.mac':
    'Iniciado pelo Chromium quando o app pergunta ao macOS quais dispositivos de áudio existem; o mesmo pedido também lista os de vídeo. Não abre nenhuma câmera nem grava nada.',
  'app.processes.what.engine.mac':
    'O motor próprio do FluidEQ. Decodifica o que você reproduz e aplica o equalizador pelo caminho. É um programa à parte, por isso o macOS o coloca separado dos outros.',
  'app.processes.what.meter.mac':
    'Mede os valores desta lista como o Monitor de Atividade, para que a soma confira. Só roda enquanto esta lista está aberta.',
  'app.processes.what.sharePlayback.mac':
    'Toca o som que outro FluidEQ compartilha com este Mac e inicia as capturas de áudio, para que o que este Mac envia nunca leve esse som de volta. Só roda enquanto um deles está em uso.',
  'app.processes.what.systemEngine.mac':
    'O equalizador, aplicado a tudo o que o seu Mac toca. É um programa do próprio FluidEQ, por isso a memória e a CPU entram no total.',
  'app.processes.what.volume.mac':
    'Acompanha o volume e o mudo do macOS para os controles de volume do FluidEQ, e muda o volume quando você move um deles. Só roda enquanto um deles está na tela.',
  'convolution.notice.fluid.mac':
    'O catálogo para download é fornecido pelo AutoEq. Cada download corresponde à taxa em que o macOS faz sua saída funcionar, e o Motor FluidEQ converte sozinho qualquer outra taxa.',
  'dsp.latency.hint.mac':
    'Atraso adicionado pelo processamento do motor. macOS, dispositivo e rede não estão incluídos.',
  'dsp.latency.note.mac':
    'Buffers informados pelo motor na taxa atual. macOS, dispositivo e rede não estão incluídos.',
  'dsp.normalizer.liveGuidance.mac':
    'O nivelamento ao vivo acompanha a música indicada pelo macOS. Um trecho forte reduz o ganho para o resto da música; a próxima mantém esse nível, a menos que seja muito mais suave. Músicas já ouvidas são niveladas desde o primeiro segundo. O ganho sobe no máximo 6 dB dentro da margem de pico; o alvo não é garantido. Desative e reative para analisar novamente. Não corrige distorção existente.',
  'dsp.surround.onHint.mac':
    'Passa o rack por todos os canais de uma saída 5.1 ou 7.1, conforme o macOS está definido, com uma única decisão de nível para todos.',
  'eq.smart.error.noAudioTrack.mac':
    'O macOS não forneceu um sinal de áudio do sistema.',
  'extraOutput.ambiguous.mac':
    'Duas saídas têm este mesmo nome, então o FluidEQ não consegue saber qual você quer. Renomeie uma na Configuração de Áudio e MIDI.',
  'extraOutput.unmatched.mac':
    'O macOS lista esta saída, mas o FluidEQ não consegue alcançá-la, então não dá para espelhar nela.',
  'features.presetFor.audio.mac':
    'Para ajustar o som de cada programa: EQ, DSP e Laboratório gamer',
  'gaming.addDialog.installed.mac': 'Encontrado neste Mac',
  'graph.sceneTint.appIconHint.mac':
    'O ícone do Dock nas cores da janela. Desligado, fica o ícone do FluidEQ.',
  'help.denoise.intro.mac':
    'A Redução de ruído diminui chiado, zumbido da rede elétrica e estalos. Com o Motor FluidEQ, ela funciona ao vivo em tudo o que o Mac toca; o limpador de voz neural e o piso de ruído analisado são para faixas da Biblioteca. Redução mais forte não é automaticamente melhor.',
  'help.dsp.intro.mac':
    'O rack DSP é uma cadeia de estágios de estúdio. Com o Motor FluidEQ, ele processa tudo o que o Mac toca; com o Equalizer APO, processa as faixas de áudio da Biblioteca. Ele fica desligado enquanto o FluidEQ está desligado.',
  'help.games.add.mac':
    'Adiciona um jogo da Steam, da Epic ou da sua pasta Aplicativos, ou qualquer programa aberto agora. O FluidEQ, o Finder, os apps do sistema e os próprios iniciadores ficam de fora.',
  'help.library.tip.mac':
    'Solte músicas na Biblioteca para tocá-las. A Biblioteca precisa dos arquivos onde os encontrou: reconecte a unidade ou adicione de novo uma pasta movida. Uma música cujo arquivo não abre é pulada, e a barra diz qual.',
  'help.player.output.mac':
    'Para onde o som vai: a saída pela qual o macOS toca.',
  'help.player.source.mac':
    'De onde vem a música: a Biblioteca, Mídia online, Karaokê, outro computador ou outro programa deste Mac. Clicar nele abre essa página no app completo.',
  'help.player.theme.mac':
    'O Brilho do próprio player, separado do app completo; a Transparência sobre uma cena, ou o Tom da janela sobre um estilo padrão; o Desfoque e a Luz do dia de uma cena; e Colorir o ícone, desligado no início, para o ícone do Dock nas cores da janela.',
  'help.player.tip.mac':
    'O volume do player é o do seu computador, o mesmo da barra de menus, então ele ajusta o nível de tudo o que o computador toca. Se o player acabar fora da tela, clique com o botão direito no ícone do FluidEQ na barra de menus e escolha Recuperar a janela. Enquanto o som de um jogo está ativo, o botão mostra só o nome do jogo para caber no player compacto.',
  'help.player.volume.mac':
    'O volume do seu computador, o mesmo do macOS: ele ajusta o nível de tudo o que o computador toca.',
  'help.profiles.onePlayer.mac':
    'Começar algo no FluidEQ pausa o que toca em outro lugar do Mac, e vice-versa.',
  'help.profiles.output.mac':
    'A saída pela qual você está ouvindo, com o perfil que ela toca e a bateria em fones Bluetooth. DESLIG. significa que seu EQ não chega a ela; ATIVO, que o macOS está tocando por ela.',
  'help.profiles.steps.mac':
    'Confira a saída no topo do cartão Saída antes de editar; fones Bluetooth mostram a bateria ao lado dela. Use Novo perfil para um som que quer manter; Atualizar salva as mudanças nesse perfil e Restaurar traz de volta os ajustes salvos dele.\nO som próprio de cada música agora está no EQ automático, na página EQ: uma música mantém o preset, o Tom e o EQ em todas as saídas, e a Biblioteca define um para um álbum.\nAbra Segunda saída, ative um dispositivo e ajuste o nível. Escolha o perfil dele logo abaixo, ou pressione Editar som para mudar o som dele na página EQ sem trocar a saída principal; Concluído ou Editar saída principal leva você de volta.\nCada segunda saída acompanha o ritmo sozinha e mostra o atraso em milissegundos; com Compartilhar áudio, o som de outro computador mostra o próprio atraso, rede incluída.\nO perfil de uma segunda saída é renomeado pelo lápis ao lado dele, onde é escolhido.',
  'help.queue.actions.mac':
    'Reproduzir, Aleatório, Adicionar à fila, Mostrar no Finder e o menu do álbum: Favoritos, playlists, Editar tags e mais.',
  'help.room.tip.mac':
    'Em um Mac, filmes e jogos só enviam os canais surround para uma saída configurada com esse número de alto-falantes: abra Configuração de Áudio e MIDI, escolha a saída e clique em Configurar Alto-falantes. Fones, AirPods e os alto-falantes do Mac são estéreo, que a Sala toca à sua frente ou espalha ao seu redor.',
  'help.share.mix.mac':
    'O volume deste Mac e um nível para cada computador que você ouve.',
  'help.share.steps.mac':
    'Em um computador, abra Compartilhar áudio, pressione Adicionar computador e depois Copiar código. Comece com volume baixo.\nNo outro computador, pressione Adicionar computador, cole o código em Código do outro computador e pressione Vincular. Os dois computadores tocam um ao outro na hora. Vincule mais computadores do mesmo jeito: cada um entra no grupo todo, e os que chegam por meio de outro aparecem com Receber desligado até você ligar.\nEm Todo o grupo, cada computador tem duas chaves, Receber e Enviar; Compartilhar desliga o som deste computador para todos. Sua mixagem ajusta o volume de Este Mac e um nível por computador.\nPausar, Retomar e Desvincular ficam no menu de cada computador. Um computador ausente continua na lista como Offline, e o grupo se reencontra sozinho depois de reiniciar, suspender, cair a rede ou trocar de motor.\nAtive Fluid ao lado de Compartilhar para música em conexão que trava. Ele acrescenta um pequeno buffer; desligue se o atraso menor for prioridade.\nSe um computador salvo continuar offline, abra ••• e escolha Reconectar. O código salvo é tentado novamente sem esquecer o vínculo; se o endereço mudou, cole o código atual.\nUma música tocada pelo Compartilhar áudio traz o som que o Auto EQ de lá toca para ela, o da música ou o do álbum. Aqui ele só toca onde você não tem um som seu para essa música ou o álbum; senão toca o seu, e o Auto EQ avisa. A linha de cada computador diz qual som saiu ou chegou.',
  'help.share.tip.mac':
    'Mantenha o código de conexão privado: ele autoriza o vínculo. Com o Motor FluidEQ, este computador mantém o DSP enquanto compartilha, e o computador que toca o som dele aplica o próprio. Tocar e enviar ao mesmo tempo exige Windows ou macOS nesse computador; em outros, um vínculo funciona em um sentido só.',
  'help.start.steps.mac':
    'Instale o FluidEQ e abra-o. Na primeira vez que ele chegar ao seu som, o macOS pergunta se o FluidEQ pode gravar o que o seu Mac reproduz: permita.\nEscolha seu dispositivo de escuta no cartão Saída do painel de som. Pressione o botão de ligar no alto do painel da esquerda e deixe Normalizar automaticamente ligado.\nToque uma música, abra EQ → Bandas, mova um pouco o deslizante de uma banda e compare com o botão de ligar desligado e ligado.',
  'help.start.tip.mac':
    'No Mac, o Motor FluidEQ vem com o app e funciona enquanto o FluidEQ está aberto: feche-o e o som vai direto para os alto-falantes. Ele precisa do macOS 14.4 ou posterior e do FluidEQ permitido em Privacidade e Segurança › Gravação de Tela e Áudio do Sistema.',
  'help.trouble.steps.mac':
    'Sem som: confirme que a reprodução está rodando, que a saída esperada está selecionada, que o volume está alto e que o dispositivo está conectado. Veja se Um reprodutor de cada vez pausou outra fonte.\nSem efeito do EQ: confirme que o botão de ligar no alto do painel da esquerda está ligado. Se um aviso disser que o FluidEQ não consegue ouvir o som do seu Mac, pressione Abrir Ajustes do Sistema e permita o FluidEQ em Gravação de Tela e Áudio do Sistema.\nAinda sem efeito: feche o FluidEQ e abra-o de novo. Enquanto ele está fechado, o som vai direto para os alto-falantes, e o motor recomeça com ele.\nDistorção ou graves demais: deixe Normalizar automaticamente ligado, reduza os reforços e desative as camadas uma por vez. Se continuar, use Relatar um problema e revise o relatório antes de enviar.',
  'help.tune.steps.mac':
    'Abra DSP e pressione Ajustar com IA no topo, ou, na Biblioteca, clique com o botão direito em uma música, um álbum ou várias músicas selecionadas, ou abra o menu ⋯ de uma pasta, uma playlist ou um gênero, e escolha Ajustar com IA: o chat abre ao lado da página, na Biblioteca à direita de A seguir, e começa sozinho com esse disco. O painel de som se recolhe enquanto ele está aberto. Arraste a borda para mudar a largura; o × fecha. Na Biblioteca, o botão ao lado de A seguir o abre de novo e mostra um anel girando enquanto o chat ou o Smart EQ trabalha.\nDiga uma referência: uma música da sua Biblioteca, um artista, um gênero, o que está tocando agora ou só palavras, como “metal, mas menos áspero”. Digite @ na caixa, ou clique em Fixar acima dela, para fixar na mensagem uma música da Biblioteca, o que está tocando, um preset, um gênero, um artista ou um som que você nomeia. Uma música fixada continua sendo a referência mesmo quando o player passa para a próxima, e “A saída, como soa agora” ajusta o que estiver tocando. Fixe um álbum e o FluidEQ mede todas as suas músicas, as vinte primeiras se tiver mais, para o assistente ajustar um só preset para o álbum inteiro. Pelas suas palavras ele sabe se deve criar um preset novo ou mudar o que está tocando. Antes da primeira mensagem o painel lista cada tipo de referência: pressione um para abrir a sua lista.\nO assistente mede as músicas que escolhe sem tocá-las, escuta alguns segundos do que está tocando quando precisa e lê as notas de gênero e os presets do FluidEQ. Os cartões dele mostram o que ele mediu, e cada rascunho diz em que se baseia: medido, ouvido, as notas do FluidEQ ou só conhecimento. Se a música parar, ou outra música começar, a escuta entra em pausa, pede que você a toque de novo e continua.\nUm rascunho muda a Curva e as etapas do rack, nunca o Normalizador, a Sala ou a Transição cruzada. Antes de entrar, ele pode ser testado numa das suas músicas, e é recusado se passaria de −1 dBTP de pico ou mudaria demais o volume. Se três seguidos são recusados, o assistente toca o que chegou mais perto e diz o que ele não cumpre.\nEnquanto um rascunho toca, Antes e Rascunho no cartão dele permitem comparar. Manter para esta música ou Manter para este álbum faz dele o som desse disco: toca sempre que ele tocar, depois o seu som volta, e um pequeno arquivo ao lado da música o leva para outro computador. Como preset o guarda entre os seus. Trazer de volta toca o seu som de antes do chat, e cada rascunho anterior mantém Tocar esta. Para uma pasta, uma playlist, um gênero ou várias músicas, Manter para estas músicas salva o rascunho como um preset seu e o dá a cada uma delas.\nCada disco que você ajusta tem a sua própria aba sob o cabeçalho do painel, e eles trabalham lado a lado; uma aba em repouso pode ser fechada, e a conversa dela fica em Conversas anteriores. Só um toca por vez na saída: um ajuste que precisa esperar diz quem está com ela e segue sozinho assim que ela fica livre, com Ir para esse ajuste, Descartar esse rascunho e Parar de esperar. Na Biblioteca, um álbum sendo ajustado leva uma marca na capa.\nUm rascunho que muda um preset toca como esse preset, com o nome “Disco (modificado)”, e continua quando a música seguinte pede o mesmo preset. Quando muda um dos seus, Atualizar, ao lado de Salvar, coloca o som no próprio preset; os presets do FluidEQ nunca são alterados.\nCada conversa segue o seu disco: ajuste de novo a mesma música ou álbum e ela volta. O menu ⋯ no topo tem o tamanho do texto, as suas contas do Claude e Use a sua própria IA, com que uma IA que você já usa ajusta o seu som com as mesmas ferramentas: o capítulo Use a sua própria IA explica.',
  'help.window.actions.mac':
    'Três colunas. Comandos e comportamento: o motor, a Tecla liga/desliga (um atalho que desliga e liga todo o processamento do FluidEQ enquanto outro app está na frente; nenhum no início, e um cartão sobre as outras janelas confirma cada troca), a importação de configurações de EQ ou de uma resposta ao impulso, Processos, Redefinir todas as configurações, as animações, Abrir ao iniciar sessão e o idioma. Aparência: cada parte que a janela veste, com a sua imagem, para escolher outra no Plus ou tirá-la; Brilho, Tom e a segunda cor dele, Colorir o ícone e Zoom. Recursos: as partes do FluidEQ que rodam.',
  'help.window.steps.mac':
    'Abra uma página pelo cabeçalho: Plus, Compartilhar áudio, Laboratório gamer, EQ, DSP, Biblioteca, Karaokê, Mídia online.\nPressione o botão de ligar no alto do painel da esquerda para ligar o FluidEQ, e deixe Normalizar automaticamente ligado, para que nenhum reforço sature.\nPressione o medidor de nível para passar ao próximo estilo; com ⌘ você volta ao anterior.\nNo menu ≡, leve o Brilho aonde quiser, do totalmente escuro ao totalmente branco, e dê ao Tom uma segunda cor para desenhar as bandas, o título e os controles acesos num degradê entre as duas.\nPara ligar ou desligar a partir de outro app, abra ≡ → Tecla liga/desliga e escolha uma combinação. Nenhuma vem atribuída; o aviso sobre as janelas confirma o estado do FluidEQ.\nClique com o botão direito em qualquer campo de texto para Recortar, Copiar, Colar e Selecionar tudo. A busca ignora maiúsculas, acentos, espaços e pontuação: kpop encontra K-pop.\nPressione o nome do preset sobre o sinal de áudio para escolher outro; Usados recentemente também mostra o som que uma música ou um álbum colocou.\nZoom, na coluna Aparência do menu ≡, deixa tudo em 75%, 100%, 125% ou 150%, e Ctrl com +, − ou 0 percorre esses mesmos quatro tamanhos. Em uma tela mais estreita que 2K o FluidEQ já desenha os controles menores, para caber o mesmo em 100%.\nNa coluna Recursos do menu ≡, desligue as partes do FluidEQ que você não usa: DSP, Laboratório gamer, Biblioteca, Karaokê, Mídia online ou Compartilhar áudio. Desligada, uma parte sai do cabeçalho e não roda mais, na hora e sem reiniciar, e as configurações dela esperam por você. Tudo, Som e player, Só processamento de áudio e Só EQ dos fones mudam várias de uma vez; o EQ, o motor de áudio e o Plus ficam sempre ligados.',
  'help.window.systemEq.mac':
    'O botão de ligar do FluidEQ: liga ou desliga o processamento para tudo o que o Mac toca. A linha embaixo dele dá o nome do motor; ela fica vermelha quando o motor não chega à saída que você está ouvindo, e então um toque pergunta sobre o motor.',
  'help.window.tip.mac':
    'O menu Ajuda abre este guia, Novidades e Relatar um problema. O menu ≡ ao lado dele tem três colunas. À esquerda: o cartão do motor, a Tecla liga/desliga, a importação de configurações de EQ ou de uma resposta ao impulso, Processos, que mostra o que cada parte do FluidEQ está usando, Redefinir todas as configurações, as animações, Abrir ao iniciar sessão (o FluidEQ então inicia na barra de menus e molda o seu som sem abrir nenhuma janela) e o idioma. Depois Aparência, o que a janela veste, cada parte com a sua imagem: o tema de janela com Brilho e Tom embaixo (as duas amostras do Tom são a cor da janela e uma segunda cor para um degradê), a skin do DSP, o estilo de gráfico, a onda do topo, o medidor, os deslizantes com o tamanho deles e os botões giratórios. Pressione uma parte para escolher outra no Plus, ou o × dela para tirá-la. Embaixo, Colorir o ícone (desligado no início; deixa o ícone do Dock nas cores da janela) e Zoom. O FluidEQ começa com Aço azulado, um tema que vem com ele: o × dele deixa a janela simples para sempre, e Redefinir todas as configurações o coloca de novo. Por último, Recursos, as partes do FluidEQ que rodam. Os avisos se empilham no canto inferior direito da janela. O botão depois dos menus transforma a janela no Player compacto. No maior zoom, as abas que não cabem mais vão para o topo do menu ≡, as menos usadas primeiro.',
  'karaoke.maker.transcriptionBody.mac':
    'O FluidEQ vai baixar o modelo {model} com licença MIT do Hugging Face e armazená-lo neste Mac — uma única vez, cerca de 570 MB com aceleração gráfica e cerca de 1,1 GB sem ela. Seu áudio nunca sai deste computador. A primeira execução leva alguns minutos e usa bastante memória.',
  'library.reveal.mac': 'Mostrar no Finder',
  'library.tags.problems.reveal.mac': 'Mostrar no Finder',
  'output.hint.mac':
    'As edições são salvas no perfil ativo e acompanham esta saída sempre que o macOS a seleciona.',
  'remoteAudio.group.mute.mac': 'Silenciar este Mac',
  'remoteAudio.group.thisPC.mac': 'Este Mac',
  'remoteAudio.group.unmute.mac': 'Ativar som deste Mac',
  'settingsReset.body.mac':
    'O gráfico e suas cenas, Cores da janela, o player, a Biblioteca, onde cada página ficou, Animações, Abrir ao iniciar sessão e a Iluminação dinâmica voltam a ser como em uma nova instalação do FluidEQ.',
  'startup.label.mac': 'Abrir ao iniciar sessão',
  'tour.film.games.add.mac':
    'Pressione Adicionar um jogo e escolha entre os jogos deste Mac.',
  'tour.level.point3.mac':
    'Normalizar automaticamente, no pré-amplificador do EQ, mantém o nível quando o macOS reabre uma saída, em vez de começar de novo.',
  'tour.tray.imageAlt.mac':
    'A barra de menus do Mac com o ícone do FluidEQ e, abaixo, um cartão dizendo que o FluidEQ está moldando o som.',
  'tour.tray.lead.mac':
    'Com “{startup}” ativado, o FluidEQ inicia na barra de menus quando você inicia a sessão no Mac e molda o seu som desde o primeiro segundo, sem nenhuma janela no caminho.',
  'tour.tray.point2.mac':
    'O ícone da barra de menus abre a janela, e o botão de fechar da janela a devolve à barra de menus.',
  'tour.tray.title.mac': 'O FluidEQ inicia na barra de menus',
  'tour.v27.also.tray.mac':
    'Clique no ícone do FluidEQ na barra de menus para um menu só dele, nas cores dele: ligar e desligar, Normalizar automaticamente, o que está tocando e o Plus.',
  'update.mandatory.failedInstall.mac':
    'A atualização foi baixada, mas o instalador não iniciou. O macOS pode tê-lo recusado, ou o arquivo baixado pode estar danificado.',
};

export default mac;
