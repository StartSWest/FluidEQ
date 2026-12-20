/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The EQ page's Preset tab, on the two things that read as blinking.
 *
 * Every tile was disabled while a preset was being put on, so the disabled
 * opacity dimmed the whole grid at each press and brought it back (Ivan,
 * 2026-11-17); `apply` counts its presses and only the last one lands, so no
 * guard is needed. And the notes beside the grid swapped at every tile a
 * pointer ran over (2026-11-18): since 2026-12-15 they follow the preset
 * selected and nothing the pointer passes over.
 */

import '@testing-library/jest-dom';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import en from 'common/i18n/en';
import { DSP_PRESETS } from 'common/dsp/presets';
import EqPresetTab from 'renderer/eq/EqPresetTab';
import { setEqPresetQuery, showEqPreset } from 'renderer/eq/eqLayerTab';
import { isFeatureOn, setFeaturesOff } from 'renderer/utils/features';
import {
  askToFinishDraftFirst,
  endPresetEditSession,
  parkPresetEdit,
  readPresetEditSession,
  setPresetEditAside,
  startPresetEditSession,
} from 'renderer/eq/ownPresets/presetEditSession';
import { flatCurve } from 'renderer/eq/ownPresets/presetEditBands';
import { readDspSettings } from 'renderer/dsp/store';

const mockApply = jest.fn(() => Promise.resolve());
const mockShell = {
  isEnabled: true,
  isBlockingError: false,
  setVoicing: jest.fn(),
  setGlobalError: jest.fn(),
};

// A preset forever being put on: the state that used to disable every tile.
jest.mock('renderer/dsp/useDspPresetSelection', () => ({
  useDspPresetSelection: () => ({ apply: mockApply, selecting: true }),
}));
jest.mock('renderer/utils/FluidEqContext', () => ({
  ...jest.requireActual('renderer/utils/FluidEqContext'),
  ...jest
    .requireActual('__tests__/utils/fluidEqHookMocks')
    .eqHooksFrom(() => ({ ...mockShell, voicing: undefined })),
}));
jest.mock('renderer/utils/useAudioEngineStatus', () => ({
  ...jest.requireActual('renderer/utils/useAudioEngineStatus'),
  useKnownAudioEngineStatus: () => undefined,
}));
jest.mock('renderer/games/useGameSound', () => ({
  ...jest.requireActual('renderer/games/useGameSound'),
  useSoundingGame: () => undefined,
}));
// The cards' curves read how the graph draws the Preset layer, which asks
// main for the treble choice and the output's rate; with no bridge here they
// are drawn as before either is known, which is what the window does too.
jest.mock('renderer/utils/useTrebleDesigns', () => ({
  ...jest.requireActual('renderer/utils/useTrebleDesigns'),
  useTrebleDesigns: () => undefined,
}));
jest.mock('renderer/utils/useOutputRate', () => () => undefined);
// Discard puts the sound from before back through main; here it is a call
// that answers at once, and the rack's write to the engine a call that does
// nothing.
jest.mock('renderer/utils/equalizerApi', () => ({
  ...jest.requireActual('renderer/utils/equalizerApi'),
  setVoicing: jest.fn(() => Promise.resolve()),
}));
jest.mock('renderer/eq/ownPresets/draftCurveSend', () => ({
  queueDraftCurve: jest.fn(),
  settleDraftCurve: jest.fn(() => Promise.resolve()),
}));
jest.mock('renderer/dsp/store', () => ({
  ...jest.requireActual('renderer/dsp/store'),
  persistDspSettings: jest.fn(),
}));

const tiles = () =>
  Array.from(
    document.querySelectorAll<HTMLButtonElement>('.eq-preset-tab__tile'),
  );
const body = () => document.querySelector('.eq-preset-tab__detail-body');

/** A genre preset with a rack, to be shown in the notes. */
const PRESET = (() => {
  const found = DSP_PRESETS.find((preset) => preset.group === 'genre');
  if (!found) {
    throw new Error('no genre preset to show');
  }
  return found;
})();

