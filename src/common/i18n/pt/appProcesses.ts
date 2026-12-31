/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */
import type en from '../en/appProcesses';

const appProcesses: Record<keyof typeof en, string> = {
  'app.processes.menu': 'Processos…',
  'app.processes.eyebrow': 'Processos',
  'app.processes.hint':
    'O Windows dá a todos eles o nome do app, porque são o mesmo programa. Isto é o que cada um faz na realidade pelo FluidEQ.',
  'app.processes.hintSplit':
    'A divisão é proposital: a interface, o desenho e o som funcionam cada um por si, para que uma janela ocupada não atrase a música e uma falha em uma parte não leve as outras junto.',
  'app.processes.process': 'Processo',
  'app.processes.pid': 'PID',
  'app.processes.memory': 'Memória',
  'app.processes.cpu': 'CPU',
  'app.processes.thisWindow': 'esta janela',
  'app.processes.unmeasured': 'Um traço é um valor que ainda ninguém mediu.',
  'app.processes.scene':
    '{place}: {name}, {ms} ms por quadro a {fps} fps, desenhado em {drawn} para {shown}',
  'app.processes.sceneRate':
    '{place}: {name} a {fps} fps, desenhado em {drawn} para {shown}',
  'app.processes.place.graph': 'Cena do gráfico',
  'app.processes.place.studio': 'Palco do Estúdio',
  'app.processes.name.window': 'Interface',
  'app.processes.what.window':
    'A janela que você está vendo: a curva, a biblioteca, o player, todos os controles. Um processo por janela, para que um redesenho pesado não atrase o som. As cenas rodam aqui dentro em uma linha de execução própria, para que uma cena pesada não trave os controles.',
  'app.processes.name.core': 'Núcleo do app',
  'app.processes.what.core':
    'A parte sem janela. Armazena suas configurações, fala com os dispositivos de áudio e com o equalizador do sistema, procura atualizações e inicia todo o resto desta lista.',
  'app.processes.name.engine': 'Motor de áudio (C++)',
  'app.processes.what.engine':
    'O motor próprio do FluidEQ. Decodifica o que você reproduz e aplica o equalizador pelo caminho. É um programa à parte, por isso o Windows o coloca separado dos outros.',
  'app.processes.name.graphics': 'Gráficos',
  'app.processes.what.graphics':
    'Desenha tudo o que está na tela na placa de vídeo: o espectro, a curva, cada animação e as cenas. Trabalha sempre que algo se move; nenhum modelo roda aqui.',
  'app.processes.name.shareCapture': 'Captura de áudio',
  'app.processes.what.shareCapture':
    'Captura o que este PC toca, antes do equalizador, para a aba Compartilhar áudio, uma segunda saída e a Correção inteligente. Só roda enquanto um deles está em uso.',
  'app.processes.name.sharePlayback': 'Reprodução do áudio compartilhado',
  'app.processes.what.sharePlayback':
    'Toca o som que outro FluidEQ compartilha com este PC e inicia as capturas de áudio, para que o que este PC envia nunca leve esse som de volta. Só roda enquanto um deles está em uso.',
  'app.processes.name.volume': 'Volume do sistema',
  'app.processes.what.volume':
    'Acompanha o volume e o mudo do Windows para os controles de volume do FluidEQ, e muda o volume quando você move um deles. Só roda enquanto um deles está na tela.',
  'app.processes.name.games': 'Detecção de jogos',
  'app.processes.what.games':
    'Diz ao FluidEQ qual programa está em primeiro plano, para que um jogo tenha seu próprio som assim que você muda para ele. Só roda enquanto um jogo tem som próprio ou a página Presets de jogo está aberta.',
  'app.processes.name.gameCard': 'Notificação de jogo',
  'app.processes.what.gameCard':
    'A notificação na área de trabalho que diz que o som de um jogo está ativo quando ele começa e que o seu som de música voltou quando você o fecha. Aparece por alguns segundos e se fecha sozinha.',
  'app.processes.name.awayCard': 'Pergunta de fora de vista',
  'app.processes.what.awayCard':
    'A notificação na área de trabalho que pergunta, quando um vídeo ou uma música de karaokê está tocando e o FluidEQ está fora de vista, se continua tocando ou para e libera a memória. Fica ali até você responder ou trazer a janela de volta.',
  'app.processes.name.ornaments': 'Enfeites da janela',
  'app.processes.what.ornaments':
    'As luzes e imagens que o tema pendura do lado de fora da janela.',
  'app.processes.name.trayMenu': 'Menu da bandeja',
  'app.processes.what.trayMenu':
    'O menu do ícone do FluidEQ na bandeja da barra de tarefas. Fica enquanto o ponteiro está sobre o ícone ou o menu está aberto, e some depois.',
  'app.processes.name.outputs': 'Vigia das saídas',
  'app.processes.what.outputs':
    'Ouve o Windows avisar que uma saída foi conectada, desconectada ou alterada, para que o FluidEQ passe ao perfil dessa saída mesmo com a janela escondida. Roda enquanto o FluidEQ estiver aberto.',
  'app.processes.name.soundCore': 'Núcleo de som',
  'app.processes.what.soundCore':
    'Mantém o motor de áudio aplicando o seu som enquanto o FluidEQ estiver aberto, não importa o que a janela esteja fazendo, e tira o som de todas as saídas se o FluidEQ terminar sem fazer isso. Roda enquanto o FluidEQ estiver aberto.',
  'app.processes.name.mediaWatch': 'Mídia de outros apps',
  'app.processes.what.mediaWatch':
    'Lê o que o Spotify, um navegador ou outro player está reproduzindo, para que a barra do player possa mostrá-lo e controlá-lo. Fecha quando o FluidEQ não precisa mais dele.',
  'app.processes.name.models': 'Modelos de karaokê',
  'app.processes.what.models':
    'Separa a voz da música e segue a afinação de quem canta quando uma música é preparada para karaokê. Inicia na primeira vez que é preciso e roda à parte, para que um modelo que falhe não derrube o app junto.',
  'app.processes.name.libraryScan': 'Análise da biblioteca',
  'app.processes.what.libraryScan':
    'Lê suas pastas de música enquanto a biblioteca as analisa: tags, durações e capas. Inicia para uma análise e fecha quando termina.',
  'app.processes.name.sound': 'Som do navegador',
  'app.processes.what.sound':
    'O áudio próprio do Chromium, para a aba Mídia online e para os sons de uma página. Sua música não passa por aqui.',
  'app.processes.name.network': 'Rede',
  'app.processes.what.network':
    'Verificação de atualizações, capas e tudo o que a aba Mídia online carrega. Nada mais nesta lista acessa a rede.',
  'app.processes.name.devices': 'Lista de dispositivos',
  'app.processes.what.devices':
    'Iniciado pelo Chromium quando o app pergunta ao Windows quais dispositivos de áudio existem; o mesmo pedido também lista os de vídeo. Não abre nenhuma câmera nem grava nada.',
  'app.processes.name.page': 'Página web',
  'app.processes.what.page':
    'Uma página aberta na aba Mídia online. Roda no seu próprio processo, à parte da interface.',
  'app.processes.name.systemEngine': 'Motor FluidEQ (áudio do Windows)',
  'app.processes.what.systemEngine':
    'O equalizador rodando dentro do próprio serviço de áudio do Windows, que o aplica a tudo o que você ouve. O Windows compartilha esse serviço com os efeitos da sua placa de som, por isso a memória e a CPU são mostradas mas não somadas ao total.',
  'app.processes.name.meter': 'Medidor de processos',
  'app.processes.what.meter':
    'Mede os valores desta lista como o Gerenciador de Tarefas, para que a soma confira. Só roda enquanto esta lista está aberta.',
  'app.processes.name.lighting': 'Iluminação dinâmica',
  'app.processes.what.lighting':
    'Passa as cores da cena para os dispositivos compatíveis com o Windows Dynamic Lighting. Só roda enquanto a iluminação está ligada ou a página dela está aberta.',
  'app.processes.name.helper': 'Serviço auxiliar',
  'app.processes.what.helper':
    'Um serviço do Chromium iniciado a pedido. O FluidEQ nunca o pede pelo nome.',
  'app.processes.gpu': 'GPU',
  'app.processes.gpuMemory': 'Memória da GPU',
  'app.processes.io': 'E/S',
  'app.processes.memoryHelp':
    'O que cada processo ocupa sozinho na RAM, como na coluna Memória do Gerenciador de Tarefas. A memória que vários processos compartilham não está em nenhum dos números, nem lá nem aqui.',
  'app.processes.cpuHelp':
    'Parcela de todos os processadores do PC nos últimos dois segundos, contada como na guia Detalhes do Gerenciador de Tarefas.',
  'app.processes.gpuHelp':
    'Parcela do motor gráfico mais ocupado nos últimos dois segundos, como a coluna GPU do Gerenciador de Tarefas. Abaixo, qual motor. O FluidEQ não desenha nada enquanto está coberto ou minimizado, então com o Gerenciador de Tarefas por cima essa coluna cai para 0%.',
  'app.processes.gpuMemoryHelp':
    'Memória da própria placa de vídeo. Abaixo, o que a placa usa da RAM do PC.',
  'app.processes.ioHelp':
    'Tudo o que é lido e gravado a cada segundo: arquivos, e também os processos do FluidEQ passando trabalho entre si, como a interface entregando seu desenho aos Gráficos, que conta uma vez em cada um. O número só do disco, o da coluna Disco do Gerenciador de Tarefas, o Windows só dá a programas executados como administrador.',
  'app.processes.megabytes': '{value} MB',
  'app.processes.megabytesPerSecond': '{value} MB/s',
  'app.processes.gpuShared': '+{value} MB compartilhada',
  'app.processes.started':
    'Também contado aqui, iniciado por este processo: {names}',
  'app.processes.totalLabel': 'FluidEQ no total',
  'app.processes.totalWhat':
    'Todas as linhas acima, exceto o serviço de áudio do Windows, que outros programas compartilham. Um programa que o FluidEQ só abre para você, como o seu navegador, não é o FluidEQ e não aparece.',
  'app.processes.resize':
    'Arraste para redimensionar {column}. Clique duas vezes para voltar à largura original.',
  'app.processes.counted': 'O que cada número conta',
  'app.processes.ended': 'encerrado',
  'app.processes.noScene': 'Nenhuma cena em execução.',
  'app.processes.sharedTag': 'fora do total',
  'app.processes.name.crashReporter': 'Relatório de falhas',
  'app.processes.what.crashReporter':
    'O relator de falhas do Chromium. Espera gastando quase nada e só grava um relatório se um destes processos falhar.',
  'app.processes.name.chatRelay':
    'Retransmissor do chat do Studio (desenvolvimento)',
  'app.processes.what.chatRelay':
    'Mantém os chats do Studio rodando enquanto uma versão de desenvolvimento reinicia. Cópias instaladas do FluidEQ não o têm.',
  'app.processes.name.studioChat': 'Chat do Studio',
  'app.processes.what.studioChat':
    'Seu próprio Claude Code trabalhando para um chat do Studio, com cada programa que ele executa para esse chat contado nesta linha.',
};

export default appProcesses;
