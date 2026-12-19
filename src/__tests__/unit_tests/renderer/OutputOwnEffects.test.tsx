/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The Output card's switch for the chosen output's own effects (Ivan,
 * 2026-12-02: "disable headset branding FX, THX or what ever thing comes
 * with that headset software").
 *
 * What a press does and says: one ask of main per press, the switch held
 * while Windows is asked, the new reading fetched before the switch is let
 * go, a refused prompt said in words with the switch left where it was, and
 * an answer that arrives after the output changed kept off the new output.
 * The size and place of the block are the harness's to judge, not this
 * file's.
 */

import { act, fireEvent, render, screen } from '@testing-library/react';
import {
  FLUID_ENGINE_CLSID,
  type IAudioEngineStatus,
  type IFluidEngineEndpoint,
  type IOwnEffect,
  type TAudioEngine,
} from '../../../common/audioEngine';
import type { IAudioDevice } from '../../../common/constants';
import type { IEngineSetupResult } from '../../../main/engineSetup';
import OutputOwnEffects from '../../../renderer/components/OutputOwnEffects';

let mockStatus: IAudioEngineStatus | undefined;
const mockRefresh = jest.fn(async () => undefined);
const mockSet = jest.fn<Promise<IEngineSetupResult>, [string, boolean]>();
const mockReportError = jest.fn();

jest.mock('../../../renderer/utils/useAudioEngineStatus', () => ({
  __esModule: true,
  useKnownAudioEngineStatus: () => mockStatus,
  refreshAudioEngineStatus: () => mockRefresh(),
}));
jest.mock('../../../renderer/utils/audioEngineApi', () => ({
  __esModule: true,
  setOutputOwnEffects: (guid: string, on: boolean) => mockSet(guid, on),
}));
jest.mock('../../../renderer/utils/logger', () => ({
  ...jest.requireActual<object>('../../../renderer/utils/logger'),
  reportError: (...args: unknown[]) => mockReportError(...args),
}));

const HEADSET = '{6C0D3E8E-7C57-4C1A-9E32-5F2B7A4C11D0}';
const SPEAKERS = '{0F1B4C7D-2A33-4E5F-8C90-ABCDEF123456}';

const OURS: IOwnEffect = { clsid: FLUID_ENGINE_CLSID, name: 'FluidEQ Engine' };
const THX: IOwnEffect = {
  clsid: '{11111111-2222-3333-4444-555555555555}',
  name: 'THX Spatial Audio',
  maker: 'Razer Inc.',
};
const WINDOWS: IOwnEffect = {
  clsid: '{62DC1A93-AE24-464C-A43E-452F824C4250}',
  name: 'WM LFX APO',
  maker: 'Microsoft Corporation',
  windows: true,
};
const BARE: IOwnEffect = {
  clsid: '{00000000-1111-2222-3333-444444444444}',
  name: '',
};

const device = (guid: string): IAudioDevice => ({
  id: guid,
  name: 'Headset',
  guid,
  isDefault: true,
  isActive: true,
});

const endpoint = (
  guid: string,
  extra: Partial<IFluidEngineEndpoint>,
): IFluidEngineEndpoint => ({
  guid,
  attached: true,
  backupExists: true,
  ...extra,
});

const statusOf = (
  engine: TAudioEngine,
  ...endpoints: IFluidEngineEndpoint[]
): IAudioEngineStatus => ({
  engine,
  apo: { installed: false },
  // A helper that has the two commands says so; one case below takes it away.
  fluid: { installed: true, endpoints, outputOwnEffects: true },
  fluidSupported: true,
  fluidUpdateReady: false,
});

const RUNNING = endpoint(HEADSET, { runs: [THX, WINDOWS, OURS] });
const TAKEN_OFF = endpoint(HEADSET, {
  runs: [OURS],
  ownEffectsOff: true,
  ownEffectsTaken: [THX, WINDOWS],
});

const DONE: IEngineSetupResult = { ok: true, declined: false, endpoints: [] };
const DECLINED: IEngineSetupResult = {
  ok: false,
  declined: true,
  endpoints: [],
};
const FAILED: IEngineSetupResult = {
  ok: false,
  declined: false,
  endpoints: [],
};

/** A press whose answer the test gives when it chooses to. */
const pendingAnswer = () => {
  let answer: (result: IEngineSetupResult) => void = () => undefined;
  let fail: (error: Error) => void = () => undefined;
  mockSet.mockImplementationOnce(
    () =>
      new Promise<IEngineSetupResult>((resolve, reject) => {
        answer = resolve;
        fail = reject;
      }),
  );
  return {
    answer: (result: IEngineSetupResult) => act(async () => answer(result)),
    fail: (error: Error) => act(async () => fail(error)),
  };
};

const PROMPT =
  'Windows asks for permission each time, and sound stops for a moment.';
const theSwitch = () =>
  screen.getByRole<HTMLInputElement>('checkbox', {
    name: 'This output’s own effects',
  });

const renderCard = (
  guid = HEADSET,
  engine: TAudioEngine | null = 'fluid',
  isDisabled = false,
) =>
  render(
    <OutputOwnEffects
      device={device(guid)}
      engine={engine}
      isDisabled={isDisabled}
    />,
  );

beforeEach(() => {
  mockStatus = statusOf('fluid', RUNNING);
  mockRefresh.mockClear();
  mockSet.mockReset();
  mockReportError.mockClear();
});

describe("the Output card's own-effects switch", () => {
  it('lists each effect by name, with whose it is', () => {
    mockStatus = statusOf(
      'fluid',
      endpoint(HEADSET, { runs: [THX, WINDOWS, BARE, OURS] }),
    );
    renderCard();
    expect(theSwitch().checked).toBe(true);
    expect(screen.getByText('Running alongside FluidEQ')).toBeTruthy();
    const rows = screen
      .getAllByRole('listitem')
      .map((row) => row.textContent ?? '');
    expect(rows).toEqual([
      'THX Spatial AudioRazer Inc.',
      // Windows' own say so in place of "Microsoft Corporation".
      'WM LFX APOPart of Windows',
      'Unnamed effect',
    ]);
    // The engine is not one of the output's own.
    expect(screen.queryByText('FluidEQ Engine')).toBeNull();
    expect(screen.getByRole('status').textContent).toBe(PROMPT);
  });

  it('says what the switch cannot reach, on and off alike', () => {
    // Ivan's Kraken V4 Pro kept Razer's EQ with both THX effects out of its
    // lists (2026-12-02): the maker's app sends it into the headset itself.
    // Said before a press as well as after it, and of any maker.
    const LEAD = 'Inside the device or its maker’s app';
    const ABOUT =
      'Anything set there keeps playing either way. Turn it off in that app.';
    // One sentence under its lead, and not one of the effects the switch
    // moves.
    const theNote = () => {
      const note = screen.getByText(ABOUT);
      expect(note.textContent).toBe(`${LEAD}${ABOUT}`);
      expect(note.contains(screen.getByText(LEAD))).toBe(true);
      expect(note.closest('li')).toBeNull();
      return note;
    };

    const { rerender } = renderCard();
    expect(theSwitch().checked).toBe(true);
    theNote();

    mockStatus = statusOf('fluid', TAKEN_OFF);
    rerender(
      <OutputOwnEffects
        device={device(HEADSET)}
        engine="fluid"
        isDisabled={false}
      />,
    );
    expect(theSwitch().checked).toBe(false);
    theNote();
  });

  it('is not there where there is nothing to switch', () => {
    const { container, rerender } = renderCard(HEADSET, 'apo');
    expect(container.firstChild).toBeNull();
    // An output the helper has no reading of.
    rerender(
      <OutputOwnEffects
        device={device(SPEAKERS)}
        engine="fluid"
        isDisabled={false}
      />,
    );
    expect(container.firstChild).toBeNull();
    // Control: the output it does have a reading of, under the engine.
    rerender(
      <OutputOwnEffects
        device={device(HEADSET)}
        engine="fluid"
        isDisabled={false}
      />,
    );
    expect(container.firstChild).not.toBeNull();
  });

  it('is not there over a helper that cannot switch them', () => {
    // The helper from before the commands: the same reading of the output,
    // without its word that it can act on it (Ivan's window, 2026-12-02,
    // where the switch stood and every press failed).
    const withCommands = statusOf('fluid', RUNNING);
    mockStatus = {
      ...withCommands,
      fluid: { installed: true, endpoints: withCommands.fluid.endpoints },
    };
    const { container, rerender } = renderCard();
    expect(container.firstChild).toBeNull();
    // Control: the same reading once the helper says it can.
    mockStatus = withCommands;
    rerender(
      <OutputOwnEffects
        device={device(HEADSET)}
        engine="fluid"
        isDisabled={false}
      />,
    );
    expect(container.firstChild).not.toBeNull();
  });

  it('asks once, holds the switch, and shows the new reading when done', async () => {
    const press = pendingAnswer();
    renderCard();
    fireEvent.click(theSwitch());

    expect(mockSet).toHaveBeenCalledTimes(1);
    expect(mockSet).toHaveBeenCalledWith(HEADSET, false);
    expect(screen.getByRole('status').textContent).toBe('Waiting for Windows…');
    expect(theSwitch().disabled).toBe(true);
    // Still showing what was true before the answer.
    expect(theSwitch().checked).toBe(true);
    expect(mockRefresh).not.toHaveBeenCalled();

    // The helper did it; the reading main fetches next says off.
    mockStatus = statusOf('fluid', TAKEN_OFF);
    await press.answer(DONE);

    expect(mockRefresh).toHaveBeenCalledTimes(1);
    expect(theSwitch().checked).toBe(false);
    expect(theSwitch().disabled).toBe(false);
    expect(
      screen.getByText('Off. Only FluidEQ processes this output'),
    ).toBeTruthy();
    // What was taken off is still listed, to be put back.
    expect(
      screen.getAllByRole('listitem').map((row) => row.textContent),
    ).toEqual(['THX Spatial AudioRazer Inc.', 'WM LFX APOPart of Windows']);
    expect(screen.getByRole('status').textContent).toBe(PROMPT);
  });

  it('puts them back from off, under whichever engine is chosen', async () => {
    mockStatus = statusOf('apo', TAKEN_OFF);
    mockSet.mockResolvedValueOnce(DONE);
    renderCard(HEADSET, 'apo');
    expect(theSwitch().checked).toBe(false);

    await act(async () => {
      fireEvent.click(theSwitch());
    });

    expect(mockSet).toHaveBeenCalledWith(HEADSET, true);
    expect(mockRefresh).toHaveBeenCalledTimes(1);
  });

  it('says a refused prompt in words and leaves the switch where it was', async () => {
    const press = pendingAnswer();
    renderCard();
    fireEvent.click(theSwitch());
    await press.answer(DECLINED);

    expect(screen.getByRole('status').textContent).toBe(
      'Windows did not give permission, so nothing changed.',
    );
    expect(theSwitch().checked).toBe(true);
    expect(theSwitch().disabled).toBe(false);
    // Nothing changed, so there is no new reading to fetch.
    expect(mockRefresh).not.toHaveBeenCalled();
  });

  it('says a failure, whether the helper answered it or the ask broke', async () => {
    const first = pendingAnswer();
    renderCard();
    fireEvent.click(theSwitch());
    await first.answer(FAILED);
    expect(screen.getByRole('status').textContent).toBe(
      'It could not be changed on this output.',
    );
    expect(mockReportError).not.toHaveBeenCalled();

    // A second press is a new ask, and a broken one is said the same way.
    const second = pendingAnswer();
    fireEvent.click(theSwitch());
    expect(screen.getByRole('status').textContent).toBe('Waiting for Windows…');
    await second.fail(new Error('the window lost main'));
    expect(screen.getByRole('status').textContent).toBe(
      'It could not be changed on this output.',
    );
    expect(mockReportError).toHaveBeenCalledTimes(1);
    expect(mockSet).toHaveBeenCalledTimes(2);
  });

  it('keeps an answer for one output off the output chosen since', async () => {
    mockStatus = statusOf(
      'fluid',
      RUNNING,
      endpoint(SPEAKERS, { runs: [WINDOWS, OURS] }),
    );
    const press = pendingAnswer();
    const { rerender } = renderCard();
    fireEvent.click(theSwitch());
    expect(theSwitch().disabled).toBe(true);

    rerender(
      <OutputOwnEffects
        device={device(SPEAKERS)}
        engine="fluid"
        isDisabled={false}
      />,
    );
    // The new output is not waiting on anything.
    expect(theSwitch().disabled).toBe(false);
    expect(screen.getByRole('status').textContent).toBe(PROMPT);

    await press.answer(DECLINED);
    expect(screen.getByRole('status').textContent).toBe(PROMPT);
  });

  it('cannot be pressed while the card is held', () => {
    renderCard(HEADSET, 'fluid', true);
    expect(theSwitch().disabled).toBe(true);
  });
});