// jsdom lays nothing out, so it has no scrolling: a preset shown is brought
// into view (`EqPresetTab`), which here is a call that does nothing.
beforeAll(() => {
  Element.prototype.scrollIntoView = jest.fn();
});

beforeEach(() => {
  mockApply.mockClear();
  mockShell.isEnabled = true;
  mockShell.isBlockingError = false;
  act(() => setEqPresetQuery(''));
});

describe('the tiles while a preset is being put on', () => {
  it('stay pressable, and every press is handed on', () => {
    render(<EqPresetTab />);
    expect(tiles().length).toBeGreaterThan(1);
    tiles().forEach((tile) => expect(tile).toBeEnabled());
    // A second press before the first has landed is not refused here:
    // `apply` itself lets only the last one land.
    fireEvent.click(tiles()[0]);
    fireEvent.click(tiles()[1]);
    expect(mockApply).toHaveBeenCalledTimes(2);
  });

  it('POSITIVE CONTROL: are disabled with the equaliser off', () => {
    mockShell.isEnabled = false;
    render(<EqPresetTab />);
    expect(tiles().length).toBeGreaterThan(1);
    tiles().forEach((tile) => expect(tile).toBeDisabled());
  });
});

describe('the notes beside the grid', () => {
  // Ivan, 2026-12-15: "that detail pane only should show when user clicks
  // it, not on hover, so only for selected preset".
  it('stay on the selected preset while the pointer or the keyboard runs over the others', () => {
    render(<EqPresetTab />);
    const shown = body();
    const words = shown?.textContent;
    const [first, second, third] = tiles();
    fireEvent.pointerEnter(first);
    fireEvent.pointerEnter(second);
    fireEvent.focus(third);
    expect(body()).toBe(shown);
    expect(body()?.textContent).toBe(words);
    const grid = document.querySelector('.eq-preset-tab__grid');
    if (!grid) {
      throw new Error('the Preset tab drew no grid');
    }
    fireEvent.pointerLeave(grid);
    expect(body()).toBe(shown);
  });

  it('POSITIVE CONTROL: follow a preset the tab is asked to show', () => {
    render(<EqPresetTab />);
    const before = body()?.textContent;
    act(() => showEqPreset(PRESET.id));
    expect(body()?.textContent).not.toBe(before);
    expect(body()?.textContent).toContain(en['eq.preset.rack']);
  });
});

describe('a preset while the DSP part is switched off', () => {
  afterEach(() => act(() => setFeaturesOff([])));

  it('says its rack is not playing, and one press switches DSP back on', () => {
    act(() => setFeaturesOff(['dsp']));
    render(<EqPresetTab />);
    act(() => showEqPreset(PRESET.id));
    expect(screen.getByText(en['features.dspOff.notes'])).toBeInTheDocument();
    expect(document.querySelector('.preset-notes__rack')).toHaveClass(
      'is-unheard',
    );
    fireEvent.click(
      screen.getByRole('button', { name: en['features.dspOff.turnOn'] }),
    );
    expect(isFeatureOn('dsp')).toBe(true);
    expect(
      screen.queryByText(en['features.dspOff.notes']),
    ).not.toBeInTheDocument();
    expect(document.querySelector('.preset-notes__rack')).not.toHaveClass(
      'is-unheard',
    );
  });

  it("edits a copy's curve here, with the rack kept, and the DSP page's way when DSP is on", () => {
    act(() => setFeaturesOff(['dsp']));
    act(() =>
      startPresetEditSession(
        { presetId: 'mine', name: 'Mine', isNew: true, curve: flatCurve() },
        { dsp: readDspSettings(), voicing: undefined },
      ),
    );
    render(<EqPresetTab />);
    expect(screen.getByText(en['features.dspOff.editing'])).toBeInTheDocument();
    expect(tiles()).toHaveLength(0);
    // POSITIVE CONTROL: with DSP on, the grid stays and the copy is the DSP
    // page's to edit.
    act(() => setFeaturesOff([]));
    expect(
      screen.queryByText(en['features.dspOff.editing']),
    ).not.toBeInTheDocument();
    expect(tiles().length).toBeGreaterThan(1);
    act(() => endPresetEditSession());
  });

  it('says so on its card, in the line that lists its rack', () => {
    act(() => setFeaturesOff(['dsp']));
    render(<EqPresetTab />);
    const offPrefix = en['features.dspOff.hint'].replace('{rack}', '');
    expect(tiles().some((tile) => tile.textContent?.includes(offPrefix))).toBe(
      true,
    );
    act(() => setFeaturesOff([]));
    // POSITIVE CONTROL: with DSP on, no card says it.
    expect(tiles().some((tile) => tile.textContent?.includes(offPrefix))).toBe(
      false,
    );
  });
});

