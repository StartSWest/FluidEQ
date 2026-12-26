/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import '@testing-library/jest-dom';
import { fireEvent, render, screen, within } from '@testing-library/react';
import type { IEngineLatency } from 'common/engineHealth';
import LatencyReadout from 'renderer/components/LatencyReadout';

type TPart = IEngineLatency['parts'][number];

/** Each line of the open menu, as it reads. */
const linesOf = (parts: TPart[]) => {
  const frames = parts.reduce((sum, part) => sum + part.frames, 0);
  render(
    <LatencyReadout
      latency={{ rate: 48000, frames, parts }}
      gameMode={false}
    />,
  );
  fireEvent.click(screen.getByRole('button', { name: /Processing delay/ }));
  return within(screen.getByRole('dialog'))
    .getAllByRole('listitem')
    .map((line) => line.textContent);
};

describe('the list of delays', () => {
  // As the engine said it, and as clicks measured it, on 2026-12-23: a
  // headset's correction alone, in Linear, Your EQ off.
  it('never calls a correction in Linear the buffer of something bypassed', () => {
    expect(
      linesOf([
        { stage: 'headset', frames: 0, active: true },
        { stage: 'curvePhase', frames: 16895, active: false },
      ]),
    ).toEqual(['Headset correction0 ms', 'Linear phase352 ms']);
  });

  it('does not name an equalizer that is off for a preset’s curve in Linear', () => {
    expect(
      linesOf([
        { stage: 'eqPhase', frames: 16895, active: false },
        { stage: 'curve', frames: 0, active: true },
      ]),
    ).toEqual(['Linear phase352 ms', 'Curve0 ms']);
  });

  it('keeps the equalizer’s own name while its bands play', () => {
    expect(
      linesOf([{ stage: 'eqPhase', frames: 16895, active: true }]),
    ).toEqual(['Parametric EQ352 ms']);
  });

  it('still says the buffer an old engine keeps for a filter that is off', () => {
    expect(
      linesOf([{ stage: 'maximizer', frames: 240, active: false }]),
    ).toEqual(['MaximizerBuffer while bypassed5.0 ms']);
  });
});
