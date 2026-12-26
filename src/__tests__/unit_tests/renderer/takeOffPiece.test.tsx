/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * A piece taken off a window that wears a theme (`takeOffPiece.ts`): the
 * theme's own comes back, then FluidEQ's, and from there the theme's again. A
 * piece put on over a theme had no way back to the theme's but to put another
 * theme on and return (2026-12-24). Worked here in the menu, as it is by hand.
 */

import '@testing-library/jest-dom';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react';
import type { IGraphRecipe } from 'common/graphPack';
import en from 'common/i18n/en';
import type { IMeterRecipe, IWaveRecipe } from 'common/instrumentPack';
import type { ILookPack, IPlate } from 'common/lookPack';
import WornLooksSection from 'renderer/components/WornLooksSection';
import { refreshLookStore } from 'renderer/store/lookStoreState';
import { useWornControls } from 'renderer/store/lookWorn';
import { wearInstrument } from 'renderer/store/wornInstruments';
import {
  takeOffWindowTheme,
  wearRackSkin,
  wearWindowTheme,
} from 'renderer/store/wornLooks';
import { packChoice } from 'renderer/utils/controlPack';
import { chooseGraphLook } from 'renderer/utils/graphStyle';
import { getKnobDesign, setKnobDesign } from 'renderer/utils/knobDesign';
import { getSliderHandle, setSliderHandle } from 'renderer/utils/sliderHandle';
import { storeLookId } from 'renderer/utils/storeGraphLooks';
import { controlsPack, ownPacks } from '../../utils/controlsPackKit';

const FACE = {
  stops: [
    { colour: '#5a3410', at: 0 },
    { colour: '#ffd9a0', at: 1 },
  ],
  light: '#ffffff',
  unlit: '#202020',
  body: 0.2,
};
const WAVE: IWaveRecipe = { style: 'ribbon', dark: FACE, light: FACE, glow: 4 };
const INKS = {
  safe: '#3cf07a',
  hot: '#ffc23a',
  over: '#ff9d4a',
  clip: '#ff4b3a',
  well: '#0b1a12',
  unlit: '#16301f',
};
const METER: IMeterRecipe = { style: 'leds', dark: INKS, light: INKS, glow: 0 };
const GRAPH: IGraphRecipe = {
  style: 'afterglow',
  palette: 'level',
  stops: FACE.stops,
  tuning: { glow: 0.5 },
};
const PLATE: IPlate = {
  base: '#3a2414',
  panel: '#202020',
  inkMuted: '#d0d0d0',
  inkFaint: '#e0e0e0',
  edge: '#808080',
  skin: [],
};

const everyPiece = (id: string, name: string): ILookPack => ({
  ...controlsPack(id),
  names: { en: name },
  rack: { dark: PLATE, light: PLATE },
  graph: GRAPH,
  wave: WAVE,
  meter: METER,
});
/** A theme that brings all six, and one that brings none of them. */
const WALNUT: ILookPack = {
  ...everyPiece('walnut', 'Walnut'),
  kind: 'theme',
  theme: { shade: 30 },
};
const BARE: ILookPack = {
  id: 'ocean',
  kind: 'theme',
  version: 1,
  names: { en: 'Ocean' },
  pictures: {},
  theme: { shade: 57 },
};
/** The same six, chosen one by one over a theme. */
const CORK = everyPiece('cork', 'Cork');

const PIECES: [string, string, () => void][] = [
  ['DSP skin', en['lookStore.part.rack'], () => wearRackSkin('cork')],
  [
    'graph look',
    en['lookStore.part.graph'],
    () => chooseGraphLook(storeLookId('cork')),
  ],
  ['wave', en['lookStore.part.wave'], () => wearInstrument('wave', 'cork')],
  ['meter', en['lookStore.part.meter'], () => wearInstrument('meter', 'cork')],
  [
    'sliders',
    en['lookStore.place.sliders'],
    () => setSliderHandle(packChoice('cork')),
  ],
  [
    'knobs',
    en['lookStore.place.knobs'],
    () => setKnobDesign(packChoice('cork')),
  ],
];

/** The menu's row of a piece: whose it says is on, and its one key. */
const row = (label: string) => {
  const line = screen
    .getByRole('menuitem', {
      name: `${label}: ${en['lookStore.worn.choose']}`,
    })
    .closest('.menu-preference');
  if (!(line instanceof HTMLElement)) {
    throw new Error(`no row for ${label}`);
  }
  return {
    whose: line.querySelector('.worn-looks__name')?.textContent,
    key: within(line)
      .getAllByRole('menuitem')
      .find((item) => item.classList.contains('worn-looks__off')),
  };
};
const press = (label: string) => {
  const { key } = row(label);
  if (!key) {
    throw new Error(`${label} has no key`);
  }
  fireEvent.click(key);
};
const OWN = en['lookStore.worn.own'];
const say = (words: string, name: string) => words.replace('{name}', name);

beforeEach(async () => {
  await act(() => ownPacks([WALNUT, BARE, CORK], refreshLookStore));
});

afterEach(() => {
  act(() => {
    takeOffWindowTheme();
    wearRackSkin(undefined);
    wearInstrument('wave', undefined);
    wearInstrument('meter', undefined);
    setSliderHandle('rect');
    setKnobDesign('classic');
  });
  cleanup();
});

describe('a piece taken off in the menu', () => {
  it.each(PIECES)(
    'gives the theme’s own %s back, then FluidEQ’s, then the theme’s again',
    (_name, label, putOn) => {
      act(() => wearWindowTheme('walnut'));
      act(putOn);
      render(<WornLooksSection onChoose={jest.fn()} />);
      expect(row(label).whose).toBe('Cork');
      expect(row(label).key).toHaveAccessibleName(
        say(en['lookStore.worn.takeOff'], 'Cork'),
      );
      press(label);
      expect(row(label).whose).toBe('Walnut');
      expect(row(label).key).toHaveAccessibleName(
        say(en['lookStore.worn.takeOff'], 'Walnut'),
      );
      press(label);
      expect(row(label).whose).toBe(OWN);
      expect(row(label).key).toHaveAccessibleName(
        say(en['lookStore.worn.themePart'], 'Walnut'),
      );
      press(label);
      expect(row(label).whose).toBe('Walnut');
    },
  );

  it.each(PIECES)(
    'gives FluidEQ’s own %s, and no way back, under no theme or one without it',
    (_name, label, putOn) => {
      act(putOn);
      render(<WornLooksSection onChoose={jest.fn()} />);
      press(label);
      expect(row(label).whose).toBe(OWN);
      expect(row(label).key).toBeUndefined();

      act(() => wearWindowTheme('ocean'));
      act(putOn);
      expect(row(label).whose).toBe('Cork');
      press(label);
      expect(row(label).whose).toBe(OWN);
      expect(row(label).key).toBeUndefined();
    },
  );
});

it('does the same from the piece’s own card', () => {
  const Card = () => {
    const { takeOff } = useWornControls('cork');
    return (
      <button type="button" onClick={takeOff}>
        off
      </button>
    );
  };
  act(() => {
    wearWindowTheme('walnut');
    setKnobDesign(packChoice('cork'));
    setSliderHandle(packChoice('cork'));
  });
  render(<Card />);
  fireEvent.click(screen.getByRole('button', { name: 'off' }));
  expect(getKnobDesign()).toBe(packChoice('walnut'));
  expect(getSliderHandle()).toBe(packChoice('walnut'));
});
