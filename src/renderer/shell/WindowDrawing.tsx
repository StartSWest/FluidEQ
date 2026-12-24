/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import DevicePanel from '../device/DevicePanel';
import { startDevice, type IDeviceClient } from '../device/deviceClient';
import type { IDeviceFit } from '../device/deviceFit';
import type { IDevicePiece } from '../device/devicePiece';
import { useDeviceControl } from '../device/deviceStage';
import startFrontColumnReader from '../device/readers/frontColumn';
import { COMING, leaveDevice, useWornDevice } from '../device/wornDevices';
import { subscribeToPanels, wornPanels } from '../store/wornSheet';
import { useTranslation } from '../utils/I18nContext';
import { FrontReadings, useFrontSound } from './frontSound';
import type { IPlace } from './windowGeometry';
import {
  LIST_DRAWING,
  watchWindow,
  type IListPlaces,
  type IWindowPlaces,
  type IWindowReading,
} from './windowPlaces';
import WindowPanels from './WindowPanels';
import '../styles/WindowDrawing.scss';

/**
 * WHAT A THEME DRAWS IN EACH ZONE OF THE WINDOW (Ivan, 2026-12-24: "me gusta
 * como queda el bottom y el top header y el right pane en la 3, quiero que
 * todo se cambie luzca así de nice"): drawn by the worn theme's own pieces as
 * its column and its pages are, from where the window's things really stand
 * (`windowPlaces.ts`).
 *
 * Under them all, the panels of a theme whose zones are pieces of their own
 * (`WindowPanels.tsx`).
 *
 * Three of them. One sheet behind the whole window, and a strip inside the
 * list of filters that scrolls with it: both drawn again only when something
 * moves or is switched, so they cost nothing while the music plays. The one
 * that moves with the sound stands on a small canvas of its own, in the room
 * the right pane has left over, and is not there when it has none.
 */

const WINDOW_PIECE = 'window';
const LIST_PIECE = 'window-list';
const OUTPUT_PIECE = 'window-output';

/** The least room the output's drawing is worth being drawn in, CSS pixels. */
const OUTPUT_LEAST = { width: 220, height: 150 };

/** A drawing that stands still until what it is told changes. */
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

const outputFit: IDeviceFit = {
  from: 'box',
  win: () => 'a',
  size: ({ width, height }) => ({
    W: Math.round(width),
    H: Math.round(height),
  }),
  width: ({ width }) => width,
};

/**
 * Which side of Brightness the window is on, by the name the still drawings
 * have it by. Said as a control says its value and not with the sound's
 * readings: those stop with the music, and Brightness may be turned then.
 */
const OutputSide = ({ isLight }: { isLight: boolean }) => {
  useDeviceControl('isLight', { value: isLight });
  return undefined;
};

/** Where the sound comes out, in the room under the right pane's cards. */
const OutputDrawing = ({
  piece,
  place,
  isLight,
}: {
  piece: IDevicePiece;
  place: IPlace;
  isLight: boolean;
}) => {
  const { sound, isSounding } = useFrontSound();
  return (
    <div
      className="window-drawing__output"
      style={{
        left: place.x,
        top: place.y,
        width: place.w,
        height: place.h,
      }}
    >
      <DevicePanel
        piece={piece}
        fit={outputFit}
        isSounding={isSounding}
        isOn
        onFailed={(why) => leaveDevice('theme', OUTPUT_PIECE, why)}
      >
        <FrontReadings start={() => startFrontColumnReader(sound)} />
        <OutputSide isLight={isLight} />
      </DevicePanel>
    </div>
  );
};

/** The piece a theme is worn with, once it is here. */
const useWindowPiece = (name: string): IDevicePiece | undefined => {
  const piece = useWornDevice('theme', name);
  return piece === COMING ? undefined : piece;
};

const isRoomy = (spare: IPlace | undefined): spare is IPlace =>
  spare !== undefined &&
  spare.w >= OUTPUT_LEAST.width &&
  spare.h >= OUTPUT_LEAST.height;

/**
 * The things of the window's own the sheet asks for by name are the ones it
 * draws itself (a photograph, the ring of a key): each is hidden once the
 * drawing is there, and not before (`ThemeSheet.scss`).
 */
const markDrawn = (readings: readonly string[]) => {
  document.documentElement.dataset.windowDrawn = readings.join(' ');
};

const WindowDrawing = () => {
  const sheet = useWindowPiece(WINDOW_PIECE);
  const chain = useWindowPiece(LIST_PIECE);
  const output = useWindowPiece(OUTPUT_PIECE);
  const panels = useSyncExternalStore(subscribeToPanels, wornPanels);
  const isWorn = Boolean(sheet ?? chain ?? output) || panels.length > 0;
  const [reading, setReading] = useState<IWindowReading>();

  useEffect(() => {
    if (!isWorn) {
      return undefined;
    }
    const forget = watchWindow(setReading);
    return () => {
      forget();
      setReading(undefined);
    };
  }, [isWorn]);

  useEffect(
    () => () => {
      delete document.documentElement.dataset.windowDrawn;
    },
    [sheet],
  );

  const { places, list } = reading ?? {};
  return (
    <div className="window-drawing" aria-hidden="true">
      {places && <WindowPanels zones={panels} places={places} />}
      {sheet && places && (
        <StillDrawing
          piece={sheet}
          name={WINDOW_PIECE}
          places={places}
          ratio={places.ratio}
          onShown={markDrawn}
        />
      )}
      {output && places && isRoomy(places.spare) && (
        <OutputDrawing
          piece={output}
          place={places.spare}
          isLight={places.isLight}
        />
      )}
      {chain &&
        places &&
        list &&
        createPortal(
          <div className={LIST_DRAWING} aria-hidden="true">
            <StillDrawing
              piece={chain}
              name={LIST_PIECE}
              places={list.places}
              ratio={places.ratio}
            />
          </div>,
          list.element,
        )}
    </div>
  );
};

export default WindowDrawing;
