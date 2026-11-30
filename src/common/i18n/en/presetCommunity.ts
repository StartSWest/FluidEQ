/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Featured and Community (2026-11-30): shared presets under "From people" in
 * the Preset tab's rail and in the EQ's preset picker, their notes, and a
 * listener's own preset shown in Community or taken out.
 */
export default {
  'presetCommunity.fromPeople': 'From people',
  'presetCommunity.featured': 'Featured',
  'presetCommunity.community': 'Community',
  'presetCommunity.pick': 'FluidEQ pick',
  'presetCommunity.member': 'A FluidEQ member',

  'presetCommunity.sort.label': 'Order',
  'presetCommunity.sort.top': 'Top',
  'presetCommunity.sort.new': 'New',
  'presetCommunity.sort.week': 'This week',

  'presetCommunity.likes':
    'Likes: {count}. A like is a rating of four or five stars.',
  'presetCommunity.byline': 'Shared by {author} · {date}',
  'presetCommunity.trying':
    'Playing it now. Your sound comes back when you pick another.',
  'presetCommunity.cantTry':
    'Your EQ was changed in Equalizer APO’s own file, so trying this would lose it. Add the preset to hear it.',
  'presetCommunity.inYours': 'Already in Yours',
  'presetCommunity.copyLink': 'Copy link',
  'presetCommunity.linkCopied': 'Link copied',
  'presetCommunity.report': 'Report this preset',
  'presetCommunity.reported': 'Reported',
  'presetCommunity.more': 'More',
  'presetCommunity.searching': 'Looking in Community…',

  'presetCommunity.loading': 'Getting presets from FluidEQ…',
  'presetCommunity.offline':
    'FluidEQ couldn’t reach its server. Check the connection and try again.',
  'presetCommunity.retry': 'Try again',
  'presetCommunity.empty':
    'Nothing here yet. Share one of yours: in Yours, open its ⋯ menu and choose Show in Community.',
  'presetCommunity.emptyWeek':
    'Nothing shared this week yet. Top and New hold the rest.',

  'presetCommunity.list': 'Show in Community',
  'presetCommunity.unlist': 'Take out of Community',
  'presetCommunity.listed': 'In Community',
  'presetCommunity.listedHint':
    'Members find it under Community, with your name. Take it out at any time.',
  'presetCommunity.notListed':
    'Only people with its link see it. Show it in Community to let every member find it.',
  'presetCommunity.listing': 'Saving…',
  'presetCommunity.unlisted': 'Taken out of Community',
  'presetCommunity.notYours':
    'It came from another member’s link, so it stays theirs to share.',
  'presetCommunity.hidden':
    'Hidden while FluidEQ looks at reports about it. It comes back if it is kept.',
} as const;
