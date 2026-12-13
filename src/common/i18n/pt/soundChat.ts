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
  'soundChat.fine':
    'Só números sobre a sua música chegam ao assistente: níveis por banda e volume. Nunca o áudio.',
  'soundChat.draft.playing': 'Rascunho tocando',
  'soundChat.draft.before': 'Você está ouvindo o seu som de antes',
  'soundChat.draft.note':
    'Não salvo. O seu som de antes do chat está a um clique.',
  'soundChat.draft.keep': 'Manter',
  'soundChat.draft.keepHint': 'Salvar este rascunho como um preset seu',
  'soundChat.draft.bringBackHint': 'Toca o seu som como estava antes do chat',
  'soundChat.draft.hearBefore': 'Antes',
  'soundChat.draft.hearDraft': 'Rascunho',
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
    'Abre as ferramentas de som do FluidEQ para um assistente de IA seu: ele lê o seu som, mede as suas músicas, coloca rascunhos e guarda presets, como este chat. Só neste computador e com a sua chave; números sobre a sua música, nunca o áudio.',
  'soundChat.own.paste':
    'Cole isto em uma conversa com a sua IA. Diz para que servem as ferramentas e como se conectar; inicie uma nova sessão depois que ela fizer isso.',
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
} as const;

export default soundChat;
