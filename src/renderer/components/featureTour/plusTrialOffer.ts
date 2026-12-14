/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useRef } from 'react';
import { usePlusTrial } from '../../plus/plusTrialStore';

/** The id of the Scenes What's New page that offers the free week. */
export const PLUS_TRIAL_SLIDE = 'plus-trial-27';

/**
 * Whether What's New offers the week of Plus with no card (Ivan,
 * 2026-12-14, the Plus trial page in What's New): to an account the server would give it
 * to, and to someone not signed in, whose sheet asks them to sign in first.
 * Never to a member, nor to an account that has had its week.
 *
 * Decided once, on the first answer main gives, for as long as the panel is
 * open: a week started from the page must not pull the page out from under
 * the person who started it, nor shift the slides after it.
 */
export const usePlusTrialOffered = (): boolean => {
  const trial = usePlusTrial();
  const decided = useRef<boolean | undefined>(undefined);
  if (decided.current === undefined && trial !== undefined) {
    decided.current = trial.offerable || !trial.signedIn;
  }
  return decided.current ?? false;
};
