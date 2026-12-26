/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { forgetSettings } from 'renderer/utils/settingsReset';

const readOnLaunch = (): boolean => {
  let enabled = false;
  jest.isolateModules(() => {
    const { isSinglePlayerEnabled } = jest.requireActual<
      typeof import('renderer/utils/singlePlayer')
    >('renderer/utils/singlePlayer');
    enabled = isSinglePlayerEnabled();
  });
  return enabled;
};

describe('one player at a time preference', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  it('starts off with no saved preference', () => {
    expect(readOnLaunch()).toBe(false);
  });

  it('keeps being switched on until the settings are reset', () => {
    localStorage.setItem('fluideq.singlePlayer', 'true');
    expect(readOnLaunch()).toBe(true);

    const outputs = JSON.stringify(['headphones']);
    const volumes = JSON.stringify({ headphones: 0.4 });
    localStorage.setItem('fluideq-mirror-target-guids', outputs);
    localStorage.setItem('fluideq-mirror-volumes', volumes);
    forgetSettings(localStorage);

    expect(readOnLaunch()).toBe(false);
    expect(localStorage.getItem('fluideq-mirror-target-guids')).toBe(outputs);
    expect(localStorage.getItem('fluideq-mirror-volumes')).toBe(volumes);
  });
});
