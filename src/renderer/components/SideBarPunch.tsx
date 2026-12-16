/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useRef, useState } from 'react';
import { ErrorDescription } from 'common/errors';
import type { TranslationKey } from 'common/i18n';
import {
  engineRunsPunch,
  PUNCH_MAX_DB,
  PUNCH_STEP_DB,
  type IPunch,
  type TPunchReturn,
} from 'common/punch';
import Knob from '../widgets/Knob';
import { setPunch } from '../utils/equalizerApi';
import { useCurrentEngine } from '../utils/audioEngineContext';
import { useFluidEqShell } from '../utils/FluidEqContext';
import { useTranslation } from '../utils/I18nContext';
import { useSavedPunch } from '../utils/punchStore';
import { useKnownAudioEngineStatus } from '../utils/useAudioEngineStatus';
import '../styles/SideBarPunch.scss';

/**
 * The two returns, each drawn as what the level does after a hit: straight up
 * and over (Tight, back at once) or one straight climb (Breathe, back over
 * the beat). Drawings and not words (Ivan, 2026-12-13): "Breathe" beside
 * "Tight" does not fit the strip in English, and less in German or Russian.
 */
const RETURNS: ReadonlyArray<{
  value: TPunchReturn;
  name: TranslationKey;
  hint: TranslationKey;
  path: string;
}> = [
  {
    value: 'tight',
    name: 'sidebar.punch.tight',
    hint: 'sidebar.punch.tightHint',
    path: 'M3 15 C5 6 8 4.5 21 4.5',
  },
  {
    value: 'breathe',
    name: 'sidebar.punch.breathe',
    hint: 'sidebar.punch.breatheHint',
    path: 'M3 15 L21 4.5',
  },
];

/**
 * Punch, under Auto normalize in the side bar: how many decibels the music
 * is pushed into the engine's final limiter, and how it comes back after
 * each hit (`punch.ts`).
 *
 * Its name over its dial, and the two returns in a row under the number, one
 * to the left and one to the right (Ivan, 2026-12-13: "name top centre,
 * icons below left right"; beside the dial he turned down).
 *
 * Always in its place, dimmed where it cannot be heard — Auto normalize off,
 * Equalizer APO, an engine from before it — so nothing in the strip moves
 * when any of those changes. The returns are dimmed too while the amount is
 * 0: there is nothing to come back from.
 *
 * A turn is shown at once and written one at a time: while one amount is
 * being written the dial stays where it was turned to, and only the last one
 * asked for is written next (`EqCutKnob` has the same shape, and why).
 */
export default function SideBarPunch() {
  const { isAutoPreAmpOn, isBlockingError, refreshState, setGlobalError } =
    useFluidEqShell();
  const saved = useSavedPunch();
  const status = useKnownAudioEngineStatus();
  const isFluid = useCurrentEngine() === 'fluid';
  const [asked, setAsked] = useState<IPunch>();
  const wanted = useRef<IPunch | undefined>(undefined);
  const writing = useRef(false);
  const shown = asked ?? saved;

  const isEngineReady = isFluid && engineRunsPunch(status?.fluid?.dllVersion);
  const isHeard = isAutoPreAmpOn && isEngineReady;
  // Why it is dimmed, where it is: the tooltip is the only place that says.
  let hint: TranslationKey = 'sidebar.punch.hint';
  if (!isFluid) {
    hint = 'sidebar.punch.needsFluid';
  } else if (status !== undefined && !isEngineReady) {
    hint = 'sidebar.punch.needsEngine';
  } else if (!isAutoPreAmpOn) {
    hint = 'sidebar.punch.needsAuto';
  }

  const write = async (punch: IPunch) => {
    wanted.current = punch;
    setAsked(punch);
    if (writing.current) {
      return;
    }
    writing.current = true;
    try {
      let next: IPunch | undefined = punch;
      while (next !== undefined) {
        wanted.current = undefined;
        try {
          // eslint-disable-next-line no-await-in-loop -- one amount at a time is the point: the next is only the last one asked for while this one was written.
          await setPunch(next);
        } catch (error) {
          setGlobalError(error as ErrorDescription);
        }
        if (wanted.current === undefined) {
          // eslint-disable-next-line no-await-in-loop -- read back once the writes have stopped, so the dial lands on what was saved.
          await refreshState();
        }
        next = wanted.current;
      }
    } finally {
      writing.current = false;
      setAsked(undefined);
    }
  };

  return (
    <PunchControls
      shown={shown}
      isHeard={isHeard}
      isDisabled={!isHeard || isBlockingError}
      hint={hint}
      onWrite={write}
    />
  );
}

interface IPunchControlsProps {
  shown: IPunch;
  isHeard: boolean;
  isDisabled: boolean;
  hint: TranslationKey;
  onWrite: (punch: IPunch) => Promise<void>;
}

/**
 * Punch as it is drawn, on the values it is given: the side bar's own
 * control passes this computer's, What's New's picture of the side bar
 * passes made-up ones (`AutoNormalizeLive`), so the picture is always the
 * real control and never a copy of its markup.
 */
export function PunchControls({
  shown,
  isHeard,
  isDisabled,
  hint,
  onWrite,
}: IPunchControlsProps) {
  const { t } = useTranslation();
  return (
    <div
      className={`side-bar__punch${isHeard ? '' : ' is-unheard'}`}
      title={t(hint)}
    >
      <h4 className="side-bar__head side-bar__head--centre">
        {t('sidebar.punch')}
      </h4>
      <Knob
        name={t('sidebar.punch')}
        min={0}
        max={PUNCH_MAX_DB}
        step={PUNCH_STEP_DB}
        value={shown.db}
        unit="dB"
        defaultValue={0}
        isDisabled={isDisabled}
        handleChange={(db) => onWrite({ ...shown, db })}
      />
      <div
        className="side-bar__punch-returns"
        role="radiogroup"
        aria-label={t('sidebar.punch.return')}
      >
        {RETURNS.map(({ value, name, hint: returnHint, path }) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={shown.character === value}
            aria-label={t(name)}
            title={t(returnHint)}
            disabled={isDisabled || shown.db === 0}
            className={shown.character === value ? 'is-selected' : undefined}
            onClick={() => {
              onWrite({ ...shown, character: value }).catch(() => undefined);
            }}
          >
            <svg viewBox="0 0 24 19" aria-hidden="true">
              <path d="M3 4.5 V15" className="side-bar__punch-hit" />
              <path d={path} />
            </svg>
          </button>
        ))}
      </div>
    </div>
  );
}
