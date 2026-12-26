/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { createPortal, flushSync } from 'react-dom';
import type { IShownChannels } from '../audio/channelReader';
import useShownChannels from '../audio/shownChannels';
import DevicePanel from '../device/DevicePanel';
import type { IDeviceFit } from '../device/deviceFit';
import type { IDevicePiece } from '../device/devicePiece';
import { useDeviceControl } from '../device/deviceStage';
import type { IFrontSound } from '../device/readers/frontLevels';
import { COMING, leaveDevice, useWornDevice } from '../device/wornDevices';
import { subscribeToPanels, wornPanels } from '../store/wornSheet';
import { FrontReadings, useFrontSound } from './frontSound';
import StillDrawing from './StillDrawing';
import type { IPlace } from './windowGeometry';
import {
  LIST_DRAWING,
  OUTPUT_PIECE,
  WINDOW_PIECE,
  watchWindow,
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

const LIST_PIECE = 'window-list';

/** The least room the output's drawing is worth being drawn in, CSS pixels. */
const OUTPUT_LEAST = { width: 220, height: 150 };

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

/**
 * The channels there are to show in place of left and right, by name, and what
 * has them: `song` or `output`. Nothing for stereo, and a drawing that knows
 * nothing of them goes on with left and right. Mounted anew for each source:
 * what was said is taken back only as it goes.
 */
const OutputChannels = ({ shown }: { shown: IShownChannels | undefined }) => {
  useDeviceControl('channels', shown && { value: shown.names.join(' ') });
  useDeviceControl('channelsOf', shown && { value: shown.source });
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
  const shown = useShownChannels();
  const shownNow = useRef(shown);
  shownNow.current = shown;
  const withChannels = useMemo<IFrontSound>(
    () => ({ ...sound, channels: () => shownNow.current }),
    [sound],
  );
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
        ear="front-column"
        joinChannels={shown?.join}
        isSounding={isSounding}
        isOn
        onFailed={(why) => leaveDevice('theme', OUTPUT_PIECE, why)}
      >
        <FrontReadings ear="front-column" sound={withChannels} />
        <OutputSide isLight={isLight} />
        <OutputChannels key={shown ? shown.source : 'none'} shown={shown} />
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
    // Painted with the frame it was read in, as the compact player's
    // (`PlayerSheet.tsx`): left to React's own time, the panels came one frame
    // behind the zones they lie under while a list or a pane folded. The first
    // is this effect's own, which is before the paint.
    let isUp = false;
    const forget = watchWindow((next) => {
      if (isUp) {
        flushSync(() => setReading(next));
      } else {
        setReading(next);
      }
    });
    isUp = true;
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
