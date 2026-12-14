/**
 * The EQ sliders' handle, round or rectangular: one choice for the full app
 * and one for the amp (Ivan, 2026-09-28: "the EQ knobs circle or rect setting
 * need to be different on amp and full app, each can have their own").
 */

import type * as LookStoreState from 'renderer/store/lookStoreState';
import type * as SliderHandle from 'renderer/utils/sliderHandle';
import { controlsPack, ownPacks } from '../../utils/controlsPackKit';

type TModule = typeof SliderHandle & {
  refreshLookStore: (typeof LookStoreState)['refreshLookStore'];
};

// The store reads its choices once, when it is first loaded: each case
// starts from its own storage and its own copy of the module, and of the
// Store's packs it reads them from.
const load = (stored: Record<string, string>): TModule => {
  window.localStorage.clear();
  Object.entries(stored).forEach(([key, value]) =>
    window.localStorage.setItem(key, value),
  );
  let loaded: TModule | undefined;
  jest.isolateModules(() => {
    /* eslint-disable global-require -- a copy of each module for this case */
    const store =
      require('renderer/store/lookStoreState') as typeof LookStoreState;
    loaded = {
      ...(require('renderer/utils/sliderHandle') as typeof SliderHandle),
      refreshLookStore: store.refreshLookStore,
    };
    /* eslint-enable global-require */
  });
  if (!loaded) {
    throw new Error('the store did not load');
  }
  return loaded;
};

const onRoot = () => document.documentElement.dataset.sliderHandle;
const capOnRoot = () => document.documentElement.dataset.sliderCap;

