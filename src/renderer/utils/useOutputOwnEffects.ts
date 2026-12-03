/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The Output card's own-effects switch: the chosen output's state from the
 * engine status the window already holds, and the press that changes it.
 * One Windows prompt per press, never on its own, and the answer of a press
 * made on another output is not shown on this one.
 */

import { useEffect, useRef, useState } from 'react';
import type { TAudioEngine } from '../../common/audioEngine';
import type { IAudioDevice } from '../../common/constants';
import { sameEndpoint } from '../audio/engineTrouble';
import type { TOwnEffectsPress } from '../mic/MicOwnEffectsCard';
import { setOutputOwnEffects } from './audioEngineApi';
import { reportError } from './logger';
import { outputOwnEffects } from './outputOwnEffects';
import {
  refreshAudioEngineStatus,
  useKnownAudioEngineStatus,
} from './useAudioEngineStatus';

const useOutputOwnEffects = (
  device: IAudioDevice | undefined,
  engine: TAudioEngine | null,
) => {
  // What the window already holds, never a question of its own: the card
  // mounts each time the Sound pane opens, and the asking hook here ran the
  // setup helper once more on every opening for an answer the shell had held
  // since launch. A press asks again itself, below.
  const status = useKnownAudioEngineStatus();
  const [press, setPress] = useState<TOwnEffectsPress>('idle');
  const guid = device?.guid;
  // The output on the card now, for an answer that lands after it changed.
  const current = useRef(guid);

  // Another output's last answer is not this one's.
  useEffect(() => {
    current.current = guid;
    setPress('idle');
  }, [guid]);

  const endpoint =
    guid === undefined
      ? undefined
      : status?.fluid.endpoints.find((each) => sameEndpoint(each.guid, guid));
  const state = outputOwnEffects(
    endpoint,
    engine,
    device?.effectsEnabled !== false,
    status?.fluid.outputOwnEffects === true,
  );

  const switchTo = (on: boolean) => {
    if (!guid || press === 'working') {
      return;
    }
    setPress('working');
    const settle = (next: TOwnEffectsPress) => {
      if (current.current === guid) {
        setPress(next);
      }
    };
    const run = async (): Promise<TOwnEffectsPress> => {
      const result = await setOutputOwnEffects(guid, on);
      if (!result.ok) {
        return result.declined ? 'declined' : 'failed';
      }
      // Working until the new reading is in, or the switch would show the
      // old state as finished for the moment the reading takes.
      await refreshAudioEngineStatus();
      return 'idle';
    };
    run()
      .then(settle)
      .catch((error: unknown) => {
        reportError('switching an output’s own effects', error);
        settle('failed');
      });
  };

  return { press, state, switchTo };
};

export default useOutputOwnEffects;
