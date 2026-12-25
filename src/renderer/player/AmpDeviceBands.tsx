/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  type ReactNode,
  useLayoutEffect,
  useMemo,
  useSyncExternalStore,
} from 'react';
import {
  type IFilter,
  MAX_GAIN,
  MIN_GAIN,
  PREAMP_MIN_GAIN,
  isBandEnabled,
} from 'common/constants';
import { useLiveAudioFrameSelector } from '../audio/LiveAudioContext';
import BandReadings from '../device/BandReadings';
import DevicePanel from '../device/DevicePanel';
import { ampFit } from '../device/deviceFit';
import type { IDevicePiece } from '../device/devicePiece';
import {
  DeviceHand,
  useDeviceControl,
  useDeviceDesk,
} from '../device/deviceStage';
import { leaveDevice } from '../device/wornDevices';
import { EAR_LETTER_KEYS } from '../eq/earNames';
import { EQ_DEVICE } from '../eq/EqDeviceRow';
import type useLayerWake from '../eq/useLayerWake';
import { useTranslation } from '../utils/I18nContext';
import AmpDeviceFader from './AmpDeviceFader';
import bandLabel from './bandLabel';
import faderTravel, { gainText, type IFaderRange } from './faderTravel';
import useBandGain from './useBandGain';
import { BANDS_PER_PAGE } from './useFaderRow';
import type { IBandPages } from './useBandPages';

const BAND: IFaderRange = { min: MIN_GAIN, max: MAX_GAIN, step: 0.1, zero: 0 };
/** @see MiniBands */
const PREAMP: IFaderRange = { ...BAND, min: PREAMP_MIN_GAIN };

const onFailed = (why: string) => leaveDevice('sliders', EQ_DEVICE, why);
const nothing = () => () => {};
const zero = () => 0;

interface IAmpDeviceBandProps {
  band: IFilter;
  index: number;
  isDisabled: boolean;
  onHold: (isHeld: boolean) => void;
}

/** One band over the one the device drew. */
const AmpDeviceBand = ({
  band,
  index,
  isDisabled,
  onHold,
}: IAmpDeviceBandProps) => {
  const { t } = useTranslation();
  const setGain = useBandGain(band.id);
  const name = `band.${index}`;
  const { channel, frequency, gain, type } = band;

  useDeviceControl(`${name}.freq`, { value: frequency });
  useDeviceControl(`${name}.shape`, { value: type });
  useDeviceControl(`${name}.on`, { value: isBandEnabled(band) });
  useDeviceControl(`${name}.ear`, {
    value: channel && t(EAR_LETTER_KEYS[channel]),
  });

  return (
    <AmpDeviceFader
      // eslint-disable-next-line react/jsx-props-no-spreading -- a band's range is one thing, named once
      {...BAND}
      id={`${name}.gain`}
      ariaLabel={`${bandLabel(frequency)} Hz`}
      value={gain}
      isDisabled={isDisabled}
      onHold={onHold}
      onChange={(next) => {
        setGain(next).catch(() => undefined);
      }}
    />
  );
};

/** Reads the pages again whenever the drawing's own length changes. */
const PagesOfRow = ({ readPages }: Pick<IBandPages, 'readPages'>) => {
  const desk = useDeviceDesk();
  useSyncExternalStore(desk?.subscribe ?? nothing, desk?.version ?? zero);
  const width = desk?.plan?.width;
  useLayoutEffect(() => readPages(), [readPages, width]);
  return undefined;
};

interface IAmpDeviceBandsProps {
  piece: IDevicePiece;
  bands: readonly IFilter[];
  isDisabled: boolean;
  pages: IBandPages;
  wake: ReturnType<typeof useLayerWake>;
  /** Which band is held, by its id; nothing on release. */
  onFocus?: (key: string | undefined) => void;
}

/**
 * The amp's bands drawn by the worn theme: the EQ page's own sliders at the
 * amp's size (Ivan, 2026-12-24: "make sure to update the amp ui too with same
 * sliders as the main on each theme"), ten to a page.
 */
