/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useCallback, useMemo } from 'react';
import {
  IFilter,
  MAX_GAIN,
  MIN_GAIN,
  NO_GAIN_FILTER_TYPES,
  PREAMP_MIN_GAIN,
  isBandEnabled,
} from 'common/constants';
import { ErrorDescription } from 'common/errors';
import { getBandColor } from '../utils/bandColors';
import { useRainbowStops } from '../utils/rainbowPalette';
import { useCurrentEngine } from '../utils/audioEngineContext';
import { useEnginePreamp, useEnginePreampReader } from '../utils/enginePreamp';
import { setMainPreAmp } from '../utils/equalizerApi';
import { useFluidEqContext } from '../utils/FluidEqContext';
import { useTranslation } from '../utils/I18nContext';
import { sortHelper } from '../utils/utils';
import { COMING, useWornDevice } from '../device/wornDevices';
import { EQ_DEVICE } from '../eq/EqDeviceRow';
import useAutoPreAmp from '../components/useAutoPreAmp';
import useLayerWake from '../eq/useLayerWake';
import { AmpDeviceBands, AmpDevicePreamp } from './AmpDeviceBands';
import BandsWindow from './BandsWindow';
import PlayerFader from './PlayerFader';
import bandLabel from './bandLabel';
import useBandGain from './useBandGain';
import useBandPages, { type IBandPages } from './useBandPages';
import useFaderRow from './useFaderRow';

/** The preamp's key among the faders, for the screen's read-out. */
export const PREAMP_FOCUS = 'preamp';

/**
 * Which fader is held, for a screen that reads it out; nothing on release.
 * The one amp draws none (its figures stand under the faders), so optional.
 */
type TFocus = (key: string | undefined) => void;

interface IMiniBandProps {
  band: IFilter;
  progress: number;
  isDisabled: boolean;
  onFocus?: TFocus;
}

/** One band: the player's own fader in the band's colour, its frequency. */
const MiniBand = ({ band, progress, isDisabled, onFocus }: IMiniBandProps) => {
  const rainbow = useRainbowStops();
  const setValue = useBandGain(band.id);
  return (
    <PlayerFader
      ariaLabel={`${bandLabel(band.frequency)} Hz`}
      label={bandLabel(band.frequency)}
      value={band.gain}
      min={MIN_GAIN}
      max={MAX_GAIN}
      step={0.1}
      zero={0}
      // The band's own colour, unless the player is drawing in one colour:
      // the spectrum is Rainbow mode's (`--player-band-tint`, declared only
      // outside it, in `MiniPlayer.scss`).
      colour={`var(--player-band-tint, ${getBandColor(progress, rainbow).color})`}
      isDisabled={isDisabled}
      isOff={!isBandEnabled(band)}
      onHold={(isHeld) => onFocus?.(isHeld ? band.id : undefined)}
      onChange={(gain) => {
        setValue(gain).catch(() => undefined);
      }}
    />
  );
};

interface IMiniBandRowProps {
  bands: readonly IFilter[];
  isDisabled: boolean;
  pages: IBandPages;
  wake: ReturnType<typeof useLayerWake>;
  onFocus?: TFocus;
}

/** The bands in the app's own faders, ten to a page. */
const MiniBandRow = ({
  bands,
  isDisabled,
  pages: { rowRef, readPages },
  wake,
  onFocus,
}: IMiniBandRowProps) => {
  useFaderRow(rowRef, bands.length, readPages);
  return (
    <div
      className={`player-bands__faders${wake.isOff ? ' is-layer-off' : ''}`}
      ref={rowRef}
      onPointerDownCapture={wake.onPointerDownCapture}
      onWheelCapture={wake.onWheelCapture}
      onKeyDownCapture={wake.onKeyDownCapture}
    >
      {bands.map((band, i) => (
        <MiniBand
          key={band.id}
          band={band}
          progress={i / Math.max(1, bands.length - 1)}
          isDisabled={isDisabled}
          onFocus={onFocus}
        />
      ))}
    </div>
  );
};

/**
 * The equalizer's faders: the preamp, then every band with a gain, in the
 * band colours, or in the worn sliders' own drawing where they bring one.
 *
 * The preamp is the sidebar's own: under Auto normalize it is set for the
 * listener, drawn where it stands and not draggable, with the sidebar's
 * sentence saying why.
 */
