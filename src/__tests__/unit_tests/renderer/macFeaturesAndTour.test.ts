/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * What 3.0 added that a Mac does not have is not offered there: no Mic
 * among the Features switches, and no What's New page about the Mic tab or
 * about an output's own effects. Windows shows every one of them, which is
 * the control beside each case. The menu FluidEQ draws on its icon is the
 * Mac's as well, so its line is said there in the Mac's words.
 */

import { FEATURES } from 'common/features';
import { translate } from 'common/i18n';
import { setWordingPlatform } from 'common/i18n/macWording';
import { featureTourFor } from 'renderer/components/featureTour/slides';
import featuresHere from 'renderer/utils/featuresHere';

const on = (platform: NodeJS.Platform | undefined) => {
  Object.defineProperty(window, 'electron', {
    configurable: true,
    value: platform === undefined ? undefined : { platform },
  });
};

afterEach(() => on(undefined));

describe('3.0 on a Mac', () => {
  it('says the icon’s own menu is in the menu bar, where it is', () => {
    setWordingPlatform('darwin');
    expect(translate('en', 'tour.v27.also.tray')).toContain('menu bar');
    setWordingPlatform('win32');
    expect(translate('en', 'tour.v27.also.tray')).toContain('by the clock');
  });

  it('gives the Mic no switch among the Features', () => {
    on('darwin');
    expect(featuresHere()).toEqual(FEATURES.filter((part) => part !== 'mic'));
    on('win32');
    expect(featuresHere()).toEqual(FEATURES);
    expect(FEATURES).toContain('mic');
  });

  it('leaves out the pages about the Mic tab and an output’s own effects', () => {
    on('darwin');
    const mac = featureTourFor('3.0.0').map((slide) => slide.id);
    expect(mac).not.toContain('mic-27');
    expect(mac).not.toContain('output-27');
    expect(mac).toContain('auto-normalize-27');
    on('win32');
    const windows = featureTourFor('3.0.0').map((slide) => slide.id);
    expect(windows).toEqual(expect.arrayContaining(['mic-27', 'output-27']));
    // Nothing else goes: the Mac's tour is Windows' without what is Windows'.
    expect(windows.filter((id) => mac.includes(id))).toEqual(mac);
  });
});
