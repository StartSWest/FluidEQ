/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/** The Store's looks; see `../en/lookStore.ts`. */
const lookStore = {
  'lookStore.place.featured': 'Destacados',
  'lookStore.place.featured.blurb': 'Lo nuevo en la Tienda',
  'lookStore.place.scenes': 'Escenas',
  'lookStore.place.graphs': 'Estilos de gráfica',
  'lookStore.place.graphs.blurb': 'Estilos con que se dibuja la gráfica',
  'lookStore.place.knobs': 'Perillas',
  'lookStore.place.knobs.blurb': 'Diales para el EQ, el amplificador y el DSP',
  'lookStore.place.sliders': 'Deslizadores',
  'lookStore.place.sliders.blurb': 'Tiradores para cada deslizador',
  'lookStore.place.waves': 'Ondas de arriba',
  'lookStore.place.waves.blurb':
    'Lo que la barra de título dibuja de la música',
  'lookStore.place.meters': 'Medidores',
  'lookStore.place.meters.blurb': 'El medidor de salida junto al EQ',
  'lookStore.waves.lead':
    'La onda que la barra de título dibuja de lo que suena, con sus propios colores',
  'lookStore.meters.lead':
    'El medidor de salida de la barra lateral, con su propia forma y sus colores',
  'lookStore.part.wave': 'Onda de arriba',
  'lookStore.part.meter': 'Medidor',
  'lookStore.page.what.wave':
    'Cambia la onda que la barra de título dibuja de la música.',
  'lookStore.page.what.meter':
    'Cambia el medidor de salida de la barra lateral.',
  'lookStore.place.rack': 'Pieles del DSP',
  'lookStore.place.rack.blurb':
    'El marco y el material de cada tarjeta del DSP',
  'lookStore.place.theme': 'Temas de ventana',
  'lookStore.place.theme.blurb': 'La ventana entera de una vez',
  'lookStore.place.yours': 'Tuyos',
  'lookStore.place.yours.blurb': 'Tus looks y escenas, en cada ordenador',
  'lookStore.kind.rack': 'Piel del DSP',
  'lookStore.kind.theme': 'Tema de ventana',
  'lookStore.kind.newer': 'Look más nuevo',
  'lookStore.newer.chip': 'Necesita un FluidEQ más nuevo',
  'lookStore.newer.note':
    'Este look lo dibuja un FluidEQ más nuevo. Actualiza la app para ponértelo; sigue siendo tuyo.',
  'lookStore.brings': 'Qué trae',
  'lookStore.part.colours': 'Colores de la ventana',
  'lookStore.part.surfaces': 'Texturas de la ventana',
  'lookStore.part.frame': 'Marco de la ventana',
  'lookStore.part.hand': 'Números, títulos e iconos propios',
  'lookStore.part.ornaments': 'Adornos de la ventana',
  'lookStore.part.pet': 'Algo que ponerle a la mascota',
  'lookStore.part.amp': 'Reproductor compacto',
  'lookStore.part.rack': 'Piel del DSP',
  'lookStore.part.knob': 'Perilla',
  'lookStore.part.slider': 'Deslizador',
  'lookStore.part.pane': 'Textura tras los deslizadores',
  'lookStore.part.graph': 'Estilo de gráfica',
  'lookStore.featured.title': 'Destacados',
  'lookStore.graphs.lead':
    'Estilos para la gráfica, que se mueven con la música',
  'lookStore.knobs.lead':
    'Diales para el EQ de perillas, el amplificador y cada tarjeta del DSP',
  'lookStore.sliders.lead':
    'Tiradores para los deslizadores del EQ y todos los demás',
  'lookStore.rack.lead':
    'El marco y el material de cada tarjeta de perillas de la página DSP',
  'lookStore.theme.lead': 'Colores, piel del DSP y controles, puestos juntos',
  'lookStore.default.chip': 'Tema por defecto',
  'lookStore.default.while':
    'El tema con el que se abre FluidEQ: cualquiera con cuenta puede ponérselo mientras lo sea. Cómpralo para quedártelo para siempre.',
  'lookStore.owned': 'Tuyo para siempre',
  'lookStore.plus.included': 'Incluido en Plus',
  'lookStore.plus.yours': 'En tu Plus',
  'lookStore.plus.while':
    'Tuyo mientras dure tu Plus. Cómpralo para quedártelo para siempre.',
  'lookStore.plus.joins': 'Entra en Plus el {date}',
  'lookStore.plus.joinsIn.one': 'Entra en Plus en {count} día',
  'lookStore.plus.joinsIn.few': 'Entra en Plus en {count} días',
  'lookStore.plus.joinsIn.many': 'Entra en Plus en {count} días',
  'lookStore.plus.joinsIn.other': 'Entra en Plus en {count} días',
  'lookStore.plus.soonIn.one':
    'Consíguelo ya y es tuyo para siempre, o entra en Plus en {count} día.',
  'lookStore.plus.soonIn.few':
    'Consíguelo ya y es tuyo para siempre, o entra en Plus en {count} días.',
  'lookStore.plus.soonIn.many':
    'Consíguelo ya y es tuyo para siempre, o entra en Plus en {count} días.',
  'lookStore.plus.soonIn.other':
    'Consíguelo ya y es tuyo para siempre, o entra en Plus en {count} días.',
  'lookStore.page.plusNote':
    'Está en Plus: con Plus, o con su semana gratis, te lo pones ya. Con créditos es tuyo para siempre.',
  'lookStore.band.eyebrow': 'Temas de ventana · Plus',
  'lookStore.band.title': 'Todos los temas, con Plus',
  'lookStore.band.body':
    'Visten toda la ventana: cabecera, barra, paneles, perillas, deslizadores, la onda de arriba y el medidor. Con Plus te los pones todos.',
  'lookStore.band.credits': 'O quédate uno para siempre, con créditos',
  'lookStore.plusBand.eyebrow': '{kind} · Plus',
  'lookStore.plusBand.title.knob': 'Todas las perillas, con Plus',
  'lookStore.plusBand.title.slider': 'Todos los deslizadores, con Plus',
  'lookStore.plusBand.title.wave': 'Todas las ondas de arriba, con Plus',
  'lookStore.plusBand.title.meter': 'Todos los medidores, con Plus',
  'lookStore.plusBand.title.rack': 'Todas las pieles del DSP, con Plus',
  'lookStore.plusBand.title.graph': 'Todos los estilos de gráfica, con Plus',
  'lookStore.plusBand.body':
    'Con Plus todo es tuyo, y cada novedad desde el día en que entra en Plus.',
  'lookStore.plusBand.credits':
    'O compra para siempre con créditos, desde cada tarjeta.',
  'lookStore.parade.body':
    'La escena más nueva y lo último de cada tipo de look, de los temas de ventana a los medidores.',
  'lookStore.parade.scenes': 'Ver escenas',
  'lookStore.parade.themes': 'Ver temas de ventana',
  'lookStore.parade.previous': 'Anterior',
  'lookStore.parade.next': 'Siguiente',
  'lookStore.band.trialNote': 'Sin tarjeta. Se acaba sola y no se cobra nada.',
  'lookStore.band.previous': 'Tema anterior',
  'lookStore.band.next': 'Tema siguiente',
  'lookStore.arrival.title': 'Llevas puesto {name}',
  'lookStore.arrival.back': 'Volver a la Tienda',
  'lookStore.soon.title': 'Próximamente',
  'lookStore.soon.on': 'Sale el {date}',
  'lookStore.soon.yours': 'Tuyo · llega el {date}',
  'lookStore.soon.note':
    'Sale el {date}. Si lo consigues ya, es tuyo y llega ese día.',
  'lookStore.soon.mine': 'Es tuyo. Llega el {date}.',
  'lookStore.plus.soon':
    'Cómpralo ahora para quedártelo para siempre, o entra en Plus el {date}.',
  'lookStore.shelfParade.title.theme': 'Los temas de ventana más nuevos',
  'lookStore.shelfParade.title.rack': 'Las pieles del DSP más nuevas',
  'lookStore.shelfParade.title.knob': 'Las perillas más nuevas',
  'lookStore.shelfParade.title.slider': 'Los deslizadores más nuevos',
  'lookStore.shelfParade.title.graph': 'Los estilos de gráfica más nuevos',
  'lookStore.shelfParade.title.wave': 'Las ondas de arriba más nuevas',
  'lookStore.shelfParade.title.meter': 'Los medidores más nuevos',
  'lookStore.shelfParade.title.scene': 'Las escenas más nuevas',
  'lookStore.shelfParade.body.scene':
    'Las últimas escenas de FluidEQ y de la comunidad, primero las más nuevas.',
  'lookStore.new': 'Nuevo',
  'lookStore.notice.title': 'Nuevo en la Tienda: {name}',
  'lookStore.notice.yours': 'Está en tu Plus: úsalo ya.',
  'lookStore.notice.see': 'Verlo',
  'lookStore.notice.manyTitle': 'Nuevo en la Tienda ({count})',
  'lookStore.notice.manyMore': '{names} y {count} más',
  'lookStore.notice.seeAll': 'Verlos',
  'lookStore.open': 'Ver {name}',
  'lookStore.kind.scene': 'Escena',
  'lookStore.featured.seeAll': 'Ver todas',
  'lookStore.coming.title': 'Los looks están en camino',
  'lookStore.coming.body':
    'Este estante se llena en cuanto la Tienda lo abre. Las escenas ya están aquí.',
  'lookStore.coming.scenes': 'Ver escenas',
  'lookStore.search': 'Buscar por nombre',
  'lookStore.search.clear': 'Borrar la búsqueda',
  'lookStore.failed':
    'No se pudo llegar a la Tienda. Revisa la conexión e inténtalo de nuevo.',
  'lookStore.retry': 'Reintentar',
  'lookStore.worn.title': 'Aspecto',
  'lookStore.worn.own': 'El de FluidEQ',
  'lookStore.worn.choose': 'Elegir',
  'lookStore.worn.takeOff': 'Quitar {name}',
  'lookStore.worn.themePart': 'Volver al de {name}',
  'lookStore.worn.themeBrightness': 'Volver al brillo de {name}',
  'lookStore.worn.themeKeepsDark': '{name} mantiene la ventana oscura',
  'lookStore.worn.themeKeepsLight': '{name} mantiene la ventana clara',
  'lookStore.worn.themeTint': 'Volver al tono de {name}',
  'lookStore.page.back': 'Atrás',
  'lookStore.page.photos':
    'Fotos de la propia ventana de FluidEQ con este look puesto. El look llega a tu ordenador cuando es tuyo.',
  'lookStore.page.photo': 'Foto {number} de {count}',
  'lookStore.page.what.theme': 'Un clic, y toda la ventana está en otro sitio.',
  'lookStore.page.what.rackWhole':
    'Dibuja cada filtro como un aparato propio: los del DSP, los del micrófono y los de tus juegos.',
  'lookStore.page.what.rack':
    'Viste cada tarjeta del DSP: su marco y su material.',
  'lookStore.page.what.knob':
    'Cambia todas las perillas: las del EQ, las del amplificador y las de cada efecto.',
  'lookStore.page.what.slider':
    'Cambia el tirador de todos los deslizadores: los del EQ y los de cada efecto.',
  'lookStore.page.what.graph':
    'Cambia cómo se dibuja la gráfica del EQ: sus barras, su color y su brillo.',
  'lookStore.page.sides': 'En tu ventana',
  'lookStore.page.pictures': 'Fotos',
  'lookStore.page.side.dark': 'Ventana oscura',
  'lookStore.page.side.light': 'Ventana clara',
  'lookStore.page.buy': 'Comprar · {credits}',
  'lookStore.page.wear': 'Ponerlo',
  'lookStore.card.wear': 'Poner {name}',
  'lookStore.card.buy': 'Comprar',
  'lookStore.card.buyName': 'Comprar {name} · {credits}',
  'lookStore.page.worn': 'Puesto ahora',
  'lookStore.page.takeOff': 'Quitarlo',
  'lookStore.page.downloading': 'Llegando a este ordenador…',
  'lookStore.page.fetchFailed': 'No pudo llegar a este ordenador.',
  'lookStore.page.fetchPaused':
    'Las descargas están en pausa por hoy. Llegará cuando vuelvan.',
  'lookStore.page.offSale': 'Ya no se vende. El tuyo sigue siendo tuyo.',
  'lookStore.buy.title': 'Comprar {name}',
  'lookStore.buy.lead':
    'Un look para FluidEQ, tuyo para siempre en cada ordenador donde inicies sesión.',
  'lookStore.buy.keep': 'Tuyo para siempre, en cada ordenador',
  'lookStore.buy.notPlus': 'Esto no es Plus: lo compras una vez y es tuyo.',
  'lookStore.packs.title': 'Consigue créditos para {name}',
  'lookStore.packs.lead':
    '{name} cuesta {price} y tienes {balance}. Con un paquete de créditos te lo quedas, y te sobran muchos para más escenas y looks.',
  'lookStore.buy.use': 'Comprar · {credits}',
  'lookStore.buy.buying': 'Comprando…',
  'lookStore.buy.priceChanged':
    'Su precio acaba de cambiar. Míralo otra vez antes de comprar.',
  'lookStore.buy.gone': 'Este look ya no se vende.',
  'lookStore.yours.title': 'Tuyos',
  'lookStore.yours.lead':
    'Cada look y cada escena que tienes, listos en cada ordenador donde inicies sesión',
  'lookStore.yours.none': 'Los looks y escenas que consigas aparecen aquí.',
  'lookStore.yours.kinds': 'Tipos',
  'lookStore.yours.allKinds': 'Todos los tipos',
  'lookStore.sort.liked': 'Más gustados',
  'lookStore.sort.new': 'Más nuevos',
  'lookStore.liked.lead': 'Lo que más gusta y lo recién llegado',
  'lookStore.liked.eyebrow': 'Más gustados',
  'lookStore.liked.title': 'Lo que más gusta',
  'lookStore.liked.body':
    'Lo más gustado de los últimos 30 días, uno de cada tipo.',
  'lookStore.arrivals.title': 'Recién llegados',
  'lookStore.like.offline':
    'Tu me gusta no se ha guardado. Comprueba la conexión y vuelve a intentarlo.',
  'lookStore.scenes.create': 'Crear escena',
  'lookStore.scenes.createHint': 'Haz una escena tuya en el Studio',
};

export default lookStore;