export const AmpDeviceBands = ({
  piece,
  bands,
  isDisabled,
  pages: { rowRef, readPages },
  wake,
  onFocus,
}: IAmpDeviceBandsProps) => {
  const count = bands.length;
  const fit = useMemo(() => ampFit(count, BANDS_PER_PAGE), [count]);
  const frequencies = useMemo(
    () => bands.map(({ frequency }) => frequency),
    [bands],
  );
  const pageCount = Math.max(1, Math.ceil(count / BANDS_PER_PAGE));
  const isSounding = useLiveAudioFrameSelector(
    ({ graphPoints }) => graphPoints.length > 0,
  );

  useLayoutEffect(() => {
    const row = rowRef.current;
    if (!row || typeof ResizeObserver === 'undefined') {
      return undefined;
    }
    const observer = new ResizeObserver(readPages);
    observer.observe(row);
    row.addEventListener('scroll', readPages, { passive: true });
    return () => {
      observer.disconnect();
      row.removeEventListener('scroll', readPages);
    };
  }, [readPages, rowRef]);

  return (
    <div
      className="player-bands__faders"
      ref={rowRef}
      onPointerDownCapture={wake.onPointerDownCapture}
      onWheelCapture={wake.onWheelCapture}
      onKeyDownCapture={wake.onKeyDownCapture}
    >
      <div className="eq-device-room">
        <DevicePanel
          piece={piece}
          fit={fit}
          isSounding={isSounding}
          // Switched off, the device puts its own lamps out.
          isOn={!wake.isOff}
          onFailed={onFailed}
        >
          <BandReadings frequencies={frequencies} />
          <PagesOfRow readPages={readPages} />
          {bands.map((band, index) => (
            <AmpDeviceBand
              key={band.id}
              band={band}
              index={index}
              isDisabled={isDisabled}
              onHold={(isHeld) => onFocus?.(isHeld ? band.id : undefined)}
            />
          ))}
        </DevicePanel>
        {/* Where a scroll of the row settles: each page is as wide as it. */}
        {Array.from({ length: pageCount }, (_none, page) => (
          <span
            key={page}
            className="amp-device-page"
            style={{ left: `${page * 100}%` }}
            aria-hidden="true"
          />
        ))}
      </div>
    </div>
  );
};

interface IAmpDevicePreampProps {
  piece: IDevicePiece;
  value: number;
  /** What stands over it: AUTO, or PRE. */
  word: string;
  title: string;
  isDisabled: boolean;
  onHold: (isHeld: boolean) => void;
  onChange: (value: number) => void;
  /** The key that switches Auto normalize, laid over that word. */
  children: ReactNode;
}

const ONE_BAND = ampFit(1, BANDS_PER_PAGE);

/** A plain band of the drawing's, and never a bypassed one. */
const PreampBand = () => {
  useDeviceControl('band.0.shape', { value: 'PK' });
  useDeviceControl('band.0.on', { value: true });
  return undefined;
};

/** The preamp: one slider of the theme's by itself, beside the bands. */
export const AmpDevicePreamp = ({
  piece,
  value,
  word,
  title,
  isDisabled,
  onHold,
  onChange,
  children,
}: IAmpDevicePreampProps) => {
  const { t } = useTranslation();
  // The drawing runs evenly from one end of a band's gain to the other; the
  // preamp is told where it stands on its own travel, and its level in words.
  const position = faderTravel(PREAMP).toPosition(value);
  return (
    <div className="eq-device-room">
      <DevicePanel piece={piece} fit={ONE_BAND} isOn onFailed={onFailed}>
        <PreampBand />
        <DeviceHand
          id="band.0.freq"
          control={{ value: 0, text: { text: word } }}
        >
          {children}
        </DeviceHand>
        <AmpDeviceFader
          // eslint-disable-next-line react/jsx-props-no-spreading -- the preamp's range is one thing, named once
          {...PREAMP}
          id="band.0.gain"
          ariaLabel={t('sidebar.preamp')}
          value={value}
          drawn={MIN_GAIN + position * (MAX_GAIN - MIN_GAIN)}
          text={{ text: gainText(value) }}
          title={title}
          isDisabled={isDisabled}
          onHold={onHold}
          onChange={onChange}
        />
      </DevicePanel>
    </div>
  );
};
