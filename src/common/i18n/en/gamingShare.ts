/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Sharing Gaming profiles (2026-12-03): Featured and Community in the Gaming
 * Lab, a profile's details, its Share menu, trying a shared one on a game,
 * the profile a Forum topic carries and the card a post shows.
 *
 * The `gamingShare.text.*` lines are written into posts in the sharer's
 * language, so keep them short and plain.
 */
export default {
  'gaming.profile.kind.community': 'Community',
  'gaming.profiles.picks': 'From people · Featured',
  'gaming.profiles.community': 'From people · Community',

  'gaming.pick.forGame': 'For this game',
  'gaming.pick.community': 'Community',
  'gaming.pick.featured': 'Featured',

  'gaming.people.by': 'by {author}',
  'gaming.people.roomOn': 'Room: {room}',
  'gaming.people.roomCustom': 'its own room',
  'gaming.people.roomOff': 'No Room',
  'gaming.people.empty':
    'Nobody has shared a Gaming profile yet. Share one of yours to be the first.',
  'gaming.people.emptyWeek': 'Nothing new was shared this week.',
  'gaming.people.noMatch': 'No shared profile matches the search.',
  'gaming.people.offline':
    'Community couldn’t be loaded. Check the connection and try again.',

  'gaming.trying.mark': 'Trying',
  'gaming.trying.chip': 'Trying',
  'gaming.trying.text':
    '{name} by {author} is playing on {game}. Nothing is kept until you use it.',
  'gaming.trying.stop': 'Stop trying',
  'gaming.trying.use': 'Use for {game}',

  'gaming.details.pick': 'FluidEQ pick',
  'gaming.details.add': 'Add to Yours',
  'gaming.details.inYours': 'In Yours',
  'gaming.details.tryOn': 'Try on {game}',
  'gaming.details.tryingOn': 'Trying on {game}',

  'gamingShare.menu.label': 'Share',
  'gamingShare.menu.show': 'Show in Community',
  'gamingShare.menu.showDetail':
    'Posts it on the forum’s Gaming presets board under your GitHub name.',
  'gamingShare.menu.forum': 'Post on the forum…',
  'gamingShare.menu.forumDetail':
    'Opens a new topic with it attached, to write about it first.',
  'gamingShare.menu.link': 'Copy link',
  'gamingShare.menu.linkDetail':
    'A short link to this profile’s page, on the clipboard.',
  'gamingShare.link.title': 'Add this Gaming profile?',
  'gamingShare.link.fetching': 'Getting the profile from FluidEQ…',
  'gamingShare.link.gone':
    'This profile is no longer shared. Ask for its code instead.',
  'gamingShare.menu.export': 'Export to a file',
  'gamingShare.menu.exportDetail':
    'A .fluideq-gaming file anyone with FluidEQ can import.',
  'gamingShare.menu.exported': 'Saved',
  'gamingShare.menu.update': 'Update in Community',
  'gamingShare.menu.updateDetail':
    'You changed it since you posted it. Writes how it sounds now.',
  'gamingShare.menu.takeOut': 'Take out of Community',
  'gamingShare.menu.takeOutDetail':
    'Closes your post. Its likes and comments stay if you show it again.',

  'gamingShare.import.button': 'Import',
  'gamingShare.import.hint':
    'Add a Gaming profile from a forum post, a code or a file',
  'gamingShare.import.title': 'Import a Gaming profile',
  'gamingShare.import.dialogHint':
    'Paste a forum post or a Gaming profile code, or choose a .fluideq-gaming file. Only the profile inside is read.',
  'gamingShare.import.placeholder': 'Paste here…',
  'gamingShare.import.noCode':
    'This text holds no Gaming profile. Paste the whole post or the code.',
  'gamingShare.import.newer':
    'This profile was made with a newer FluidEQ. Update FluidEQ to read it.',
  'gamingShare.import.damaged':
    'The profile’s code is cut off or damaged. Copy it again from start to end.',

  'gamingShare.error.newer':
    'This Gaming profile was made with a newer FluidEQ.',
  'gamingShare.error.damaged': 'This Gaming profile’s code is damaged.',

  'gamingShare.forum.attached': 'Attached Gaming profile',
  'gamingShare.forum.remove': 'Remove the profile',
  'gamingShare.forum.reading': 'Reading the profile…',
  'gamingShare.forum.failed':
    'The profile couldn’t be read. Remove it and attach it again.',
  'gamingShare.forum.madeFor': 'Made for',
  'gamingShare.forum.madeForPlaceholder': 'Games, separated by commas',
  'gamingShare.forum.madeForHint':
    'Shown on the card, and how a game finds it in its profile list.',
  'gamingShare.forum.includeRoom': 'Include the Room',
  'gamingShare.forum.includeRoomHint':
    'The room it plays in on headphones. Leave it out for speakers.',
  'gamingShare.forum.includeCorrection': 'Include my headphone correction',
  'gamingShare.forum.includeCorrectionHint':
    'Off by default: it fits your headphones, not theirs.',
  'gamingShare.forum.template': 'Made for: \nHeard on: \n\nWhat it does: ',

  'gamingShare.card.kind': 'Gaming profile',
  'gamingShare.card.madeFor': 'for {games}',
  'gamingShare.card.footsteps': 'Footsteps {db}',
  'gamingShare.card.correction': 'Headphone correction',
  'gamingShare.card.add': 'Add to my Gaming profiles',
  'gamingShare.card.added': 'In Yours',

  'gamingShare.text.title': '{name} · FluidEQ Gaming profile',
  'gamingShare.text.madeFor': 'Made for: {games}',
  'gamingShare.text.pasteHint':
    'Anyone with FluidEQ can paste this into the Gaming Lab’s Import.',

  'files.title.exportGaming': 'Export Gaming profile',
  'files.type.gamingProfile': 'FluidEQ Gaming profile',
} as const;
