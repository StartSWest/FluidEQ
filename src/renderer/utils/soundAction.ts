/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import ChannelEnum from 'common/channels';
import { readOpenDspSection } from '../dsp/openSection';

/**
 * Somebody changed how it sounds: which part of the sound, said once per
 * request that leaves the window for main.
 *
 * For the engine update, which was put off with one press and then never
 * mentioned again until the app next started. People pressed it without
 * knowing what an engine is, and went on moving filters their engine cannot
 * play. The parts are the ones a listener would name, so a reminder can be
 * given once for each and not once for every notch of a slider.
 */

const BANDS = 'bands';
const TONE = 'tone';
const HEADPHONES = 'headphones';
const PRESETS = 'presets';
const LEVEL = 'level';

const PART_OF: Readonly<Partial<Record<string, string>>> = {
  [ChannelEnum.SET_FILTER_GAIN]: BANDS,
  [ChannelEnum.SET_FILTER_FREQUENCY]: BANDS,
  [ChannelEnum.SET_FILTER_QUALITY]: BANDS,
  [ChannelEnum.SET_FILTER_TYPE]: BANDS,
  [ChannelEnum.SET_FILTER_VALUES]: BANDS,
  [ChannelEnum.ADD_FILTER]: BANDS,
  [ChannelEnum.REMOVE_FILTER]: BANDS,
  [ChannelEnum.CLEAR_GAINS]: BANDS,
  [ChannelEnum.SET_FIXED_BAND]: BANDS,
  [ChannelEnum.APPLY_BAND_DESIGN]: BANDS,
  [ChannelEnum.SET_VOICING]: TONE,
  [ChannelEnum.SET_TONE]: TONE,
  [ChannelEnum.SET_PUNCH]: TONE,
  [ChannelEnum.SET_EQ_CUT]: TONE,
  [ChannelEnum.SET_HEADPHONE]: HEADPHONES,
  [ChannelEnum.SET_DRIVER]: HEADPHONES,
  [ChannelEnum.LOAD_OPRA_PRESET]: HEADPHONES,
  [ChannelEnum.LOAD_PRESET]: PRESETS,
  [ChannelEnum.SET_SMART_EQ]: 'autoEq',
  [ChannelEnum.SET_PREAMP]: LEVEL,
  [ChannelEnum.SET_AUTO_PREAMP]: LEVEL,
  [ChannelEnum.SET_ENABLE]: 'power',
  [ChannelEnum.GAME_SOUND_LOAD]: 'gaming',
};

type TSoundActionListener = (part: string) => void;

const listeners = new Set<TSoundActionListener>();

export const subscribeSoundAction = (
  listener: TSoundActionListener,
): (() => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/**
 * Called for every request sent to main; says nothing for one that does not
 * change the sound, or that nobody's hand made: the app sends the same ones
 * by itself, a song's own sound put back or the rack at launch. Windows'
 * browser engine keeps whether a press has just been made
 * (`navigator.userActivation`), so nothing here has to guess it.
 */
export const noteSoundRequest = (channel: string): void => {
  if (listeners.size === 0 || !navigator.userActivation?.isActive) {
    return;
  }
  // The whole rack travels in one request, so which filter was moved is the
  // page it was moved on.
  const part =
    channel === ChannelEnum.SET_SYSTEM_DSP_CHAIN
      ? `dsp-${readOpenDspSection('normalizer')}`
      : PART_OF[channel];
  if (part !== undefined) {
    listeners.forEach((listener) => listener(part));
  }
};
