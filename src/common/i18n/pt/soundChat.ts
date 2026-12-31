/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

const soundChat = {
  'soundChat.title': 'Ajustar com IA',
  'soundChat.label': 'Chat de Ajustar com IA',
  'soundChat.key.working': 'Trabalhando',
  'soundChat.key.waiting': 'Aguardando sua resposta',
  'soundChat.key.ready': 'Há algo para ouvir',
  'soundChat.key.hint':
    'Diga uma música, um artista ou um gênero: sua música é medida e um perfil de som é criado para ela',
  'soundChat.empty.title': 'Diga um som. O Claude mede e cria o seu perfil.',
  'soundChat.empty.body':
    'Uma música, um artista, um gênero ou só palavras: “metal, mas menos áspero”.',
  'soundChat.placeholderFirst': 'Diga uma referência…',
  'soundChat.placeholder': 'Peça uma mudança ou diga outra referência',
  'soundChat.missingTitle': 'Ajuste o seu som conversando com a sua IA',
  'soundChat.missingBody':
    'O “Ajustar com IA” conversa pelo Claude Code deste computador, com o seu próprio plano do Claude. O Claude Code ainda não está instalado.',
  'soundChat.fine':
    'O assistente recebe o que você escreve e a imagem que você adicionar, nomes (músicas, artistas, álbuns, gêneros, playlists, pastas, presets, dispositivos), se uma música que não está na sua Biblioteca toca no Karaokê ou em outro programa, e números (níveis, volume, seus ajustes de som). Nunca o áudio.',
  'soundChat.draft.playing': 'Rascunho tocando',
  'soundChat.draft.before': 'Você está ouvindo o seu som de antes',
  'soundChat.draft.note':
    'Não salvo. O seu som de antes do chat está a um clique.',
  'soundChat.draft.keep': 'Manter',
  'soundChat.draft.keepHint': 'Salvar este rascunho como um preset seu',
  'soundChat.draft.bringBackHint': 'Toca o seu som como estava antes do chat',
  'soundChat.draft.hearBefore': 'Antes',
  'soundChat.draft.hearDraft': 'Rascunho',
  'soundChat.draft.hearAgain': 'Ouvir',
  'soundChat.draft.onNow': 'Tocando agora',
  'soundChat.draft.unsaved': 'Rascunho não salvo',
  'soundChat.draft.unsavedNote':
    'Agora toca outro som. Ouça o rascunho de novo, ou mantenha-o.',
  'soundChat.draft.compare': 'Comparar',
  'soundChat.draft.kept': 'Salvo como {name}',
  'soundChat.draft.keptWhere': 'Nos seus presets',
  'soundChat.draft.from': 'a partir de {name}',
  'soundChat.draft.curveOnly':
    'Com o Equalizer APO só a curva é ouvida em todo o sistema. Os filtros tocam no player da Biblioteca.',
  'soundChat.draft.checked': 'Verificado em {title}',
  'soundChat.draft.peak': 'pico de {value} dBTP',
  'soundChat.draft.crest': 'crista de {value} dB',
  'soundChat.draft.level': '{value} LU em relação a antes',
  'soundChat.draft.unchecked': 'Não verificado em uma música',
  'soundChat.basis.measured': 'Medido · seu arquivo',
  'soundChat.basis.heard': 'Ouvido ao vivo',
  'soundChat.basis.notes': 'Das notas do FluidEQ',
  'soundChat.basis.knowledge': 'Do que se sabe · não medido',
  'soundChat.measure.loudness': 'Volume',
  'soundChat.measure.truePeak': 'Pico real',
  'soundChat.measure.crest': 'Crista',
  'soundChat.measure.range': 'Faixa',
  'soundChat.measure.through': 'pelo seu perfil {value}',
  'soundChat.measure.spectrum': 'Espectro de {title}',
  'soundChat.measure.legendSong': 'A música',
  'soundChat.measure.legendThrough': 'Pelo seu perfil',
  'soundChat.live.title': 'O que está tocando',
  'soundChat.playingNow': 'o perfil que está tocando',
  'soundChat.progress.measuring': 'Medindo {title}',
  'soundChat.progress.listening': 'Escutando o que está tocando',
  'soundChat.progress.note':
    'Medido em silêncio. Sua música continua e não muda nada.',
  'soundChat.progress.cancel': 'Cancelar',
  'soundChat.row.on': 'Ligado',
  'soundChat.row.off': 'Desligado',
  'soundChat.row.none': '—',
  'soundChat.row.band': 'Banda {index}',
  'soundChat.row.type.peak': 'Pico',
  'soundChat.row.type.low_shelf': 'Shelf grave',
  'soundChat.row.type.high_shelf': 'Shelf agudo',
  'soundChat.step.read_sound': 'Leu o som que está tocando',
  'soundChat.step.read_soundNow': 'Lendo o som que está tocando',
  'soundChat.step.list_presets': 'Olhou os presets',
  'soundChat.step.list_presetsNow': 'Olhando os presets',
  'soundChat.step.read_preset': 'Leu um preset',
  'soundChat.step.read_presetNow': 'Lendo um preset',
  'soundChat.step.read_genre_notes': 'Leu as notas de um gênero',
  'soundChat.step.read_genre_notesNow': 'Lendo as notas de um gênero',
  'soundChat.step.find_tracks': 'Buscou na sua Biblioteca',
  'soundChat.step.find_tracksNow': 'Buscando na sua Biblioteca',
  'soundChat.step.measure_track': 'Mediu uma música',
  'soundChat.step.measure_trackNow': 'Medindo uma música',
  'soundChat.step.listen_live': 'Escutou o que está tocando',
  'soundChat.step.listen_liveNow': 'Escutando o que está tocando',
  'soundChat.step.check_draft': 'Verificou o perfil em uma música',
  'soundChat.step.check_draftNow': 'Verificando o perfil em uma música',
  'soundChat.step.try_draft': 'Colocou um rascunho',
  'soundChat.step.try_draftNow': 'Colocando um rascunho',
  'soundChat.step.try_draftAgain':
    'Um rascunho precisou de ajuste: tentando de novo',
  'soundChat.step.try_draftAgainHint':
    'O FluidEQ confere cada rascunho com a sua música antes de você ouvir. O que tem picos altos ou muda o volume volta para ser ajustado. Nada deu errado.',
  'soundChat.step.keep_as_preset': 'Salvou o rascunho',
  'soundChat.step.keep_as_presetNow': 'Salvando o rascunho',
  'soundChat.step.bring_back': 'Trouxe o seu som de volta',
  'soundChat.step.bring_backNow': 'Trazendo o seu som de volta',
  'soundChat.step.other': 'Trabalhou no som',
  'soundChat.step.otherNow': 'Trabalhando no som',
  'soundChat.ask.web':
    'Para ler na web sobre um disco ou um artista. O que for encontrado é marcado como não medido.',
  'soundChat.curve.draft':
    '{name}, um rascunho de Ajustar com IA. A sua curva de antes do chat está desenhada atrás.',
  'soundChat.pin.add': 'Fixar',
  'soundChat.pin.addHint':
    'Fixe uma referência nesta mensagem. Digitar @ na caixa abre a mesma lista',
  'soundChat.pin.remove': 'Soltar {name}',
  'soundChat.pin.use': 'Fixar “{name}”',
  'soundChat.pin.none': 'Nada na sua Biblioteca corresponde',
  'soundChat.pin.nothingPlaying': 'Nada está tocando',
  'soundChat.pin.library': 'Uma música da sua Biblioteca',
  'soundChat.pin.libraryHint': 'Busque; o que está tocando fica no topo',
  'soundChat.pin.playing': 'O que está tocando agora',
  'soundChat.pin.playingHint': 'Qualquer programa, fixado como está tocando',
  'soundChat.pin.preset': 'Um preset',
  'soundChat.pin.presetHint': 'Um do FluidEQ ou seu',
  'soundChat.pin.genre': 'Um gênero',
  'soundChat.pin.genreHint': 'Um com notas do FluidEQ, ou o que você disser',
  'soundChat.pin.artist': 'Um artista',
  'soundChat.pin.artistHint':
    'Qualquer nome: primeiro a sua Biblioteca, depois a web',
  'soundChat.pin.sound': 'Um som',
  'soundChat.pin.soundHint': 'Um nome seu para o que você procura',
  'soundChat.pin.searchLibrary': 'Busque na sua Biblioteca…',
  'soundChat.pin.searchPreset': 'Busque nos presets…',
  'soundChat.pin.searchGenre': 'Diga um gênero…',
  'soundChat.pin.searchArtist': 'Diga um artista…',
  'soundChat.pin.searchSound': 'Dê um nome ao som…',
  'soundChat.mode.new': 'Novo preset',
  'soundChat.pin.output': 'A saída, como soa agora',
  'soundChat.pin.outputHint': 'O que estiver tocando, não uma música',
  'soundChat.draft.listed': 'Feito aqui, ainda não guardado',
  'soundChat.pin.album': 'Um álbum da sua Biblioteca',
  'soundChat.pin.albumHint': 'Um preset para o álbum inteiro',
  'soundChat.pin.searchAlbum': 'Busque nos seus álbuns…',
  'soundChat.pin.albumSongs': '{count} músicas',
  'soundChat.step.measure_album': 'Mediu um álbum',
  'soundChat.step.measure_albumNow': 'Medindo um álbum',
  'soundChat.draft.playThis': 'Tocar esta',
  'soundChat.draft.playThisHint':
    'Coloca esta versão de novo; Antes, Rascunho e Guardar passam a agir sobre ela',
  'soundChat.progress.waitingSilent':
    'Em pausa: nada está tocando. Toque de novo e a escuta continua',
  'soundChat.progress.waitingOther':
    'Em pausa: outra música está tocando. Toque “{title}” de novo e a escuta continua',
  'soundChat.own.title': 'Use a sua própria IA',
  'soundChat.own.body':
    'Abre as ferramentas de som do FluidEQ para um assistente de IA seu: ele lê o seu som, mede as suas músicas, coloca rascunhos e guarda presets, como este chat. Só neste computador e com a sua chave; nomes e números sobre a sua música e o seu som, e se uma música toca no Karaokê ou em outro programa, mas nunca o áudio.',
  'soundChat.own.bodyOn':
    'O FluidEQ se adicionou sozinho aos assistentes de IA deste computador:',
  'soundChat.own.connected': '{name} está conectado',
  'soundChat.own.connectedAnyone': 'Sua IA está conectada',
  'soundChat.own.since': 'desde {time}',
  'soundChat.own.connection': 'Conexão',
  'soundChat.own.providers': 'Assistentes de IA deste computador',
  'soundChat.own.state.connected': 'Conectado',
  'soundChat.own.state.working': 'Conectando…',
  'soundChat.own.state.missing': 'Não instalado',
  'soundChat.own.state.off': 'Não conectado',
  'soundChat.own.why.busy':
    'Não foi possível: o arquivo de configurações estava ocupado',
  'soundChat.own.why.format':
    'Não foi possível: o arquivo de configurações tem comentários ou um formato que o FluidEQ não reescreve',
  'soundChat.own.why.unreadable':
    'Não foi possível ler nem gravar o arquivo de configurações',
  'soundChat.own.why.command':
    'Não foi possível: o próprio comando não fez isso',
  'soundChat.own.retry': 'Tentar de novo',
  'soundChat.own.other': 'Outra IA',
  'soundChat.own.otherHint': 'Endereço e chave, para adicioná-la à mão',
  'soundChat.own.copyOther': 'Copiar dados',
  'soundChat.own.oldKey':
    'Uma sessão da sua IA aberta antes da nova chave ainda usa a antiga: abra uma nova sessão nela.',
  'soundChat.own.keyHint':
    'A chave abre só estas ferramentas, neste computador.',
  'soundChat.own.yourAi': 'Sua IA',
  'soundChat.own.watch': 'Ver',
  'soundChat.own.howTitle': 'Como usar',
  'soundChat.own.step.open':
    'Abra a sua IA em uma conversa nova. Uma que já estava aberta não vê o FluidEQ.',
  'soundChat.own.step.openWith':
    'Abra a sua IA em uma conversa nova com o botão {open} dela. Uma que já estava aberta não vê o FluidEQ.',
  'soundChat.own.step.ask': 'Cole isto nela, ou peça com as suas palavras:',
  'soundChat.own.step.watch':
    'Veja aqui o que ela faz e escute. Depois toque em {keep}, ou em {back} para voltar ao seu som de antes.',
  'soundChat.own.copyExample': 'Copiar',
  'soundChat.own.quoted': '“{text}”',
  'soundChat.own.open': 'Abrir',
  'soundChat.own.openName': 'Abrir {name}',
  'soundChat.own.openHint': 'Abre o {name} em uma conversa nova',
  'soundChat.own.openFailed':
    'Não foi possível abrir o {name}. Abra você mesmo.',
  'soundChat.own.connectedCount': 'IAs conectadas: {count}',
  'soundChat.own.tuning': '{name} está ajustando…',
  'soundChat.own.lastSeen': 'A última a se conectar: {name}, às {time}',
  'soundChat.own.state.updated': 'Atualizado',
  'soundChat.own.why.edited': 'Alterado à mão: o FluidEQ deixa como está',
  'soundChat.own.allow.yes': 'Usa as ferramentas do FluidEQ sem perguntar',
  'soundChat.own.allow.cli':
    'Pela linha de comando, usa sem perguntar; o editor segue a própria configuração',
  'soundChat.own.allow.asks':
    'Pergunta antes de cada passo: é uma regra do próprio {name}',
  'soundChat.own.allow.not-set':
    'Pergunta antes de cada passo. Você pode permitir o FluidEQ nas configurações do {name}',
  'soundChat.own.update': 'Atualizar',
  'soundChat.own.live':
    'Nada para atualizar à mão: o FluidEQ mantém cada conexão em dia, e a sua IA recebe as ferramentas e instruções mais novas do FluidEQ na próxima conversa nova.',
  'soundChat.own.prompt.tools':
    'Use as ferramentas de som do FluidEQ (fluideq-sound) para isso.',
  'soundChat.own.prompt.sound':
    'Use as ferramentas de som do FluidEQ (fluideq-sound) para ajustar o meu som: leia-o primeiro e depois me pergunte o que eu quero.',
  'soundChat.feed.title': 'O que a sua IA faz',
  'soundChat.feed.note':
    'O que a sua IA escreve para você fica na janela dela. Aqui você vê o que ela pediu ao FluidEQ e o que saiu.',
  'soundChat.feed.now': 'agora',
  'soundChat.feed.someSong': 'uma música',
  'soundChat.feed.someAlbum': 'um álbum',
  'soundChat.feed.somePreset': 'um preset',
  'soundChat.feed.curveBands': 'Bandas da Curva: {count}',
  'soundChat.feed.curveEmpty': 'Curva vazia',
  'soundChat.feed.rackOff': 'Filtros desligados',
  'soundChat.feed.found': 'Músicas encontradas: {count}',
  'soundChat.feed.presetsListed': 'Presets: {count}',
  'soundChat.feed.curve': 'A Curva do rascunho (bandas: {count})',
  'soundChat.feed.why.refused':
    'A verificação do próprio FluidEQ recusou: mais alto, ou acima do pico. A sua IA corrige.',
  'soundChat.feed.why.cancelled': 'Você cancelou.',
  'soundChat.feed.why.unreadable':
    'Não foi possível abrir o arquivo da música.',
  'soundChat.feed.why.other': 'O FluidEQ não conseguiu fazer isso.',
  'soundChat.feed.read_sound.done': 'Leu o som que está tocando',
  'soundChat.feed.read_sound.doing': 'Lendo o som que está tocando',
  'soundChat.feed.list_presets.done': 'Leu a lista de presets',
  'soundChat.feed.list_presets.doing': 'Lendo a lista de presets',
  'soundChat.feed.read_preset.done': 'Leu o preset {subject}',
  'soundChat.feed.read_preset.doing': 'Lendo o preset {subject}',
  'soundChat.feed.read_genre_notes.done': 'Leu as notas de {subject}',
  'soundChat.feed.read_genre_notes.doing': 'Lendo as notas de {subject}',
  'soundChat.feed.find_tracks.done': 'Buscou “{subject}” na sua Biblioteca',
  'soundChat.feed.find_tracks.doing': 'Buscando “{subject}” na sua Biblioteca',
  'soundChat.feed.measure_track.done': 'Mediu {subject}',
  'soundChat.feed.measure_track.doing': 'Medindo {subject}',
  'soundChat.feed.measure_album.done': 'Mediu o álbum {subject}',
  'soundChat.feed.measure_album.doing': 'Medindo o álbum {subject}',
  'soundChat.feed.listen_live.done': 'Ouviu o que está tocando',
  'soundChat.feed.listen_live.doing': 'Ouvindo o que está tocando',
  'soundChat.feed.check_draft.done': 'Verificou o rascunho em {subject}',
  'soundChat.feed.check_draft.doing': 'Verificando o rascunho em {subject}',
  'soundChat.feed.try_draft.done': 'Aplicou um rascunho: {subject}',
  'soundChat.feed.try_draft.doing': 'Aplicando um rascunho: {subject}',
  'soundChat.feed.keep_as_preset.done': 'Salvou o preset {subject}',
  'soundChat.feed.keep_as_preset.doing': 'Salvando o preset {subject}',
  'soundChat.feed.bring_back.done': 'Recolocou o seu som de antes',
  'soundChat.feed.bring_back.doing': 'Recolocando o seu som de antes',
  // The first message, sent by itself when Tune with AI is pressed on a
  // record in the Library.
  'soundChat.start.album':
    'Ajuste um preset para este álbum. Meça-o, leve em conta o estilo dele, coloque um rascunho para eu ouvir e me diga o que você mudou.',
  'soundChat.start.song':
    'Ajuste um preset para esta música. Meça-a, leve em conta o estilo dela, coloque um rascunho para eu ouvir e me diga o que você mudou.',
  // Keep, for the song or the album the conversation tunes.
  'soundChat.draft.keepSong': 'Manter para esta música',
  'soundChat.draft.keepAlbum': 'Manter para este álbum',
  'soundChat.draft.keepSongHint':
    'Salva este rascunho como o som próprio desta música: toca sempre que a música tocar, e depois o seu som volta',
  'soundChat.draft.keepAlbumHint':
    'Salva este rascunho como o som próprio deste álbum: todas as músicas do álbum o tocam, e depois o seu som volta',
  'soundChat.draft.asPreset': 'Como preset',
  'soundChat.draft.keptSong': '{name} agora toca com esta música',
  'soundChat.draft.keptAlbum': '{name} agora toca com este álbum',
  'soundChat.draft.keptElsewhereAlbum':
    'Agora toca outro álbum, então você ouve o seu próprio som. Este tocará assim que tocar uma música deste álbum.',
  'soundChat.draft.keptElsewhereSong':
    'Agora toca outra música, então você ouve o seu próprio som. Este tocará assim que essa música tocar.',
  'soundChat.draft.yours':
    'Com as suas próprias alterações. Manter salva como você ouve; a versão do chat toca de novo pelo cartão dela.',
  'soundChat.start.any':
    'Ajuste o meu som para isto. Meça ou leia o que precisar, coloque um rascunho para eu ouvir e me diga o que você mudou.',
  'soundChat.start.again':
    'Ajuste isto de novo. Leia o som como está agora, meça o que precisar, coloque um novo rascunho e me diga o que você mudou.',
  'soundChat.tabs.label': 'Ajustes',
  'soundChat.tabs.general': 'Geral',
  'soundChat.tabs.close': 'Fechar {name}',
  'soundChat.tabs.onOutput': 'Está com a saída',
  'soundChat.tabs.queued': 'Esperando a saída',
  'soundChat.tabs.another': 'Outro ajuste',
  'soundChat.output.waitListen':
    'Esperando a saída: “{name}” está ouvindo o que toca.',
  'soundChat.output.waitDraft':
    'O rascunho de outro ajuste está tocando: {what}. Mantenha-o lá ou descarte-o, e este ajuste segue sozinho.',
  'soundChat.output.note':
    'Este ajuste continua sozinho assim que a saída ficar livre.',
  'soundChat.output.show': 'Ir para esse ajuste',
  'soundChat.output.stop': 'Parar de esperar',
  'soundChat.output.discard': 'Descartar esse rascunho',
  'soundChat.output.discardHint':
    'Toca o seu som de antes, e este ajuste segue. O rascunho fica no ajuste dele, onde Tocar esta o põe de volta.',
  'soundChat.output.whatAlbum': 'o álbum “{name}”',
  'soundChat.output.whatSongs': 'as músicas de “{name}”',
  'soundChat.output.whatSong': 'a música “{name}”',
  'soundChat.output.whatOther': '“{name}”',
  'soundChat.start.songs':
    'Ajuste um preset para estas músicas. Meça-as como um conjunto, leve em conta os estilos delas, coloque um rascunho para eu ouvir e me diga o que você mudou.',
  'soundChat.draft.keepSongs': 'Manter para estas músicas',
  'soundChat.draft.keepSongsHint':
    'Salva este rascunho como preset e o dá a cada uma destas músicas: ele toca quando qualquer uma delas toca, e depois o seu som volta',
  'soundChat.draft.keptSongs': '{name} agora toca com estas músicas',
  'soundChat.draft.keptElsewhereSongs':
    'Agora não toca nenhuma destas músicas, então você ouve o seu próprio som. Este tocará assim que uma delas tocar.',
} as const;

export default soundChat;
