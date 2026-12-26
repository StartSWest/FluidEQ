/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/** The Store's looks; see `../en/lookStore.ts`. */
const lookStore = {
  'lookStore.place.featured': 'Empfohlen',
  'lookStore.place.featured.blurb': 'Neu im Shop',
  'lookStore.place.scenes': 'Szenen',
  'lookStore.place.graphs': 'Diagrammstile',
  'lookStore.place.graphs.blurb':
    'Stile, in denen das Diagramm gezeichnet wird',
  'lookStore.place.knobs': 'Drehregler',
  'lookStore.place.knobs.blurb': 'Regler für EQ, Verstärker und DSP',
  'lookStore.place.sliders': 'Schieberegler',
  'lookStore.place.sliders.blurb': 'Griffe für jeden Schieberegler',
  'lookStore.place.waves': 'Obere Wellen',
  'lookStore.place.waves.blurb': 'Was die Titelleiste von der Musik zeichnet',
  'lookStore.place.meters': 'Pegelanzeigen',
  'lookStore.place.meters.blurb': 'Die Ausgangspegelanzeige neben dem EQ',
  'lookStore.waves.lead':
    'Die Welle, die die Titelleiste von der laufenden Musik zeichnet, in eigenen Farben',
  'lookStore.meters.lead':
    'Die Ausgangspegelanzeige in der Seitenleiste, in eigener Form und Farbe',
  'lookStore.part.wave': 'Obere Welle',
  'lookStore.part.meter': 'Pegelanzeige',
  'lookStore.page.what.wave':
    'Ändert die Welle, die die Titelleiste von der Musik zeichnet.',
  'lookStore.page.what.meter':
    'Ändert die Ausgangspegelanzeige in der Seitenleiste.',
  'lookStore.place.rack': 'DSP-Skins',
  'lookStore.place.rack.blurb': 'Rahmen und Material jeder DSP-Karte',
  'lookStore.place.theme': 'Fensterthemen',
  'lookStore.place.theme.blurb': 'Das ganze Fenster auf einmal',
  'lookStore.place.yours': 'Ihre',
  'lookStore.place.yours.blurb': 'Ihre Looks und Szenen, auf jedem Computer',
  'lookStore.kind.rack': 'DSP-Skin',
  'lookStore.kind.theme': 'Fensterthema',
  'lookStore.kind.newer': 'Neuerer Look',
  'lookStore.newer.chip': 'Braucht ein neueres FluidEQ',
  'lookStore.newer.note':
    'Diesen Look zeichnet ein neueres FluidEQ. Aktualisieren Sie die App, um ihn anzulegen; er bleibt Ihrer.',
  'lookStore.brings': 'Was er mitbringt',
  'lookStore.part.colours': 'Fensterfarben',
  'lookStore.part.surfaces': 'Fenstertexturen',
  'lookStore.part.frame': 'Fensterrahmen',
  'lookStore.part.hand': 'Eigene Zahlen, Titel und Symbole',
  'lookStore.part.ornaments': 'Fensterschmuck',
  'lookStore.part.pet': 'Etwas zum Anziehen für das Tier',
  'lookStore.part.amp': 'Kompakter Player',
  'lookStore.part.rack': 'DSP-Skin',
  'lookStore.part.knob': 'Drehregler',
  'lookStore.part.slider': 'Schieberegler',
  'lookStore.part.pane': 'Textur hinter den Schiebereglern',
  'lookStore.part.graph': 'Diagrammstil',
  'lookStore.featured.title': 'Empfohlen',
  'lookStore.graphs.lead':
    'Stile für das Diagramm, die sich mit der Musik bewegen',
  'lookStore.knobs.lead':
    'Regler für den Knopf-EQ, den Verstärker und jede DSP-Karte',
  'lookStore.sliders.lead':
    'Griffe für die Schieberegler des EQ und alle anderen',
  'lookStore.rack.lead':
    'Rahmen und Material jeder Reglerkarte auf der DSP-Seite',
  'lookStore.theme.lead': 'Farben, DSP-Skin und Regler, zusammen getragen',
  'lookStore.default.chip': 'Standarddesign',
  'lookStore.default.while':
    'Das Design, mit dem FluidEQ startet: Mit einem Konto können Sie es tragen, solange es das ist. Kaufen Sie es, um es für immer zu behalten.',
  'lookStore.owned': 'Für immer Ihres',
  'lookStore.plus.included': 'In Plus enthalten',
  'lookStore.plus.yours': 'In Ihrem Plus',
  'lookStore.plus.while':
    'Ihres, solange Ihr Plus läuft. Kaufen Sie es, um es für immer zu behalten.',
  'lookStore.plus.joins': 'Ab {date} in Plus',
  'lookStore.plus.joinsIn.one': 'In {count} Tag in Plus',
  'lookStore.plus.joinsIn.few': 'In {count} Tagen in Plus',
  'lookStore.plus.joinsIn.many': 'In {count} Tagen in Plus',
  'lookStore.plus.joinsIn.other': 'In {count} Tagen in Plus',
  'lookStore.plus.soonIn.one':
    'Holen Sie es jetzt und es gehört Ihnen für immer, oder es kommt in {count} Tag zu Plus.',
  'lookStore.plus.soonIn.few':
    'Holen Sie es jetzt und es gehört Ihnen für immer, oder es kommt in {count} Tagen zu Plus.',
  'lookStore.plus.soonIn.many':
    'Holen Sie es jetzt und es gehört Ihnen für immer, oder es kommt in {count} Tagen zu Plus.',
  'lookStore.plus.soonIn.other':
    'Holen Sie es jetzt und es gehört Ihnen für immer, oder es kommt in {count} Tagen zu Plus.',
  'lookStore.page.plusNote':
    'Es ist in Plus: Mit Plus oder seiner kostenlosen Woche tragen Sie es sofort. Mit Credits gehört es Ihnen für immer.',
  'lookStore.band.eyebrow': 'Fensterthemen · Plus',
  'lookStore.band.title': 'Alle Themen, mit Plus',
  'lookStore.band.body':
    'Sie kleiden das ganze Fenster: Kopfzeile, Leiste, Bereiche, Regler, Schieber, die obere Welle und die Pegelanzeige. Mit Plus tragen Sie sie alle.',
  'lookStore.band.credits': 'Oder behalten Sie eines für immer, mit Credits',
  'lookStore.plusBand.eyebrow': '{kind} · Plus',
  'lookStore.plusBand.title.knob': 'Alle Drehregler, mit Plus',
  'lookStore.plusBand.title.slider': 'Alle Schieberegler, mit Plus',
  'lookStore.plusBand.title.wave': 'Alle oberen Wellen, mit Plus',
  'lookStore.plusBand.title.meter': 'Alle Pegelanzeigen, mit Plus',
  'lookStore.plusBand.title.rack': 'Alle DSP-Skins, mit Plus',
  'lookStore.plusBand.title.graph': 'Alle Diagrammstile, mit Plus',
  'lookStore.plusBand.body':
    'Mit Plus gehört Ihnen alles, und jede Neuheit ab dem Tag, an dem sie zu Plus kommt.',
  'lookStore.plusBand.credits':
    'Oder kaufen Sie für immer mit Credits, über die jeweilige Karte.',
  'lookStore.parade.body':
    'Die neueste Szene und das Neueste jeder Art von Look, von Fensterthemen bis zu Pegelanzeigen.',
  'lookStore.parade.scenes': 'Szenen ansehen',
  'lookStore.parade.themes': 'Fensterthemen ansehen',
  'lookStore.parade.previous': 'Zurück',
  'lookStore.parade.next': 'Weiter',
  'lookStore.band.trialNote':
    'Ohne Karte. Sie endet von selbst und es wird nichts berechnet.',
  'lookStore.band.previous': 'Vorheriges Thema',
  'lookStore.band.next': 'Nächstes Thema',
  'lookStore.arrival.title': 'Sie tragen {name}',
  'lookStore.arrival.back': 'Zurück zum Shop',
  'lookStore.soon.title': 'Demnächst',
  'lookStore.soon.on': 'Erscheint am {date}',
  'lookStore.soon.yours': 'Ihrer · kommt am {date}',
  'lookStore.soon.note':
    'Erscheint am {date}. Holen Sie es jetzt, gehört es Ihnen und kommt an diesem Tag.',
  'lookStore.soon.mine': 'Es gehört Ihnen. Es kommt am {date}.',
  'lookStore.plus.soon':
    'Kaufen Sie es jetzt, um es für immer zu behalten, oder es kommt am {date} zu Plus.',
  'lookStore.shelfParade.title.theme': 'Die neuesten Fensterthemen',
  'lookStore.shelfParade.title.rack': 'Die neuesten DSP-Skins',
  'lookStore.shelfParade.title.knob': 'Die neuesten Drehregler',
  'lookStore.shelfParade.title.slider': 'Die neuesten Schieberegler',
  'lookStore.shelfParade.title.graph': 'Die neuesten Diagrammstile',
  'lookStore.shelfParade.title.wave': 'Die neuesten oberen Wellen',
  'lookStore.shelfParade.title.meter': 'Die neuesten Pegelanzeigen',
  'lookStore.shelfParade.title.scene': 'Die neuesten Szenen',
  'lookStore.shelfParade.body.scene':
    'Die jüngsten Szenen von FluidEQ und der Community, die neuesten zuerst.',
  'lookStore.new': 'Neu',
  'lookStore.notice.title': 'Neu im Shop: {name}',
  'lookStore.notice.yours': 'Es ist in Ihrem Plus: Tragen Sie es jetzt.',
  'lookStore.notice.see': 'Ansehen',
  'lookStore.notice.manyTitle': 'Neu im Store ({count})',
  'lookStore.notice.manyMore': '{names} und {count} weitere',
  'lookStore.notice.seeAll': 'Ansehen',
  'lookStore.open': '{name} ansehen',
  'lookStore.kind.scene': 'Szene',
  'lookStore.featured.seeAll': 'Alle ansehen',
  'lookStore.coming.title': 'Looks sind unterwegs',
  'lookStore.coming.body':
    'Dieses Regal füllt sich, sobald der Shop es öffnet. Szenen gibt es schon jetzt.',
  'lookStore.coming.scenes': 'Szenen ansehen',
  'lookStore.search': 'Nach Namen suchen',
  'lookStore.search.clear': 'Suche löschen',
  'lookStore.failed':
    'Der Shop ist nicht erreichbar. Prüfen Sie die Verbindung und versuchen Sie es erneut.',
  'lookStore.retry': 'Erneut versuchen',
  'lookStore.worn.title': 'Aussehen',
  'lookStore.worn.own': 'FluidEQs eigenes',
  'lookStore.worn.choose': 'Auswählen',
  'lookStore.worn.takeOff': '{name} ablegen',
  'lookStore.worn.themePart': 'Zurück zu {name}',
  'lookStore.worn.themeBrightness': 'Zurück zur Helligkeit von {name}',
  'lookStore.worn.themeKeepsDark': '{name} hält das Fenster dunkel',
  'lookStore.worn.themeKeepsLight': '{name} hält das Fenster hell',
  'lookStore.worn.themeTint': 'Zurück zum Farbton von {name}',
  'lookStore.page.back': 'Zurück',
  'lookStore.page.photos':
    'Bilder von FluidEQs eigenem Fenster mit diesem Look. Der Look kommt auf Ihren Computer, sobald er Ihnen gehört.',
  'lookStore.page.photo': 'Bild {number} von {count}',
  'lookStore.page.what.theme': 'Ein Klick, und das ganze Fenster ist woanders.',
  'lookStore.page.what.rackWhole':
    'Zeichnet jeden Filter als eigenes Gerät: die des DSP, des Mikrofons und Ihrer Spiele.',
  'lookStore.page.what.rack':
    'Kleidet jede Karte des DSP ein: ihren Rahmen und ihr Material.',
  'lookStore.page.what.knob':
    'Ändert jeden Drehregler: die des EQ, des Verstärkers und jedes Effekts.',
  'lookStore.page.what.slider':
    'Ändert den Griff jedes Schiebereglers: die des EQ und jedes Effekts.',
  'lookStore.page.what.graph':
    'Ändert, wie der EQ-Graph gezeichnet wird: seine Balken, seine Farbe und sein Leuchten.',
  'lookStore.page.sides': 'In Ihrem Fenster',
  'lookStore.page.pictures': 'Bilder',
  'lookStore.page.side.dark': 'Dunkles Fenster',
  'lookStore.page.side.light': 'Helles Fenster',
  'lookStore.page.buy': 'Kaufen · {credits}',
  'lookStore.page.wear': 'Anlegen',
  'lookStore.card.wear': '{name} anlegen',
  'lookStore.card.buy': 'Kaufen',
  'lookStore.card.buyName': '{name} kaufen · {credits}',
  'lookStore.page.worn': 'Gerade angelegt',
  'lookStore.page.takeOff': 'Ablegen',
  'lookStore.page.downloading': 'Kommt auf diesen Computer…',
  'lookStore.page.fetchFailed': 'Es konnte nicht auf diesen Computer kommen.',
  'lookStore.page.fetchPaused':
    'Downloads sind für heute pausiert. Es kommt, sobald sie wieder möglich sind.',
  'lookStore.page.offSale': 'Wird nicht mehr verkauft. Ihrer bleibt Ihrer.',
  'lookStore.buy.title': '{name} kaufen',
  'lookStore.buy.lead':
    'Ein Look für FluidEQ, für immer Ihres auf jedem Computer, auf dem Sie sich anmelden.',
  'lookStore.buy.keep': 'Für immer Ihres, auf jedem Computer',
  'lookStore.buy.notPlus':
    'Das ist nicht Plus: Sie kaufen es einmal, und es gehört Ihnen.',
  'lookStore.packs.title': 'Credits für {name}',
  'lookStore.packs.lead':
    '{name} kostet {price}, Sie haben {balance}. Mit einem Credit-Paket holen Sie es sich und behalten noch viel für weitere Szenen und Looks.',
  'lookStore.buy.use': 'Kaufen · {credits}',
  'lookStore.buy.buying': 'Wird gekauft…',
  'lookStore.buy.priceChanged':
    'Der Preis hat sich gerade geändert. Sehen Sie ihn sich vor dem Kauf noch einmal an.',
  'lookStore.buy.gone': 'Dieser Look wird nicht mehr verkauft.',
  'lookStore.yours.title': 'Ihre',
  'lookStore.yours.lead':
    'Jeder Look und jede Szene, die Ihnen gehören, bereit auf jedem Computer, auf dem Sie sich anmelden',
  'lookStore.yours.none':
    'Looks und Szenen, die Sie erhalten, erscheinen hier.',
  'lookStore.yours.kinds': 'Arten',
  'lookStore.yours.allKinds': 'Alle Arten',
  'lookStore.sort.liked': 'Beliebteste',
  'lookStore.sort.new': 'Neueste',
  'lookStore.liked.lead': 'Was am besten gefällt und was gerade neu ist',
  'lookStore.liked.eyebrow': 'Am beliebtesten',
  'lookStore.liked.title': 'Was am besten gefällt',
  'lookStore.liked.body':
    'Die beliebtesten der letzten 30 Tage, je einer pro Art.',
  'lookStore.arrivals.title': 'Gerade eingetroffen',
  'lookStore.like.offline':
    'Ihr „Gefällt mir“ wurde nicht gespeichert. Prüfen Sie die Verbindung und versuchen Sie es erneut.',
  'lookStore.scenes.create': 'Szene erstellen',
  'lookStore.scenes.createHint': 'Eine eigene Szene im Studio erstellen',
};

export default lookStore;
