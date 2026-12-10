/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026> <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { MAX_NUM_FILTERS } from 'common/constants';
import Button from '../widgets/Button';
import MenuIcon from '../icons/MenuIcon';
import EqPageModeSelect from '../components/eqMode/EqPageModeSelect';
import BandLayoutMenu from '../components/BandLayoutMenu';
import CurvesPicker from '../components/CurvesPicker';
import ClearEqButton from '../components/ClearEqButton';
import SavedEqKeys from './autoEq/SavedEqKeys';
import AutoEqButton from './autoEq/AutoEqButton';
import EqToolGroup from './EqToolGroup';
import EqPresetSearch from './EqPresetSearch';
import NewPresetButton from './ownPresets/NewPresetButton';
import { type TEqLayerTab } from './eqLayerTab';
import { type TEqPageBands } from './useEqPageBands';
import { type TEqPageActions } from './useEqPageActions';

interface IEqLayerToolsProps {
  tab: TEqLayerTab;
  bands: TEqPageBands;
  actions: TEqPageActions;
}

/**
 * The open layer tab's tools, at the end of its tab row: on the EQ page and
 * in the graph card under every other page alike.
 *
 * Flat (Ivan, 2026-11-17, B1 "grouped by job"). Your EQ's are in two groups
 * under captions — BANDS: how many, add one, clear them; VIEW: the curves
 * the graph draws, the EQ mode — and Auto EQ alone at the end, the one
 * filled button, the action the page recommends. Clear EQ clears the bands,
 * so it is Your EQ's alone (Ivan, 2026-11-26: "remove clear EQ on tone page
 * and on preset page"): the Tone has Reset Tone, and a preset is taken off
 * by picking None.
 */
const EqLayerTools = ({ tab, bands, actions }: IEqLayerToolsProps) => {
  const { t, frequencySortedFilters } = bands;
  const { addFilter, isToneDisabled, isToneTabInUse, resetToneTab } = actions;
  const rule = <span className="eq-layer-tabs__rule" aria-hidden="true" />;
  if (tab === 'preset') {
    return (
      <>
        <EqPresetSearch />
        <NewPresetButton />
      </>
    );
  }
  if (tab === 'tone') {
    // The curves menu here too: it is where the Tone's own line is switched
    // off, and with no On on the tab this is the Tone page's way to do it
    // without resetting the dials (Ivan, 2026-12-02).
    return (
      <>
        <CurvesPicker />
        {rule}
        <Button
          ariaLabel={t('eq.tone.reset')}
          title={t('eq.tone.reset')}
          isDisabled={isToneDisabled || !isToneTabInUse}
          className="small subtle"
          handleChange={() => {
            resetToneTab().catch(() => undefined);
          }}
        >
          <MenuIcon name="reset" className="eq-toolbar__icon" />
          <span>{t('eq.tone.reset')}</span>
        </Button>
      </>
    );
  }
  return (
    <>
      <EqToolGroup caption={t('eq.tools.bands')}>
        {/* How many, and the layout menu with its reset. */}
        <BandLayoutMenu formatLabel={String} />
        <Button
          ariaLabel={t('eq.addBandAria')}
          title={t('eq.addBandAria')}
          isDisabled={frequencySortedFilters.length >= MAX_NUM_FILTERS}
          className="small subtle eq-toolbar__add"
          handleChange={addFilter}
        >
          <MenuIcon name="plus" className="eq-toolbar__icon" />
          <span className="eq-toolbar__word">{t('eq.tools.add')}</span>
        </Button>
        <ClearEqButton label={t('eq.tools.clear')} />
        {/* The saved EQs next to Clear (Ivan, 2026-11-20): the name of the
            one on, which loads, and the disk, which saves (2026-11-27). */}
        <SavedEqKeys />
      </EqToolGroup>
      {rule}
      <EqToolGroup caption={t('eq.tools.view')}>
        {/* Every line the graph draws besides the bands, behind one dropdown
            (Ivan, 2026-09-27: "make applied filters always on curves
            dropdown"). */}
        <CurvesPicker />
        <EqPageModeSelect />
      </EqToolGroup>
      <AutoEqButton />
    </>
  );
};

export default EqLayerTools;