const MiniBands = ({ onFocus }: { onFocus?: TFocus }) => {
  const { t } = useTranslation();
  const eq = useFluidEqContext();
  const {
    filters,
    isAutoPreAmpOn,
    isBlockingError,
    isEnabled,
    preAmp,
    setGlobalError,
    setPreAmp,
  } = eq;
  const isFluid = useCurrentEngine() === 'fluid';
  useEnginePreampReader(isFluid && isAutoPreAmpOn, eq);
  const livePreamp = useEnginePreamp();
  const automaticPreamp = livePreamp?.enabled ? livePreamp.gainDb : 0;
  const shownPreamp = isFluid && isAutoPreAmpOn ? automaticPreamp : preAmp;
  const bands = useMemo(
    () =>
      Object.values(filters)
        .sort(sortHelper)
        .filter((band) => !NO_GAIN_FILTER_TYPES.includes(band.type)),
    [filters],
  );
  const isLocked = !isEnabled || isBlockingError;
  const auto = useAutoPreAmp();
  // Your EQ switched off in the curves menu: the band faders go quiet and the
  // first press on them switches it back on, as on the EQ page
  // (`useLayerWake`). The preamp is not the layer and stays as it is.
  const eqWake = useLayerWake('eq');
  const pages = useBandPages();
  // The worn sliders' drawing, the EQ page's at this size: a picture on its
  // way keeps the row's place, and nothing is drawn in it.
  const piece = useWornDevice('sliders', EQ_DEVICE);
  const setPreamp = useCallback(
    async (gain: number) => {
      setPreAmp(gain);
      try {
        await setMainPreAmp(gain);
      } catch (e) {
        setGlobalError(e as ErrorDescription);
      }
    },
    [setGlobalError, setPreAmp],
  );

  const onPreamp = (gain: number) => {
    setPreamp(gain).catch(() => undefined);
  };
  const onPreampHold = (isHeld: boolean) =>
    onFocus?.(isHeld ? PREAMP_FOCUS : undefined);
  const autoWord = auto.isOn ? t('player.eq.auto') : t('player.eq.pre');
  // The word under the preamp is its switch: lit and reading AUTO while the
  // app is setting it, PRE once the listener has taken it back — and a press
  // moves between the two, which is how the fader is freed without leaving the
  // player (Ivan, 2026-09-21).
  const autoKey = (
    <button
      type="button"
      className={`player-band__auto${auto.isOn ? ' is-on' : ''}`}
      aria-pressed={auto.isOn}
      disabled={auto.isDisabled}
      title={auto.isOn ? t('sidebar.preampAuto') : t('player.eq.autoHint')}
      onClick={() => {
        auto.toggle().catch(() => undefined);
      }}
    >
      {autoWord}
    </button>
  );
  const preampTitle = isAutoPreAmpOn
    ? t('sidebar.preampAuto')
    : t('sidebar.preamp');
  const isPreampHeld = isLocked || isAutoPreAmpOn;

  return (
    <div
      className={`player-bands${isLocked ? ' is-locked' : ''}${
        piece === undefined ? '' : ' is-device'
      }`}
    >
      {/* The preamp stands apart from the bands, before the rule: its own
          grid column, which is what `.player-bands > .player-band` styles. */}
      {piece === undefined ? (
        <PlayerFader
          ariaLabel={t('sidebar.preamp')}
          label={autoKey}
          title={preampTitle}
          value={shownPreamp}
          // The preamp's own floor, not a band's: it cancels the sum of every
          // layer, and a headphone correction plays as published past ±20 dB.
          // Held to ±20 here the fader could not even SHOW a level set deeper
          // in the side panel — it pinned at the bottom, and the first touch
          // wrote -20 over it. Unity still sits in the middle, level with the
          // bands' flat line; the -60 side is compressed (`faderTravel`).
          min={PREAMP_MIN_GAIN}
          max={MAX_GAIN}
          step={0.1}
          zero={0}
          colour="var(--player-lamp)"
          isDisabled={isPreampHeld}
          onHold={onPreampHold}
          onChange={onPreamp}
        />
      ) : (
        <div className="amp-device-preamp">
          {piece !== COMING && (
            <AmpDevicePreamp
              piece={piece}
              value={shownPreamp}
              word={autoWord}
              title={preampTitle}
              isDisabled={isPreampHeld}
              onHold={onPreampHold}
              onChange={onPreamp}
            >
              {autoKey}
            </AmpDevicePreamp>
          )}
        </div>
      )}
      <span className="player-bands__rule" aria-hidden="true" />
      {/* No printed scale beside the bands: every fader carries its own
          figure under it now (the refined amp, 2026-09-26), which says more
          than a +20 / 0 / −20 column did and takes the column's width back
          for the bands. */}
      <BandsWindow pages={pages}>
        {piece === undefined && (
          <MiniBandRow
            bands={bands}
            isDisabled={isLocked}
            pages={pages}
            wake={eqWake}
            onFocus={onFocus}
          />
        )}
        {piece !== undefined && piece !== COMING && (
          <AmpDeviceBands
            piece={piece}
            bands={bands}
            isDisabled={isLocked}
            pages={pages}
            wake={eqWake}
            onFocus={onFocus}
          />
        )}
      </BandsWindow>
    </div>
  );
};

export default MiniBands;
