/**
 * The size of the sliders' handles: one choice for the full app and one for
 * the amp (Ivan, 2026-12-11: "we should have like an extra size option just
 * for the sliders").
 */

import type * as SliderSize from 'renderer/utils/sliderSize';

type TModule = typeof SliderSize;

// The store reads its choices once, when it is first loaded: each case
// starts from its own storage and its own copy of the module.
const load = (stored: Record<string, string>): TModule => {
  window.localStorage.clear();
  Object.entries(stored).forEach(([key, value]) =>
    window.localStorage.setItem(key, value),
  );
  let loaded: TModule | undefined;
  jest.isolateModules(() => {
    // eslint-disable-next-line global-require
    loaded = require('renderer/utils/sliderSize') as TModule;
  });
  if (!loaded) {
    throw new Error('the store did not load');
  }
  return loaded;
};

const onRoot = () => document.documentElement.dataset.sliderSize;

describe('the size of the sliders’ handles', () => {
  it('says nothing on the root at the app’s own size', () => {
    load({});
    expect(onRoot()).toBeUndefined();
  });

  it.each(['s', 'l', 'xl'] as const)('wears %s on the root', (size) => {
    const store = load({});
    store.setSliderSize(size);
    expect(onRoot()).toBe(size);
    expect(window.localStorage.getItem('fluideq.sliderSize')).toBe(size);
    // Control: back at the app's own size the root says nothing again.
    store.setSliderSize('m');
    expect(onRoot()).toBeUndefined();
  });

  it('is remembered apart for the app and the amp', () => {
    const store = load({});
    store.setSliderSize('xl');
    store.applySliderSizeScope('player');
    expect(onRoot()).toBeUndefined();
    store.setSliderSize('s');
    expect(onRoot()).toBe('s');
    store.applySliderSizeScope('app');
    expect(onRoot()).toBe('xl');
    expect(window.localStorage.getItem('fluideq.sliderSize')).toBe('xl');
    expect(window.localStorage.getItem('fluideq.sliderSize.player')).toBe('s');
  });

  it('keeps each choice across launches, and ignores what is no size', () => {
    const store = load({
      'fluideq.sliderSize': 'l',
      'fluideq.sliderSize.player': 'huge',
    });
    expect(onRoot()).toBe('l');
    store.applySliderSizeScope('player');
    expect(onRoot()).toBeUndefined();
  });
});
