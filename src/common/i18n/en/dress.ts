/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * "Dress your FluidEQ": Plus's looks shown in the sound panel to somebody
 * without it, the free week that starts from one of them, and the question the
 * app asks when that week ends. Counted days are 7 (the week) and 2 (its last
 * days), so each language writes those two forms.
 */
const dress = {
  'dress.title': 'Dress your FluidEQ',
  'dress.key.recover': 'Get my window back',
  'dress.key.ending': '{count} days of Plus left',
  'dress.lead': 'Start with a whole theme, or change just one part.',
  'dress.lead.week':
    'Try them free for {count} days: no card, and nothing is charged when they end. Start with a whole theme, or change just one part.',
  'dress.graphs': 'Graphs and scenes',
  'dress.otherThemes': 'Other themes',
  'dress.more': 'More parts',
  'dress.less': 'Fewer parts',
  'dress.seeAll': 'See all',
  'dress.preview': 'This is {name}',
  'dress.others': 'See others',
  'dress.offer.week': 'Wear it free for {count} days',
  'dress.offer.plus': 'Wear it with Plus',
  'dress.had.title': 'You have already tried Plus',
  'dress.had.body': 'The free week is once per person.',
  'dress.offer.all': 'With every scene and look in Plus.',
  'dress.offer.noCard': 'No card. Nothing is charged.',
  'dress.offer.ask': 'On {date} we ask whether you want to go on.',
  'dress.offer.start': 'Put it on now',
  'dress.only': 'Just this one · {credits}',
  'dress.what.scene': 'A scene that moves with your music, on your graph.',
  'dress.wearing': 'You are wearing {name}.',
  'dress.more.title': 'Make it more yours',
  'dress.ending.title': 'Your window goes in {count} days',
  'dress.ending.today': 'Your window goes today',
  'dress.ending.body':
    'On {date} your usual one comes back, and nothing is charged. If you like it as it is, stay with Plus.',
  'dress.ending.keep': 'Keep my window',
  'dress.over.title': 'Do you want to keep your window?',
  'dress.over.body':
    'Your free week has ended and nothing was charged. With Plus it comes back just as you left it, with every scene and look in Plus.',
  'dress.over.yes': 'Yes, I want my window',
  'dress.over.no': 'No, thanks',
  'dress.over.now': 'Now',
  'dress.over.yours': 'Yours',
  'dress.over.compare': 'Compare the window now with yours',
  'dress.over.only': 'Just {name} · {credits}',
  'dress.over.kept': 'Your window is kept, in case you come back',
  'dress.over.again': 'Back to Plus',
  'dress.over.back': 'Your window is back, just as you left it.',
  'dress.done': 'Done',
  'dress.signIn.title': 'Wear it free for a week',
  'dress.signIn.body':
    'Create your free account and try Plus’s looks and scenes for free: no card, and nothing is charged when it ends.',
} as const;

export default dress;
