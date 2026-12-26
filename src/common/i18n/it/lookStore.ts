/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/** The Store's looks; see `../en/lookStore.ts`. */
const lookStore = {
  'lookStore.place.featured': 'In evidenza',
  'lookStore.place.featured.blurb': 'Novità nel Negozio',
  'lookStore.place.scenes': 'Scene',
  'lookStore.place.graphs': 'Stili del grafico',
  'lookStore.place.graphs.blurb': 'Gli stili con cui è disegnato il grafico',
  'lookStore.place.knobs': 'Manopole',
  'lookStore.place.knobs.blurb': 'Manopole per l’EQ, l’amplificatore e il DSP',
  'lookStore.place.sliders': 'Cursori',
  'lookStore.place.sliders.blurb': 'Impugnature per ogni cursore',
  'lookStore.place.waves': 'Onde in alto',
  'lookStore.place.waves.blurb':
    'Ciò che la barra del titolo disegna della musica',
  'lookStore.place.meters': 'Misuratori',
  'lookStore.place.meters.blurb': 'Il misuratore di uscita accanto all’EQ',
  'lookStore.waves.lead':
    'L’onda che la barra del titolo disegna di ciò che suona, nei suoi colori',
  'lookStore.meters.lead':
    'Il misuratore di uscita della barra laterale, nella sua forma e nei suoi colori',
  'lookStore.part.wave': 'Onda in alto',
  'lookStore.part.meter': 'Misuratore',
  'lookStore.page.what.wave':
    'Cambia l’onda che la barra del titolo disegna della musica.',
  'lookStore.page.what.meter':
    'Cambia il misuratore di uscita della barra laterale.',
  'lookStore.place.rack': 'Skin DSP',
  'lookStore.place.rack.blurb': 'La cornice e il materiale di ogni scheda DSP',
  'lookStore.place.theme': 'Temi della finestra',
  'lookStore.place.theme.blurb': 'Tutta la finestra in un colpo',
  'lookStore.place.yours': 'Tuoi',
  'lookStore.place.yours.blurb': 'I tuoi look e le tue scene, su ogni computer',
  'lookStore.kind.rack': 'Skin DSP',
  'lookStore.kind.theme': 'Tema della finestra',
  'lookStore.kind.newer': 'Look più recente',
  'lookStore.newer.chip': 'Serve un FluidEQ più recente',
  'lookStore.newer.note':
    'Questo look lo disegna un FluidEQ più recente. Aggiorna l’app per indossarlo; resta tuo.',
  'lookStore.brings': 'Cosa porta',
  'lookStore.part.colours': 'Colori della finestra',
  'lookStore.part.surfaces': 'Texture della finestra',
  'lookStore.part.frame': 'Cornice della finestra',
  'lookStore.part.hand': 'Numeri, titoli e icone propri',
  'lookStore.part.ornaments': 'Decorazioni della finestra',
  'lookStore.part.pet': 'Qualcosa da far indossare alla mascotte',
  'lookStore.part.amp': 'Lettore compatto',
  'lookStore.part.rack': 'Skin DSP',
  'lookStore.part.knob': 'Manopola',
  'lookStore.part.slider': 'Cursore',
  'lookStore.part.pane': 'Texture dietro i cursori',
  'lookStore.part.graph': 'Stile del grafico',
  'lookStore.featured.title': 'In evidenza',
  'lookStore.graphs.lead': 'Stili per il grafico, che si muovono con la musica',
  'lookStore.knobs.lead':
    'Manopole per l’EQ a manopole, l’amplificatore e ogni scheda DSP',
  'lookStore.sliders.lead':
    'Impugnature per i cursori dell’EQ e tutti gli altri',
  'lookStore.rack.lead':
    'La cornice e il materiale di ogni scheda di manopole nella pagina DSP',
  'lookStore.theme.lead': 'Colori, skin DSP e controlli, indossati insieme',
  'lookStore.default.chip': 'Tema predefinito',
  'lookStore.default.while':
    'Il tema con cui si apre FluidEQ: chiunque abbia un account può indossarlo finché lo è. Compralo per tenerlo per sempre.',
  'lookStore.owned': 'Tuo per sempre',
  'lookStore.plus.included': 'Incluso in Plus',
  'lookStore.plus.yours': 'Nel tuo Plus',
  'lookStore.plus.while':
    'Tuo finché dura il tuo Plus. Compralo per tenerlo per sempre.',
  'lookStore.plus.joins': 'Entra in Plus il {date}',
  'lookStore.plus.joinsIn.one': 'Entra in Plus tra {count} giorno',
  'lookStore.plus.joinsIn.few': 'Entra in Plus tra {count} giorni',
  'lookStore.plus.joinsIn.many': 'Entra in Plus tra {count} giorni',
  'lookStore.plus.joinsIn.other': 'Entra in Plus tra {count} giorni',
  'lookStore.plus.soonIn.one':
    'Prendilo ora ed è tuo per sempre, oppure entra in Plus tra {count} giorno.',
  'lookStore.plus.soonIn.few':
    'Prendilo ora ed è tuo per sempre, oppure entra in Plus tra {count} giorni.',
  'lookStore.plus.soonIn.many':
    'Prendilo ora ed è tuo per sempre, oppure entra in Plus tra {count} giorni.',
  'lookStore.plus.soonIn.other':
    'Prendilo ora ed è tuo per sempre, oppure entra in Plus tra {count} giorni.',
  'lookStore.page.plusNote':
    'È in Plus: con Plus, o con la sua settimana gratuita, lo indossi subito. Con i crediti è tuo per sempre.',
  'lookStore.band.eyebrow': 'Temi della finestra · Plus',
  'lookStore.band.title': 'Tutti i temi, con Plus',
  'lookStore.band.body':
    'Vestono tutta la finestra: intestazione, barra, pannelli, manopole, cursori, l’onda in alto e il misuratore. Con Plus li indossi tutti.',
  'lookStore.band.credits': 'Oppure tienine uno per sempre, con i crediti',
  'lookStore.plusBand.eyebrow': '{kind} · Plus',
  'lookStore.plusBand.title.knob': 'Tutte le manopole, con Plus',
  'lookStore.plusBand.title.slider': 'Tutti i cursori, con Plus',
  'lookStore.plusBand.title.wave': 'Tutte le onde in alto, con Plus',
  'lookStore.plusBand.title.meter': 'Tutti i misuratori, con Plus',
  'lookStore.plusBand.title.rack': 'Tutte le skin DSP, con Plus',
  'lookStore.plusBand.title.graph': 'Tutti gli stili del grafico, con Plus',
  'lookStore.plusBand.body':
    'Con Plus è tutto tuo, e ogni novità dal giorno in cui entra in Plus.',
  'lookStore.plusBand.credits':
    'Oppure compra per sempre con i crediti, da ogni scheda.',
  'lookStore.parade.body':
    'La scena più nuova e l’ultima novità di ogni tipo di look, dai temi della finestra ai misuratori.',
  'lookStore.parade.scenes': 'Vedi le scene',
  'lookStore.parade.themes': 'Vedi i temi della finestra',
  'lookStore.parade.previous': 'Precedente',
  'lookStore.parade.next': 'Successivo',
  'lookStore.band.trialNote':
    'Senza carta. Finisce da sola e non si paga nulla.',
  'lookStore.band.previous': 'Tema precedente',
  'lookStore.band.next': 'Tema successivo',
  'lookStore.arrival.title': 'Stai usando {name}',
  'lookStore.arrival.back': 'Torna al Negozio',
  'lookStore.soon.title': 'Presto in arrivo',
  'lookStore.soon.on': 'Esce il {date}',
  'lookStore.soon.yours': 'Tuo · arriva il {date}',
  'lookStore.soon.note':
    'Esce il {date}. Se lo prendi ora è tuo e arriva quel giorno.',
  'lookStore.soon.mine': 'È tuo. Arriva il {date}.',
  'lookStore.plus.soon':
    'Compralo ora per tenerlo per sempre, oppure entra in Plus il {date}.',
  'lookStore.shelfParade.title.theme': 'I temi della finestra più recenti',
  'lookStore.shelfParade.title.rack': 'Le skin DSP più recenti',
  'lookStore.shelfParade.title.knob': 'Le manopole più recenti',
  'lookStore.shelfParade.title.slider': 'I cursori più recenti',
  'lookStore.shelfParade.title.graph': 'Gli stili del grafico più recenti',
  'lookStore.shelfParade.title.wave': 'Le onde in alto più recenti',
  'lookStore.shelfParade.title.meter': 'I misuratori più recenti',
  'lookStore.shelfParade.title.scene': 'Le scene più recenti',
  'lookStore.shelfParade.body.scene':
    'Le ultime scene di FluidEQ e della community, prima le più recenti.',
  'lookStore.new': 'Nuovo',
  'lookStore.notice.title': 'Nuovo nel Negozio: {name}',
  'lookStore.notice.yours': 'È nel tuo Plus: usalo subito.',
  'lookStore.notice.see': 'Vedilo',
  'lookStore.notice.manyTitle': 'Novità nello Store ({count})',
  'lookStore.notice.manyMore': '{names} e altri {count}',
  'lookStore.notice.seeAll': 'Vederli',
  'lookStore.open': 'Vedi {name}',
  'lookStore.kind.scene': 'Scena',
  'lookStore.featured.seeAll': 'Vedi tutti',
  'lookStore.coming.title': 'I look stanno arrivando',
  'lookStore.coming.body':
    'Questo scaffale si riempie appena il Negozio lo apre. Le scene ci sono già.',
  'lookStore.coming.scenes': 'Vedi le scene',
  'lookStore.search': 'Cerca per nome',
  'lookStore.search.clear': 'Cancella la ricerca',
  'lookStore.failed':
    'Impossibile raggiungere il Negozio. Controlla la connessione e riprova.',
  'lookStore.retry': 'Riprova',
  'lookStore.worn.title': 'Aspetto',
  'lookStore.worn.own': 'Quello di FluidEQ',
  'lookStore.worn.choose': 'Scegli',
  'lookStore.worn.takeOff': 'Togli {name}',
  'lookStore.worn.themePart': 'Torna a quello di {name}',
  'lookStore.worn.themeBrightness': 'Torna alla luminosità di {name}',
  'lookStore.worn.themeKeepsDark': '{name} mantiene la finestra scura',
  'lookStore.worn.themeKeepsLight': '{name} mantiene la finestra chiara',
  'lookStore.worn.themeTint': 'Torna alla tinta di {name}',
  'lookStore.page.back': 'Indietro',
  'lookStore.page.photos':
    'Immagini della finestra di FluidEQ che lo indossa. Il look arriva sul tuo computer quando è tuo.',
  'lookStore.page.photo': 'Immagine {number} di {count}',
  'lookStore.page.what.theme': 'Un clic, e tutta la finestra è altrove.',
  'lookStore.page.what.rackWhole':
    'Disegna ogni filtro come un apparecchio a sé: quelli del DSP, del microfono e dei tuoi giochi.',
  'lookStore.page.what.rack':
    'Veste ogni scheda del DSP: la cornice e il materiale.',
  'lookStore.page.what.knob':
    'Cambia tutte le manopole: quelle dell’EQ, dell’amplificatore e di ogni effetto.',
  'lookStore.page.what.slider':
    'Cambia la maniglia di ogni cursore: quelli dell’EQ e di ogni effetto.',
  'lookStore.page.what.graph':
    'Cambia come viene disegnato il grafico dell’EQ: le barre, il colore e il bagliore.',
  'lookStore.page.sides': 'Nella tua finestra',
  'lookStore.page.pictures': 'Immagini',
  'lookStore.page.side.dark': 'Finestra scura',
  'lookStore.page.side.light': 'Finestra chiara',
  'lookStore.page.buy': 'Compra · {credits}',
  'lookStore.page.wear': 'Indossalo',
  'lookStore.card.wear': 'Indossa {name}',
  'lookStore.card.buy': 'Compra',
  'lookStore.card.buyName': 'Compra {name} · {credits}',
  'lookStore.page.worn': 'Indossato ora',
  'lookStore.page.takeOff': 'Toglilo',
  'lookStore.page.downloading': 'Sta arrivando su questo computer…',
  'lookStore.page.fetchFailed':
    'Non è riuscito ad arrivare su questo computer.',
  'lookStore.page.fetchPaused':
    'I download sono in pausa per oggi. Arriverà appena riprendono.',
  'lookStore.page.offSale': 'Non è più in vendita. Il tuo resta tuo.',
  'lookStore.buy.title': 'Compra {name}',
  'lookStore.buy.lead':
    'Un look per FluidEQ, tuo per sempre su ogni computer in cui accedi.',
  'lookStore.buy.keep': 'Tuo per sempre, su ogni computer',
  'lookStore.buy.notPlus': 'Questo non è Plus: lo compri una volta ed è tuo.',
  'lookStore.packs.title': 'Crediti per {name}',
  'lookStore.packs.lead':
    '{name} costa {price} e hai {balance}. Con un pacchetto di crediti lo prendi, e te ne restano molti per altre scene e look.',
  'lookStore.buy.use': 'Compra · {credits}',
  'lookStore.buy.buying': 'Acquisto…',
  'lookStore.buy.priceChanged':
    'Il prezzo è appena cambiato. Guardalo di nuovo prima di comprare.',
  'lookStore.buy.gone': 'Questo look non è più in vendita.',
  'lookStore.yours.title': 'Tuoi',
  'lookStore.yours.lead':
    'Ogni look e ogni scena che hai, pronti su ogni computer in cui accedi',
  'lookStore.yours.none': 'I look e le scene che ottieni compaiono qui.',
  'lookStore.yours.kinds': 'Tipi',
  'lookStore.yours.allKinds': 'Tutti i tipi',
  'lookStore.sort.liked': 'Più apprezzati',
  'lookStore.sort.new': 'Più recenti',
  'lookStore.liked.lead': 'Quello che piace di più e le ultime novità',
  'lookStore.liked.eyebrow': 'Più apprezzati',
  'lookStore.liked.title': 'Quello che piace di più',
  'lookStore.liked.body':
    'I più apprezzati degli ultimi 30 giorni, uno per tipo.',
  'lookStore.arrivals.title': 'Appena arrivati',
  'lookStore.like.offline':
    'Il tuo mi piace non è stato salvato. Controlla la connessione e riprova.',
  'lookStore.scenes.create': 'Crea scena',
  'lookStore.scenes.createHint': 'Crea una scena tua nello Studio',
};

export default lookStore;