describe('the EQ sliders’ handle', () => {
  // A new install: the fader cap in the app, the round knob in the amp
  // (Ivan, 2026-09-29).
  it('starts a new install rectangular in the app and round in the amp', () => {
    load({});
    expect(onRoot()).toBe('rect');
    const store = load({});
    store.applySliderHandleScope('player');
    expect(onRoot()).toBe('round');
  });

  it('is remembered apart for the app and the amp', () => {
    const store = load({});
    store.setSliderHandle('round');
    store.applySliderHandleScope('player');
    store.setSliderHandle('rect');
    expect(onRoot()).toBe('rect');
    store.applySliderHandleScope('app');
    expect(onRoot()).toBe('round');
    expect(window.localStorage.getItem('fluideq.sliderHandle')).toBe('round');
    expect(window.localStorage.getItem('fluideq.sliderHandle.player')).toBe(
      'rect',
    );
  });

  it('writes nothing until a choice changes', () => {
    const store = load({});
    store.setSliderHandle('rect');
    store.applySliderHandleScope('player');
    store.setSliderHandle('round');
    expect(window.localStorage.getItem('fluideq.sliderHandle')).toBeNull();
    expect(
      window.localStorage.getItem('fluideq.sliderHandle.player'),
    ).toBeNull();
  });

  it('is a change of the amp’s own while the window is the amp', () => {
    const store = load({ 'fluideq.sliderHandle': 'rect' });
    store.applySliderHandleScope('player');
    store.setSliderHandle('round');
    expect(onRoot()).toBe('round');
    store.applySliderHandleScope('app');
    expect(onRoot()).toBe('rect');
    expect(window.localStorage.getItem('fluideq.sliderHandle')).toBe('rect');
    expect(window.localStorage.getItem('fluideq.sliderHandle.player')).toBe(
      'round',
    );
  });

  // Somebody who picked in the app before the amp had a choice of its own:
  // the amp keeps the shape it had, whichever that was.
  it.each(['round', 'rect'])(
    'starts the amp on the app’s choice (%s) when the amp has none yet',
    (app) => {
      const store = load({ 'fluideq.sliderHandle': app });
      store.applySliderHandleScope('player');
      expect(onRoot()).toBe(app);
    },
  );

  // A Store handle stands in one of the app's two boxes, as its pack says:
  // the root still says which box, for everything sized by it, and says the
  // pack's cap beside it.
  it.each(['rect', 'round'] as const)(
    'wears a Store handle in the %s box its pack says',
    async (box) => {
      const store = load({});
      await ownPacks(
        [
          controlsPack('test-brass', {
            slider: { box, cap: [{ picture: 'cap' }] },
          }),
        ],
        store.refreshLookStore,
      );
      store.setSliderHandle('pack:test-brass');
      expect(onRoot()).toBe(box);
      expect(capOnRoot()).toBe('pk-test-brass');
      expect(store.getSliderHandle()).toBe('pack:test-brass');
      expect(window.localStorage.getItem('fluideq.sliderHandle')).toBe(
        'pack:test-brass',
      );
    },
  );

  it('wears the mode’s own default in place of a pack the account has not got, until it has it', async () => {
    const store = load({ 'fluideq.sliderHandle.player': 'pack:test-brass' });
    store.applySliderHandleScope('player');
    expect(onRoot()).toBe('round');
    expect(capOnRoot()).toBeUndefined();
    expect(store.getSliderHandle()).toBe('round');
    await ownPacks([controlsPack('test-brass')], store.refreshLookStore);
    expect(capOnRoot()).toBe('pk-test-brass');
    expect(store.getSliderHandle()).toBe('pack:test-brass');
  });

  // The eight handles that left for the Store on 2026-12-12 are no handle
  // the app draws: somebody who wore one starts on the default.
  it.each([
    'console',
    'alu',
    'hifi',
    'line',
    'pointer',
    'glass',
    'neon',
    'knurl',
  ])('starts on the default for %s, which left for the Store', (gone) => {
    load({ 'fluideq.sliderHandle': gone });
    expect(onRoot()).toBe('rect');
    expect(capOnRoot()).toBeUndefined();
  });

  it('says no cap while the handle draws itself', async () => {
    const store = load({ 'fluideq.sliderHandle': 'pack:test-brass' });
    await ownPacks([controlsPack('test-brass')], store.refreshLookStore);
    expect(capOnRoot()).toBe('pk-test-brass');
    store.setSliderHandle('round');
    expect(onRoot()).toBe('round');
    expect(capOnRoot()).toBeUndefined();
    // The amp has no pick of its own yet, so it starts on the app's as it
    // was at launch; back in the app, the cap stays off.
    store.applySliderHandleScope('player');
    expect(capOnRoot()).toBe('pk-test-brass');
    store.applySliderHandleScope('app');
    expect(capOnRoot()).toBeUndefined();
  });

  it('starts on the default when what is stored is no handle', () => {
    load({ 'fluideq.sliderHandle': 'triangle' });
    expect(onRoot()).toBe('rect');
    expect(capOnRoot()).toBeUndefined();
  });

  it('keeps each choice across launches', () => {
    const store = load({
      'fluideq.sliderHandle': 'rect',
      'fluideq.sliderHandle.player': 'round',
    });
    expect(onRoot()).toBe('rect');
    store.applySliderHandleScope('player');
    expect(onRoot()).toBe('round');
  });

  // A window theme is the whole look in both windows (Ivan, 2026-12-13:
  // "each look need to come with the amp version too").
  it('is set in both windows by a window theme, and either can change its own after', () => {
    const store = load({});
    store.setSliderHandleInBothWindows('round');
    expect(onRoot()).toBe('round');
    store.applySliderHandleScope('player');
    expect(onRoot()).toBe('round');
    store.setSliderHandleInBothWindows('rect');
    expect(onRoot()).toBe('rect');
    expect(window.localStorage.getItem('fluideq.sliderHandle')).toBe('rect');
    expect(window.localStorage.getItem('fluideq.sliderHandle.player')).toBe(
      'rect',
    );
    store.setSliderHandle('round');
    store.applySliderHandleScope('app');
    expect(onRoot()).toBe('rect');
  });

  it('is taken off where it is still worn when its window theme is, and kept where it was changed since', async () => {
    const store = load({});
    await ownPacks([controlsPack('test-brass')], store.refreshLookStore);
    store.setSliderHandleInBothWindows('pack:test-brass');
    store.applySliderHandleScope('player');
    store.setSliderHandle('rect');
    store.applySliderHandleScope('app');
    store.takeOffSliderHandleWhereWorn('pack:test-brass');
    expect(onRoot()).toBe('rect');
    expect(capOnRoot()).toBeUndefined();
    expect(window.localStorage.getItem('fluideq.sliderHandle')).toBe('rect');
    expect(window.localStorage.getItem('fluideq.sliderHandle.player')).toBe(
      'rect',
    );
    // The amp's own default where it still wore the theme's.
    store.setSliderHandleInBothWindows('pack:test-brass');
    store.takeOffSliderHandleWhereWorn('pack:test-brass');
    store.applySliderHandleScope('player');
    expect(onRoot()).toBe('round');
  });
});
