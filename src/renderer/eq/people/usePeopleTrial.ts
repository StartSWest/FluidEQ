/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useEffect, useRef, useState } from 'react';
import { onDspPersisted } from '../../dsp/store';
import usePresetTrial from '../ownPresets/share/usePresetTrial';
import type { IPeoplePreset } from './peoplePresets';
import { setPeopleTrying } from './peopleTrialState';

/**
 * A Featured or Community preset tried from the Preset tab: pressed, it
 * plays; another pressed plays instead; and the sound the listener had comes
 * back when they leave Featured and Community, leave the tab, or press the
 * playing one again. Nothing is saved meanwhile (`usePresetTrial`).
 *
 * Anything chosen while one is tried — a preset picked here or in the
 * picker, Add, an edit — is written down, and the trial is let go there and
 * then: the choice is the listener's sound now, and putting the old one back
 * later would undo it.
 */
const usePeopleTrial = () => {
  const trial = usePresetTrial();
  const [tried, setTried] = useState<string | undefined>(undefined);
  const trying = trial.isTrying ? tried : undefined;

  const forgetRef = useRef(trial.forget);
  forgetRef.current = trial.forget;
  useEffect(
    () =>
      onDspPersisted(() => {
        forgetRef.current();
      }),
    [],
  );

  // What the picker and the titlebar name while it plays.
  useEffect(() => {
    setPeopleTrying(trying);
  }, [trying]);
  useEffect(() => () => setPeopleTrying(undefined), []);

  return {
    trying,
    /** False where what plays could not be put back exactly. */
    canTry: trial.canTry,
    start: (preset: IPeoplePreset) => {
      setTried(preset.id);
      trial
        .start({
          name: preset.name,
          settings: preset.settings,
          ...(preset.curve ? { curve: preset.curve } : {}),
        })
        .catch(() => undefined);
    },
    /** The listener's own sound back. */
    stop: () => {
      if (trial.isTrying) {
        trial.stop();
      }
    },
    /** Kept, or replaced by a choice: nothing to put back. */
    forget: trial.forget,
  };
};

export default usePeopleTrial;
