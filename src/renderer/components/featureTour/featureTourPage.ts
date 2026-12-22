/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { ComponentProps } from 'react';
import { PRODUCT_VERSION } from 'common/branding';
import { shouldShowFeatureTour } from 'common/featureTour';
import lazyPage, { type ILazyPage } from '../../utils/lazyPage';
// Type only, for the reason given in `help/helpGuidePage.ts`.
import type FeatureTour from './FeatureTour';

/** What's New, in a chunk of its own. */
export const FeatureTourPage: ILazyPage<ComponentProps<typeof FeatureTour>> =
  lazyPage(
    () => import(/* webpackChunkName: "page-whats-new" */ './FeatureTour'),
  );

/**
 * The version on which "don't show this again" was ticked in the feature
 * tour. Absent when it was never ticked, or was unticked on the last close.
 */
export const FEATURE_TOUR_DISMISSED_KEY = 'fluideq.featureTourDismissed';

/** Whether What's New has something to say that was not put aside. */
const isFeatureTourDue = (): boolean =>
  shouldShowFeatureTour(
    PRODUCT_VERSION,
    localStorage.getItem(FEATURE_TOUR_DISMISSED_KEY),
  );

/**
 * Its code before the first frame when the launch opens on it, so the window
 * still appears with What's New already in it.
 */
export const preloadLaunchTour = (): Promise<void> =>
  isFeatureTourDue() ? FeatureTourPage.preload() : Promise.resolve();

/**
 * Whether this launch opens on What's New: due, and here to be drawn. Its
 * code failing to load (`preloadLaunchTour`) leaves it for the next launch,
 * rather than an empty window waiting for it.
 */
export const opensOnFeatureTour = (): boolean =>
  isFeatureTourDue() && FeatureTourPage.isLoaded();
