/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

const smartPreset = {
  'smartPreset.title': 'Smart EQ',
  'smartPreset.label': 'Smart EQ: um preset feito pelo FluidEQ',
  'smartPreset.sides': 'Quem ajusta',
  'smartPreset.where': 'Regras do próprio FluidEQ · sem IA',
  'smartPreset.noAi': 'Sem IA? O Smart EQ faz o preset',
  'smartPreset.row.key': 'sem IA',
  'smartPreset.row.hint':
    'O FluidEQ mede e faz um preset completo para ele, com as próprias regras',
  'smartPreset.empty.title':
    'Um preset completo para um disco, feito pelo FluidEQ.',
  'smartPreset.empty.body':
    'Ele mede o disco, lê o estilo e ajusta a curva e os filtros para ele. Nada para digitar, sem IA.',
  'smartPreset.empty.playing': 'A música que está tocando',
  'smartPreset.empty.playingNone': 'Toque uma música da sua Biblioteca',
  'smartPreset.empty.library':
    'Ou clique com o botão direito em uma música ou álbum na Biblioteca e escolha Smart EQ.',
  'smartPreset.empty.fine':
    'Feito com medições dos seus próprios arquivos e os presets de gênero do FluidEQ. Para pedidos como “menos áspero”, use Ajustar com IA.',
  'smartPreset.step.measure': 'Medir o disco',
  'smartPreset.step.style': 'Ler o estilo',
  'smartPreset.step.build': 'Montar a curva e os filtros',
  'smartPreset.step.check': 'Conferir nas músicas dele',
  'smartPreset.progress.starting': 'Começando a medir',
  'smartPreset.progress.building': 'Montando o preset',
  'smartPreset.progress.checking': 'Conferindo em {title}',
  'smartPreset.measured.songs': '{count} de {total} músicas',
  'smartPreset.style.label': 'Estilo',
  'smartPreset.style.none': 'Sem estilo',
  'smartPreset.style.noneHint': 'Feito só com a medição',
  'smartPreset.style.hint': 'O preset de gênero do qual este parte',
  'smartPreset.style.fromTags': 'Lido das etiquetas do disco',
  'smartPreset.style.fromYou': 'Escolhido por você',
  'smartPreset.style.fromNone':
    'Sem gênero nas etiquetas: feito só com a medição',
  'smartPreset.retouch.tone': 'Tom',
  'smartPreset.retouch.warmer': 'Mais quente',
  'smartPreset.retouch.brighter': 'Mais brilhante',
  'smartPreset.retouch.bass': 'Graves',
  'smartPreset.retouch.lessBass': 'Menos graves',
  'smartPreset.retouch.moreBass': 'Mais graves',
  'smartPreset.retouch.strength': 'Força',
  'smartPreset.retouch.gentler': 'Mais suave',
  'smartPreset.retouch.stronger': 'Mais forte',
  'smartPreset.retouch.note': 'Cada retoque refaz o preset e o confere.',
  'smartPreset.why.excess': 'Este disco está aqui {db} dB acima do equilíbrio.',
  'smartPreset.why.lack': 'Este disco está aqui {db} dB abaixo do equilíbrio.',
  'smartPreset.why.retouch': 'Seu retoque: {name}.',
  'smartPreset.why.style': 'A Textura própria deste estilo.',
  'smartPreset.why.styleHalved':
    'A Textura deste estilo, pela metade: a gravação vem muito limitada.',
  'smartPreset.why.wide':
    'Já é largo: os lados estão {db} dB abaixo do centro. Nada mais é alargado.',
  'smartPreset.why.bright':
    'Os agudos já estão {db} dB acima do equilíbrio: nenhum harmônico adicionado.',
  'smartPreset.why.deep':
    'Os graves já estão {db} dB acima do equilíbrio: nenhum grave gerado.',
  'smartPreset.why.sibilant':
    'A região dos “s” está {db} dB acima da presença abaixo dela.',
  'smartPreset.why.louder': 'Saía {lu} LU mais alto que o seu som: reduzido.',
  'smartPreset.why.quieter':
    'Saía {lu} LU mais baixo que o seu som: compensado.',
  'smartPreset.why.peak': 'O pico chegava a {dbtp} dBTP: o teto foi baixado.',
  'smartPreset.note.missed': 'Não foi possível abrir: {titles}.',
  'smartPreset.note.unjudged':
    'Som de menos para avaliar o tom: a curva é a do estilo.',
  'smartPreset.note.compromise':
    'As músicas diferem em até {db} dB: um só preset para todas é um meio-termo.',
  'smartPreset.note.asItIs':
    'Este disco está em equilíbrio: o preset do estilo serve como está.',
  'smartPreset.failed.notFound': 'Esse disco não está mais na Biblioteca.',
  'smartPreset.failed.noHost':
    'Não foi possível iniciar o player do FluidEQ para medir.',
  'smartPreset.failed.unreadable':
    'Não foi possível abrir os arquivos: talvez tenham sido movidos.',
  'smartPreset.failed.cancelled': 'Cancelado. Nada foi alterado.',
  'smartPreset.failed.failed': 'A medição não terminou.',
  'smartPreset.again': 'Tentar de novo',
  'smartPreset.auto.make': 'Ajustar com Smart EQ',
  'smartPreset.auto.hint':
    'Mede o disco e monta um preset completo para ele: curva e filtros. Sem IA.',
  'smartPreset.auto.album': 'O álbum dela',
  'smartPreset.graph.measuring': 'medindo {percent}%',
  'smartPreset.graph.checking': 'verificando o preset',
  'smartPreset.graph.done': 'rascunho tocando',
} as const;

export default smartPreset;
