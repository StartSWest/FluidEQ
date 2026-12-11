/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useLayoutEffect, useRef } from 'react';
import type { IFluidEngineMicrophone } from '../../../../common/audioEngine';
import { micNotes, type IMicFacts } from '../../../../common/micFacts';
import MicOwnEffectsCard from '../../../mic/MicOwnEffectsCard';
import { MicPageLive } from '../live26/MicLive';
import type { IWalkDrawingProps } from '../walk/WalkFigure';
import type { IWalkShot } from '../walk/walkShots';
import TourWindow, { TOUR_COLUMN } from './window/TourWindow';

/**
 * What Windows does with a mic, walked on the Mic tab: the rail's last row
 * lit up, what it opens on - one row for each thing Windows does, the ones
 * that spoil the voice first (`MicAroundBand`) - and Windows' own settings
 * and Look again at its foot. Every card is the page's own, on made-up
 * readings of Windows.
 */
const ROW = '.mic-rail__own';
const ACTIONS = '.mic-around__actions';
export const MIC_SHOTS: readonly IWalkShot[] = [
  { point: 1, seconds: 2.4, spot: ROW },
  {
    point: 1,
    seconds: 2.6,
    focus: '.mic-page .studio-rail__panel, .mic-rail__own, .mic-rail',
    spot: ROW,
    press: 'left',
  },
  { point: 2, seconds: 2.8, spot: '.mic-around' },
  {
    point: 2,
    seconds: 3.6,
    focus: '.mic-around .dsp-band-title, .mic-around__list',
    spot: '.mic-around__note:first-child',
  },
  {
    point: 3,
    seconds: 2.8,
    focus: `.mic-around__note:nth-last-child(-n + 2), ${ACTIONS}`,
    spot: `${ACTIONS} .button:first-child`,
    press: 'left',
  },
  {
    point: 3,
    seconds: 2.4,
    focus: `.mic-around__note:nth-last-child(-n + 2), ${ACTIONS}`,
    spot: `${ACTIONS} .button:last-child`,
    press: 'left',
  },
  { point: 3, seconds: 3.4, spot: `${ROW}, .mic-around` },
];
const OPEN = 2;
const READ_AGAIN = 6;
/** What Windows does, listed. */
export const MIC_STILL = 3;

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

/** Windows once the listener has put right what spoiled the voice. */
const RIGHT: IMicFacts = {
  isDefault: true,
  isDefaultForCalls: true,
  exclusiveAllowed: true,
  callsTurnOthersDown: 1,
  apps: [{ name: 'Discord' }, { name: 'OBS Studio' }],
};
/** And before: the mic played back, boosted, and not the one for calls. */
const WRONG: IMicFacts = {
  ...RIGHT,
  isDefaultForCalls: false,
  defaultForCallsName: 'Headset Microphone',
  boostDb: 20,
  listen: true,
};

const warningsOf = (facts: IMicFacts) =>
  micNotes(facts).filter((note) => note.tone === 'warn').length;

export default function MicAroundLive({ shot }: IWalkDrawingProps) {
  const facts = shot >= READ_AGAIN ? RIGHT : WRONG;
  const isOpen = shot >= OPEN;
  // The page scrolled to its foot, where "In Windows" is, as a listener
  // reading it would have it.
  const pageRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const main = pageRef.current?.querySelector<HTMLElement>('.mic-page__main');
    if (main) {
      main.scrollTop = isOpen ? main.scrollHeight : 0;
    }
  }, [facts, isOpen]);
  return (
    <TourWindow place="mic">
      <div
        ref={pageRef}
        className="tour-window__whole"
        style={{ height: TOUR_COLUMN.height - 2 }}
      >
        <div className="workspace-tab-panel workspace-tab-panel--mic">
          <MicPageLive
            stage={isOpen ? 'own' : 'reverb'}
            ownOn
            ownWarnings={warningsOf(facts)}
            card={
              isOpen && (
                <MicOwnEffectsCard
                  mic={MIC}
                  press="idle"
                  onSwitch={nothing}
                  around={{ facts, asking: false, again: nothing }}
                />
              )
            }
          />
        </div>
      </div>
    </TourWindow>
  );
}
