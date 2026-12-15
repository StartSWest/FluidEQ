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
  'lookStore.place.yours.blurb': 'Ihre Looks, auf jedem Computer',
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
  'lookStore.owned': 'Für immer Ihres',
  'lookStore.plus.included': 'In Plus enthalten',
  'lookStore.plus.yours': 'In Ihrem Plus',
  'lookStore.plus.while':
    'Ihres, solange Ihr Plus läuft. Kaufen Sie es, um es für immer zu behalten.',
  'lookStore.plus.members':
    'Plus-Mitglieder tragen es, solange ihr Plus läuft.',
  'lookStore.plus.joins': 'Ab {date} in Plus',
  'lookStore.plus.soon':
    'Kaufen Sie es jetzt, um es für immer zu behalten, oder es kommt am {date} zu Plus.',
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
  'lookStore.failed':
    'Der Shop ist nicht erreichbar. Prüfen Sie die Verbindung und versuchen Sie es erneut.',
  'lookStore.retry': 'Erneut versuchen',
  'lookStore.worn.title': 'Aussehen',
  'lookStore.worn.own': 'FluidEQs eigenes',
  'lookStore.worn.choose': 'Auswählen',
  'lookStore.worn.takeOff': '{name} ablegen',
  'lookStore.worn.themeBrightness': 'Zurück zur Helligkeit von {name}',
  'lookStore.worn.themeTint': 'Zurück zum Farbton von {name}',
  'lookStore.page.back': 'Zurück',
  'lookStore.page.photos':
    'Bilder von FluidEQs eigenem Fenster mit diesem Look. Der Look kommt auf Ihren Computer, sobald er Ihnen gehört.',
  'lookStore.page.photo': 'Bild {number} von {count}',
  'lookStore.page.what.theme':
    'Das ganze Fenster auf einmal: seine Farben, seine Oberflächen und alles, was es mitbringt.',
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
    'Jeder Look, den Sie haben, bereit auf jedem Computer, auf dem Sie sich anmelden',
  'lookStore.yours.none': 'Looks, die Sie erhalten, erscheinen hier.',
  'lookStore.scenes.create': 'Szene erstellen',
  'lookStore.scenes.createHint': 'Eine eigene Szene im Studio erstellen',
};

export default lookStore;
