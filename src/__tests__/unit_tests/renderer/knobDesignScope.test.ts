/**
 * The dials' look: one choice for the full app and one for the amp, as the
 * sliders' handle is kept: the app's own knob, or one from the Store
 * (Ivan, 2026-12-12: "also sliders and knobs we need them on store", "the
 * basic ones stay").
 */

import type * as LookStoreState from 'renderer/store/lookStoreState';
import type * as KnobDesign from 'renderer/utils/knobDesign';
import { controlsPack, ownPacks } from '../../utils/controlsPackKit';

type TModule = typeof KnobDesign & {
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
      ...(require('renderer/utils/knobDesign') as typeof KnobDesign),
      refreshLookStore: store.refreshLookStore,
    };
    /* eslint-enable global-require */
  });
  if (!loaded) {
    throw new Error('the store did not load');
  }
  return loaded;
};

const BRASS = 'pack:test-brass';
const STEEL = 'pack:test-steel';

describe('the dials’ look', () => {
  it('starts a new install on the app’s own dial, in the app and the amp', () => {
    const store = load({});
    expect(store.getKnobDesign()).toBe('classic');
    store.applyKnobDesignScope('player');
    expect(store.getKnobDesign()).toBe('classic');
  });

  it('offers the app’s own alone: the others are the Store’s', () => {
    const store = load({});
    expect(store.KNOB_DESIGNS).toEqual(['classic']);
  });

  it('is remembered apart for the app and the amp', async () => {
    const store = load({});
    await ownPacks(
      [controlsPack('test-brass'), controlsPack('test-steel')],
      store.refreshLookStore,
    );
    store.setKnobDesign(BRASS);
    expect(store.getKnobDesign()).toBe(BRASS);
    store.applyKnobDesignScope('player');
    expect(store.getKnobDesign()).toBe('classic');
    store.setKnobDesign(STEEL);
    expect(store.getKnobDesign()).toBe(STEEL);
    store.applyKnobDesignScope('app');
    expect(store.getKnobDesign()).toBe(BRASS);
    expect(window.localStorage.getItem('fluideq.knobDesign')).toBe(BRASS);
    expect(window.localStorage.getItem('fluideq.knobDesign.player')).toBe(
      STEEL,
    );
  });

  it('wears the app’s own in place of a knob whose pack the account has not got, until it has it', async () => {
    const store = load({ 'fluideq.knobDesign': BRASS });
    expect(store.getKnobDesign()).toBe('classic');
    await ownPacks([controlsPack('test-brass')], store.refreshLookStore);
    expect(store.getKnobDesign()).toBe(BRASS);
    // A pack that brings a handle and no knob is no knob.
    await ownPacks(
      [controlsPack('test-brass', { knob: undefined, power: undefined })],
      store.refreshLookStore,
    );
    expect(store.getKnobDesign()).toBe('classic');
  });

  it('writes nothing until a choice changes', () => {
    const store = load({});
    store.setKnobDesign('classic');
    store.applyKnobDesignScope('player');
    store.setKnobDesign('classic');
    expect(window.localStorage.getItem('fluideq.knobDesign')).toBeNull();
    expect(window.localStorage.getItem('fluideq.knobDesign.player')).toBeNull();
  });

  it('keeps each choice across launches', async () => {
    const store = load({
      'fluideq.knobDesign': BRASS,
      'fluideq.knobDesign.player': STEEL,
    });
    await ownPacks(
      [controlsPack('test-brass'), controlsPack('test-steel')],
      store.refreshLookStore,
    );
    expect(store.getKnobDesign()).toBe(BRASS);
    store.applyKnobDesignScope('player');
    expect(store.getKnobDesign()).toBe(STEEL);
  });

  // The nine knobs that left for the Store on 2026-12-12 are no knob the
  // app draws: somebody who wore one starts on the app's own.
  it.each([
    'alu',
    'bakelite',
    'led',
    'hifi',
    'console',
    'glass',
    'line',
    'synth',
    'neon',
  ])(
    'starts on the app’s own dial for %s, which left for the Store',
    (gone) => {
      const store = load({ 'fluideq.knobDesign': gone });
      expect(store.getKnobDesign()).toBe('classic');
    },
  );

  it('starts on the app’s own dial when what is stored is no dial', () => {
    const store = load({ 'fluideq.knobDesign': 'triangle' });
    expect(store.getKnobDesign()).toBe('classic');
  });

  // A window theme is the whole look in both windows (Ivan, 2026-12-13:
  // "each look need to come with the amp version too").
  it('is set in both windows by a window theme, and either can change its own after', async () => {
    const store = load({});
    await ownPacks(
      [controlsPack('test-brass'), controlsPack('test-steel')],
      store.refreshLookStore,
    );
    store.setKnobDesignInBothWindows(BRASS);
    expect(store.getKnobDesign()).toBe(BRASS);
    store.applyKnobDesignScope('player');
    expect(store.getKnobDesign()).toBe(BRASS);
    store.setKnobDesign(STEEL);
    store.applyKnobDesignScope('app');
    expect(store.getKnobDesign()).toBe(BRASS);
    expect(window.localStorage.getItem('fluideq.knobDesign.player')).toBe(
      STEEL,
    );
  });

  it('is taken off where it is still worn when its window theme is, and kept where it was changed since', async () => {
    const store = load({});
    await ownPacks(
      [controlsPack('test-brass'), controlsPack('test-steel')],
      store.refreshLookStore,
    );
    store.setKnobDesignInBothWindows(BRASS);
    store.applyKnobDesignScope('player');
    store.setKnobDesign(STEEL);
    store.takeOffKnobDesignWhereWorn(BRASS);
    expect(store.getKnobDesign()).toBe(STEEL);
    store.applyKnobDesignScope('app');
    expect(store.getKnobDesign()).toBe('classic');
    expect(window.localStorage.getItem('fluideq.knobDesign')).toBe('classic');
  });
});
