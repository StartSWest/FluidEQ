/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { PRODUCT_VERSION } from '../../../common/branding';
import { featureTourKey } from '../../../common/featureTour';
import {
  FEATURE_TOUR_DISMISSED_KEY,
  FeatureTourPage,
  opensOnFeatureTour,
  preloadLaunchTour,
} from '../../../renderer/components/featureTour/featureTourPage';

// A test run has no version, and with none What's New is never due.
jest.mock('../../../common/branding', () => ({
  ...jest.requireActual('../../../common/branding'),
  PRODUCT_VERSION: '3.1.0',
}));

// The panel itself is not what is asked about here, and draws half the app.
jest.mock('../../../renderer/components/featureTour/FeatureTour', () => ({
  __esModule: true,
  default: () => null,
}));

beforeEach(() => window.localStorage.clear());

it('is due in this run, or nothing below asks anything', () => {
  expect(featureTourKey(PRODUCT_VERSION)).toBe('3.1');
});

it('fetches nothing for a launch that does not open on What’s New', async () => {
  window.localStorage.setItem(
    FEATURE_TOUR_DISMISSED_KEY,
    featureTourKey(PRODUCT_VERSION),
  );
  await preloadLaunchTour();
  expect(FeatureTourPage.isLoaded()).toBe(false);
  expect(opensOnFeatureTour()).toBe(false);
});

it('opens on What’s New only once its code is here to be drawn', async () => {
  // Due, and not here yet: a window told to draw it would wait for it empty.
  expect(opensOnFeatureTour()).toBe(false);
  await preloadLaunchTour();
  expect(opensOnFeatureTour()).toBe(true);
});
