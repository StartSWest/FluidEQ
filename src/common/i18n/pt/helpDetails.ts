/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/** Detailed guides for the current sound and playback tools. */
const helpDetails = {
  'help.dynamics.title': 'Dinâmica: trechos baixos e altos',
  'help.dynamics.intro':
    'Dinâmica é um compressor de três faixas: aumenta trechos baixos e segura os altos sem acrescentar atraso. Pode tratar música, filmes, fala ou o som de um jogo.',
  'help.dynamics.steps':
    'Abra DSP → Dinâmica, ative a etapa e escolha um preset. Os presets de jogos ficam no Gaming Lab.\nAs faixas cobrem graves abaixo de 150 Hz, médios de 150 Hz a 4 kHz e agudos acima de 4 kHz. Ajuste a faixa do som desejado.\nEm Subir, Abaixo de define quando elevar os sons baixos, Proporção a intensidade e Até o ganho máximo. A relação 1:1 não altera o sinal.\nEm Segurar, Acima de define quando reduzir sons altos e Proporção com que força. Baixar o limiar faz a redução agir mais vezes.\nAjuste Ataque e Liberação, Mistura para misturar o original e Compensação para o nível final. Compare em volumes parecidos.\nCada banda tem sua própria curva: o nível de entrada na horizontal e o de saída na vertical. Arraste um ponto vazado para definir onde uma subida ou uma contenção começa e um ponto cheio para definir a força, ou digite um valor exato na tabela abaixo. Enquanto o som toca, um ponto percorre cada curva e mostra o que a banda está fazendo agora. Um aviso de atualização do mecanismo pode se referir apenas ao gráfico ao vivo, mesmo com o áudio já sendo processado.',
  'help.dynamics.tip':
    'Uma elevação forte também destaca o ruído de fundo. Diminua a mistura para preservar mais do movimento original.',
  'help.dynamics.keywords':
    'dynamics, compressor, compression, upward compression, downward compression, lift, hold, attack, release, mix, makeup, quiet passages, loud passages',
  'help.deesser.title': 'De-esser: suavizar vozes estridentes',
  'help.deesser.intro':
    'Reduz S, T e SH agressivos quando aparecem. Quatro grupos definem o que ele escuta, o que reduz, a velocidade e onde atua no estéreo.',
  'help.deesser.steps':
    'Abra DSP → De-esser, ative a etapa e teste um preset com uma voz sibilante.\nEm Encontrar, coloque as frequências inferior e superior ao redor do som incômodo. Aumente Sensibilidade sem reagir a toda nota brilhante.\nEm Reduzir, Espectral segue apenas as frequências afetadas; Agudos reduz a faixa alta. Voz inteira reduz todo o som e é indicado para voz isolada. Ajuste a redução máxima e a largura disponível.\nEm Tempos, ajuste a captura do início e o retorno dos agudos. Em Onde, Centro foca a voz central e Poupar pratos preserva os ataques brilhantes.\nAtive Isolar para ouvir somente o que foi retirado e desative para avaliar a gravação completa. O gráfico acompanha o controle em ajuste.\nSalve a configuração na barra da etapa e também a cadeia inteira para preservar a combinação: outra cadeia pode substituir várias etapas.',
  'help.deesser.tip':
    'Se a voz ficar com som de língua presa ou a música perder o brilho natural, reduza sensibilidade ou redução máxima. É processamento da reprodução, não do microfone.',
  'help.deesser.keywords':
    'de-esser, deesser, de essing, sibilance, sharp voice, harsh voice, spectral, centre only, center only, cymbals, isolate',
  'help.knobeq.title': 'EQ de botões: molde o som de ouvido',
  'help.knobeq.intro':
    'O EQ de botões é um equalizador que se toca como uma mesa analógica: graves, médios e agudos em botões, nenhuma curva para olhar, e Textura para a cor de válvulas, fita ou transformadores. Ele toca logo depois do Equalizador no rack e não acrescenta atraso.',
  'help.knobeq.steps':
    'Abra DSP → EQ de botões e ligue-o. Comece por um preset como Vinil quente ou Ar aberto; as setas ao lado passam por eles.\nCada faixa tem três botões. Ganho a sobe ou desce até 12 dB. Freq. define onde ela age: de 30 a 300 Hz nos graves, de 200 Hz a 6 kHz nos médios, de 2 a 20 kHz nos agudos.\nFoco define a forma. Nos graves e agudos ele vai de um shelf, que move tudo além de Freq., a um sino em torno dela; nos médios, de um sino largo a um estreito. Seja qual for o Foco, em Freq. você ouve exatamente o Ganho.\nAumente Textura para acrescentar cor analógica e escolha o tipo dela nas lâmpadas ao lado: Válvula, Fita, Ferro, Transistor ou Seda. Aponte para um nome para ler o que ele faz; a lâmpada acesa brilha mais quanto mais alta estiver a Textura.\nOs dois ponteiros mostram o nível de saída, esquerda e direita, como você ouve.\nRedefinir deixa cada faixa plana e Textura em zero; Salvar guarda os botões como um preset seu. Ctrl+clique em um botão o devolve ao padrão.\nCom um FluidEQ Engine mais antigo, a página avisa que o EQ de botões precisa do mais recente e oferece a atualização quando ela estiver pronta; enquanto isso, o resto do rack continua tocando.',
  'help.knobeq.tip':
    'Compare em um volume parecido: um reforço muitas vezes soa melhor só porque está mais alto. Um pouco de Textura já faz muito; os presets usam entre 15 e 50 %.',
  'help.knobeq.keywords':
    'eq de botões, knob eq, botões, controles de tom, graves, médios, agudos, ganho, frequência, foco, shelf, sino, bell, q, analógico, mesa, console, vintage, quente, calor, textura, cor, saturação, harmônicos, válvula, fita, ferro, transformador, transistor, seda, ponteiros, vu, presets',
  'help.knobeq.presets':
    'Sete presets para começar, com os que você salvou primeiro. As setas passam por eles; gire qualquer botão e aparece Personalizado.',
  'help.knobeq.reset':
    'Redefinir deixa cada faixa plana e Textura em zero, sem mexer no interruptor. Salvar guarda os botões como um preset seu.',
  'help.knobeq.isolate':
    'Toca só o que o EQ de botões muda: o que um reforço e a Textura acrescentam e o que um corte tira. Um jeito de ouvir, nunca guardado em um preset.',
  'help.knobeq.needles':
    'O nível de saída, esquerda e direita, como você ouve. A luz atrás das escalas esquenta conforme a Textura sobe.',
  'help.knobeq.bass':
    'Ganho sobe ou desce os graves até 12 dB, Freq. define onde, de 30 a 300 Hz, e Foco vai de um shelf a um sino.',
  'help.knobeq.mid':
    'Os mesmos três botões para os médios, de 200 Hz a 6 kHz. Aqui Foco vai de um sino largo a um estreito.',
  'help.knobeq.treble':
    'Os agudos, de 2 a 20 kHz. Foco vai de um shelf, que move todos os agudos acima de Freq., a um sino.',
  'help.knobeq.texture':
    'Quanta cor analógica é acrescentada, de nada a 100 %. Em zero, o som passa intacto.',
  'help.knobeq.voices':
    'O tipo de cor: Válvula é quente e redonda, Fita suaviza os picos, Ferro dá peso aos graves, Transistor acrescenta mordida e Seda, ar. A lâmpada acesa é a que está tocando.',
  'help.tune.title': 'Ajustar com IA',
  'help.tune.intro':
    'Ajustar com IA cria um perfil de som a partir de uma referência que você diz, num chat ao lado da página DSP ou da Biblioteca. Funciona com o seu próprio plano pago do Claude, pelo Claude Code conectado neste computador, como o chat do Estúdio; o FluidEQ não cobra nada por isso. O assistente recebe o que você escreve e a imagem que você adicionar, nomes (músicas, artistas, álbuns, gêneros, playlists, pastas, presets, dispositivos), se uma música que não está na sua Biblioteca toca no Karaokê ou em outro programa, e números sobre a sua música e o seu som, nunca o áudio.',
  'help.tune.steps':
    'Abra DSP e pressione Ajustar com IA no topo, ou, na Biblioteca, clique com o botão direito em uma música, um álbum ou várias músicas selecionadas, ou abra o menu ⋯ de uma pasta, uma playlist ou um gênero, e escolha Ajustar com IA: o chat abre ao lado da página, na Biblioteca à direita de A seguir, e começa sozinho com esse disco. O painel de som se recolhe enquanto ele está aberto. Arraste a borda para mudar a largura; o × fecha. Na Biblioteca, o botão ao lado de A seguir o abre de novo e mostra um anel girando enquanto o chat ou o Smart EQ trabalha.\nDiga uma referência: uma música da sua Biblioteca, um artista, um gênero, o que está tocando agora ou só palavras, como “metal, mas menos áspero”. Digite @ na caixa, ou clique em Fixar acima dela, para fixar na mensagem uma música da Biblioteca, o que está tocando, um preset, um gênero, um artista ou um som que você nomeia. Uma música fixada continua sendo a referência mesmo quando o player passa para a próxima, e “A saída, como soa agora” ajusta o que estiver tocando. Fixe um álbum e o FluidEQ mede todas as suas músicas, as vinte primeiras se tiver mais, para o assistente ajustar um só preset para o álbum inteiro. Pelas suas palavras ele sabe se deve criar um preset novo ou mudar o que está tocando. Antes da primeira mensagem o painel lista cada tipo de referência: pressione um para abrir a sua lista.\nO assistente mede as músicas que escolhe sem tocá-las, escuta alguns segundos do que está tocando quando precisa e lê as notas de gênero e os presets do FluidEQ. Os cartões dele mostram o que ele mediu, e cada rascunho diz em que se baseia: medido, ouvido, as notas do FluidEQ ou só conhecimento. Se a música parar, ou outra música começar, a escuta entra em pausa, pede que você a toque de novo e continua.\nUm rascunho muda a Curva e as etapas do rack, nunca o Normalizador, a Sala ou a Transição cruzada. Antes de entrar, ele pode ser testado numa das suas músicas, e é recusado se passaria de −1 dBTP de pico ou mudaria demais o volume. Se três seguidos são recusados, o assistente toca o que chegou mais perto e diz o que ele não cumpre.\nEnquanto um rascunho toca, Antes e Rascunho no cartão dele permitem comparar. Manter para esta música ou Manter para este álbum faz dele o som desse disco: toca sempre que ele tocar, depois o seu som volta, e um pequeno arquivo ao lado da música o leva para outro computador. Como preset o guarda entre os seus. Trazer de volta toca o seu som de antes do chat, e cada rascunho anterior mantém Tocar esta. Para uma pasta, uma playlist, um gênero ou várias músicas, Manter para estas músicas salva o rascunho como um preset seu e o dá a cada uma delas.\nCada disco que você ajusta tem a sua própria aba sob o cabeçalho do painel, e eles trabalham lado a lado; uma aba em repouso pode ser fechada, e a conversa dela fica em Conversas anteriores. Só um toca por vez na saída: um ajuste que precisa esperar diz quem está com ela e segue sozinho assim que ela fica livre, com Ir para esse ajuste, Descartar esse rascunho e Parar de esperar. Na Biblioteca, um álbum sendo ajustado leva uma marca na capa.\nUm rascunho que muda um preset toca como esse preset, com o nome “Disco (modificado)”, e continua quando a música seguinte pede o mesmo preset. Quando muda um dos seus, Atualizar, ao lado de Salvar, coloca o som no próprio preset; os presets do FluidEQ nunca são alterados.\nCada conversa segue o seu disco: ajuste de novo a mesma música ou álbum e ela volta. O menu ⋯ no topo tem o tamanho do texto, as suas contas do Claude e Use a sua própria IA, com que uma IA que você já usa ajusta o seu som com as mesmas ferramentas: o capítulo Use a sua própria IA explica.\nCom o Equalizer APO só a Curva é ouvida em todo o sistema; o resto do rascunho toca no player da Biblioteca.',
  'help.tune.tip':
    'Depois de um rascunho, diga com as suas palavras o que mudar, “menos grave” ou “vozes mais brilhantes”, ou diga outra referência. Um rascunho que tocava quando o FluidEQ fechou continua tocando na próxima abertura.',
  'help.tune.keywords':
    'smart eq, ia, ai, assistente, chat, ajustar com ia, ajustar, perfil de som, soar como uma música, referência, artista, gênero, medir, analisar, rascunho, comparar, claude, claude code, @, fixar, novo preset, álbum, tocar esta, atualizar, pasta, playlist, estas músicas, várias músicas, abas, esperando a saída',
  'help.ownai.title': 'Use a sua própria IA',
  'help.ownai.intro':
    'Deixe uma IA que você já usa – Codex, Claude Code, o Copilot do VS Code e outras – ajustar o seu som com as mesmas ferramentas de Ajustar com IA. Funciona só neste computador, com a sua chave, e a IA recebe nomes (músicas, artistas, álbuns, gêneros, playlists, pastas, presets, dispositivos), se uma música que não está na sua Biblioteca toca no Karaokê ou em outro programa, e números sobre a sua música e o seu som, nunca o áudio.',
  'help.ownai.steps':
    'Em Ajustar com IA, abra o menu ⋯, escolha Use a sua própria IA e ligue o interruptor. O FluidEQ se adiciona sozinho a cada IA deste computador e mostra como está em cada uma.\nToque em Abrir ao lado de uma IA para abri-la em uma conversa nova: o app do Codex, o Claude Code em um terminal, o chat do VS Code. Uma conversa que já estava aberta não vê o FluidEQ.\nEm Como usar, o pedido é escrito para o que você está ajustando: toque em Ajustar com IA em uma música ou um álbum, ou na barra do DSP, e ele cita esse disco. Toque nele para copiá-lo, ou peça com as suas palavras. Com música tocando, basta “ajuste o álbum atual”: a IA sabe o que está tocando.\nVeja-a trabalhar no painel: tudo o que ela lê, mede e testa, enquanto faz, mas nunca o chat dela. O título diz quantas IAs estão conectadas e só nomeia uma enquanto ela trabalha. Manter ou Trazer de volta acima do painel, como em Ajustar com IA.\nO FluidEQ mantém cada conexão em dia sozinho. Uma antiga é reescrita, com uma cópia do arquivo de configuração ao lado, e a linha dela diz Atualizado; uma que você alterou à mão fica como está, com Atualizar. Ferramentas e instruções novas chegam à sua IA na próxima conversa nova.\nDesligado, o FluidEQ se retira de cada IA.',
  'help.ownai.tip':
    'Abra uma conversa nova na sua IA depois de ligar: uma que já estava aberta não tem as ferramentas do FluidEQ.',
  'help.ownai.keywords':
    'própria ia, sua ia, codex, claude code, copilot, vs code, cursor, antigravity, agy, windsurf, mcp, assistente, agente, abrir, copiar para a sua ia, prompt, conectado, atualizar, chave, álbum atual',
  'help.ownai.switch':
    'Adiciona o FluidEQ a cada IA deste computador; desligado, retira de novo.',
  'help.ownai.list':
    'Como o FluidEQ está em cada IA: Conectado, Atualizado, Não instalado ou o que deu errado, com Tentar de novo ou Atualizar.',
  'help.ownai.open': 'Abre essa IA em uma conversa nova.',
  'help.ownai.other':
    'O endereço e a chave, para uma IA que o FluidEQ não conhece.',
  'help.ownai.examplesName': 'Seu pedido',
  'help.ownai.examples':
    'Escrito para a música ou o álbum em que você tocou em Ajustar com IA. Toque nele para copiá-lo e cole na sua IA.',
  'help.ownai.key': 'Uma chave nova anula na hora cada cópia da antiga.',
  'help.normalizer.title': 'Normalizador e controle de nível ao vivo',
  'help.normalizer.intro':
    'O Normalizer muda o nível da fonte antes das etapas criativas. Arquivos da Biblioteca podem ser medidos por inteiro; o restante do áudio do sistema é aprendido enquanto toca. Ele fica à parte das cadeias: escolher uma nunca o muda.',
  'help.normalizer.steps':
    'Abra DSP → Normalizador e escolha Desativado, True Peak ou Loudness. Para áudio externo, o mesmo cartão aparece como Controle de nível ao vivo, com Proteção de picos e Nivelamento ao vivo.\nEm True Peak, ajuste o teto de picos. Esse modo reduz o nível se os picos da fonte ultrapassarem o limite; não amplifica fontes mais baixas.\nEm Loudness, ajuste o alvo e o teto de picos. O alvo se aplica aos trechos de três segundos mais fortes; clipes mais curtos usam loudness integrado.\nNa Biblioteca, aguarde o fim da análise da fonte. Consulte o loudness dos trechos fortes, o loudness integrado e o ganho aplicado. O integrado mede a faixa inteira.\nAo vivo, deixe a fonte tocar durante o aprendizado e observe quando o ganho é mantido. Um trecho mais forte pode reduzir o ganho; os trechos suaves mantêm seu nível relativo.\nAntes de aumentar o alvo, confira o ganho aplicado e qualquer motivo de limitação. A margem de picos e o limite de amplificação podem impedir que ele seja atingido. Compare em volume de escuta semelhante; o mesmo alvo para trechos fortes não torna idêntico o loudness total de todas as músicas.',
  'help.normalizer.tip':
    'É diferente da normalização automática à esquerda, que reserva margem para o EQ, e do Master, que ajusta a saída pronta. Nenhum repara distorção já gravada.',
  'help.normalizer.keywords':
    'normalizer, normalisation, normalization, lufs, loudness target, true peak, peak ceiling, applied gain, leveling, live level control, learning source, holding gain',
  'help.crossfade.title': 'Transição cruzada e curvas de transição próprias',
  'help.crossfade.intro':
    'Sobrepõe músicas consecutivas da Biblioteca. É uma opção de reprodução separada dos filtros e não faz transições entre outros apps nem no Karaoke.',
  'help.crossfade.steps':
    'Coloque pelo menos duas músicas na fila da Biblioteca. No DSP, escolha Transição cruzada nas opções de reprodução e ative.\nAjuste a duração e escolha potência constante, suave ou linear. Deixe a primeira música chegar ao fim para ouvir a sobreposição.\nEscolha Personalizada e arraste os pontos das curvas de saída e entrada. Você também pode focar um ponto e usar as setas do teclado.\nObserve as duas curvas e a soma: manter ambas altas pode aumentar o volume da transição.\nSalvar curva guarda a forma com um nome na lista. Redefinir forma retorna a forma editável ao início.',
  'help.crossfade.tip':
    'Se os controles estiverem indisponíveis, inicie uma faixa de áudio da Biblioteca. A curva muda a transição, não o EQ das músicas.',
  'help.crossfade.keywords':
    'crossfade, fade, transition, overlap, dj, equal power, custom curve, save curve, outgoing, incoming',
  'help.gamefilter.title': 'Filtro Jogo: passos, ambiente e vozes',
  'help.gamefilter.intro':
    'Cada jogo tem controles próprios para pistas baixas, ambiente e diálogo. Comece pelo perfil dele e ajuste sua cópia enquanto escuta.',
  'help.gamefilter.steps':
    'Abra Gaming Lab, escolha um jogo e experimente seu som se ainda não estiver carregado. Escolha Jogo entre as partes dele.\nEleve passos, recargas e portas discretos. Calm segura eventos altos que distraem; compare antes de exagerar nos dois controles.\nA opção de cascos e passos pesados aumenta o peso grave de botas, cavalos e veículos. Desligue se deixar as pistas pesadas demais.\nAmbiente abaixa ou aumenta o fundo. Quando um passo ou som distinto se destaca, ele solta a redução para não abaixar a pista junto.\nDiálogo aproxima a voz central. Abrir espaço abaixa um pouco o restante enquanto alguém fala.\nUse o isolamento para ouvir as mudanças e depois volte ao jogo completo. Salvar como perfil conserva a regulagem para outros jogos; redefinir recupera o perfil inicial.',
  'help.gamefilter.tip':
    'Um jogo com áudio 3D próprio pode usar um perfil que mantenha Room desligado para evitar posicionamento duplo. Room é para fones. Ao descarregar o som do jogo, o som da música volta.',
  'help.gamefilter.keywords':
    'game filter, footsteps, lift, calm, environment, ambience, dialogue, voices, make room, hooves, heavy steps, isolate, hrtf, spatial audio',
  'help.songs.title': 'EQ automático: o som de cada música',
  'help.songs.intro':
    'O EQ automático, na página EQ, decide o som de cada música: o som salvo para a música, o som do álbum dela vindo da Biblioteca ou o seu. A Correção inteligente adiciona por cima uma correção medida. O som de uma música a acompanha em todas as saídas; a correção de fones continua sendo da saída.',
  'help.songs.steps':
    'Abra o EQ automático no fim das ferramentas de Seu EQ (o botão fica preenchido enquanto alguma das partes dele está ligada) e ative Sons das músicas, Sons dos álbuns e Correção inteligente como preferir; cada um desliga separadamente.\nEnquanto uma música toca, pressione Salvar para esta música para guardar o som que você está ouvindo. Quando ela tocar de novo, o som volta; e quando vier uma música sem nada salvo, o seu próprio som volta.\nMude a predefinição, o tom ou uma banda enquanto toca uma música salva e você ouve na hora. Salvar alterações guarda para a música, assim como o botão Salvar ao lado do EQ automático, sem abri-lo; Restaurar, seguido do nome do som salvo, coloca o som salvo de novo. Uma alteração que você não salva não fica: na próxima vez a música toca com o som salvo. Uma alteração numa música sem nada salvo vira o seu som.\nNa Biblioteca, clique com o botão direito numa música, numa seleção ou num álbum, ou use o Som do álbum de um álbum, para escolher um preset ou manter o que está tocando agora. O som próprio de uma música vale mais que o do álbum; os álbuns só mudam na Biblioteca.\nUm preset que você edita enquanto o som de uma música ou de um álbum o toca, de modo que aparece “Disco (modificado)”, continua tocando editado quando a próxima música pede o mesmo preset, desse álbum ou de qualquer outro. Outro preset, ou Nenhum, ainda troca; quando o empréstimo termina, o seu próprio som volta como estava, e nada é salvo sozinho.\nGerenciar lista todas as músicas e álbuns salvos, com Esquecer. Redefinir todas as configurações desliga o EQ automático e os mantém.\nSeus EQs salvos ficam no menu Salvar EQ, nas ferramentas de Seu EQ: guarde o que está tocando como um EQ com nome, atualize o que está ativo, coloque outro ou abra o gerenciamento dos EQs salvos. Uma música salva enquanto um EQ salvo está ativo o segue: atualize esse EQ e a música toca a nova versão.\nUma música que chega pelo Compartilhar áudio pode trazer o som dela: o Auto EQ o toca como Compartilhado, com o nome daquele computador, só onde você não tem um seu, e Salvar para esta música o guarda.\nUma música ou um álbum pode ter um preset próprio, feito com Smart EQ ou Ajustar com IA e guardado em um pequeno arquivo ao lado da música. Ele vem primeiro em Escolher um som desse disco e não está em nenhuma outra lista. Toca enquanto Sons das músicas ou Sons dos álbuns estiver ligado.',
  'help.songs.tip':
    'Músicas do Spotify, do YouTube ou do navegador são reconhecidas pelo título e pelo artista que o player informa, e guardam os sons separados dos da Biblioteca. Filmes e vídeos nunca recebem o som de uma música. O EQ automático fica de lado enquanto o DSP está desligado, uma cadeia de Jogos está ativa ou um jogo toca o próprio som.',
  'help.songs.keywords':
    'auto eq, eq automático, por música, som da música, som do álbum, lembrar música, salvar para esta música, correção inteligente, smart correction, smart eq, preset por música, preset por álbum, esquecer, gerenciar, eq salvo, salvar eq',
  'help.mycurves.title': 'Minhas curvas: importar, editar e compartilhar',
  'help.mycurves.intro':
    'Sua coleção de curvas fica ao lado da biblioteca de medições. Confira a resposta e escolha entre camada de correção e bandas de EQ editáveis.',
  'help.mycurves.steps':
    'Abra a página Correções de fones; ela abre em Minhas curvas. Busque ou ordene a lista para encontrar uma curva salva.\nUse Adicionar curva para o seu EQ atual, um arquivo de texto, uma escolha da biblioteca de medições ou dados colados, e diga para quais ouvidos ela é. Importar do Squiglink aceita o texto de EQ exportado dele. Confira a prévia antes de salvar.\nAplicar como curva acrescenta uma camada de correção e deixa suas bandas editáveis no lugar. Aplicar como EQ substitui, depois de confirmar, as bandas dos ouvidos para os quais a curva foi salva.\nO menu de uma curva pode renomeá-la, editar as bandas dela, duplicá-la, copiá-la como texto ou excluí-la. Editar uma curva salva não exige refazer a importação.\nExportar lista e Importar lista levam a coleção inteira entre computadores. Deixe claros o autor da medição e o modelo quando compartilhar uma correção.',
  'help.mycurves.tip':
    'Uma curva descreve uma resposta de frequência; um perfil de saída também guarda o restante do som desse dispositivo. Confira o modelo e a fonte antes de corrigir.',
  'help.mycurves.keywords':
    'my curves, custom curve, squiglink, import list, export list, apply as curve, apply as eq, left ear, right ear, curve editor, measurements',
  'help.smarteq.title': 'Smart EQ: um preset sem IA',
  'help.smarteq.intro':
    'O Smart EQ mede uma música ou um álbum seu e cria um preset inteiro para ele, a Curva e os filtros, pelas regras do próprio FluidEQ. Sem IA, sem conta e sem digitar nada.',
  'help.smarteq.steps':
    'Clique com o botão direito em uma música ou um álbum da Biblioteca e escolha Smart EQ, ou pressione Ajustar com Smart EQ no EQ automático para a música que toca; O álbum dela, ao lado, ajusta o disco inteiro. O painel abre ao lado da Biblioteca ou da página DSP. Com o gráfico à vista, pontos se juntam sobre ele enquanto a música é medida e se fecham na curva do preset.\nEle parte do estilo escrito nas tags. Escolha outro em Estilo, ou Sem estilo para seguir só a medição.\nLeia o cartão do rascunho: cada mudança diz por quê. Antes e Rascunho alternam entre o som que você tinha e o novo.\nRetoque com um toque: Mais quente ou Mais brilhante, Menos ou Mais graves, Mais suave ou Mais forte. Cada um refaz o preset e o verifica; pressione de novo para tirar.\nMantenha-o para esta música ou este álbum e ele toca sempre que ela tocar; depois o seu som volta. O botão pequeno ao lado o guarda como um preset seu.',
  'help.smarteq.tip':
    'O preset de um álbum vem de todas as músicas dele, as vinte primeiras se houver mais; se forem muito diferentes, o painel avisa que é um meio-termo. Para palavras como “menos áspero”, use Ajustar com IA, o outro lado do mesmo painel.',
  'help.smarteq.keywords':
    'smart eq, sem ia, preset automático, criar preset, medir, preset de álbum, preset de música, gênero, estilo, mais quente, mais brilhante, mais graves, menos graves, suave, forte',
  'help.smarteq.recordName': 'O disco',
  'help.smarteq.record':
    'A música ou o álbum a ajustar. A medição é silenciosa e a sua música continua.',
  'help.smarteq.style':
    'O preset de gênero de onde parte, lido das tags. Escolha outro, ou nenhum.',
  'help.smarteq.retouchName': 'Retoques',
  'help.smarteq.retouch':
    'Mais quente ou mais brilhante, menos ou mais graves, mais suave ou mais forte. Pressione de novo para tirar.',
  'help.smarteq.draft': 'O que o preset muda, e por quê.',
  'help.smarteq.keep':
    'Compare com o seu som de antes e guarde-o para o disco ou como um preset seu.',
  'help.tune.sides':
    'Os dois lados do painel: o Smart EQ ajusta pelas regras do FluidEQ, sem IA; Ajustar com IA é o chat.',
  'help.tune.menu':
    'O tamanho do texto, as suas contas do Claude e Use a sua própria IA.',
  'help.tune.draft':
    'Mantenha para a música ou o álbum, ou como preset. Trazer de volta toca o seu som de antes do chat.',
  'help.tune.card':
    'O que mudou e por quê, com Antes e Rascunho para comparar. Um rascunho anterior tem Tocar esta.',
  'help.tune.pin':
    'Sobre o que é a mensagem: uma música, um álbum, um artista, um gênero, um preset ou o que toca.',
  'help.tune.box':
    'Diga o que quer com as suas palavras, ou digite @ para fixar uma referência. O anel ao lado de Enviar diz quanto do contexto do Claude está cheio; pressione-o para ver o que o preenche.',
  'help.normalizer.mode':
    'Desligado, Pico real, que só abaixa, ou Sonoridade, que abaixa ou aumenta.',
  'help.normalizer.ceiling': 'O pico mais alto que ele deixa passar.',
  'help.normalizer.target': 'Quão altos ficam os trechos mais fortes.',
  'help.normalizer.analysis': 'O que ele mediu na música e o ganho que aplica.',
  'help.normalizer.meter': 'O nível antes e depois, esquerda e direita.',
  'help.crossfade.picture':
    'A música que termina e a que começa, ao se cruzarem.',
  'help.crossfade.duration': 'Por quanto tempo as duas se sobrepõem.',
  'help.crossfade.curve':
    'Potência igual, Suave ou Linear, ou Personalizada para desenhar a sua.',
  'help.gamefilter.isolate': 'Toca só o que o filtro muda.',
  'help.gamefilter.graphName': 'O que ele fez',
  'help.gamefilter.graph':
    'Os últimos oito segundos: os sons baixos que realçou e as explosões que conteve.',
  'help.gamefilter.footsteps':
    'Realçar destaca passos, recargas e portas; Acalmar contém as explosões.',
  'help.gamefilter.dialogue':
    'Traz uma voz central para a frente e abaixa um pouco o resto enquanto ela fala.',
  'help.gamefilter.environment': 'Abaixa ou aumenta o fundo do jogo.',
  'help.songs.nowName': 'A música que toca',
  'help.songs.now':
    'A música e o que decide o som dela. Pressione o nome do preset para vê-lo.',
  'help.songs.songs':
    'Salvar para esta música guarda o som que você ouve; ele volta quando ela tocar de novo.',
  'help.songs.albums':
    'O som que a Biblioteca guarda para o álbum. O da própria música vem primeiro.',
  'help.songs.smart':
    'Uma correção medida, por cima do som que estiver tocando.',
  'help.songs.make':
    'Cria um preset inteiro para a música ou o álbum dela, sem IA. Ajustar com IA abre o chat.',
  'help.songs.manage':
    'Todas as músicas e álbuns com som salvo, cada um com Esquecer.',
} as const;

export default helpDetails;
