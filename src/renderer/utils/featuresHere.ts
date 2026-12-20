/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { FEATURES, type TFeature } from 'common/features';
import windowCapabilities from './windowCapabilities';

/**
 * The parts of FluidEQ this window can switch on and off, in the order their
 * switches stand.
 *
 * `FEATURES` is every part there is. A part this platform does not have at
 * all (the Mic tab on a Mac: macOS lets no program change what another one
 * records) is given no switch, because its switch would turn on nothing and
 * its row would promise a tab that never comes. What is switched off is
 * still kept as the whole list says it, so a settings file read on Windows
 * and on a Mac means the same thing on both.
 */
const featuresHere = (): readonly TFeature[] => {
  const { micRacks } = windowCapabilities();
  return FEATURES.filter((feature) => feature !== 'mic' || micRacks);
};

export default featuresHere;
