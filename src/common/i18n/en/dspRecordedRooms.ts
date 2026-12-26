/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Recorded rooms in the Room's page: the menu's group, its two dialogs, and
 * why a file somebody picked is no room (`dsp.room.recorded.*`).
 */
export default {
  'dsp.room.recorded.title': 'Recorded rooms',
  'dsp.room.recorded.mine': 'My rooms',
  'dsp.room.recorded.library': 'Room library',
  'dsp.room.recorded.hint':
    'Real rooms, as somebody sitting in them heard their speakers.',
  'dsp.room.recorded.stereo': 'Stereo',
  'dsp.room.recorded.count': '{count} speakers',
  'dsp.room.recorded.own': 'Your own recording',
  'dsp.room.recorded.where': 'Where',
  'dsp.room.recorded.speakers': 'Speakers',
  'dsp.room.recorded.reverb': 'Reverb',
  'dsp.room.recorded.recordedWith': 'Recorded with',
  'dsp.room.recorded.credit': 'Credit',
  'dsp.room.recorded.adapted': '{names}. Adapted for FluidEQ.',
  'dsp.room.recorded.licence': 'Licence',
  'dsp.room.recorded.use': 'Use this room',
  'dsp.room.recorded.pickFiles': 'Pick files',
  'dsp.room.recorded.pickFolder': 'Pick a folder',
  'dsp.room.recorded.pickHint':
    'WAV files, a folder of them, a HeSuVi or Impulcifer file, or an Equalizer APO config.',
  'dsp.room.recorded.empty': 'No rooms of yours yet',
  'dsp.room.recorded.mirrored': 'made from the opposite speaker',
  'dsp.room.recorded.leftOut':
    'The equaliser in this config is not part of the room and was left out.',
  'dsp.room.recorded.name': 'Name',
  'dsp.room.recorded.dummyHead': 'A dummy head',
  'dsp.room.recorded.ownEars': 'My own ears, headphones already corrected',
  'dsp.room.recorded.save': 'Save and use',
  'dsp.room.recorded.remove': 'Remove',
  'dsp.room.recorded.doubled':
    'This room already corrects your headphones, and Headset correction is on too.',
  'dsp.room.recorded.resting':
    'Distance, Size, Walls, Head and the places of the speakers come with the recording.',
  'dsp.room.recorded.missing': 'This room’s recording is missing',
  'dsp.room.recorded.engineOld':
    'Recorded rooms need the newest FluidEQ Engine. The Room starts once the engine is updated.',
  'dsp.room.recorded.refused.oneEar':
    'This file has one channel for a speaker. A room needs two: one for each ear.',
  'dsp.room.recorded.refused.channels':
    'The number of channels in this file matches no kind of room FluidEQ knows.',
  'dsp.room.recorded.refused.mixed':
    'These files do not belong to one room: their sample rates or their channels differ.',
  'dsp.room.recorded.refused.noFront':
    'There is no pair of speakers in front in this recording.',
  'dsp.room.recorded.refused.noRoom': 'This config does not make a room.',
  'dsp.room.recorded.refused.network':
    'This config points to a file on a network, which FluidEQ does not open.',
  'dsp.room.recorded.refused.missingFile':
    'A file this room needs is not where it should be.',
  'dsp.room.recorded.refused.noFiles': 'There are no WAV files here.',
  'dsp.room.recorded.refused.tooLarge': 'This is too large to be a room.',
};
