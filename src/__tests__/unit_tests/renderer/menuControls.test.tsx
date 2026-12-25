/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The sliders and the knobs in the window's menu (Ivan, 2026-12-14): a row
 * each with what is worn, which opens Plus ("it should send to the store not
 * there"), and under the sliders' their size and texture. The picker that
 * stood there first, and in the compact player's menu, is gone.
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
import en from 'common/i18n/en';
import ActionsMenuLook from 'renderer/components/ActionsMenuLook';
import { refreshLookStore } from 'renderer/store/lookStoreState';
import { setKnobDesign } from 'renderer/utils/knobDesign';
import { setSliderHandle } from 'renderer/utils/sliderHandle';
import { setSliderSize } from 'renderer/utils/sliderSize';
import { setSliderPane } from 'renderer/utils/sliderPane';
import {
  controlsPack,
  ownPacks,
  sliderWithPane,
} from '../../utils/controlsPackKit';

const root = () => document.documentElement.dataset;
const onStorePlace = jest.fn();

const openMenu = () => {
  render(<ActionsMenuLook onStorePlace={onStorePlace} />);
};

const rowKey = (place: 'sliders' | 'knobs') =>
  screen.getByRole('menuitem', {
    name: `${en[`lookStore.place.${place}`]}: ${en['lookStore.worn.choose']}`,
  });

afterEach(async () => {
  cleanup();
  setSliderHandle('rect');
  setSliderSize('m');
  setSliderPane('pack');
  setKnobDesign('classic');
  await act(() => ownPacks([], refreshLookStore));
});

describe('the sliders and the knobs in the window’s menu', () => {
  it('shows what is worn on the sliders’ and the knobs’ rows', () => {
    openMenu();
    expect(rowKey('sliders').querySelector('.slider-art--rect')).not.toBeNull();
    expect(rowKey('knobs').querySelector('.knob--k-classic')).not.toBeNull();
  });

  // The menu's looks from the Store (Ivan, 2026-12-14: "a way to remove the
  // looks ... in the main menu"): the worn pack is named, and its cross puts
  // FluidEQ's own back; FluidEQ's own worn has no cross to press.
  it('takes a Store handle off from the menu, back to the app’s own', async () => {
    await act(() => ownPacks([controlsPack('test-brass')], refreshLookStore));
    setSliderHandle('pack:test-brass');
    openMenu();
    const offs = screen.getAllByRole('menuitem', {
      name: en['lookStore.worn.takeOff'].replace('{name}', 'Test brass'),
    });
    expect(offs).toHaveLength(1);
    fireEvent.click(offs[0]);
    expect(root().sliderHandle).toBe('rect');
    expect(
      screen.queryByRole('menuitem', {
        name: en['lookStore.worn.takeOff'].replace('{name}', 'Test brass'),
      }),
    ).toBeNull();
  });

  it('wears the app’s own in place of a pack the account no longer has, and keeps the choice', async () => {
    await act(() => ownPacks([controlsPack('test-brass')], refreshLookStore));
    setSliderHandle('pack:test-brass');
    expect(root().sliderCap).toBe('pk-test-brass');
    await act(() => ownPacks([], refreshLookStore));
    expect(root().sliderCap).toBeUndefined();
    expect(root().sliderHandle).toBe('rect');
    expect(window.localStorage.getItem('fluideq.sliderHandle')).toBe(
      'pack:test-brass',
    );
    // Back with the pack.
    await act(() => ownPacks([controlsPack('test-brass')], refreshLookStore));
    expect(root().sliderCap).toBe('pk-test-brass');
  });

  // The window's menu lists no handles or dials of its own: its rows open
  // the Store, on the worn pack's page (2026-12-14: "get rid of these dude",
  // "it should send to the store not there").
  it('sends the window menu’s sliders and knobs rows to the Store, not to a picker', async () => {
    onStorePlace.mockClear();
    openMenu();
    fireEvent.click(rowKey('sliders'));
    expect(onStorePlace).toHaveBeenLastCalledWith('sliders', undefined);
    fireEvent.click(rowKey('knobs'));
    expect(onStorePlace).toHaveBeenLastCalledWith('knobs', undefined);
    cleanup();

    // A Store handle worn: its own page, on its own pack's shelf (a slider
    // pack's on Sliders, a knob pack that brings a handle too on Knobs).
    await act(() =>
      ownPacks(
        [
          controlsPack('test-tube', { knob: undefined, power: undefined }),
          controlsPack('test-brass'),
        ],
        refreshLookStore,
      ),
    );
    setSliderHandle('pack:test-tube');
    openMenu();
    fireEvent.click(rowKey('sliders'));
    expect(onStorePlace).toHaveBeenLastCalledWith('sliders', 'test-tube');
    act(() => setSliderHandle('pack:test-brass'));
    fireEvent.click(rowKey('sliders'));
    expect(onStorePlace).toHaveBeenLastCalledWith('knobs', 'test-brass');
  });

  it('sizes the sliders from under their row in the window’s menu', () => {
    openMenu();
    const keys = within(
      screen.getByRole('group', { name: en['controls.size'] }),
    ).getAllByRole('menuitemradio');
    expect(keys.map((key) => key.textContent)).toEqual(['S', 'M', 'L', 'XL']);
    expect(keys[1]).toHaveAttribute('aria-checked', 'true');
    fireEvent.click(keys[3]);
    expect(root().sliderSize).toBe('xl');
    expect(keys[3]).toHaveAttribute('aria-checked', 'true');
  });

  it('offers the pane under the window menu’s sliders only while the worn handle brings one', async () => {
    await act(() =>
      ownPacks(
        [
          controlsPack('test-brass', sliderWithPane()),
          controlsPack('test-steel'),
        ],
        refreshLookStore,
      ),
    );
    openMenu();
    // The app's own handle worn: nothing to choose, no row.
    expect(
      screen.queryByRole('group', { name: en['controls.pane'] }),
    ).toBeNull();
    act(() => setSliderHandle('pack:test-brass'));
    const keys = within(
      screen.getByRole('group', { name: en['controls.pane'] }),
    ).getAllByRole('menuitemradio');
    expect(keys[0]).toHaveAttribute('aria-checked', 'true');
    fireEvent.click(keys[1]);
    expect(root().sliderPane).toBe('app');
    act(() => setSliderHandle('pack:test-steel'));
    expect(
      screen.queryByRole('group', { name: en['controls.pane'] }),
    ).toBeNull();
  });
});
