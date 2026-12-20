/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The Mic tab's words picked by a state, each key spelled out: the guard that
 * finds keys no code reads cannot see a key put together from an id.
 */

import type { TranslationKey } from '../../common/i18n';
import type {
  TMicProfileGroup,
  TMicProfileId,
} from '../../common/mic/micProfiles';
import type { TWindowsMicPlace } from '../../common/windowsMic';

/** Each profile's name and line. */
export const PROFILE_WORDS: Record<
  TMicProfileId,
  { name: TranslationKey; hint: TranslationKey }
> = {
  stream: { name: 'mic.profile.stream', hint: 'mic.profile.stream.hint' },
  podcast: { name: 'mic.profile.podcast', hint: 'mic.profile.podcast.hint' },
  chat: { name: 'mic.profile.chat', hint: 'mic.profile.chat.hint' },
  sing: { name: 'mic.profile.sing', hint: 'mic.profile.sing.hint' },
  broadcast: {
    name: 'mic.profile.broadcast',
    hint: 'mic.profile.broadcast.hint',
  },
  noisy: { name: 'mic.profile.noisy', hint: 'mic.profile.noisy.hint' },
  meet: { name: 'mic.profile.meet', hint: 'mic.profile.meet.hint' },
  laptop: { name: 'mic.profile.laptop', hint: 'mic.profile.laptop.hint' },
  headset: { name: 'mic.profile.headset', hint: 'mic.profile.headset.hint' },
  singPlate: {
    name: 'mic.profile.singPlate',
    hint: 'mic.profile.singPlate.hint',
  },
  singHall: { name: 'mic.profile.singHall', hint: 'mic.profile.singHall.hint' },
  singRoom: { name: 'mic.profile.singRoom', hint: 'mic.profile.singRoom.hint' },
  streamAir: {
    name: 'mic.profile.streamAir',
    hint: 'mic.profile.streamAir.hint',
  },
  radio: { name: 'mic.profile.radio', hint: 'mic.profile.radio.hint' },
  phone: { name: 'mic.profile.phone', hint: 'mic.profile.phone.hint' },
  whisper: { name: 'mic.profile.whisper', hint: 'mic.profile.whisper.hint' },
  megaphone: {
    name: 'mic.profile.megaphone',
    hint: 'mic.profile.megaphone.hint',
  },
};

/** The profile picker's headings, by group. */
export const PROFILE_GROUP_WORDS: Record<TMicProfileGroup, TranslationKey> = {
  use: 'mic.profile.group.use',
  mic: 'mic.profile.group.mic',
  singing: 'mic.profile.group.singing',
  fx: 'mic.profile.group.fx',
};

/**
 * The live line, by where the mic stands in Windows. It used to say "Live in
 * every app" whichever mic apps were handed; it now says only what is true,
 * and just "Live" while Windows has not answered.
 */
export const LIVE_WORDS: Record<TWindowsMicPlace, TranslationKey> = {
  both: 'mic.live.both',
  apps: 'mic.live.apps',
  calls: 'mic.live.calls',
  none: 'mic.live.here',
  unknown: 'mic.live',
};
