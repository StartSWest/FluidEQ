/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026> <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IDspSettings } from '../../common/dsp/chain';

/**
 * A rack with the listener's own settings taken from another: the parts of
 * the rack that are the listener's and no preset's. The source level (the
 * Normalizer, 2026-11-15), the playback transition (the Crossfade), the
 * output level (the Master, 2026-11-26), the surround switch and the EQ's
 * Treble choice. A preset picked keeps them (`resolveDspPreset`), and a
 * song's rack lent in place of the listener's keeps them in step both ways
 * (`store.ts`), so none of them is ever lost to a preset coming or going.
 *
 * It lives with the window's DSP store and not in `common/dsp`: it decides
 * whose settings a rack carries, never how one sounds, and every file under
 * `common/dsp` is fingerprinted by both DSP audit receipts.
 */
const withListenerStages = (
  rack: IDspSettings,
  from: IDspSettings,
): IDspSettings => ({
  ...rack,
  crossfade: from.crossfade,
  normalizer: from.normalizer,
  master: from.master,
  surround: from.surround,
  eq: { ...rack.eq, treble: from.eq.treble },
});

export default withListenerStages;
