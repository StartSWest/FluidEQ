/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Featured and Community (2026-11-30): shared presets under "From people" in
 * the Preset tab's rail and in the EQ's preset picker, their notes, and a
 * listener's own preset shown in Community or taken out. All of it is the
 * forum's Presets board since the same day: a like is a post's 👍 and a
 * review one of its comments.
 */
export default {
  'presetCommunity.fromPeople': 'From people',
  'presetCommunity.featured': 'Featured',
  'presetCommunity.community': 'Community',
  'presetCommunity.pick': 'FluidEQ pick',

  'presetCommunity.sort.label': 'Order',
  'presetCommunity.sort.top': 'Top',
  'presetCommunity.sort.new': 'New',
  'presetCommunity.sort.week': 'This week',

  'presetCommunity.likes': 'Likes: {count}. A like is a 👍 on its forum post.',
  'presetCommunity.byline': 'Posted by {author} · {date}',
  'presetCommunity.trying':
    'Playing it now. Your sound comes back when you pick another.',
  'presetCommunity.cantTry':
    'Your EQ was changed in Equalizer APO’s own file, so trying this would lose it. Add the preset to hear it.',
  'presetCommunity.inYours': 'Already in Yours',
  'presetCommunity.report': 'Report on GitHub',
  'presetCommunity.more': 'More',

  'presetCommunity.loading': 'Getting presets from the forum…',
  'presetCommunity.offline':
    'FluidEQ couldn’t reach the forum. Check the connection and try again.',
  'presetCommunity.retry': 'Try again',
  'presetCommunity.empty':
    'Nothing here yet. Share one of yours: in Yours, open its ⋯ menu and choose Show in Community.',
  'presetCommunity.emptyWeek':
    'Nothing shared this week yet. Top and New hold the rest.',

  'presetCommunity.onForum': 'On the forum',
  'presetCommunity.yourPost': 'Your post on the forum',
  'presetCommunity.comments': '{count} comments',
  'presetCommunity.comments.one': '1 comment',
  'presetCommunity.noComments': 'No comments yet.',
  'presetCommunity.countsLater':
    'Its likes and comments show here once the forum’s list catches up.',
  'presetCommunity.gone': 'This post is no longer on the forum.',
  'presetCommunity.like': 'Like',
  'presetCommunity.liked': 'Liked',
  'presetCommunity.likeElsewhere':
    'Opens the post in the Forum, where you sign in to GitHub to like it.',
  'presetCommunity.review': 'Review on the forum',
  'presetCommunity.openPost': 'Open the post',

  'presetCommunity.list': 'Show in Community',
  'presetCommunity.unlist': 'Take out of Community',
  'presetCommunity.update': 'Update in Community',
  'presetCommunity.listed': 'In Community',
  'presetCommunity.listedHint':
    'It is your post on the forum’s Presets board, under your GitHub name. Take it out at any time.',
  'presetCommunity.notListed':
    'Show it in Community to post it on the forum’s Presets board under your GitHub name, for anyone to try.',
  'presetCommunity.changed':
    'You changed it since you posted it. Update the post to share how it sounds now.',
  'presetCommunity.listing': 'Working…',
  'presetCommunity.unlisted': 'Taken out of Community',
  'presetCommunity.updated': 'Updated in Community',
  'presetCommunity.compose':
    'The Forum is open on your post: sign in to GitHub there and press Post topic.',
  'presetCommunity.notYours':
    'It came from another member’s post, so it stays theirs to share.',
  'presetCommunity.signedOut': 'Sign in to GitHub in the Forum first.',
  'presetCommunity.rateLimited':
    'GitHub asks to wait a little. Try again later.',
  'presetCommunity.nameTaken':
    'Another preset in Community already has this name. Rename yours, then show it again.',
  'presetCommunity.unconfigured':
    'This build of FluidEQ can’t post to the forum.',
  'presetCommunity.failed': 'The forum didn’t answer. Try again.',
} as const;
