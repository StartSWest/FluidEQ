/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026> <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { type ReactNode } from 'react';
import {
  findRecordPreset,
  useRecordPresetsVersion,
} from '../dsp/recordPresets';
import type { TranslationKey } from '../../common/i18n/en';
import {
  NONE_CHAIN_ID,
  activeDspPresetId,
  useDspPresetCatalog,
} from '../dsp/dspPresetCatalog';
import { useDspSettings } from '../dsp/store';
import { type MenuIconName } from '../icons/MenuIcon';
import { useFluidEqLayers } from '../utils/FluidEqContext';
import { useTranslation } from '../utils/I18nContext';
import { EQ_LAYER_TABS, setEqLayerTab, type TEqLayerTab } from './eqLayerTab';
import LayerTabRow, { type ILayerTab } from './LayerTabRow';
import useShapingLayers from './useShapingLayers';

const TAB_LABEL: Record<TEqLayerTab, TranslationKey> = {
  bands: 'eq.tabs.bands',
  preset: 'eq.tabs.preset',
  tone: 'eq.tone',
};

// The glyphs they had before the row went flat (Ivan, 2026-11-17: "add
// icons there"): the bands, the preset's tag, the Tone's speaker.
const TAB_ICON: Record<TEqLayerTab, MenuIconName> = {
  bands: 'eqBars',
  preset: 'genre',
  tone: 'waveform',
};

/** The id each tab's page carries, for `aria-controls`. */
export const eqLayerPanelId = (tab: TEqLayerTab) => `eq-layer-panel-${tab}`;
export const eqLayerTabId = (tab: TEqLayerTab) => `eq-layer-tab-${tab}`;

/**
 * The three tabs, each with what it holds now — how many bands, which
 * preset — as the EQ page's row and the graph card's both show them.
 */
export const useEqLayerTabList = (
  bandCount: number,
): ILayerTab<TEqLayerTab>[] => {
  const { t } = useTranslation();
  const settings = useDspSettings();
  const { voicing } = useFluidEqLayers();
  const { catalog } = useDspPresetCatalog(t);
  useRecordPresetsVersion();
  const chosen = activeDspPresetId(settings, voicing);
  const presetName =
    chosen === undefined || chosen === NONE_CHAIN_ID
      ? t('voicing.none')
      : (catalog.find((preset) => preset.id === chosen)?.name ??
        // A song's or an album's own preset is in no catalogue and has a
        // name all the same (`recordPresets.ts`).
        findRecordPreset(chosen)?.name ??
        t('dsp.eqPreset.custom'));
  // The Tone tab says nothing: an On there could not follow its curve being
  // switched off in the curves menu, and stayed On over a Tone nobody heard
  // (Ivan, 2026-12-02). The other two say a value, never a state.
  const meta: Partial<Record<TEqLayerTab, string>> = {
    bands: String(bandCount),
    preset: presetName,
  };
  // Which of the tabs' layers shape what is heard: their lamps. The bands are
  // the EQ layer and the Tone its own; the preset says its name already.
  const shaping = useShapingLayers();
  const SHAPED_BY: Partial<Record<TEqLayerTab, string>> = {
    bands: 'eq',
    tone: 'tone',
  };
  return EQ_LAYER_TABS.map((tab) => ({
    key: tab,
    label: t(TAB_LABEL[tab]),
    icon: TAB_ICON[tab],
    meta: meta[tab],
    tabId: eqLayerTabId(tab),
    panelId: eqLayerPanelId(tab),
    isShaping:
      SHAPED_BY[tab] !== undefined && shaping.has(SHAPED_BY[tab] ?? ''),
    shapingLabel: t('eq.tabs.shaping'),
  }));
};

interface IEqLayerTabsProps {
  active: TEqLayerTab;
  bandCount: number;
  /** The open tab's tools, Clear EQ among them (`EqLayerTools`). */
  tools: ReactNode;
}

/**
 * The row under the EQ page's divider (Ivan, 2026-11-16, "One pane, inset
 * cards"): the three tabs on the left and on the right the open tab's
 * tools. It replaces the title row that stood above the graph with the
 * same tools in it.
 */
const EqLayerTabs = ({ active, bandCount, tools }: IEqLayerTabsProps) => {
  const { t } = useTranslation();
  return (
    <LayerTabRow
      tabs={useEqLayerTabList(bandCount)}
      active={active}
      onSelect={setEqLayerTab}
      ariaLabel={t('eq.tabs.aria')}
      tools={tools}
    />
  );
};

export default EqLayerTabs;
