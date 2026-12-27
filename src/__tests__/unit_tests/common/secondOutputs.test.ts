/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026> <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The rules of a choice of second outputs, which main keeps on Windows and
 * the page keeps elsewhere: what counts as a choice when it is read back,
 * what a hand changes, and what becomes of it when the main output moves.
 */

import {
  afterMainOutputChanged,
  clampSecondOutputVolume,
  isEndpointGuid,
  readSecondOutputChoice,
  secondOutputVolume,
  toggledSecondOutput,
  withSecondOutputVolume,
} from '../../../common/secondOutputs';

const A = '{aaaaaaaa-1111-1111-1111-111111111111}';
const B = '{bbbbbbbb-2222-2222-2222-222222222222}';
const C = '{cccccccc-3333-3333-3333-333333333333}';

describe('a choice read back', () => {
  it('is the endpoints and the levels, each endpoint once', () => {
    expect(
      readSecondOutputChoice({
        guids: [B, C, B.toUpperCase()],
        volumes: { [B]: 0.5, [C]: 1 },
      }),
    ).toEqual({ guids: [B, C], volumes: { [B]: 0.5, [C]: 1 } });
  });

  it('leaves out what is no endpoint or no level, and keeps the rest', () => {
    expect(
      readSecondOutputChoice({
        guids: [B, 'speakers', 7, null],
        volumes: { [B]: 3, speakers: 0.5, [C]: 'loud' },
      }),
    ).toEqual({ guids: [B], volumes: { [B]: 1 } });
    // A choice with no levels at all is one: every output plays full.
    expect(readSecondOutputChoice({ guids: [B] })).toEqual({
      guids: [B],
      volumes: {},
    });
  });

  it('is nothing when it is not a choice', () => {
    expect(readSecondOutputChoice(undefined)).toBeUndefined();
    expect(readSecondOutputChoice('[]')).toBeUndefined();
    expect(readSecondOutputChoice([B])).toBeUndefined();
    expect(readSecondOutputChoice({ volumes: {} })).toBeUndefined();
    expect(readSecondOutputChoice({ guids: B })).toBeUndefined();
  });

  it('knows an endpoint by its braces and its digits, in either case', () => {
    expect(isEndpointGuid(B)).toBe(true);
    expect(isEndpointGuid(B.toUpperCase())).toBe(true);
    expect(isEndpointGuid(B.slice(1, -1))).toBe(false);
    expect(isEndpointGuid(`${B} `)).toBe(false);
    expect(isEndpointGuid(42)).toBe(false);
  });
});

describe('what a hand changes', () => {
  it('chooses an output that was not, and lets go of one that was', () => {
    const chosen = toggledSecondOutput({ guids: [B], volumes: {} }, C);
    expect(chosen.guids).toEqual([B, C]);
    // Let go by any spelling of it: Windows does not promise the case.
    expect(toggledSecondOutput(chosen, B.toUpperCase()).guids).toEqual([C]);
  });

  it('keeps a level within what an output can play, one to an endpoint', () => {
    const quiet = withSecondOutputVolume({ guids: [B], volumes: {} }, B, 0.25);
    expect(quiet.volumes).toEqual({ [B]: 0.25 });
    expect(withSecondOutputVolume(quiet, B.toUpperCase(), 2).volumes).toEqual({
      [B.toUpperCase()]: 1,
    });
    expect(secondOutputVolume(quiet, B.toUpperCase())).toBe(0.25);
    // An output nobody turned down plays full.
    expect(secondOutputVolume(quiet, C)).toBe(1);
  });

  it('brings any level in, and takes what is no number for full', () => {
    expect(clampSecondOutputVolume(-1)).toBe(0);
    expect(clampSecondOutputVolume(0.4)).toBe(0.4);
    expect(clampSecondOutputVolume(9)).toBe(1);
    expect(clampSecondOutputVolume(Number.NaN)).toBe(1);
    expect(clampSecondOutputVolume('0.4')).toBe(1);
  });
});

describe('the main output moving', () => {
  it('trades the output that was main for the chosen one that became it', () => {
    const choice = { guids: [B, C], volumes: { [B]: 0.5 } };
    expect(afterMainOutputChanged(choice, A, B)).toEqual({
      guids: [A, C],
      volumes: { [B]: 0.5 },
    });
    // By any spelling of the new main output.
    expect(afterMainOutputChanged(choice, A, C.toUpperCase()).guids).toEqual([
      B,
      A,
    ]);
  });

  it('clears the choice when the new main output was not chosen', () => {
    expect(
      afterMainOutputChanged({ guids: [B], volumes: { [B]: 0.5 } }, A, C),
    ).toEqual({ guids: [], volumes: { [B]: 0.5 } });
  });

  it('changes nothing when nothing moved, or nothing was chosen', () => {
    const choice = { guids: [B], volumes: {} };
    expect(afterMainOutputChanged(choice, A, A.toUpperCase())).toBe(choice);
    const none = { guids: [], volumes: {} };
    expect(afterMainOutputChanged(none, A, C)).toBe(none);
  });

  it('never names one output twice', () => {
    // The output that was main was already among the chosen ones.
    expect(
      afterMainOutputChanged({ guids: [A, B], volumes: {} }, A, B).guids,
    ).toEqual([A]);
  });
});
