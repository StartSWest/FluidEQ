/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useMemo } from 'react';
import { parseEqText } from '../../common/apoText';
import type { IEqSettings } from '../../common/dsp/chain';
import {
  GAME_CURVE_IDS,
  gameCurveSettings,
  gameCurveOfVoicing,
  gameCurveVoicingId,
} from '../../common/dsp/gameCurves';
import { curveFromFilters } from '../eq/ownPresets/presetEditBands';
import { useMyCurves } from '../eq/myCurvesStore';
import MenuIcon from '../icons/MenuIcon';
import VoicingIcon from '../icons/VoicingIcon';
import { useTranslation } from '../utils/I18nContext';
import type { IRichPickEntry } from '../widgets/RichPick';
import { useDspPresetCatalog } from './dspPresetCatalog';

/** What a "Start from" pick loads: a curve, and the layer it would name. */
export interface ICurveStart {
  curve: IEqSettings;
  /** The Preset layer's id the curve is a preset's own under, if any. */
  presetId?: string;
}

const GROUPS = ['presets', 'saved', 'gaming', 'mine'] as const;
type TStartGroup = (typeof GROUPS)[number];

const GROUP_KEYS = {
  presets: 'dsp.curve.group.presets',
  saved: 'dsp.curve.group.saved',
  gaming: 'dsp.curve.group.gaming',
  mine: 'dsp.curve.group.mine',
} as const satisfies Record<TStartGroup, string>;

/**
 * Every curve the Curve card can start from (Ivan, 2026-12-02): each preset's
 * tone, the listener's saved chains' among them, each Gaming profile's curve,
 * and My curves — the list that used to be the Gaming Lab's own Curve part,
 * picked into a game's corrections. A My curve is read from its text as
 * Your EQ would take it; a GraphicEQ one has no bands to edit and is not
 * offered.
 */
const useCurveStartFrom = () => {
  const { t } = useTranslation();
  const { catalog } = useDspPresetCatalog(t);
  const mine = useMyCurves();

  return useMemo(() => {
    const starts = new Map<string, ICurveStart>();
    const entries: IRichPickEntry[] = [];
    catalog.forEach((preset) => {
      if (!preset.curve) {
        return;
      }
      const id = `preset:${preset.id}`;
      starts.set(id, { curve: preset.curve, presetId: preset.id });
      entries.push({
        id,
        name: preset.name,
        hint: '',
        group: preset.group === 'saved' ? 'saved' : 'presets',
        icon: <VoicingIcon className="rich-pick__glyph" />,
      });
    });
    GAME_CURVE_IDS.forEach((curveId) => {
      const voicingId = gameCurveVoicingId(curveId);
      const game = gameCurveOfVoicing(voicingId);
      const curve = game && gameCurveSettings(game);
      if (!game || !curve) {
        return;
      }
      const id = `game:${curveId}`;
      starts.set(id, { curve, presetId: voicingId });
      entries.push({
        id,
        name: t(game.labelKey),
        hint: '',
        group: 'gaming',
        icon: <MenuIcon name="gamepad" className="rich-pick__glyph" />,
      });
    });
    mine.forEach((saved) => {
      const { filters } = parseEqText(saved.text);
      if (Object.keys(filters).length === 0) {
        return;
      }
      const id = `mine:${saved.id}`;
      starts.set(id, { curve: curveFromFilters(filters) });
      entries.push({
        id,
        name: saved.name,
        hint: '',
        group: 'mine',
        icon: <MenuIcon name="graph" className="rich-pick__glyph" />,
      });
    });
    // Grouped in the heading order, each group in the order it was read.
    entries.sort(
      (a, b) =>
        GROUPS.indexOf(a.group as TStartGroup) -
        GROUPS.indexOf(b.group as TStartGroup),
    );
    return {
      entries,
      groupLabel: (group: string) =>
        t(GROUP_KEYS[group as TStartGroup] ?? GROUP_KEYS.presets),
      startOf: (id: string) => starts.get(id),
    };
  }, [catalog, mine, t]);
};

export default useCurveStartFrom;
