/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { createContext, useContext } from 'react';
import {
  startDevice,
  type IDeviceClient,
  type IDeviceClientOptions,
} from './deviceClient';
import type { IDeviceRoom } from './deviceFit';
import type {
  IDeviceNeeds,
  IDevicePiece,
  IDevicePlan,
  IDeviceState,
} from './devicePiece';
import { bringDevice } from './wornDevices';

/**
 * A device begun as a key goes DOWN on the way to its page, and not once the
 * page is there. Two threads to start, a design to read, pictures to open:
 * the page stood empty for a tenth of a second at every filter (Ivan's own
 * window, 2026-12-24). A finger takes about that long to come up again, and a
 * page opens as it comes up.
 *
 * A device that has stood before is begun as it last stood, so it is drawn by
 * then as well; what its page says otherwise is drawn over it as on any
 * change. One is begun at a time, and one nobody came for is let go.
 */

/**
 * The pages a device is opened on from a list of stages. The same piece can be
 * on two of them with other settings: the voice's EQ and the music's.
 */
export type TDevicePage = 'dsp' | 'mic' | 'games';

const PageContext = createContext<TDevicePage | undefined>(undefined);
export const DevicePageProvider = PageContext.Provider;
export const useDevicePage = () => useContext(PageContext);

/** How a device last stood on its page. */
export interface IDeviceStand {
  room: IDeviceRoom;
  needs: IDeviceNeeds;
  plan: IDevicePlan;
  state: IDeviceState;
  /** The size it was painted at, and the drawing's own. */
  size: readonly [width: number, height: number, units: number];
}

const stands = new WeakMap<IDevicePiece, Map<TDevicePage, IDeviceStand>>();

export const rememberStand = (
  piece: IDevicePiece,
  page: TDevicePage,
  { state, ...stand }: IDeviceStand,
) => {
  const own = stands.get(piece) ?? new Map<TDevicePage, IDeviceStand>();
  stands.set(piece, own);
  // Not the hand that was on it, nor what lay under the pointer.
  own.set(page, {
    ...stand,
    state: { ...state, hand: undefined, near: undefined, was: {} },
  });
};

export const lastStand = (
  piece: IDevicePiece,
  page: TDevicePage | undefined,
): IDeviceStand | undefined => page && stands.get(piece)?.get(page);

let ahead:
  { piece: IDevicePiece; page: TDevicePage; client: IDeviceClient } | undefined;

const letGo = () => {
  ahead?.client.dispose();
  ahead = undefined;
};

const unheard = () => undefined;

/** A device begun, and told how it last stood: it draws that as it wakes. */
const startAsItStood = (
  host: HTMLElement,
  piece: IDevicePiece,
  page: TDevicePage | undefined,
  options: IDeviceClientOptions,
): IDeviceClient => {
  const client = startDevice(host, piece, options);
  const stood = lastStand(piece, page);
  if (stood) {
    client.state(stood.state);
    client.size(...stood.size);
  }
  return client;
};

const begin = (piece: IDevicePiece, page: TDevicePage) => {
  letGo();
  ahead = {
    piece,
    page,
    client: startAsItStood(document.createElement('div'), piece, page, {
      onShown: unheard,
      onFailed: unheard,
    }),
  };
};

/** A key goes down on the way to a page: its device, if it has one, begins. */
export const pressForDevice = async (page: TDevicePage, name: string) => {
  const press = new AbortController();
  const { signal } = press;
  // The page opens on the click that follows the finger coming up, and takes
  // the device then: by the next frame nobody else is coming for it.
  const over = () =>
    requestAnimationFrame(() => {
      press.abort();
      letGo();
    });
  window.addEventListener('pointerup', over, { signal });
  window.addEventListener('pointercancel', over, { signal });
  const piece = await bringDevice('rack', name);
  if (piece && !signal.aborted) {
    begin(piece, page);
  }
};

/** `bassForge` → `bass-forge`: a stage's piece is named after its card. */
export const pieceOfStage = (stage: string): string =>
  stage.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);

/** The device for a page that has opened: the one begun ahead, or a new one. */
export const takeDevice = (
  host: HTMLElement,
  piece: IDevicePiece,
  page: TDevicePage | undefined,
  options: IDeviceClientOptions,
): IDeviceClient => {
  if (ahead?.piece !== piece || ahead.page !== page) {
    return startAsItStood(host, piece, page, options);
  }
  const { client } = ahead;
  ahead = undefined;
  client.moveTo(host, options);
  return client;
};
