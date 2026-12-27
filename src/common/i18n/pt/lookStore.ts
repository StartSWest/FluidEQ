/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/** The Store's looks; see `../en/lookStore.ts`. */
const lookStore = {
  'lookStore.place.featured': 'Destaques',
  'lookStore.place.featured.blurb': 'Novidades no Plus',
  'lookStore.place.scenes': 'Cenas',
  'lookStore.place.graphs': 'Estilos de gráfico',
  'lookStore.place.graphs.blurb': 'Estilos em que o gráfico é desenhado',
  'lookStore.place.knobs': 'Botões giratórios',
  'lookStore.place.knobs.blurb': 'Botões para o EQ, o amplificador e o DSP',
  'lookStore.place.sliders': 'Controles deslizantes',
  'lookStore.place.sliders.blurb': 'Puxadores para cada controle deslizante',
  'lookStore.place.waves': 'Ondas do topo',
  'lookStore.place.waves.blurb': 'O que a barra de título desenha da música',
  'lookStore.place.meters': 'Medidores',
  'lookStore.place.meters.blurb': 'O medidor de saída ao lado do EQ',
  'lookStore.waves.lead':
    'A onda que a barra de título desenha do que está tocando, nas suas próprias cores',
  'lookStore.meters.lead':
    'O medidor de saída da barra lateral, na sua própria forma e cores',
  'lookStore.part.wave': 'Onda do topo',
  'lookStore.part.meter': 'Medidor',
  'lookStore.page.what.wave':
    'Muda a onda que a barra de título desenha da música.',
  'lookStore.page.what.meter': 'Muda o medidor de saída da barra lateral.',
  'lookStore.place.rack': 'Skins do DSP',
  'lookStore.place.rack.blurb': 'A moldura e o material de cada cartão do DSP',
  'lookStore.place.theme': 'Temas de janela',
  'lookStore.place.theme.blurb': 'A janela inteira de uma vez',
  'lookStore.place.yours': 'Seus',
  'lookStore.place.yours.blurb': 'Seus looks e cenas, em cada computador',
  'lookStore.kind.rack': 'Skin do DSP',
  'lookStore.kind.theme': 'Tema de janela',
  'lookStore.kind.newer': 'Look mais novo',
  'lookStore.newer.chip': 'Precisa de um FluidEQ mais novo',
  'lookStore.newer.note':
    'Um FluidEQ mais novo desenha este look. Atualize o app para usá-lo; ele continua seu.',
  'lookStore.brings': 'O que ele traz',
  'lookStore.part.colours': 'Cores da janela',
  'lookStore.part.surfaces': 'Texturas da janela',
  'lookStore.part.frame': 'Moldura da janela',
  'lookStore.part.hand': 'Números, títulos e ícones próprios',
  'lookStore.part.ornaments': 'Enfeites da janela',
  'lookStore.part.pet': 'Algo para o mascote vestir',
  'lookStore.part.amp': 'Player compacto',
  'lookStore.part.rack': 'Skin do DSP',
  'lookStore.part.knob': 'Botão giratório',
  'lookStore.part.slider': 'Controle deslizante',
  'lookStore.part.pane': 'Textura atrás dos deslizantes',
  'lookStore.part.graph': 'Estilo de gráfico',
  'lookStore.featured.title': 'Destaques',
  'lookStore.graphs.lead': 'Estilos para o gráfico, que se movem com a música',
  'lookStore.knobs.lead':
    'Botões para o EQ de botões, o amplificador e cada cartão do DSP',
  'lookStore.sliders.lead':
    'Puxadores para os controles deslizantes do EQ e todos os outros',
  'lookStore.rack.lead':
    'A moldura e o material de cada cartão de botões da página DSP',
  'lookStore.theme.lead': 'Cores, skin do DSP e controles, usados juntos',
  'lookStore.default.chip': 'Tema padrão',
  'lookStore.default.while':
    'O tema com que o FluidEQ abre: quem tem conta pode usá-lo enquanto ele for o padrão. Compre para ficar com ele para sempre.',
  'lookStore.owned': 'Seu para sempre',
  'lookStore.plus.included': 'Incluído no Plus',
  'lookStore.plus.yours': 'No seu Plus',
  'lookStore.plus.while':
    'Seu enquanto o seu Plus durar. Compre para ficar com ele para sempre.',
  'lookStore.plus.joins': 'Entra no Plus em {date}',
  'lookStore.plus.joinsIn.one': 'Entra no Plus em {count} dia',
  'lookStore.plus.joinsIn.few': 'Entra no Plus em {count} dias',
  'lookStore.plus.joinsIn.many': 'Entra no Plus em {count} dias',
  'lookStore.plus.joinsIn.other': 'Entra no Plus em {count} dias',
  'lookStore.plus.soonIn.one':
    'Pegue agora e é seu para sempre, ou ele entra no Plus em {count} dia.',
  'lookStore.plus.soonIn.few':
    'Pegue agora e é seu para sempre, ou ele entra no Plus em {count} dias.',
  'lookStore.plus.soonIn.many':
    'Pegue agora e é seu para sempre, ou ele entra no Plus em {count} dias.',
  'lookStore.plus.soonIn.other':
    'Pegue agora e é seu para sempre, ou ele entra no Plus em {count} dias.',
  'lookStore.page.plusNote':
    'Está no Plus: com o Plus, ou com a semana grátis dele, você usa agora. Com créditos é seu para sempre.',
  'lookStore.band.eyebrow': 'Temas de janela · Plus',
  'lookStore.band.title': 'Todos os temas, com o Plus',
  'lookStore.band.body':
    'Vestem a janela inteira: cabeçalho, barra, painéis, botões, controles deslizantes, a onda do topo e o medidor. Com o Plus você usa todos.',
  'lookStore.band.credits': 'Ou fique com um para sempre, com créditos',
  'lookStore.plusBand.eyebrow': '{kind} · Plus',
  'lookStore.plusBand.title.knob': 'Todos os botões giratórios, com o Plus',
  'lookStore.plusBand.title.slider':
    'Todos os controles deslizantes, com o Plus',
  'lookStore.plusBand.title.wave': 'Todas as ondas do topo, com o Plus',
  'lookStore.plusBand.title.meter': 'Todos os medidores, com o Plus',
  'lookStore.plusBand.title.rack': 'Todas as skins do DSP, com o Plus',
  'lookStore.plusBand.title.graph': 'Todos os estilos de gráfico, com o Plus',
  'lookStore.plusBand.body':
    'Com o Plus tudo é seu, e cada novidade a partir do dia em que entra no Plus.',
  'lookStore.plusBand.credits':
    'Ou compre para sempre com créditos, em cada cartão.',
  'lookStore.parade.body':
    'A cena mais nova e a última novidade de cada tipo de look, dos temas de janela aos medidores.',
  'lookStore.parade.scenes': 'Ver cenas',
  'lookStore.parade.themes': 'Ver temas de janela',
  'lookStore.parade.previous': 'Anterior',
  'lookStore.parade.next': 'Próximo',
  'lookStore.band.trialNote': 'Sem cartão. Termina sozinha e nada é cobrado.',
  'lookStore.band.previous': 'Tema anterior',
  'lookStore.band.next': 'Próximo tema',
  'lookStore.arrival.title': 'Você está usando {name}',
  'lookStore.arrival.back': 'Voltar ao Plus',
  'lookStore.soon.title': 'Em breve',
  'lookStore.soon.on': 'Sai em {date}',
  'lookStore.soon.yours': 'Seu · chega em {date}',
  'lookStore.soon.note':
    'Sai em {date}. Se você pegar agora, é seu e chega nesse dia.',
  'lookStore.soon.mine': 'É seu. Chega em {date}.',
  'lookStore.plus.soon':
    'Compre agora para ficar com ele para sempre, ou ele entra no Plus em {date}.',
  'lookStore.shelfParade.title.theme': 'Os temas de janela mais novos',
  'lookStore.shelfParade.title.rack': 'As skins do DSP mais novas',
  'lookStore.shelfParade.title.knob': 'Os botões giratórios mais novos',
  'lookStore.shelfParade.title.slider': 'Os controles deslizantes mais novos',
  'lookStore.shelfParade.title.graph': 'Os estilos de gráfico mais novos',
  'lookStore.shelfParade.title.wave': 'As ondas do topo mais novas',
  'lookStore.shelfParade.title.meter': 'Os medidores mais novos',
  'lookStore.shelfParade.title.scene': 'As cenas mais novas',
  'lookStore.shelfParade.body.scene':
    'As últimas cenas do FluidEQ e da comunidade, primeiro as mais novas.',
  'lookStore.new': 'Novo',
  'lookStore.notice.title': 'Novo no Plus: {name}',
  'lookStore.notice.yours': 'Está no seu Plus: use agora.',
  'lookStore.notice.see': 'Ver',
  'lookStore.notice.manyTitle': 'Novo no Plus ({count})',
  'lookStore.notice.manyMore': '{names} e mais {count}',
  'lookStore.notice.seeAll': 'Ver todos',
  'lookStore.open': 'Ver {name}',
  'lookStore.kind.scene': 'Cena',
  'lookStore.featured.seeAll': 'Ver todos',
  'lookStore.coming.title': 'Os looks estão a caminho',
  'lookStore.coming.body':
    'Esta prateleira se enche assim que o Plus a abrir. As cenas já estão aqui.',
  'lookStore.coming.scenes': 'Ver cenas',
  'lookStore.search': 'Buscar por nome',
  'lookStore.search.clear': 'Limpar a busca',
  'lookStore.failed':
    'Não foi possível chegar ao Plus. Verifique a conexão e tente de novo.',
  'lookStore.retry': 'Tentar de novo',
  'lookStore.worn.title': 'Aparência',
  'lookStore.worn.own': 'O do FluidEQ',
  'lookStore.worn.choose': 'Escolher',
  'lookStore.worn.takeOff': 'Tirar {name}',
  'lookStore.worn.themePart': 'Voltar ao de {name}',
  'lookStore.worn.themeBrightness': 'Voltar ao brilho de {name}',
  'lookStore.worn.themeKeepsDark': '{name} mantém a janela escura',
  'lookStore.worn.themeKeepsLight': '{name} mantém a janela clara',
  'lookStore.worn.themeTint': 'Voltar ao tom de {name}',
  'lookStore.page.back': 'Voltar',
  'lookStore.page.photos':
    'Imagens da própria janela do FluidEQ usando este look. O look chega ao seu computador quando for seu.',
  'lookStore.page.photo': 'Imagem {number} de {count}',
  'lookStore.page.what.theme':
    'Um clique, e a janela inteira está em outro lugar.',
  'lookStore.page.what.rackWhole':
    'Desenha cada filtro como um aparelho próprio: os do DSP, os do microfone e os dos seus jogos.',
  'lookStore.page.what.rack':
    'Veste cada cartão do DSP: sua moldura e seu material.',
  'lookStore.page.what.knob':
    'Muda todos os botões giratórios: os do EQ, do amplificador e de cada efeito.',
  'lookStore.page.what.slider':
    'Muda o puxador de todos os controles deslizantes: os do EQ e os de cada efeito.',
  'lookStore.page.what.graph':
    'Muda como o gráfico do EQ é desenhado: suas barras, sua cor e seu brilho.',
  'lookStore.page.sides': 'Na sua janela',
  'lookStore.page.pictures': 'Imagens',
  'lookStore.page.side.dark': 'Janela escura',
  'lookStore.page.side.light': 'Janela clara',
  'lookStore.page.buy': 'Comprar · {credits}',
  'lookStore.page.wear': 'Usar',
  'lookStore.card.wear': 'Usar {name}',
  'lookStore.card.buy': 'Comprar',
  'lookStore.card.buyName': 'Comprar {name} · {credits}',
  'lookStore.page.worn': 'Em uso agora',
  'lookStore.page.takeOff': 'Tirar',
  'lookStore.page.downloading': 'Chegando a este computador…',
  'lookStore.page.fetchFailed': 'Não foi possível chegar a este computador.',
  'lookStore.page.fetchPaused':
    'Os downloads estão pausados por hoje. Ele chega assim que voltarem.',
  'lookStore.page.offSale': 'Não é mais vendido. O seu continua seu.',
  'lookStore.buy.title': 'Comprar {name}',
  'lookStore.buy.lead':
    'Um look para o FluidEQ, seu para sempre em cada computador em que você entrar.',
  'lookStore.buy.keep': 'Seu para sempre, em cada computador',
  'lookStore.buy.notPlus': 'Isto não é Plus: você compra uma vez, e é seu.',
  'lookStore.packs.title': 'Créditos para {name}',
  'lookStore.packs.lead':
    '{name} custa {price} e você tem {balance}. Com um pacote de créditos ele é seu, e sobram muitos para mais cenas e looks.',
  'lookStore.buy.use': 'Comprar · {credits}',
  'lookStore.buy.buying': 'Comprando…',
  'lookStore.buy.priceChanged':
    'O preço acabou de mudar. Veja de novo antes de comprar.',
  'lookStore.buy.gone': 'Este look não é mais vendido.',
  'lookStore.yours.title': 'Seus',
  'lookStore.yours.lead':
    'Cada look e cada cena que você tem, prontos em cada computador em que você entrar',
  'lookStore.yours.none': 'Os looks e cenas que você conseguir aparecem aqui.',
  'lookStore.yours.kinds': 'Tipos',
  'lookStore.yours.allKinds': 'Todos os tipos',
  'lookStore.sort.liked': 'Mais curtidos',
  'lookStore.sort.new': 'Mais novos',
  'lookStore.liked.lead': 'O que mais agrada e o que acabou de chegar',
  'lookStore.liked.eyebrow': 'Mais curtidos',
  'lookStore.liked.title': 'O que mais agrada',
  'lookStore.liked.body':
    'Os mais curtidos dos últimos 30 dias, um de cada tipo.',
  'lookStore.arrivals.title': 'Acabou de chegar',
  'lookStore.like.offline':
    'Sua curtida não foi salva. Verifique a conexão e tente de novo.',
  'lookStore.scenes.create': 'Criar cena',
  'lookStore.scenes.createHint': 'Crie uma cena sua no Studio',
};

export default lookStore;