describe('a curve edited here with the DSP part switched off', () => {
  /** A copy open with DSP off; a new one counts as changed from the start. */
  const open = (isChanged: boolean) => {
    act(() => setFeaturesOff(['dsp']));
    act(() =>
      startPresetEditSession(
        {
          presetId: 'mine',
          name: 'Mine',
          isNew: isChanged,
          curve: flatCurve(),
        },
        { dsp: readDspSettings(), voicing: undefined },
      ),
    );
  };
  const editing = () => screen.queryByText(en['features.dspOff.editing']);
  const kept = () => screen.queryByRole('region', { name: en['eq.own.draft'] });

  afterEach(() => {
    act(() => endPresetEditSession());
    act(() => setFeaturesOff([]));
  });

  it('has its own Save and Discard, and Discard closes it back into the presets', async () => {
    open(true);
    render(<EqPresetTab />);
    expect(editing()).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: en['eq.own.save'] }),
    ).toBeInTheDocument();
    expect(tiles()).toHaveLength(0);
    await act(async () => {
      fireEvent.click(
        screen.getByRole('button', { name: en['eq.own.discard'] }),
      );
    });
    expect(readPresetEditSession()).toBeUndefined();
    expect(editing()).not.toBeInTheDocument();
    expect(tiles().length).toBeGreaterThan(1);
  });

  it('Browse presets puts it aside, still playing, under its bar; Back to it brings it back', () => {
    open(true);
    render(<EqPresetTab />);
    fireEvent.click(
      screen.getByRole('button', { name: en['features.dspOff.browse'] }),
    );
    expect(editing()).not.toBeInTheDocument();
    expect(tiles().length).toBeGreaterThan(1);
    const bar = kept();
    expect(bar).toHaveTextContent('Mine');
    expect(bar).toHaveTextContent(en['eq.own.draftPlaying']);
    expect(readPresetEditSession()?.name).toBe('Mine');
    fireEvent.click(
      within(bar as HTMLElement).getByRole('button', {
        name: en['eq.own.backTo'],
      }),
    );
    expect(editing()).toBeInTheDocument();
    expect(kept()).not.toBeInTheDocument();
  });

  it('shows a parked draft over the presets, not playing, and drops it on Discard', async () => {
    open(true);
    act(() => parkPresetEdit(readDspSettings()));
    render(<EqPresetTab />);
    expect(editing()).not.toBeInTheDocument();
    expect(tiles().length).toBeGreaterThan(1);
    const bar = kept();
    expect(bar).toHaveTextContent(en['eq.own.draftParked']);
    await act(async () => {
      fireEvent.click(
        within(bar as HTMLElement).getByRole('button', {
          name: en['eq.own.discard'],
        }),
      );
    });
    expect(readPresetEditSession()).toBeUndefined();
    expect(kept()).not.toBeInTheDocument();
  });

  it('says to finish the draft first when another preset is edited over it', () => {
    open(true);
    act(() => setPresetEditAside(true));
    render(<EqPresetTab />);
    expect(screen.queryByText(en['eq.own.draftFirst'])).not.toBeInTheDocument();
    act(() => askToFinishDraftFirst());
    expect(screen.getByText(en['eq.own.draftFirst'])).toBeInTheDocument();
  });

  it('POSITIVE CONTROL: no draft, no bar', () => {
    act(() => setFeaturesOff(['dsp']));
    render(<EqPresetTab />);
    expect(kept()).not.toBeInTheDocument();
    expect(tiles().length).toBeGreaterThan(1);
  });
});
