/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useLayoutEffect, useRef, useState } from 'react';
import type { IFluidEngineMicrophone } from '../../../../common/audioEngine';
import { micNotes, type IMicFacts } from '../../../../common/micFacts';
import MicOwnEffectsCard from '../../../mic/MicOwnEffectsCard';
import { MicPageLive } from '../live26/MicLive';
import useTourFrames from '../useTourFrames';

const nothing = () => undefined;

/**
 * A made-up USB microphone whose maker registers one effect of its own on
 * it, beside the FluidEQ Engine. A made-up maker: a real one's name would
 * put words in its mouth.
 */
const MIC: IFluidEngineMicrophone = {
  guid: '{0A1B2C3D-0000-4000-8000-0000000000B1}',
  name: 'USB Microphone',
  attached: true,
  backupExists: true,
  runs: [
    {
      clsid: '{0A1B2C3D-0000-4000-8000-0000000000B2}',
      name: 'Northwind Voice Clarity',
      maker: 'Northwind Audio',
      kind: 'stream',
      file: 'NorthwindVoice.dll',
      version: '2.4.1',
    },
  ],
};

/** What Windows does with the mic, as it reads it, before any app records. */
const QUIET: IMicFacts = {
  isDefault: true,
  isDefaultForCalls: false,
  defaultForCallsName: 'Headset Microphone',
  boostDb: 20,
  exclusiveAllowed: true,
  callsTurnOthersDown: 1,
  apps: [],
};

/**
 * Windows read again and again, as a listener's afternoon goes: a call app
 * starts recording, a streaming app joins it, and "Listen to this device" is
 * switched on in Windows, which the rail's row then marks.
 */
const READINGS: readonly IMicFacts[] = [
  QUIET,
  { ...QUIET, apps: [{ name: 'Discord' }] },
  { ...QUIET, apps: [{ name: 'Discord' }, { name: 'OBS Studio' }] },
  {
    ...QUIET,
    listen: true,
    apps: [{ name: 'Discord' }, { name: 'OBS Studio' }],
  },
];
const READING_SECONDS = 3;

/**
 * The Mic tab on the mic's own effects (`MicOwnEffectsCard`, the page's own
 * card): the maker's effect listed by name, and under it "In Windows, around
 * this mic", one row per thing Windows does with it, from made-up readings
 * of Windows as apps start recording. The rail's own-effects row marks what
 * spoils the voice, as on the page.
 */
export default function MicAroundLive() {
  const [at, setAt] = useState(0);
  useTourFrames(
    (seconds) => {
      const next = Math.floor(seconds / READING_SECONDS) % READINGS.length;
      setAt((before) => (before === next ? before : next));
    },
    { fps: 4, still: READING_SECONDS * (READINGS.length - 1) },
  );
  const facts = READINGS[at];
  // The page scrolled to its foot, where "In Windows" is, as a listener
  // reading it would have it; again whenever a reading adds a row.
  const pageRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const main = pageRef.current?.querySelector<HTMLElement>('.mic-page__main');
    if (main) {
      main.scrollTop = main.scrollHeight;
    }
  });
  const warnings = micNotes(facts).filter(
    (note) => note.tone === 'warn',
  ).length;
  return (
    <div ref={pageRef}>
      <MicPageLive
        stage="own"
        ownOn
        ownWarnings={warnings}
        card={
          <MicOwnEffectsCard
            mic={MIC}
            press="idle"
            onSwitch={nothing}
            around={{ facts, asking: false, again: nothing }}
          />
        }
      />
    </div>
  );
}
