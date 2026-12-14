/**
 * @jest-environment jsdom
 *
 * The Controls picker in the actions menu's look column (Ivan, 2026-12-11:
 * "have a nice setting to change them"; 2026-12-12: "also sliders and knobs
 * we need them on store", "the basic ones stay"): the app's own two handles
 * and its knob, and under them those from the Store the account has.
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
const onStore = jest.fn();

const openPicker = () => {
  render(<ActionsMenuLook onStore={onStore} onStorePlace={jest.fn()} />);
  // The sliders' row of the menu's look column opens it (2026-12-14: the
  // Controls row it stood behind went into those rows).
  fireEvent.click(
    screen.getByRole('menuitem', {
      name: `${en['lookStore.place.sliders']}: ${en['lookStore.worn.choose']}`,
    }),
  );
};

const names = (group: HTMLElement) =>
  within(group)
    .getAllByRole('menuitemradio')
    .map((tile) => tile.getAttribute('aria-label'));

const group = (name: string, index = 0) =>
  screen.getAllByRole('group', { name })[index];

afterEach(async () => {
  cleanup();
  setSliderHandle('rect');
  setSliderSize('m');
  setSliderPane('pack');
  setKnobDesign('classic');
  await act(() => ownPacks([], refreshLookStore));
});

describe('the Controls picker', () => {
  // The Store sells knobs and sliders: the picker leads to them, and the
  // menu does the opening.
  it("leads to the Store's knobs and sliders, and does nothing else on its own", () => {
    onStore.mockClear();
    openPicker();
    expect(onStore).not.toHaveBeenCalled();
    fireEvent.click(
      screen.getByRole('menuitem', { name: en['controls.store'] }),
    );
    expect(onStore).toHaveBeenCalledTimes(1);
  });

  it('shows what is worn on the sliders’ and the knobs’ rows', () => {
    render(<ActionsMenuLook onStore={onStore} onStorePlace={jest.fn()} />);
    const sliders = screen.getByRole('menuitem', {
      name: `${en['lookStore.place.sliders']}: ${en['lookStore.worn.choose']}`,
    });
    expect(sliders.querySelector('.slider-art--rect')).not.toBeNull();
    expect(
      screen
        .getByRole('menuitem', {
          name: `${en['lookStore.place.knobs']}: ${en['lookStore.worn.choose']}`,
        })
        .querySelector('.knob--k-classic'),
    ).not.toBeNull();
  });

  it('offers the app’s own two handles and its knob, the worn ones checked, and nothing from the Store without a pack', () => {
    openPicker();
    expect(names(group(en['eq.sliders']))).toEqual([
      en['eq.sliders.round'],
      en['eq.sliders.rect'],
    ]);
    expect(names(group(en['controls.knobs']))).toEqual([
      en['controls.look.classic'],
    ]);
    expect(
      screen.getByRole('menuitemradio', { name: en['eq.sliders.rect'] }),
    ).toHaveAttribute('aria-checked', 'true');
    expect(
      screen.queryByRole('group', { name: en['controls.fromStore'] }),
    ).toBeNull();
  });

  it('wears the round handle on one press', () => {
    openPicker();
    fireEvent.click(
      screen.getByRole('menuitemradio', { name: en['eq.sliders.round'] }),
    );
    expect(root().sliderHandle).toBe('round');
    expect(root().sliderCap).toBeUndefined();
    expect(window.localStorage.getItem('fluideq.sliderHandle')).toBe('round');
  });

  it('lists the Store’s handles and knobs the account has under the app’s own, by their own names', async () => {
    await act(() =>
      ownPacks(
        [
          controlsPack('test-brass'),
          controlsPack('test-tube', { knob: undefined, power: undefined }),
        ],
        refreshLookStore,
      ),
    );
    openPicker();
    const [sliders, knobs] = screen.getAllByRole('group', {
      name: en['controls.fromStore'],
    });
    expect(names(sliders)).toEqual(['Test brass', 'Test brass']);
    // Only the pack that brings a knob is among the knobs.
    expect(names(knobs)).toEqual(['Test brass']);
    expect(sliders).toHaveAttribute('data-group', 'store-sliders');
    expect(knobs).toHaveAttribute('data-group', 'store-knobs');
  });

  // Twelve window themes each brought their knob and slider, and every one
  // was listed again beside the packs it copies (Ivan, 2026-12-14: "remove
  // the knobs duplication"): a theme's come with the theme, and only the one
  // worn now is listed, so the worn tile is always on show.
  it('leaves a window theme’s knob and slider out, unless one is worn', async () => {
    const theme = { ...controlsPack('test-theme'), kind: 'theme' as const };
    await act(() =>
      ownPacks([controlsPack('test-brass'), theme], refreshLookStore),
    );
    openPicker();
    let [sliders, knobs] = screen.getAllByRole('group', {
      name: en['controls.fromStore'],
    });
    expect(within(sliders).getAllByRole('menuitemradio')).toHaveLength(1);
    expect(within(knobs).getAllByRole('menuitemradio')).toHaveLength(1);
    cleanup();

    // Positive control: the theme's handle worn, so listed and checked.
    setSliderHandle('pack:test-theme');
    openPicker();
    [sliders, knobs] = screen.getAllByRole('group', {
      name: en['controls.fromStore'],
    });
    expect(within(sliders).getAllByRole('menuitemradio')).toHaveLength(2);
    expect(within(knobs).getAllByRole('menuitemradio')).toHaveLength(1);
  });

  // The menu's looks from the Store (Ivan, 2026-12-14: "a way to remove the
  // looks ... in the main menu"): the worn pack is named, and its cross puts
  // FluidEQ's own back; FluidEQ's own worn has no cross to press.
  it('takes a Store handle off from the menu, back to the app’s own', async () => {
    await act(() => ownPacks([controlsPack('test-brass')], refreshLookStore));
    setSliderHandle('pack:test-brass');
    render(<ActionsMenuLook onStore={onStore} onStorePlace={jest.fn()} />);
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

  it('wears a Store handle in the box its pack says, and its knob with its power key', async () => {
    await act(() => ownPacks([controlsPack('test-brass')], refreshLookStore));
    openPicker();
    const [sliders, knobs] = screen.getAllByRole('group', {
      name: en['controls.fromStore'],
    });
    fireEvent.click(within(sliders).getByRole('menuitemradio'));
    expect(root().sliderHandle).toBe('rect');
    expect(root().sliderCap).toBe('pk-test-brass');
    expect(window.localStorage.getItem('fluideq.sliderHandle')).toBe(
      'pack:test-brass',
    );
    fireEvent.click(within(knobs).getByRole('menuitemradio'));
    expect(window.localStorage.getItem('fluideq.knobDesign')).toBe(
      'pack:test-brass',
    );
    expect(within(knobs).getByRole('menuitemradio')).toHaveAttribute(
      'aria-checked',
      'true',
    );
    // The sample shows the knob and the switch it brings, drawn from the pack.
    const sample = document.querySelector('.controls-sample');
    expect(sample?.querySelector('.knob--pk-test-brass')).not.toBeNull();
    expect(
      sample?.querySelector('.power-art.power-key--pk-test-brass .ctl-layer'),
    ).not.toBeNull();
    // Its sheet is on the document while it is drawn.
    expect(
      document.head.querySelector('style[data-controls-pack="test-brass"]'),
    ).not.toBeNull();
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

  it('sizes the handles on one press, the app’s own size chosen at first', () => {
    openPicker();
    const keys = within(
      screen.getByRole('group', { name: en['controls.size'] }),
    ).getAllByRole('menuitemradio');
    expect(keys.map((key) => key.textContent)).toEqual(['S', 'M', 'L', 'XL']);
    fireEvent.click(
      screen.getByRole('menuitemradio', { name: en['controls.size.l'] }),
    );
    expect(root().sliderSize).toBe('l');
    // The picker's own pictures are drawn at the size its key marks.
    expect(document.querySelector('.controls-picker')).toHaveAttribute(
      'data-size',
      'l',
    );
    expect(root().sliderHandle).toBe('rect');
  });

  it('names what is reached for at its head, and what is worn once left', () => {
    openPicker();
    const picker = document.querySelector('.controls-picker') as HTMLElement;
    const head = picker.querySelector('.controls-picker__now');
    const worn = `${en['eq.sliders.rect']} · ${en['controls.look.classic']}`;
    expect(head).toHaveTextContent(worn);
    fireEvent.pointerEnter(
      screen.getByRole('menuitemradio', { name: en['eq.sliders.round'] }),
    );
    expect(head).toHaveTextContent(en['eq.sliders.round']);
    // Reaching for it wears nothing.
    expect(root().sliderHandle).toBe('rect');
    fireEvent.pointerLeave(picker);
    expect(head).toHaveTextContent(worn);
  });

  it('opens on its way back, and goes back to the row it came from', () => {
    openPicker();
    const back = screen.getByRole('menuitem', { name: en['controls.back'] });
    expect(back).toHaveFocus();
    fireEvent.click(back);
    expect(
      screen.getByRole('menuitem', {
        name: `${en['lookStore.place.sliders']}: ${en['lookStore.worn.choose']}`,
      }),
    ).toHaveFocus();
    expect(
      screen.queryByRole('group', { name: en['controls.knobs'] }),
    ).toBeNull();

    // From the knobs' row, back to the knobs' row.
    fireEvent.click(
      screen.getByRole('menuitem', {
        name: `${en['lookStore.place.knobs']}: ${en['lookStore.worn.choose']}`,
      }),
    );
    fireEvent.click(
      screen.getByRole('menuitem', { name: en['controls.back'] }),
    );
    expect(
      screen.getByRole('menuitem', {
        name: `${en['lookStore.place.knobs']}: ${en['lookStore.worn.choose']}`,
      }),
    ).toHaveFocus();
  });

  // A Store slider brings its pane, and the listener keeps it or the app's
  // own (Ivan, 2026-12-13: "user can choose if to use its texture or the
  // app one").
  it('offers the pane a Store slider brings, or the app’s own, only where the account has one', async () => {
    openPicker();
    expect(
      screen.queryByRole('group', { name: en['controls.pane'] }),
    ).toBeNull();
    cleanup();
    await act(() =>
      ownPacks(
        [
          controlsPack('test-brass', sliderWithPane()),
          controlsPack('test-steel'),
        ],
        refreshLookStore,
      ),
    );
    openPicker();
    const keys = () =>
      within(
        screen.getByRole('group', { name: en['controls.pane'] }),
      ).getAllByRole('menuitemradio');
    // The app's own handle is worn: the keys stand, quiet, and say why.
    expect(keys().map((key) => key.textContent)).toEqual([
      en['controls.pane.pack'],
      en['controls.pane.app'],
    ]);
    keys().forEach((key) => {
      expect(key).toHaveAttribute('aria-disabled', 'true');
      expect(key).toHaveAttribute('aria-checked', 'false');
    });
    expect(
      screen.getByRole('group', { name: en['controls.pane'] }),
    ).toHaveAttribute('title', en['controls.pane.none']);
    fireEvent.click(keys()[1]);
    expect(root().sliderPane).toBeUndefined();
    // Its own handle worn: its pane, until the app's is chosen.
    act(() => setSliderHandle('pack:test-brass'));
    expect(keys()[0]).toHaveAttribute('aria-checked', 'true');
    fireEvent.click(keys()[1]);
    expect(root().sliderPane).toBe('app');
    expect(window.localStorage.getItem('fluideq.sliderPane')).toBe('app');
    expect(keys()[1]).toHaveAttribute('aria-checked', 'true');
    fireEvent.click(keys()[0]);
    expect(root().sliderPane).toBeUndefined();
    // A handle that brings none.
    act(() => setSliderHandle('pack:test-steel'));
    expect(keys()[0]).toHaveAttribute('aria-disabled', 'true');
  });
});
