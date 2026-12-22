/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { ReactNode } from 'react';
import { useTranslation } from '../utils/I18nContext';
import Switch from '../widgets/Switch';
import DspPhaseMeter from './DspPhaseMeter';

interface IModuleSwitch {
  id: string;
  isOn: boolean;
  isDisabled: boolean;
  label: string;
  onToggle: () => void;
}

interface IDspEqModulesProps {
  /** The picked band's number, as its button and its handle say it. */
  bandNumber: number;
  /** The page's own dials and buttons, each drawn once whichever way they stand. */
  dials: Record<'band' | 'dynamics' | 'whole', ReactNode>;
  shape: ReactNode;
  insert: ReactNode;
  bandSwitch: IModuleSwitch;
  dynamicSwitch: IModuleSwitch;
}

const ModuleHead = ({
  name,
  power,
}: {
  name: string;
  power?: IModuleSwitch;
}) => (
  <div className="dsp-band-head">
    <span className="dsp-band-title">{name}</span>
    {power && (
      <Switch
        id={power.id}
        isOn={power.isOn}
        isDisabled={power.isDisabled}
        handleToggle={power.onToggle}
        ariaLabel={power.label}
      />
    )}
  </div>
);

/**
 * The Equaliser's controls as the groups of a device (Ivan, 2026-12-22, with
 * a modular's skin on and this page as it always was: "where are my dsp
 * changes?"): the picked band, what it does as it plays, the whole EQ, and
 * the phase. Named and grouped as every other stage's are, so each plan of a
 * skin's arrangement (`_dspPlan.scss`) sets them out with no rule of its own.
 * With no arrangement the page keeps its one row (`DspEqCard`).
 */
const DspEqModules = ({
  bandNumber,
  dials,
  shape,
  insert,
  bandSwitch,
  dynamicSwitch,
}: IDspEqModulesProps) => {
  const { t } = useTranslation();
  return (
    <div className="dsp-eq-modules">
      <div className="dsp-band">
        <ModuleHead
          name={`${t('dsp.eq.band')} ${bandNumber}`}
          power={bandSwitch}
        />
        {shape}
        <div className="dsp-band-dials">{dials.band}</div>
        {insert}
      </div>
      <div className="dsp-band" title={t('dsp.eq.dynamicHint')}>
        <ModuleHead name={t('dsp.eq.dynamic')} power={dynamicSwitch} />
        <div className="dsp-band-dials">{dials.dynamics}</div>
      </div>
      <div className="dsp-band">
        <ModuleHead name={t('dsp.eq.whole')} />
        <div className="dsp-band-dials">{dials.whole}</div>
      </div>
      <DspPhaseMeter isModule />
    </div>
  );
};

export default DspEqModules;
