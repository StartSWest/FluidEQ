/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The Store (Ivan, 2026-12-11/12): the tab where Scenes stood, with the
 * scenes and the looks that are sold, DSP skins and window themes. A look is
 * got with credits, and is in Plus from its own day (a theme's parts from its
 * theme's, premium 0164); nothing that sounds is sold.
 */
const lookStore = {
  'lookStore.place.featured': 'Featured',
  'lookStore.place.featured.blurb': 'New in the Store',
  'lookStore.place.scenes': 'Scenes',
  'lookStore.place.graphs': 'Graph styles',
  'lookStore.place.graphs.blurb': 'Styles the graph is drawn in',
  'lookStore.place.knobs': 'Knobs',
  'lookStore.place.knobs.blurb': 'Dials for the EQ, the amp and the DSP',
  'lookStore.place.sliders': 'Sliders',
  'lookStore.place.sliders.blurb': 'Handles for every slider',
  'lookStore.place.waves': 'Top waves',
  'lookStore.place.waves.blurb': 'What the title bar draws of the music',
  'lookStore.place.meters': 'Meters',
  'lookStore.place.meters.blurb': 'The output meter beside the EQ',
  'lookStore.waves.lead':
    'The wave the title bar draws of what is playing, in its own colours',
  'lookStore.meters.lead':
    'The output meter in the side bar, in its own form and colours',
  'lookStore.part.wave': 'Top wave',
  'lookStore.part.meter': 'Meter',
  'lookStore.page.what.wave':
    'Changes the wave the title bar draws of the music.',
  'lookStore.page.what.meter': 'Changes the output meter in the side bar.',
  'lookStore.place.rack': 'DSP skins',
  'lookStore.place.rack.blurb': 'The frame and material of every DSP card',
  'lookStore.place.theme': 'Window themes',
  'lookStore.place.theme.blurb': 'The whole window at once',
  'lookStore.place.yours': 'Yours',
  'lookStore.place.yours.blurb': 'Looks and scenes you own, on every computer',
  'lookStore.kind.rack': 'DSP skin',
  'lookStore.kind.theme': 'Window theme',
  'lookStore.kind.newer': 'Newer look',
  'lookStore.newer.chip': 'Needs a newer FluidEQ',
  'lookStore.newer.note':
    'A newer FluidEQ draws this look. Update the app to wear it; it stays yours.',
  'lookStore.brings': 'What it brings',
  'lookStore.part.colours': 'Window colours',
  'lookStore.part.surfaces': 'Window textures',
  'lookStore.part.frame': 'Window frame',
  'lookStore.part.hand': 'Its own numbers, titles and icons',
  'lookStore.part.ornaments': 'Window ornaments',
  'lookStore.part.pet': 'Something for the pet to wear',
  'lookStore.part.amp': 'Compact player',
  'lookStore.part.rack': 'DSP skin',
  'lookStore.part.knob': 'Knob',
  'lookStore.part.slider': 'Slider',
  'lookStore.part.pane': 'Slider pane texture',
  'lookStore.part.graph': 'Graph style',
  'lookStore.featured.title': 'Featured',
  'lookStore.graphs.lead': 'Styles for the graph, moving with the music',
  'lookStore.knobs.lead': 'Dials for the knob EQ, the amp and every DSP card',
  'lookStore.sliders.lead': 'Handles for the EQ’s sliders and every other one',
  'lookStore.rack.lead':
    'The frame and the material of every card of dials on the DSP page',
  'lookStore.theme.lead': 'Colours, DSP skin and controls, worn together',
  'lookStore.default.chip': 'Default theme',
  'lookStore.default.while':
    'The theme FluidEQ opens with: anybody with an account can wear it while it is. Buy it to keep it for good.',
  'lookStore.owned': 'Yours for good',
  'lookStore.plus.included': 'Included in Plus',
  'lookStore.plus.yours': 'In your Plus',
  'lookStore.plus.while':
    'Yours while your Plus lasts. Buy it to keep it for good.',
  'lookStore.plus.joins': 'Joins Plus on {date}',
  'lookStore.plus.joinsIn.one': 'Joins Plus in {count} day',
  'lookStore.plus.joinsIn.few': 'Joins Plus in {count} days',
  'lookStore.plus.joinsIn.many': 'Joins Plus in {count} days',
  'lookStore.plus.joinsIn.other': 'Joins Plus in {count} days',
  'lookStore.plus.soonIn.one':
    'Get it now to keep it for good, or it joins Plus in {count} day.',
  'lookStore.plus.soonIn.few':
    'Get it now to keep it for good, or it joins Plus in {count} days.',
  'lookStore.plus.soonIn.many':
    'Get it now to keep it for good, or it joins Plus in {count} days.',
  'lookStore.plus.soonIn.other':
    'Get it now to keep it for good, or it joins Plus in {count} days.',
  'lookStore.page.plusNote':
    'It is in Plus: with Plus, or its free week, you wear it now. With credits it is yours for good.',
  'lookStore.band.eyebrow': 'Window themes · Plus',
  'lookStore.band.title': 'Every theme, with Plus',
  'lookStore.band.body':
    'They dress the whole window: header, play bar, panes, knobs, sliders, the top wave and the meter. With Plus you wear them all.',
  'lookStore.band.credits': 'Or keep one for good, with credits',
  'lookStore.plusBand.eyebrow': '{kind} · Plus',
  'lookStore.plusBand.title.knob': 'Every knob, with Plus',
  'lookStore.plusBand.title.slider': 'Every slider, with Plus',
  'lookStore.plusBand.title.wave': 'Every top wave, with Plus',
  'lookStore.plusBand.title.meter': 'Every meter, with Plus',
  'lookStore.plusBand.title.rack': 'Every DSP skin, with Plus',
  'lookStore.plusBand.title.graph': 'Every graph style, with Plus',
  'lookStore.plusBand.body':
    'With Plus you wear any of them, and each new one from the day it joins Plus.',
  'lookStore.plusBand.credits':
    'Or keep one for good with credits, from its card.',
  'lookStore.parade.body':
    'The newest scene and the latest of every kind of look, from window themes to meters.',
  'lookStore.parade.scenes': 'See scenes',
  'lookStore.parade.themes': 'See window themes',
  'lookStore.parade.previous': 'Previous',
  'lookStore.parade.next': 'Next',
  'lookStore.band.trialNote': 'No card. It simply ends and nothing is charged.',
  'lookStore.band.previous': 'Previous theme',
  'lookStore.band.next': 'Next theme',
  'lookStore.arrival.title': 'You are wearing {name}',
  'lookStore.arrival.back': 'Back to the Store',
  'lookStore.soon.title': 'Coming soon',
  'lookStore.soon.on': 'Out on {date}',
  'lookStore.soon.yours': 'Yours · arrives on {date}',
  'lookStore.soon.note':
    'Out on {date}. Get it now and it is yours, arriving that day.',
  'lookStore.soon.mine': 'It is yours. It arrives on {date}.',
  'lookStore.plus.soon':
    'Get it now to keep it for good, or it joins Plus on {date}.',
  'lookStore.shelfParade.title.theme': 'The newest window themes',
  'lookStore.shelfParade.title.rack': 'The newest DSP skins',
  'lookStore.shelfParade.title.knob': 'The newest knobs',
  'lookStore.shelfParade.title.slider': 'The newest sliders',
  'lookStore.shelfParade.title.graph': 'The newest graph styles',
  'lookStore.shelfParade.title.wave': 'The newest top waves',
  'lookStore.shelfParade.title.meter': 'The newest meters',
  'lookStore.shelfParade.title.scene': 'The newest scenes',
  'lookStore.shelfParade.body.scene':
    'The latest scenes from FluidEQ and the community, newest first.',
  'lookStore.new': 'New',
  'lookStore.notice.title': 'New in the Store: {name}',
  'lookStore.notice.yours': 'It is in your Plus: wear it now.',
  'lookStore.notice.see': 'See it',
  'lookStore.notice.manyTitle': 'New in the Store ({count})',
  'lookStore.notice.manyMore': '{names} and {count} more',
  'lookStore.notice.seeAll': 'See them',
  'lookStore.open': 'See {name}',
  'lookStore.kind.scene': 'Scene',
  'lookStore.featured.seeAll': 'See all',
  'lookStore.coming.title': 'Looks are on their way',
  'lookStore.coming.body':
    'This shelf fills as soon as the Store opens it. Scenes are ready now.',
  'lookStore.coming.scenes': 'See scenes',
  'lookStore.search': 'Search by name',
  'lookStore.search.clear': 'Clear search',
  'lookStore.failed':
    'The Store could not be reached. Check the connection and try again.',
  'lookStore.retry': 'Try again',
  'lookStore.worn.title': 'Look',
  'lookStore.worn.own': 'FluidEQ’s own',
  'lookStore.worn.choose': 'Choose',
  'lookStore.worn.takeOff': 'Take off {name}',
  'lookStore.worn.themePart': 'Back to {name}’s own',
  'lookStore.worn.themeBrightness': 'Back to {name}’s brightness',
  'lookStore.worn.themeKeepsDark': '{name} keeps the window dark',
  'lookStore.worn.themeKeepsLight': '{name} keeps the window light',
  'lookStore.worn.themeTint': 'Back to {name}’s tint',
  'lookStore.page.back': 'Back',
  'lookStore.page.photos':
    'Pictures of FluidEQ’s own window wearing it. The look comes to your computer once it is yours.',
  'lookStore.page.photo': 'Picture {number} of {count}',
  'lookStore.page.what.theme':
    'One press, and the whole window is somewhere else.',
  'lookStore.page.what.rackWhole':
    "Draws every filter as a device of its own: the DSP's, the Mic's and your games'.",
  'lookStore.page.what.rack':
    'Dresses every card of the DSP: its frame and its material.',
  'lookStore.page.what.knob':
    'Changes every knob: the EQ’s, the amp’s and each effect’s.',
  'lookStore.page.what.slider':
    'Changes the handle of every slider: the EQ’s and each effect’s.',
  'lookStore.page.what.graph':
    'Changes how the EQ graph is drawn: its bars, its colour and its glow.',
  'lookStore.page.sides': 'On your window',
  'lookStore.page.pictures': 'Pictures',
  'lookStore.page.side.dark': 'Dark window',
  'lookStore.page.side.light': 'Light window',
  'lookStore.page.buy': 'Buy · {credits}',
  'lookStore.page.wear': 'Wear it',
  'lookStore.card.wear': 'Wear {name}',
  'lookStore.card.buy': 'Buy',
  'lookStore.card.buyName': 'Buy {name} · {credits}',
  'lookStore.page.worn': 'Worn now',
  'lookStore.page.takeOff': 'Take it off',
  'lookStore.page.downloading': 'Coming to this computer…',
  'lookStore.page.fetchFailed': 'It could not come to this computer.',
  'lookStore.page.fetchPaused':
    'Downloads are paused for today. It comes once they open again.',
  'lookStore.page.offSale': 'No longer sold. Yours stays yours.',
  'lookStore.buy.title': 'Buy {name}',
  'lookStore.buy.lead':
    'A look for FluidEQ, yours for good on every computer you sign in to.',
  'lookStore.buy.keep': 'Yours for good, on every computer',
  'lookStore.buy.notPlus':
    'This is not Plus: you buy it once, and it is yours.',
  'lookStore.packs.title': 'Get credits for {name}',
  'lookStore.packs.lead':
    '{name} costs {price} and you have {balance}. A pack of credits gets it, with plenty left for more scenes and looks.',
  'lookStore.buy.use': 'Buy · {credits}',
  'lookStore.buy.buying': 'Buying…',
  'lookStore.buy.priceChanged':
    'Its price has just changed. Look at it again before you buy.',
  'lookStore.buy.gone': 'This look is no longer sold.',
  'lookStore.yours.title': 'Yours',
  'lookStore.yours.lead':
    'Every look and scene you own, ready on every computer you sign in to',
  'lookStore.yours.none': 'Looks and scenes you get show here.',
  'lookStore.yours.kinds': 'Kinds',
  'lookStore.yours.allKinds': 'All kinds',
  'lookStore.sort.liked': 'Most liked',
  'lookStore.sort.new': 'Newest',
  'lookStore.liked.lead': 'What people like most, and what just arrived',
  'lookStore.liked.eyebrow': 'Most liked',
  'lookStore.liked.title': 'What people like most',
  'lookStore.liked.body':
    'The most liked of the last 30 days, one of each kind.',
  'lookStore.arrivals.title': 'Just arrived',
  'lookStore.like.offline':
    'Your like was not saved. Check your connection and try again.',
  'lookStore.scenes.create': 'Create scene',
  'lookStore.scenes.createHint': 'Make a scene of your own in the Studio',
};

export default lookStore;
