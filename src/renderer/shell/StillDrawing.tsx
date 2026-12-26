/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, useMemo, useRef, useState } from 'react';
import { startDevice, type IDeviceClient } from '../device/deviceClient';
import type { IDevicePiece, IDeviceState } from '../device/devicePiece';
import { useUnderstudy } from '../device/understudy';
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
  // One and the same until what it is told changes.
  const { state, size } = useMemo(() => {
    const { size: units, ...values } = places;
    const told: IDeviceState = {
      win: 'a',
      lang: locale,
      on: true,
      v: values,
      x: {},
      w: {},
      was: {},
      size: units,
    };
    return {
      state: told,
      size: [
        Math.round(units.W * ratio),
        Math.round(units.H * ratio),
        units.W,
      ] as const,
    };
  }, [locale, places, ratio]);
  const understudies = useUnderstudy(piece, () => ({
    state: () => state,
    size: () => size,
  }));

  useEffect(() => {
    if (!host.current) {
      return undefined;
    }
    const abort = new AbortController();
    const ready = understudies.take(piece);
    let readings: readonly string[] = ready?.drawn()?.needs.readings ?? [];
    const options = {
      onShown: () => shown.current?.(readings),
      onFailed: (why: string) => leaveDevice('theme', name, why),
    };
    ready?.client.moveTo(host.current, options);
    const started = ready?.client ?? startDevice(host.current, piece, options);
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
  }, [piece, name, understudies]);

  useEffect(() => {
    client?.state(state);
    client?.size(...size);
    understudies.tell();
  }, [client, state, size, understudies]);

  return (
    <div
      ref={host}
      className="window-drawing__still"
      style={{ width: places.size.W, height: places.size.H }}
    />
  );
};

export default StillDrawing;
