/* FluidEQ — GPL-3.0-or-later */
import { Dictionary } from '../en';

const remoteAudio: Partial<Dictionary> = {
  'remoteAudio.lag.in': 'Atraso de entrada',
  'remoteAudio.lag.out': 'Atraso de saída',
  'remoteAudio.lag.value': '≈{milliseconds} ms',
  'remoteAudio.lag.hint':
    'Atraso estimado por direção: metade do tempo de ida e volta medido na rede, mais buffer de reprodução, atraso de saída informado e atraso conhecido do EQ/DSP do receptor. Captura e atrasos de hardware não informados não podem ser medidos aqui. — indica desligado, indisponível ou aguardando dados recentes. Nenhum buffer de áudio adicional.',
  'remoteAudio.group.add': 'Adicionar computador',
  'remoteAudio.group.title': 'Todo o grupo',
  'remoteAudio.group.mix': 'Sua mixagem',
  'remoteAudio.group.thisPC': 'Este PC',
  'remoteAudio.group.receive': 'Receber',
  'remoteAudio.group.send': 'Enviar',
  'remoteAudio.group.share': 'Compartilhar',
  'remoteAudio.group.smooth': 'Suave',
  'remoteAudio.group.smoothHint':
    'Para música: nunca corta, toca cerca de meio segundo depois',
  'remoteAudio.group.options': 'Opções de {name}',
  'remoteAudio.group.count.one': '{count} computador',
  'remoteAudio.group.count.few': '{count} computadores',
  'remoteAudio.group.count.many': '{count} de computadores',
  'remoteAudio.group.count.other': '{count} computadores',
  'remoteAudio.group.sourceOff': 'Compartilhamento desativado',
  'remoteAudio.group.offline': 'Offline',
  'remoteAudio.group.unavailable': 'Volume do sistema indisponível',
  'remoteAudio.group.mute': 'Silenciar este PC',
  'remoteAudio.group.unmute': 'Ativar som deste PC',
  'remoteAudio.group.output': 'Saída',
  'remoteAudio.group.hint':
    'Vincule um computador para entrar no grupo. Cada computador envia seu próprio som diretamente aos outros; ajuste o que você ouve na sua mixagem.',
  'tabs.share': 'Compartilhar áudio',
  'remoteAudio.title': 'Compartilhe o áudio entre seus computadores',
  'remoteAudio.security': 'Propriedades da conexão',
  'remoteAudio.badge.local': 'Somente LAN privada',
  'remoteAudio.badge.lossless': 'Transporte PCM Float32 sem perdas',
  'remoteAudio.badge.encrypted': 'Criptografia AES-256-GCM',
  'remoteAudio.link.thisComputer': 'Este computador',
  'remoteAudio.link.thisHint':
    'Cole este código no outro computador ou cole aqui o código daquele computador. Funciona dos dois jeitos.',
  'remoteAudio.link.or': 'ou',
  'remoteAudio.link.otherComputer': 'Código do outro computador',
  'remoteAudio.link.codeLabel': 'Código de conexão',
  'remoteAudio.link.placeholder': 'Cole FLUIDEQ-LAN-2…',
  'remoteAudio.link.start': 'Vincular',
  'remoteAudio.link.otherHint':
    'Os dois computadores tocam um ao outro na hora. Desligue uma direção depois se quiser só uma.',
  'remoteAudio.link.once':
    'Só uma vez. Computadores vinculados se encontram de novo depois de reiniciar, de qualquer um dos lados.',
  'remoteAudio.link.many':
    'O mesmo código vincula qualquer número de computadores, e desvincular um mantém os outros vinculados.',
  'remoteAudio.rule.echoTitle': 'Nos dois sentidos, sem eco',
  'remoteAudio.rule.echo':
    'Cada computador envia só o que ele mesmo toca — nunca o som que está recebendo —, então nada volta.',
  'remoteAudio.rule.eqTitle': 'Seu EQ onde você ouve',
  'remoteAudio.rule.eq':
    'O som sai intacto. O computador em que você o ouve aplica o EQ, a curva do fone e o DSP — uma vez só.',
  'remoteAudio.rule.steadyTitle': 'Estável, sem deriva',
  'remoteAudio.rule.steady':
    'Cerca de 30 ms atrás e mantido ali: os dois relógios andam juntos, sem cortes e sem deriva lenta.',
  'remoteAudio.linked.cardLabel': 'Vínculo com {name}',
  'remoteAudio.linked.bothWays': 'Nos dois sentidos',
  'remoteAudio.linked.incomingOnly': 'Só entrada',
  'remoteAudio.linked.outgoingOnly': 'Só saída',
  'remoteAudio.linked.paused': 'Pausado',
  'remoteAudio.linked.lossless': 'Sem perdas',
  'remoteAudio.linked.unlink': 'Desvincular',
  'remoteAudio.linked.reconnect': 'Reconectar',
  'remoteAudio.linked.pause': 'Pausar',
  'remoteAudio.linked.resume': 'Retomar',
  'remoteAudio.lane.inPaused': 'Pausado. Nada toca aqui até você retomar.',
  'remoteAudio.lane.outPaused': 'Pausado. Nada é enviado até você retomar.',
  'remoteAudio.lane.volume': 'Volume do som de {name}',
  'remoteAudio.lane.pausedThere': '{name} pausou o vínculo.',
  'remoteAudio.linked.noEcho': 'Sem eco: o som de {name} nunca volta para ele.',
  'remoteAudio.linked.untouched':
    'Sai intacto nos dois sentidos — cada computador aplica o próprio EQ e DSP.',
  'remoteAudio.lane.from': 'De {name}',
  'remoteAudio.lane.to': 'Para {name}',
  'remoteAudio.lane.playsHere': 'Toca aqui',
  'remoteAudio.lane.yourSound': 'Seu som',
  'remoteAudio.lane.playItHere': 'Tocar aqui',
  'remoteAudio.lane.sendMySound': 'Enviar meu som',
  'remoteAudio.lane.delay': 'atraso',
  'remoteAudio.lane.sent': 'enviado',
  'remoteAudio.lane.received': 'recebido',
  'remoteAudio.lane.milliseconds': '{milliseconds} ms',
  'remoteAudio.lane.megabits': '{megabits} Mb/s',
  'remoteAudio.lane.receiving': 'Recebendo',
  'remoteAudio.lane.paused': 'Pausado',
  'remoteAudio.lane.inQuiet': 'Nada tocando em {name}',
  'remoteAudio.lane.reconnecting': 'Reconectando…',
  'remoteAudio.lane.unreachable': '{name} não encontrado nesta rede',
  'remoteAudio.lane.inOff':
    'Desligado: o som de {name} não toca neste computador.',
  'remoteAudio.lane.inNotSent': '{name} está com “Enviar meu som” desligado.',
  'remoteAudio.lane.inOld':
    '{name} precisa da versão mais recente do FluidEQ para enviar o som para cá.',
  'remoteAudio.lane.inOneWay':
    'Tocar nos dois sentidos exige Windows, ou o FluidEQ Engine no Linux.',
  'remoteAudio.lane.outQuiet': 'Nada tocando neste computador',
  'remoteAudio.lane.outSounding': 'Som tocando neste computador',
  'remoteAudio.lane.outOff': 'Sem enviar. {name} não ouve este computador.',
  'remoteAudio.lane.outNotPlayed': '{name} está com “Tocar aqui” desligado.',
  'remoteAudio.lane.outOld':
    '{name} precisa da versão mais recente do FluidEQ para tocar o som deste computador.',
  'remoteAudio.lane.outOneWay':
    'Enviar nos dois sentidos exige Windows, ou o FluidEQ Engine no Linux.',
  'remoteAudio.lane.outFailed':
    'Não foi possível capturar o som deste computador. Desligue e ligue “Enviar meu som” para tentar de novo.',
  'remoteAudio.singlePlayer.title': 'Um reprodutor de cada vez',
  'remoteAudio.singlePlayer.body':
    'vale também para computadores vinculados: começar algo em um pausa o que tocava no outro.',
  'remoteAudio.code.copy': 'Copiar código',
  'remoteAudio.code.copied': 'Copiado',
  'remoteAudio.code.label': 'Código deste computador',
  'remoteAudio.status.preparing': 'Preparando…',
  'remoteAudio.status.noNetwork':
    'Conecte este computador a uma rede para obter o código dele.',
  'remoteAudio.status.playbackBlocked': 'Pressione Retomar para ouvir',
  'remoteAudio.resume': 'Retomar áudio',
  'remoteAudio.retry': 'Tentar de novo',
  'remoteAudio.monitor.networkHealthy': 'Rede estável',
  'remoteAudio.monitor.networkQueued': '{milliseconds} ms na fila',
  'remoteAudio.note.title': 'Comece com volume baixo.',
  'remoteAudio.note.body':
    'Dois computadores tocando ao mesmo tempo se somam. Abaixe o volume antes do primeiro vínculo.',
  'remoteAudio.error.lan':
    'O FluidEQ não conseguiu abrir essa conexão local. Verifique se os dois computadores estão na mesma rede privada e se o firewall permite o FluidEQ.',
  'remoteAudio.error.code':
    'Isso não é um código do FluidEQ, ou é o deste próprio computador. Copie o código da página Compartilhar áudio do outro computador.',
  'remoteAudio.error.capture':
    'O FluidEQ não conseguiu capturar o áudio do sistema deste computador. Verifique o dispositivo de saída atual e tente de novo.',
  'remoteAudio.error.playback':
    'O FluidEQ não conseguiu iniciar o mecanismo de áudio sem perdas. Reinicie o FluidEQ e tente novamente.',
  'remoteAudio.error.connection':
    'A conexão de áudio criptografada caiu. O FluidEQ continua procurando o outro computador e reconecta sozinho quando ele voltar.',
  'remoteAudio.sound.inSong': 'Com o som da música',
  'remoteAudio.sound.inAlbum': 'Com o som do álbum',
  'remoteAudio.sound.outSong': 'Enviada com o som da música',
  'remoteAudio.sound.outAlbum': 'Enviada com o som do álbum',
  'remoteAudio.sound.playsHere': 'Toca aqui',
  'remoteAudio.sound.ownPlays': 'O seu está tocando',
  'remoteAudio.sound.eqOnly': 'Só EQ',
  'remoteAudio.sound.inHint':
    'O som que o EQ automático dele usa para esta música. Aqui ele só toca se você não tiver um som seu para a música ou o álbum.',
  'remoteAudio.sound.outHint':
    'O som que o seu EQ automático usa para esta música vai junto, para que um computador sem ele também possa usá-lo.',
};

export default remoteAudio;
