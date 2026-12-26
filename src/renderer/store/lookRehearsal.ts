/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { ILookPack } from '../../common/lookPack';
import { hearAlone, hearWithPage } from '../crossing/liveParts';
import { deviceKeyOf, deviceSourceOf } from '../device/deviceSource';
import { dismissUnderstudies, rehearseDrawings } from '../device/understudy';
import {
  deviceAhead,
  dropDevicesAhead,
  homeOfDevice,
  readDevicesAhead,
  type TDeviceSlot,
} from '../device/wornDevices';
import {
  buildDrawnStyleAhead,
  dropDrawnStyleAhead,
} from '../graph/drawnStyleAhead';
import { drawnStyleOf } from '../utils/drawnStyles';
import { isLightShade } from '../utils/themeShade';
import { shadeOnSide, shadeSideOf } from '../utils/themeShadeSide';
import { getWindowLocale } from '../utils/windowLocale';
import { takePackPictures } from './packPictureUrls';

/**
 * A LOOK IS DRAWN BEFORE IT GOES ON (Ivan, 2026-12-25: "i want all to show
 * instant and continuos", "like be preloaded and looks like it is instant").
 * With its files on this computer (`lookDrawings.ts`) a look still had its
 * sliders, its graph, its wave and its column to start, lay out and paint, and
 * they stood empty while it did. Here each is made out of sight at the size and
 * with the values of the window as it is, while the look before it is seen and
 * goes on moving, and the page takes them as they stand when the look is put on.
 *
 * One look at a time. The theme show rehearses its next theme shortly before
 * it is due, and a look put on by hand is rehearsed as it is pressed.
 */

interface IRehearsal {
  key: string;
  isDone: boolean;
  done: Promise<void>;
  /** Another look is wanted, or none: what still comes for it is let go. */
  stop: AbortController;
  releasePictures?: () => void;
}

let now: IRehearsal | undefined;

/** The places a look draws, by what it brings (`wornDrawings.ts`, `wornLooks.ts`). */
const slotsOf = ({
  theme,
  rack,
  controls,
  wave,
  meter,
}: ILookPack): TDeviceSlot[] => [
  ...(theme ? (['theme'] as const) : []),
  ...(rack ? (['rack'] as const) : []),
  ...(controls?.slider ? (['sliders'] as const) : []),
  ...(wave ? (['wave'] as const) : []),
  // Its meter is a part of its column where the knob is its own too.
  ...(meter ? ([controls?.knob ? 'column' : 'meter'] as const) : []),
];

const clear = () => {
  hearWithPage('rehearsal');
  dismissUnderstudies();
  dropDrawnStyleAhead();
  dropDevicesAhead();
  now?.releasePictures?.();
  now = undefined;
};

const nextFrame = () =>
  new Promise<void>((resolve) => {
    requestAnimationFrame(() => resolve());
  });

/** Its pictures decoded, so no ground of it comes in after the rest. */
const decodePictures = async (pack: ILookPack, mine: IRehearsal) => {
  const { urls, release } = takePackPictures(pack);
  mine.releasePictures = release;
  await Promise.all(
    Object.values(urls).map((url) => {
      const picture = new Image();
      picture.src = url;
      // One that cannot be decoded is drawn, or not, when the look is worn.
      return picture.decode?.().catch(() => undefined);
    }),
  );
};

const drawDevices = async (pack: ILookPack, { stop }: IRehearsal) => {
  if (!pack.devices) {
    return;
  }
  const source = await deviceSourceOf(pack);
  if (stop.signal.aborted) {
    return;
  }
  await Promise.all(
    slotsOf(pack).map((slot) => readDevicesAhead(slot, source)),
  );
  if (stop.signal.aborted) {
    return;
  }
  const { theme } = pack;
  await rehearseDrawings(
    (piece) => {
      const home = homeOfDevice(piece);
      return home && deviceAhead(home.slot, home.piece);
    },
    theme && isLightShade(shadeOnSide(theme.shade, shadeSideOf(theme))),
  );
};

const drawGraph = async (pack: ILookPack) => {
  const style = drawnStyleOf(pack, getWindowLocale());
  if (style) {
    await buildDrawnStyleAhead(style);
  }
};

/** Whether all of it that is in sight is drawn, so that it can go on at once. */
export const isRehearsed = (pack: ILookPack): boolean =>
  now?.isDone === true && now.key === deviceKeyOf(pack);

/**
 * Draws a look out of sight; settles when it can go on, drawn or as much of it
 * as could be. Asked again for the same look, it is the same rehearsal.
 */
export const rehearseLook = (pack: ILookPack): Promise<void> => {
  const key = deviceKeyOf(pack);
  if (now?.key === key && !now.stop.signal.aborted) {
    return now.done;
  }
  now?.stop.abort();
  const before = now;
  const stop = new AbortController();
  const mine: IRehearsal = {
    key,
    isDone: false,
    stop,
    done: Promise.resolve(),
  };
  const draw = async () => {
    // The look put on just now takes its drawings as the page is put together:
    // by the next frame it has, and what is left of them is nobody's.
    await nextFrame();
    before?.releasePictures?.();
    if (stop.signal.aborted) {
      return;
    }
    dismissUnderstudies();
    dropDrawnStyleAhead();
    dropDevicesAhead();
    await Promise.all([
      decodePictures(pack, mine),
      drawDevices(pack, mine),
      drawGraph(pack),
    ]);
    mine.isDone = !stop.signal.aborted;
  };
  now = mine;
  // The parts on the page listen from now on, to go on by their own ears when
  // the look holds the page as it goes on (`crossing/liveParts.ts`).
  hearAlone('rehearsal');
  mine.done = draw();
  return mine.done;
};

/**
 * The look is on this very moment, or is not coming. Let go at the next frame:
 * the page takes what is its own before that. Never as a theme is only asked
 * for: by hand it goes on in a step of the window's cross-fade, frames later,
 * and says so itself (`wearWindowTheme`).
 */
export const endRehearsal = () => {
  const mine = now;
  if (!mine) {
    return;
  }
  mine.stop.abort();
  requestAnimationFrame(() => {
    if (now === mine) {
      clear();
    }
  });
};
