/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The main menu's Features column: three presets and a switch for each part
 * of FluidEQ that can be switched off, kept in step with main, and a page
 * switched off never opened on.
 */

import '@testing-library/jest-dom';
import type * as TestingLibrary from '@testing-library/react';
import type { ReactElement } from 'react';
import { FEATURES_OFF_KEY, type TFeaturesOff } from 'common/features';
import en from 'common/i18n/en';
// Transformed while the file is collected, outside any test's time budget.
import '@testing-library/react/pure';
import '../../../renderer/components/FeaturesSection';

let library: typeof TestingLibrary | undefined;
let mainOff: TFeaturesOff = [];
const featuresOff = jest.fn(async () => mainOff);
const setFeaturesOff = jest.fn(async (off: TFeaturesOff) => off);

beforeEach(() => {
  mainOff = [];
  window.localStorage.clear();
  window.electron = {
    platform: 'win32',
    ipcRenderer: { featuresOff, setFeaturesOff },
  } as unknown as typeof window.electron;
});

afterEach(() => {
  library?.cleanup();
  library = undefined;
  featuresOff.mockClear();
  setFeaturesOff.mockClear();
});

/** The column from a fresh registry: the window's copy is read at load. */
const rendered = async () => {
  let Section: (() => ReactElement | null) | undefined;
  jest.isolateModules(() => {
    /* eslint-disable global-require -- a fresh module registry is the point */
    library = require('@testing-library/react/pure');
    Section = require('../../../renderer/components/FeaturesSection').default;
    /* eslint-enable global-require */
  });
  if (!Section || !library) {
    throw new Error('FeaturesSection did not load');
  }
  const fresh = library;
  fresh.render(<Section />);
  await fresh.act(async () => undefined);
  return fresh;
};

const switchOf = (fresh: typeof TestingLibrary, name: string) =>
  fresh.screen.getByRole('checkbox', { name });

const preset = (fresh: typeof TestingLibrary, key: keyof typeof en) =>
  fresh.screen.getByRole('menuitemradio', { name: en[key] });

it('starts with everything on, Everything chosen', async () => {
  const fresh = await rendered();
  expect(preset(fresh, 'features.preset.everything')).toHaveAttribute(
    'aria-checked',
    'true',
  );
  expect(switchOf(fresh, en['tabs.library'])).toBeChecked();
  expect(switchOf(fresh, en['tabs.dsp'])).toBeChecked();
  // The two that never go off are said, with no switch to press.
  expect(fresh.screen.getByText(en['features.fixed'])).toBeInTheDocument();
  expect(
    fresh.screen.queryByRole('checkbox', { name: en['tabs.eq'] }),
  ).not.toBeInTheDocument();
});

it('switches the players and the shared places off for Audio processing only', async () => {
  const fresh = await rendered();
  await fresh.act(async () => {
    fresh.fireEvent.click(preset(fresh, 'features.preset.audio'));
  });

  expect(setFeaturesOff).toHaveBeenLastCalledWith(
    expect.arrayContaining(['library', 'karaoke', 'video', 'share']),
  );
  expect(switchOf(fresh, en['tabs.library'])).not.toBeChecked();
  expect(switchOf(fresh, en['tabs.share'])).not.toBeChecked();
  expect(switchOf(fresh, en['tabs.dsp'])).toBeChecked();
  expect(switchOf(fresh, en['mic.tab'])).toBeChecked();
  expect(preset(fresh, 'features.preset.audio')).toHaveAttribute(
    'aria-checked',
    'true',
  );
});

it('lights Your own choice when one switch leaves every preset', async () => {
  const fresh = await rendered();
  await fresh.act(async () => {
    fresh.fireEvent.click(switchOf(fresh, en['tabs.karaoke']));
  });

  expect(setFeaturesOff).toHaveBeenLastCalledWith(['karaoke']);
  expect(
    fresh.screen.getByText(en['features.preset.own']).closest('div'),
  ).toHaveClass('is-chosen');
  expect(preset(fresh, 'features.preset.everything')).toHaveAttribute(
    'aria-checked',
    'false',
  );
});

it("takes main's word over the window's own copy", async () => {
  window.localStorage.setItem(FEATURES_OFF_KEY, JSON.stringify(['share']));
  mainOff = ['karaoke'];
  const fresh = await rendered();

  expect(featuresOff).toHaveBeenCalledTimes(1);
  expect(switchOf(fresh, en['tabs.karaoke'])).not.toBeChecked();
  expect(switchOf(fresh, en['tabs.share'])).toBeChecked();
  expect(
    JSON.parse(window.localStorage.getItem(FEATURES_OFF_KEY) ?? ''),
  ).toEqual(['karaoke']);
});

describe('the page the window opens on', () => {
  const readTab = () => {
    let read: (() => string) | undefined;
    jest.isolateModules(() => {
      // eslint-disable-next-line global-require -- read with this run's copy
      read = require('../../../renderer/workspaceTabs').readWorkspaceTab;
    });
    if (!read) {
      throw new Error('workspaceTabs did not load');
    }
    return read();
  };

  it('is never a part switched off, and the EQ instead', () => {
    window.localStorage.setItem('fluideq.workspaceTab', 'library');
    window.localStorage.setItem(FEATURES_OFF_KEY, JSON.stringify(['library']));
    expect(readTab()).toBe('eq');
  });

  it('is the remembered page while its part is on', () => {
    window.localStorage.setItem('fluideq.workspaceTab', 'library');
    window.localStorage.setItem(FEATURES_OFF_KEY, JSON.stringify(['share']));
    expect(readTab()).toBe('library');
  });
});
