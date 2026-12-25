/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The theme show: the window themes somebody chose, taking turns by themselves
 * (`renderer/themeShow`). A time ("30 seconds") is written by the language's own
 * number formats and a count of themes is two or more, so no line here needs
 * a plural of its own.
 */
const themeShow = {
  'themeShow.title': 'Theme show',
  'themeShow.play': 'Play the theme show',
  'themeShow.pause': 'Pause the theme show',
  'themeShow.previous': 'Previous theme',
  'themeShow.next': 'Next theme',
  'themeShow.goTo': 'Go to {name}',
  'themeShow.upNext': 'Next: {name}',
  'themeShow.now': 'On now',
  'themeShow.byHand': 'You put this one on',
  'themeShow.byHand.note':
    'The show is paused to leave you {name}. Press Play to go on.',
  'themeShow.byHand.add': 'Add it',
  'themeShow.back': 'Put mine back',
  'themeShow.back.note': 'Your window is as the show left it.',
  'themeShow.every': 'Change every',
  'themeShow.every.less': 'Less',
  'themeShow.every.more': 'More',
  'themeShow.every.unit': 'Unit',
  'themeShow.unit.seconds': 's',
  'themeShow.unit.minutes': 'min',
  'themeShow.unit.hours': 'h',
  'themeShow.unit.days': 'days',
  'themeShow.order': 'Order',
  'themeShow.order.list': 'As listed',
  'themeShow.order.shuffle': 'Shuffle',
  'themeShow.order.shuffle.hint': 'Every theme once, in a new order each round',
  'themeShow.withPlus': 'With Plus',
  'themeShow.remove': 'Take {name} out of the show',
  'themeShow.move': 'Move {name}',
  'themeShow.move.hint': 'Drag it, or use the up and down arrows',
  'themeShow.waiting':
    'Waiting for Plus: {count}. The show goes on with the rest.',
  'themeShow.add': 'Add themes',
  'themeShow.none': 'No theme',
  'themeShow.empty': 'Your show is empty',
  'themeShow.empty.body':
    'Add two themes or more, and FluidEQ goes from one to the next.',
  'themeShow.oneMore': 'One more theme',
  'themeShow.oneMore.body':
    '{name} is in. With another one, the show can start.',
  'themeShow.choose': 'Choose themes',
  'themeShow.card.add': 'Show',
  'themeShow.page.add': 'Add to your show',
  'themeShow.addName': '{name} in your show',
  'themeShow.in': 'In your show',
  'themeShow.sum': '{count} themes · {time}',
} as const;

export default themeShow;
