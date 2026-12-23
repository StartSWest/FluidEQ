/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useRef } from 'react';
import { useDeviceControl, useDeviceReader } from '../device/deviceStage';
import startDenoiseReader, {
  type IDenoiseSource,
} from '../device/readers/denoise';

/** The Voice model as a device is told of it: its words, and how far it is. */
export interface IDenoiseModelWords {
  text: string;
  state: 'missing' | 'downloading' | 'ready';
}

/**
 * The sentences that take the place of a job's own while something is owed: a
 * device has one line for all of them, and says the one of the hand in use.
 */
export interface IDenoiseNotes {
  /** At rest: nothing measured yet, a scan under way, Windows' own sound. */
  stage: string | undefined;
  hum: string | undefined;
  voice: string;
}

interface IProps {
  source: IDenoiseSource;
  /** Nothing where Voice cannot run at all. */
  model: IDenoiseModelWords | undefined;
  notes: IDenoiseNotes;
}

/** Tells a device one of the sentences, for as long as it is owed. */
const useDeviceNote = (id: string, sentence: string | undefined) =>
  useDeviceControl(sentence === undefined ? undefined : id, {
    text: { text: sentence },
  });

/**
 * The Denoise where a theme's device draws the page: its readings, the two
 * choices, whose options are each a button of the page, and what the page
 * says in sentences. Nothing on a page with no device.
 */
const DspDenoiseDevice = ({ source, model, notes }: IProps) => {
  // Read once a frame, outside React, as it stood at the last render.
  const latest = useRef(source);
  latest.current = source;
  useDeviceReader(() => startDenoiseReader(() => latest.current));

  const { denoise, isEnabled, isLive } = source;
  useDeviceControl('hum.mode', { value: denoise.hum.mode });
  // Not told under Windows' own sound, where there is nothing to choose: a
  // device then draws neither the choice nor the key beside it.
  useDeviceControl(isLive ? undefined : 'source.profile', {
    value: denoise.profileSource,
    text: { off: !isEnabled },
  });
  useDeviceControl(model ? 'voice.model' : undefined, {
    text: { text: model?.text, state: model?.state },
  });
  useDeviceNote('stage.says', notes.stage);
  useDeviceNote('hum.says', notes.hum);
  useDeviceNote('voice.says', notes.voice);
  return undefined;
};

export default DspDenoiseDevice;
