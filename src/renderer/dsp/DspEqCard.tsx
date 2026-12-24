/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useRef, useState } from 'react';
import { FilterTypeEnum } from '../../common/constants';
import {
  DSP_DEFAULTS,
  EQ_MAX_BAND_COUNT,
  IEqBandSettings,
  IEqSettings,
  eqEdited,
} from '../../common/dsp/chain';
import { TranslationKey } from '../../common/i18n/en';
import { rackPlaysMatched } from '../../common/dsp/rackTreble';
import LabelledKnob from '../components/LabelledKnob';
import DeviceChoice from '../device/DeviceChoice';
import DevicePicture from '../device/DevicePicture';
import { DeviceHand, DeviceOnly } from '../device/deviceStage';
import startEqReader from '../device/readers/eq';
import FILTER_TYPE_NAME_KEYS from '../utils/filterTypeNames';
import { useTranslation } from '../utils/I18nContext';
import Dropdown from '../widgets/Dropdown';
import Switch from '../widgets/Switch';
import { EAR_LETTER_KEYS, EAR_NAME_KEYS } from '../eq/earNames';
import { CURVE_SHAPES, curveShapeAt } from './curveShapes';
import DspBandMenu from './DspBandMenu';
import DspEqDevice from './DspEqDevice';
import DspEqGraph from './DspEqGraph';
import { rackPlaysEars } from './dspEqEars';
import DspEqLegend from './DspEqLegend';
import DspEqModules from './DspEqModules';
import DspFilterShapeIcon from './DspFilterShapeIcon';
import DspPhaseMeter from './DspPhaseMeter';
import DspDynamicReadout from './DspDynamicReadout';
import { hasDynamicBand } from './eqEngagement';
import { useIsArranged } from './stageLayout';
import useRackTreble from './useRackTreble';

/** This card's order; the names are the ones the Bands page uses too. */
const BAND_TYPES: { type: FilterTypeEnum; labelKey: TranslationKey }[] = [
  FilterTypeEnum.PK,
  FilterTypeEnum.LSC,
  FilterTypeEnum.HSC,
  FilterTypeEnum.NO,
  FilterTypeEnum.LPQ,
  FilterTypeEnum.HPQ,
  FilterTypeEnum.BP,
].map((type) => ({ type, labelKey: FILTER_TYPE_NAME_KEYS[type] }));

/** Shapes with no gain of their own — the dial would do nothing. */
const NO_GAIN = new Set<string>([
  FilterTypeEnum.NO,
  FilterTypeEnum.LPQ,
  FilterTypeEnum.HPQ,
  FilterTypeEnum.BP,
]);

interface IDspEqCardProps {
  eq: IEqSettings;
  sampleRate: number;
  onChange: (next: IEqSettings) => void;
  onCommit: () => void;
}

/**
 * The EQ page: the curve, then the controls for ONE band, centred under it.
 *
 * Every band showing its own dials put fifteen rows of three knobs on screen
 * and made the graph a decoration beside them. The graph IS the control —
 * handles are dragged — and the strip below belongs to whichever band is
 * selected, which is what every parametric EQ settled on.
 */
