/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  FilterTypeEnum,
  MAX_GAIN,
  MIN_GAIN,
  NO_GAIN_FILTER_TYPES,
} from '../../common/constants';
import type { IEqBandSettings } from '../../common/dsp/chain';
import LabelledKnob from '../components/LabelledKnob';
import { DeviceHand, DeviceOnly } from '../device/deviceStage';
import MenuIcon from '../icons/MenuIcon';
import FILTER_TYPE_NAME_KEYS from '../utils/filterTypeNames';
import { useTranslation } from '../utils/I18nContext';
import Dropdown from '../widgets/Dropdown';
import { CURVE_SHAPES } from './curveShapes';
import DspFilterShapeIcon from './DspFilterShapeIcon';

const hasNoGain = (type: string) =>
  NO_GAIN_FILTER_TYPES.includes(type as FilterTypeEnum);

/** A frequency as a band's chip says it: 70 Hz, 1.2 kHz, 11 kHz. */
export const curveHz = (hz: number): string => {
  if (hz < 1000) {
    return `${Math.round(hz)} Hz`;
  }
  const khz = hz / 1000;
  return `${khz >= 10 ? Math.round(khz) : Number(khz.toFixed(1))} kHz`;
};

/** A gain with its sign, one decimal: +3.5 dB, −1.5 dB, 0.0 dB. */
export const curveDb = (db: number): string =>
  `${db > 0 ? '+' : ''}${db.toFixed(1).replace('-', '−')} dB`;

interface IDspCurveBandListProps {
  bands: readonly IEqBandSettings[];
  selected: number;
  canAdd: boolean;
  isDisabled: boolean;
  onSelect: (index: number) => void;
  onAdd: () => void;
}

/**
 * The curve's bands under its graph, each one numbered as its dot is, with
 * what it does in words (Ivan's mockup, 2026-12-02): the dots say where, the
 * chips say what. They wrap rather than scroll: a curve rarely holds more
 * than a dozen, and a row that scrolls hides the one being looked for.
 */
export const DspCurveBandList = ({
  bands,
  selected,
  canAdd,
  isDisabled,
  onSelect,
  onAdd,
}: IDspCurveBandListProps) => {
  const { t } = useTranslation();
  return (
    <div
      className="dsp-curve-bands"
      role="tablist"
      aria-label={t('dsp.curve.bands')}
    >
      {bands.map((band, index) => (
        <DeviceHand
          // eslint-disable-next-line react/no-array-index-key -- a band is its place in the curve: its dot carries the same number, and two bands may share a frequency.
          key={`curve-band-${index}`}
          id={`band.pick=${index}`}
        >
          <button
            type="button"
            role="tab"
            aria-selected={index === selected}
            className={`dsp-curve-band${index === selected ? ' is-active' : ''}${
              band.enabled ? '' : ' is-off'
            }`}
            disabled={isDisabled}
            onClick={() => onSelect(index)}
          >
            <span className="dsp-curve-band__number" aria-hidden="true">
              {index + 1}
            </span>
            <span className="dsp-curve-band__type">
              {t(FILTER_TYPE_NAME_KEYS[band.type as FilterTypeEnum])}
            </span>
            <b>{curveHz(band.frequency)}</b>
            {!hasNoGain(band.type) && (
              <span className="dsp-curve-band__gain">
                {curveDb(band.gainDb)}
              </span>
            )}
          </button>
        </DeviceHand>
      ))}
      <DeviceHand
        id="band.add"
        control={{ text: { off: isDisabled || !canAdd } }}
      >
        <button
          type="button"
          className="button small subtle dsp-curve-add"
          disabled={isDisabled || !canAdd}
          onClick={onAdd}
        >
          <MenuIcon name="plus" />
          {t('dsp.curve.addBand')}
        </button>
      </DeviceHand>
    </div>
  );
};

