/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * Smart EQ makes a whole preset: FluidEQ measures a record and builds its
 * curve and filters by its own rules, with no AI (soundChat/SmartEqPane.tsx).
 */
const smartPreset = {
  'smartPreset.title': 'Smart EQ',
  'smartPreset.label': 'Smart EQ: a preset made by FluidEQ',
  'smartPreset.sides': 'Who tunes',
  'smartPreset.where': 'FluidEQ’s own rules · no AI',
  'smartPreset.noAi': 'No AI? Smart EQ makes the preset',
  'smartPreset.row.key': 'no AI',
  'smartPreset.row.hint':
    'FluidEQ measures it and makes a whole preset for it, by its own rules',
  'smartPreset.empty.title': 'A whole preset for a record, made by FluidEQ.',
  'smartPreset.empty.body':
    'It measures the record, reads its style and sets the curve and the filters for it. Nothing to type, no AI.',
  'smartPreset.empty.playing': 'The song that is playing',
  'smartPreset.empty.playingNone': 'Play a song from your Library',
  'smartPreset.empty.library':
    'Or right-click a song or an album in the Library and choose Smart EQ.',
  'smartPreset.empty.fine':
    'Made from measurements of your own files and FluidEQ’s genre presets. For words such as “less harsh”, use Tune with AI.',
  'smartPreset.step.measure': 'Measure the record',
  'smartPreset.step.style': 'Read its style',
  'smartPreset.step.build': 'Build the curve and the filters',
  'smartPreset.step.check': 'Check it on its songs',
  'smartPreset.progress.starting': 'Starting to measure',
  'smartPreset.progress.building': 'Building the preset',
  'smartPreset.progress.checking': 'Checking on {title}',
  'smartPreset.measured.songs': '{count} of {total} songs',
  'smartPreset.style.label': 'Style',
  'smartPreset.style.none': 'No style',
  'smartPreset.style.noneHint': 'Made from the measurement alone',
  'smartPreset.style.hint': 'The genre preset this one starts from',
  'smartPreset.style.fromTags': 'Read from the record’s tags',
  'smartPreset.style.fromYou': 'Chosen by you',
  'smartPreset.style.fromNone':
    'No genre in its tags: made from the measurement alone',
  'smartPreset.retouch.tone': 'Tone',
  'smartPreset.retouch.warmer': 'Warmer',
  'smartPreset.retouch.brighter': 'Brighter',
  'smartPreset.retouch.bass': 'Bass',
  'smartPreset.retouch.lessBass': 'Less bass',
  'smartPreset.retouch.moreBass': 'More bass',
  'smartPreset.retouch.strength': 'Strength',
  'smartPreset.retouch.gentler': 'Gentler',
  'smartPreset.retouch.stronger': 'Stronger',
  'smartPreset.retouch.note':
    'Each retouch makes the preset again and checks it.',
  'smartPreset.why.excess': '{db} dB over the balance here on this record.',
  'smartPreset.why.lack': '{db} dB under the balance here on this record.',
  'smartPreset.why.retouch': 'Your retouch: {name}.',
  'smartPreset.why.style': "This style's own Texture.",
  'smartPreset.why.styleHalved':
    "This style's Texture, at half: the record is limited hard.",
  'smartPreset.why.wide':
    'Already wide: the sides are {db} dB under the centre. Nothing more is widened.',
  'smartPreset.why.bright':
    'The top is already {db} dB over the balance: no harmonics added.',
  'smartPreset.why.deep':
    'The bottom is already {db} dB over the balance: no bass generated.',
  'smartPreset.why.sibilant':
    'The S region stands {db} dB over the presence under it.',
  'smartPreset.why.louder':
    'It came out {lu} LU louder than your sound: taken back.',
  'smartPreset.why.quieter':
    'It came out {lu} LU quieter than your sound: given back.',
  'smartPreset.why.peak': 'It peaked at {dbtp} dBTP: the ceiling was lowered.',
  'smartPreset.note.missed': 'Could not be opened: {titles}.',
  'smartPreset.note.unjudged':
    'Too little sound to judge the tone: the curve is the style’s own.',
  'smartPreset.note.compromise':
    'Its songs are up to {db} dB apart: one preset for all of them is a compromise.',
  'smartPreset.note.asItIs':
    'This record sits on the balance: the style’s preset fits it as it is.',
  'smartPreset.failed.notFound': 'That record is not in the Library any more.',
  'smartPreset.failed.noHost':
    'FluidEQ’s player could not be started to measure with.',
  'smartPreset.failed.unreadable':
    'Its files could not be opened: they may have moved.',
  'smartPreset.failed.cancelled': 'Cancelled. Nothing was changed.',
  'smartPreset.failed.failed': 'The measurement did not finish.',
  'smartPreset.again': 'Try again',
  'smartPreset.auto.make': 'Tune with Smart EQ',
  'smartPreset.auto.hint':
    'Measures the record and builds a whole preset for it: curve and filters. No AI.',
  'smartPreset.auto.album': 'Its album',
  'smartPreset.graph.measuring': 'measuring {percent}%',
  'smartPreset.graph.checking': 'checking the preset',
  'smartPreset.graph.done': 'draft playing',
} as const;

export default smartPreset;
