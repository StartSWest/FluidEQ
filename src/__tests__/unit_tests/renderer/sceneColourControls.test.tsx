/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import '@testing-library/jest-dom';
import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
} from '@testing-library/react';
import type { IScenePack } from 'common/scenePacks';
import SceneColourControls from 'renderer/graph/SceneColourControls';
import { reportSceneColourControls } from 'renderer/utils/sceneAppColours';
import {
  setScenePalette,
  useSceneColourChoice,
} from 'renderer/utils/sceneColourChoiceStore';
import useSceneChoices from 'renderer/utils/useSceneChoices';
import {
  clearListenerParams,
  setListenerParam,
} from 'renderer/utils/sceneParamStore';

jest.mock('renderer/utils/I18nContext', () => ({
  useTranslation: () => ({ t: (key: string) => key, locale: 'en' }),
}));

/**
 * What the scene on the graph is drawn in, set by whoever is watching (Ivan,
 * 2026-12-10: "currently the only way is on studio").
 */
const LOOK = 'member:someone:afterglow';
const KEY = 'fluideq.sceneColours';
const OWN = { stops: ['#ff3d81', '#8fd0ff'] };

const pack = {
  params: [
    {
      id: 'mode',
      names: { en: 'Mode' },
      min: 0,
      max: 1,
      value: 0,
      options: [{ names: { en: 'Run' } }, { names: { en: 'One' } }],
    },
  ],
  palettes: [
    { id: 'wave', names: { en: 'Wave' }, showWhen: { mode: [0] }, ...OWN },
  ],
  colours: [
    {
      id: 'one',
      names: { en: 'One colour' },
      value: '#ffffff',
      showWhen: { mode: [1] },
    },
  ],
} as unknown as IScenePack;

beforeEach(() => {
  act(() => {
    setScenePalette(LOOK, 'wave', OWN, OWN);
    clearListenerParams(LOOK);
    reportSceneColourControls(LOOK, pack);
  });
});

it('shows the colours the scene is drawn in as its choices stand', () => {
  const { rerender } = render(<SceneColourControls lookId={LOOK} />);
  expect(screen.getByText('Wave')).toBeInTheDocument();
  expect(screen.queryByText('One colour')).toBeNull();
  act(() => setListenerParam(LOOK, 'mode', 1, 0));
  rerender(<SceneColourControls lookId={LOOK} />);
  expect(screen.queryByText('Wave')).toBeNull();
  expect(screen.getByText('One colour')).toBeInTheDocument();
});

it('shows nothing for a scene with no colours, or not loaded yet', () => {
  const { container } = render(<SceneColourControls lookId="premium:other" />);
  expect(container).toBeEmptyDOMElement();
});

it('keeps the listener’s colours for that scene, and its own puts them back', () => {
  render(<SceneColourControls lookId={LOOK} />);
  const reset = screen.getByRole('button', { name: 'studio.settings.reset' });
  expect(reset).toBeDisabled();
  fireEvent.click(
    screen.getByRole('button', { name: 'studioPalette.reverse' }),
  );
  expect(JSON.parse(window.localStorage.getItem(KEY) ?? '{}')).toEqual({
    [LOOK]: { palettes: { wave: { stops: ['#8fd0ff', '#ff3d81'] } } },
  });
  // What the scene is drawn with, and the window's colours taken from.
  const { result } = renderHook(() => useSceneChoices(LOOK));
  expect(result.current?.palettes?.wave.stops).toEqual(['#8fd0ff', '#ff3d81']);
  expect(reset).toBeEnabled();
  fireEvent.click(reset);
  expect(window.localStorage.getItem(KEY)).toBeNull();
  expect(result.current).toBeUndefined();
});

it('hands out one object while nothing changes, or every frame repaints', () => {
  act(() =>
    setScenePalette(LOOK, 'wave', { stops: ['#000000', '#ffffff'] }, OWN),
  );
  const { result, rerender } = renderHook(() => ({
    choice: useSceneColourChoice(LOOK),
    all: useSceneChoices(LOOK),
  }));
  const first = result.current;
  rerender();
  expect(result.current.choice).toBe(first.choice);
  expect(result.current.all).toBe(first.all);
});