interface IDspCurveBandFieldsProps {
  band: IEqBandSettings | undefined;
  /** What its group is called, where a page names its groups. */
  name: string;
  isDisabled: boolean;
  onPatch: (patch: Partial<IEqBandSettings>) => void;
  onCommit: () => void;
  onRemove: () => void;
}

/**
 * The selected band's own controls, the DSP Equaliser's strip in the same
 * order: shape, then frequency, gain and Q, then the way to take it out.
 * Shown and inert with no band to edit, so the card does not change height
 * the moment the last band goes.
 */
export const DspCurveBandFields = ({
  band,
  name,
  isDisabled,
  onPatch,
  onCommit,
  onRemove,
}: IDspCurveBandFieldsProps) => {
  const { t } = useTranslation();
  const off = isDisabled || band === undefined;
  const shown: IEqBandSettings = band ?? {
    enabled: true,
    type: FilterTypeEnum.PK,
    frequency: 1000,
    gainDb: 0,
    quality: 1,
    dynamic: false,
    thresholdDb: -24,
  };
  const shape = (type: string) => {
    onPatch({ type });
    onCommit();
  };
  return (
    <div className="dsp-curve-fields">
      <span className="dsp-band-title">{name}</span>
      <div className="dsp-eq-shape">
        <span className="dsp-eq-field-label">{t('dsp.eq.shape')}</span>
        <Dropdown
          name={t('dsp.eq.shape')}
          value={shown.type}
          isDisabled={off}
          options={CURVE_SHAPES.map(({ type, labelKey }) => ({
            value: type,
            label: t(labelKey),
            display: (
              <span className="dsp-shape-option">
                <DspFilterShapeIcon type={type} />
                {t(labelKey)}
              </span>
            ),
          }))}
          handleChange={shape}
        />
        {/* A device draws the seven side by side, with no list to open. */}
        <DeviceOnly>
          {CURVE_SHAPES.map(({ id, type, labelKey }) => (
            <DeviceHand key={id} id={`band.shape=${id}`}>
              <button
                type="button"
                aria-label={`${t('dsp.eq.shape')}: ${t(labelKey)}`}
                aria-pressed={!off && type === shown.type}
                disabled={off}
                onClick={() => {
                  // As the list's: the one it has already is not a change.
                  if (type !== shown.type) {
                    shape(type);
                  }
                }}
              />
            </DeviceHand>
          ))}
        </DeviceOnly>
      </div>
      <div className="dsp-eq-strip-dials">
        <LabelledKnob
          place="curve.band.freq"
          label={t('dsp.eq.frequency')}
          value={shown.frequency}
          min={20}
          max={20_000}
          step={1}
          unit="Hz"
          defaultValue={1000}
          isDisabled={off}
          onChange={(frequency) => onPatch({ frequency })}
          onCommit={onCommit}
        />
        <LabelledKnob
          place="curve.band.gain"
          label={t('dsp.eq.gain')}
          value={shown.gainDb}
          min={MIN_GAIN}
          max={MAX_GAIN}
          step={0.1}
          unit="dB"
          defaultValue={0}
          isDisabled={off || hasNoGain(shown.type)}
          onChange={(gainDb) => onPatch({ gainDb })}
          onCommit={onCommit}
        />
        <LabelledKnob
          place="curve.band.q"
          label={t('dsp.eq.quality')}
          value={shown.quality}
          min={0.1}
          max={18}
          step={0.01}
          unit="Q"
          defaultValue={1}
          isDisabled={off}
          onChange={(quality) => onPatch({ quality })}
          onCommit={onCommit}
        />
      </div>
      <DeviceHand id="band.remove" control={{ text: { off } }}>
        <button
          type="button"
          className="button small subtle dsp-curve-remove"
          disabled={off}
          onClick={onRemove}
        >
          <MenuIcon name="trash" />
          {t('dsp.curve.removeBand')}
        </button>
      </DeviceHand>
    </div>
  );
};
