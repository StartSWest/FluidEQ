/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, useRef, useState } from 'react';
import { startDevice, type IDeviceClient } from '../device/deviceClient';
import type { IDevicePiece } from '../device/devicePiece';
import { leaveDevice } from '../device/wornDevices';
import { useTranslation } from '../utils/I18nContext';
import type { IListPlaces, IWindowPlaces } from './windowPlaces';

/**
 * A theme's drawing that stands still until what it is told changes: behind
 * the window and in its list (`WindowDrawing.tsx`), and behind the compact
 * player (`PlayerSheet.tsx`).
 */
const StillDrawing = ({
  piece,
  name,
  places,
  ratio,
  onShown,
}: {
  piece: IDevicePiece;
  name: string;
  places: IWindowPlaces | IListPlaces;
  ratio: number;
  /** Told what the piece asked for by name. */
  onShown?: (readings: readonly string[]) => void;
}) => {
  const { locale } = useTranslation();
  const host = useRef<HTMLDivElement>(null);
  const [client, setClient] = useState<IDeviceClient>();
  const shown = useRef(onShown);
  shown.current = onShown;

  useEffect(() => {
    if (!host.current) {
      return undefined;
    }
    const abort = new AbortController();
    let readings: readonly string[] = [];
    const started = startDevice(host.current, piece, {
      onShown: () => shown.current?.(readings),
      onFailed: (why) => leaveDevice('theme', name, why),
    });
    const begin = async () => {
      // Never answered by a drawing that broke: the window stays without one.
      readings = (await started.needs).readings;
      if (!abort.signal.aborted) {
        setClient(started);
      }
    };
    begin();
    return () => {
      abort.abort();
      setClient(undefined);
      started.dispose();
    };
  }, [piece, name]);

  useEffect(() => {
    const { size, ...values } = places;
    client?.state({
      win: 'a',
      lang: locale,
      on: true,
      v: values,
      x: {},
      w: {},
      was: {},
      size,
    });
    client?.size(
      Math.round(size.W * ratio),
      Math.round(size.H * ratio),
      size.W,
    );
  }, [client, locale, places, ratio]);

  return (
    <div
      ref={host}
      className="window-drawing__still"
      style={{ width: places.size.W, height: places.size.H }}
    />
  );
};

export default StillDrawing;
