/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { setGraphCardTab } from '../graph/graphCardTab';
import { showEqPreset } from './eqLayerTab';
import { openPresetEditPage } from './ownPresets/presetEditPages';

/**
 * Every preset the quick picks offer, laid out with what each does: the
 * Preset tab of the graph's card under the DSP page (Ivan, 2026-12-10: "all
 * places that send to presets can we send to DSP with graph on and presets
 * tab focused"), the preset's rack above it. Until then it was the EQ
 * page's own Preset tab, with the rack a page away.
 *
 * The tab is chosen first, so the card opens on it rather than on the tab it
 * was left on; the shell owns which page is open and whether its graph is
 * on, and is asked for both. Given a preset, the tab opens on that preset:
 * its group, its tile, its notes.
 */
const openPresetTab = (presetId?: string): void => {
  if (presetId !== undefined) {
    showEqPreset(presetId);
  }
  setGraphCardTab('dsp', 'preset');
  openPresetEditPage('presets');
};

export default openPresetTab;
