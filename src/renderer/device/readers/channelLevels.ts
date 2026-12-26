/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { getEaseFactor } from '../../../common/smoothing';
import {
  createChannelReader,
  type IShownChannels,
} from '../../audio/channelReader';
import {
  LEVEL_FLOOR_DB,
  advanceLevel,
  amplitudeToDb,
  createLevelFollower,
} from '../../graph/outputLevel';
import { LEVEL_RELEASE_MS, PEAK_RELEASE_MS, eased } from './frontLevels';

/**
 * Each channel's bar and held peak in dB, with the falls left and right have,
 * in the order the drawing is told their names in.
 */
const createChannelLevels = (shown: IShownChannels) => {
  const reader = createChannelReader(shown);
  const followers = shown.names.map(createLevelFollower);
  const channels = new Float32Array(shown.names.length).fill(LEVEL_FLOOR_DB);
  const channelPeaks = channels.slice();
  return (elapsedMs: number, isHeard: boolean) => {
    const levels = reader.read(elapsedMs);
    const fall = getEaseFactor(elapsedMs, LEVEL_RELEASE_MS);
    const peakFall = getEaseFactor(elapsedMs, PEAK_RELEASE_MS);
    followers.forEach((follower, at) => {
      const peak =
        levels.find(({ name }) => name === shown.names[at])?.peak ?? 0;
      advanceLevel(follower, amplitudeToDb(peak), elapsedMs);
      channels[at] = eased(channels[at], follower.levelDb, fall);
      channelPeaks[at] = eased(channelPeaks[at], follower.peakDb, peakFall);
    });
    reader.drawn(
      followers.some(({ peakDb }) => peakDb > LEVEL_FLOOR_DB),
      isHeard,
      elapsedMs,
    );
    // Copies: a drawing keeps what it was handed until its worker has it.
    return { channels: channels.slice(), channelPeaks: channelPeaks.slice() };
  };
};

export default createChannelLevels;