const DspEqCard = ({ eq, sampleRate, onChange, onCommit }: IDspEqCardProps) => {
  const { t } = useTranslation();
  const matched = rackPlaysMatched(eq.treble, useRackTreble());
  const [selected, setSelected] = useState(0);
  /** The band menu, opened by a right-click on a handle or a band's number. */
  const [menu, setMenu] = useState<
    { index: number; x: number; y: number } | undefined
  >();
  /** Survives a deselection, so the strip has something to show. */
  const lastPicked = useRef(0);
  // Clamped rather than stored clamped: the rack can shrink under the
  // selection — going from thirty-one bands to six, or importing a ten-filter
  // curve — and an index left pointing past the end edits a band that is not
  // there, so the knobs move and nothing happens.
  /**
   * Which band the strip edits, and -1 for none.
   *
   * Deselected is a real state rather than a decoration: clicking the plot
   * away from every handle lets go, which is how the threshold line is put
   * away without switching the band off.
   */
  const active = selected < 0 ? -1 : Math.min(selected, eq.bands.length - 1);
  /**
   * The strip keeps showing the last band it had, disabled.
   *
   * Emptying it would take a block of controls out of the layout and move
   * everything under it, so the row jumps every time the plot is clicked. A
   * frozen strip says "nothing is selected" without rearranging the page.
   */
  const band = eq.bands[active < 0 ? lastPicked.current : active];
  if (active >= 0) {
    lastPicked.current = active;
  }
  const fallback = DSP_DEFAULTS.eq.bands[active] ?? band;
  const isFlat = NO_GAIN.has(band.type);
  // A device's reader is begun once and asks each frame what the page holds.
  const page = useRef({ eq, sampleRate, matched, picked: active });
  page.current = { eq, sampleRate, matched, picked: active };

  /**
   * A new band beside the selected one, on the side asked for.
   *
   * Its frequency is the geometric mean of the pair it lands between, which is
   * the midpoint on a log axis and therefore the midpoint the graph and the ear
   * both see — halfway between 100 Hz and 1 kHz is 316 Hz, not 550. Past either
   * end there is no neighbour to average with, so it goes half an octave beyond
   * the last band rather than on top of it.
   *
   * It arrives flat, at the Q of the band it was added next to. A new band that
   * changed the sound the moment it appeared would be a second edit nobody
   * asked for.
   */
  const addBand = (beside: number, side: 'left' | 'right') => {
    if (eq.bands.length >= EQ_MAX_BAND_COUNT || beside < 0) {
      return;
    }
    const at = side === 'left' ? beside : beside + 1;
    const before = eq.bands[at - 1];
    const after = eq.bands[at];
    let frequency: number;
    if (before && after) {
      frequency = Math.sqrt(before.frequency * after.frequency);
    } else if (after) {
      frequency = after.frequency / Math.SQRT2;
    } else {
      frequency = before.frequency * Math.SQRT2;
    }
    const inserted: IEqBandSettings = {
      enabled: true,
      // Static, like the neighbour it was inserted beside. A band that arrived
      // already reacting to the material would be a surprise rather than a
      // feature.
      dynamic: false,
      thresholdDb: -24,
      type: FilterTypeEnum.PK,
      frequency: Math.round(Math.min(20_000, Math.max(20, frequency))),
      gainDb: 0,
      quality: eq.bands[beside]?.quality ?? band.quality,
    };
    const bands = [...eq.bands.slice(0, at), inserted, ...eq.bands.slice(at)];
    onChange({
      ...eq,
      presetId: '',
      bands,
      // The rack the user is building is now the authored curve, or the next
      // change of size would fit back to the one they were editing away from.
      sourceBands: bands,
    });
    // Follow the new band. Adding one and leaving the strip on its neighbour
    // means the next knob turn edits the wrong band.
    setSelected(at);
    onCommit();
  };

  const patchBand = (index: number, next: Partial<IEqBandSettings>) => {
    // With no band in hand the strip still shows the last one: a control
    // there would write to none, and only take the preset's name off.
    if (!eq.bands[index]) {
      return;
    }
    replaceBand(index, { ...eq.bands[index], ...next });
  };

  /** One band whole: what the band menu hands back, an ear taken off too. */
  function replaceBand(index: number, next: IEqBandSettings) {
    const bands = eq.bands.map((one, at) => (at === index ? next : one));
    onChange({
      ...eq,
      // Any hand-made change means the curve is no longer the preset it came
      // from, and the picker must stop claiming otherwise.
      presetId: '',
      bands,
      // A hand edit makes THIS rack the authored curve, so a later change of
      // size reads from what is on screen rather than from a file the user has
      // since moved away from.
      sourceBands: bands,
    });
  }

  const twoEared = rackPlaysEars(eq);
  const isArranged = useIsArranged();

  // Every dial, field and button of the page is said once here, then stands in
  // the page's own rows or, under a skin that arranges it, on its modules.
  // How much of the chosen character to apply. At zero every one of
  // them collapses to the plain cookbook, so this is the off switch
  // as well as the dial.
  const characterDial = (
    <LabelledKnob
      place="eq.whole.character"
      label={t('dsp.eq.character')}
      value={Math.round(eq.modelAmount * 100)}
      min={0}
      max={100}
      step={1}
      unit="%"
      defaultValue={100}
      isDisabled={eq.model === 'clean'}
      onChange={(percent) =>
        onChange(eqEdited(eq, { modelAmount: percent / 100 }))
      }
      onCommit={onCommit}
    />
  );

  // Cone protection, not tone. Rumble below hearing still costs real
  // excursion, and the woofer spends it on nothing.
  const subsonicDial = (
    <LabelledKnob
      place="eq.whole.subsonic"
      label={t('dsp.eq.subsonic')}
      value={eq.subsonicHz}
      min={0}
      max={40}
      step={1}
      unit="Hz"
      defaultValue={0}
      isDisabled={false}
      // Below the clamp's floor there is no useful filter, so the dial
      // steps straight from off to the lowest one worth having.
      onChange={(hz) =>
        onChange(eqEdited(eq, { subsonicHz: hz > 0 && hz < 10 ? 10 : hz }))
      }
      onCommit={onCommit}
    />
  );

  // The only colour in the rack that filters cannot make: the body of
  // the mix driven, at the same loudness. Zero is off and costs
  // nothing; the stage is skipped entirely.
  const fuzzDial = (
    <LabelledKnob
      place="eq.whole.saturation"
      label={t('dsp.eq.saturation')}
      value={Math.round(eq.fuzzAmount * 100)}
      min={0}
      max={100}
      step={1}
      unit="%"
      defaultValue={0}
      isDisabled={false}
      onChange={(percent) =>
        onChange(eqEdited(eq, { fuzzAmount: percent / 100 }))
      }
      onCommit={onCommit}
    />
  );

  // The phase-cancellation fix. Bass out of phase between the two
  // channels vanishes the moment they are summed, which is what a
  // phone speaker does — this removes the part that can cancel and
  // leaves the middle whole.
  const monoBelowDial = (
    <LabelledKnob
      place="eq.whole.monoBelow"
      label={t('dsp.eq.monoBelow')}
      value={eq.monoBelowHz}
      min={0}
      max={300}
      step={5}
      unit="Hz"
      defaultValue={0}
      isDisabled={false}
      onChange={(hz) =>
        onChange(eqEdited(eq, { monoBelowHz: hz > 0 && hz < 40 ? 40 : hz }))
      }
      onCommit={onCommit}
    />
  );

  const driveDial = (
    <LabelledKnob
      place="eq.dynamics.saturation"
      label={t('dsp.eq.saturation')}
      value={Math.round((band.drive ?? 0) * 100)}
      min={0}
      max={100}
      step={1}
      unit="%"
      defaultValue={0}
      isDisabled={active < 0 || !band.enabled}
      onChange={(percent) => patchBand(active, { drive: percent / 100 })}
      onCommit={onCommit}
    />
  );

  const thresholdDial = (
    <LabelledKnob
      place="eq.dynamics.threshold"
      label={t('dsp.eq.threshold')}
      value={band.thresholdDb}
      min={-60}
      max={0}
      step={0.5}
      unit="dB"
      defaultValue={fallback.thresholdDb}
      // Live even while the band is static, because reaching for the
      // threshold is asking for the band to react.
      isDisabled={active < 0 || !band.enabled}
      onChange={(thresholdDb) =>
        patchBand(active, { thresholdDb, dynamic: true })
      }
      onCommit={onCommit}
    />
  );

  const freqDial = (
    <LabelledKnob
      place="eq.band.freq"
      label={t('dsp.eq.frequency')}
      value={band.frequency}
      min={20}
      max={20_000}
      step={1}
      unit="Hz"
      defaultValue={fallback.frequency}
      isDisabled={active < 0 || !band.enabled}
      onChange={(frequency) => patchBand(active, { frequency })}
      onCommit={onCommit}
    />
  );

  const gainDial = (
    <LabelledKnob
      place="eq.band.gain"
      label={t('dsp.eq.gain')}
      value={band.gainDb}
      min={-24}
      max={24}
      step={0.1}
      unit="dB"
      defaultValue={0}
      // Shown and inert rather than removed for a notch or a pass: a
      // strip whose controls appear and vanish as the shape changes is
      // one that jumps under the hand.
      isDisabled={!band.enabled || isFlat}
      onChange={(gainDb) => patchBand(active, { gainDb })}
      onCommit={onCommit}
    />
  );

  const qualityDial = (
    <LabelledKnob
      place="eq.band.q"
      label={t('dsp.eq.quality')}
      value={band.quality}
      min={0.1}
      max={18}
      step={0.01}
      unit="Q"
      defaultValue={fallback.quality}
      isDisabled={active < 0 || !band.enabled}
      onChange={(quality) => patchBand(active, { quality })}
      onCommit={onCommit}
    />
  );

  const changeShape = (type: string) => {
    patchBand(active, { type });
    onCommit();
  };

  const shape = (
    <div className="dsp-eq-shape">
      <span className="dsp-eq-field-label">{t('dsp.eq.shape')}</span>
      <Dropdown
        name={t('dsp.eq.shape')}
        value={band.type}
        isDisabled={active < 0 || !band.enabled}
        options={BAND_TYPES.map(({ type, labelKey }) => ({
          value: type,
          label: t(labelKey),
          display: (
            <span className="dsp-shape-option">
              <DspFilterShapeIcon type={type} />
              {t(labelKey)}
            </span>
          ),
        }))}
        handleChange={changeShape}
      />
      <DeviceChoice
        id="band.shape"
        name={t('dsp.eq.shape')}
        value={CURVE_SHAPES[curveShapeAt(band.type)].id}
        isDisabled={active < 0 || !band.enabled}
        options={CURVE_SHAPES.map(({ id, labelKey }) => ({
          value: id,
          label: t(labelKey),
        }))}
        onChange={(next) => {
          const chosen = CURVE_SHAPES.find(({ id }) => id === next);
          if (chosen) {
            changeShape(chosen.type);
          }
        }}
      />
    </div>
  );

  const insert = (
    <div className="dsp-eq-insert">
      <DeviceHand id="band.addBelow">
        <button
          type="button"
          className="button small subtle"
          disabled={eq.bands.length >= EQ_MAX_BAND_COUNT}
          title={t('dsp.eq.addLeft')}
          onClick={() => addBand(active, 'left')}
        >
          + ◀
        </button>
      </DeviceHand>
      <DeviceHand id="band.addAbove">
        <button
          type="button"
          className="button small subtle"
          disabled={eq.bands.length >= EQ_MAX_BAND_COUNT}
          title={t('dsp.eq.addRight')}
          onClick={() => addBand(active, 'right')}
        >
          ▶ +
        </button>
      </DeviceHand>
    </div>
  );

  const toggleBand = () => {
    patchBand(active, { enabled: !band.enabled });
    onCommit();
  };
  const toggleDynamic = () => {
    patchBand(active, { dynamic: !band.dynamic });
    onCommit();
  };

  const picture = (
    <>
      {/* The legend rides on the plot rather than under it: it names lines
          that are on screen right there, and a row beneath the graph put the
          answer a glance away from the question. It does not take the
          pointer — the plot under it is dragged to move bands. */}
      <DevicePicture read={() => startEqReader(() => page.current)}>
        <div className={`dsp-eq-plot${eq.enabled ? '' : ' is-off'}`}>
          <DspEqGraph
            eq={eq}
            sampleRate={sampleRate}
            matched={matched}
            selected={active}
            onSelect={setSelected}
            onChange={patchBand}
            onCommit={onCommit}
            onMenu={(index, x, y) => setMenu({ index, x, y })}
          />
          <DspEqLegend
            hasDynamic={hasDynamicBand(eq)}
            showsThreshold={band.dynamic && band.enabled}
            showsSubsonic={eq.subsonicHz > 0}
            isIsolating={eq.enabled && eq.isolate}
          />
        </div>
      </DevicePicture>
      <DeviceOnly>
        <DspEqDevice
          eq={eq}
          sampleRate={sampleRate}
          matched={matched}
          active={active}
          shown={active < 0 ? lastPicked.current : active}
          onSelect={setSelected}
          onPatch={patchBand}
          onCommit={onCommit}
        />
      </DeviceOnly>

      {/* Numbered by their place in the chain, low to high, so the strip reads
          like the graph above it. Thirty-one will not fit a narrow window, so
          the row scrolls rather than wrapping into a block that moves the graph
          up and down as the rack changes size. */}

      <div
        className="dsp-eq-picker"
        role="tablist"
        aria-label={t('dsp.eq.bands')}
      >
        {eq.bands.map((one, index) => (
          // eslint-disable-next-line react/no-array-index-key -- the rack is positional and never reorders, so the slot IS the identity; keying by frequency instead collides the moment an imported file puts two filters on one centre.
          <DeviceHand key={`pick-${index}`} id={`band.pick=${index}`}>
            <button
              type="button"
              role="tab"
              aria-selected={index === active}
              aria-label={`${t('dsp.eq.band')} ${index + 1}`}
              className={`dsp-eq-pick${index === active ? ' is-active' : ''}${
                one.enabled ? '' : ' is-off'
              }${one.dynamic ? ' is-dynamic' : ''}`}
              onClick={() => setSelected(index)}
              onContextMenu={(event) => {
                event.preventDefault();
                setSelected(index);
                setMenu({ index, x: event.clientX, y: event.clientY });
              }}
            >
              {index + 1}
              {/* The ear's letter, as its handle on the graph carries it. */}
              {twoEared && one.ear && (
                <span
                  className="dsp-eq-pick__ear"
                  title={t(EAR_NAME_KEYS[one.ear])}
                >
                  {t(EAR_LETTER_KEYS[one.ear])}
                </span>
              )}
            </button>
          </DeviceHand>
        ))}
      </div>
      {menu && (
        <DspBandMenu
          eq={eq}
          index={menu.index}
          x={menu.x}
          y={menu.y}
          onPatch={(index, next) => {
            replaceBand(index, next);
            onCommit();
          }}
          onBands={(bands) => {
            onChange({ ...eq, presetId: '', bands, sourceBands: bands });
            onCommit();
          }}
          onAddBeside={(index, side) => addBand(index, side)}
          onClose={() => setMenu(undefined)}
        />
      )}
    </>
  );

  if (isArranged) {
    return (
      <>
        {picture}
        <DspEqModules
          bandNumber={(active < 0 ? lastPicked.current : active) + 1}
          shape={shape}
          insert={insert}
          dials={{
            band: (
              <>
                {freqDial}
                {gainDial}
                {qualityDial}
              </>
            ),
            dynamics: (
              <>
                {thresholdDial}
                {driveDial}
              </>
            ),
            whole: (
              <>
                {characterDial}
                {subsonicDial}
                {fuzzDial}
                {monoBelowDial}
              </>
            ),
          }}
          bandSwitch={{
            id: 'dsp-eq-band-on',
            isOn: band.enabled,
            isDisabled: active < 0,
            label: t('dsp.eq.band'),
            onToggle: toggleBand,
          }}
          dynamicSwitch={{
            id: `dsp-eq-dynamic-${active}`,
            isOn: band.dynamic,
            isDisabled: active < 0 || !band.enabled || !eq.enabled,
            label: t('dsp.eq.dynamic'),
            onToggle: toggleDynamic,
          }}
        />
      </>
    );
  }

  return (
    <div className="dsp-eq">
      {picture}

      {/* Two deliberate rows with one centred axis: global controls and phase
          above, then the selected band's controls below. */}
      <div className="dsp-eq-bottom">
        <div className="dsp-eq-global-row">
          <div className="dsp-eq-global-controls">
            {characterDial}
            {subsonicDial}
            {fuzzDial}
            {monoBelowDial}
          </div>

          <DspPhaseMeter />
        </div>

        <div className="dsp-eq-strip">
          {/* The band's own Saturation leads its controls, in the place Ivan
              marked for it (2026-12-15): what this band shapes, driven alone,
              beside the stage's dial. Zero drives nothing and costs nothing. */}
          <div className="dsp-eq-band-drive">{driveDial}</div>

          {/* Dynamics belongs to the selected band, so it leads that band's
              controls instead of appearing with the global tone controls. */}
          <div className="dsp-eq-dynamic">
            {thresholdDial}
            <DspDynamicReadout
              bandIndex={active}
              isDynamic={band.dynamic}
              isDisabled={active < 0 || !band.enabled}
              isRackEnabled={eq.enabled}
              onToggle={toggleDynamic}
            />
          </div>

          {shape}

          {/* The filter's three numbers wrap as one group, and so do the
              insert pair with the band's own switch: a narrow card breaks the
              strip between groups, never leaving a lone button on a line. */}
          <div className="dsp-eq-strip-dials">
            {freqDial}
            {gainDial}
            {qualityDial}
          </div>

          <div className="dsp-eq-strip-actions">
            {insert}

            {/* The band's own switch, made as Dynamic's beside it: one manner
                of on and off on a page. As a key that read "On" it was the
                one key among the page's switches. */}
            <div className="dsp-eq-dynamic-readout dsp-eq-band-readout">
              <span>{t('dsp.eq.band')}</span>
              <DeviceHand id="band.on" control={{ value: band.enabled }}>
                <Switch
                  id="dsp-eq-band-on"
                  isOn={band.enabled}
                  isDisabled={active < 0}
                  handleToggle={toggleBand}
                  ariaLabel={t('dsp.eq.band')}
                />
              </DeviceHand>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DspEqCard;
