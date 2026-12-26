/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IChannelsJoined } from '../audio/channelLine';
import { hearWorkerErrors } from '../graph/workerErrorHearing';
import type { IWorkerUncaught } from '../graph/workerErrors';
import designScript from './designLoop';
import type {
  TDeviceEar,
  IDeviceFrame,
  IDeviceNeeds,
  IDevicePiece,
  IDevicePlan,
  IDeviceState,
  TFromDesign,
  TFromPlayer,
  TToDesign,
  TToPlayer,
} from './devicePiece';

/**
 * The page's half of a device: starts its two workers, joins them, and lets
 * both go together. The design never holds the canvas, and the player never
 * runs the design's code.
 */

export interface IDeviceClient {
  /** What the design wants to be told, once it has started. */
  needs: Promise<IDeviceNeeds>;
  size: (width: number, height: number, units: number) => void;
  state: (state: IDeviceState) => void;
  frame: (frame: IDeviceFrame) => void;
  plan: (state: IDeviceState) => Promise<IDevicePlan | undefined>;
  /** What is under the hand on a picture worked by hand, and what it means. */
  at: (control: string, x: number, y: number) => Promise<unknown>;
  to: (
    control: string,
    part: unknown,
    x: number,
    y: number,
  ) => Promise<unknown>;
  /** Its canvases to a page that has opened, which hears of it from there on. */
  moveTo: (host: HTMLElement, options: IDeviceClientOptions) => void;
  /** The size it is painted at: what was last asked for, once that is drawn. */
  painted: () => readonly [width: number, height: number] | undefined;
  /** The sound to its player, which goes on by it while the page is held. */
  hear: (port: MessagePort, ear: TDeviceEar) => void;
  deafen: () => void;
  /** What opens the line of the channels it shows, for whenever it hears alone. */
  channels: (join: (() => IChannelsJoined) | undefined) => void;
  dispose: () => void;
}

export interface IDeviceClientOptions {
  /**
   * Where a second canvas goes, for a drawing the page lays something of its
   * own into the middle of: `live` is then painted there, alone.
   */
  over?: HTMLElement;
  onShown: () => void;
  /** The design or the player broke: the page goes back to FluidEQ's own. */
  onFailed: (message: string) => void;
}

const startPlayer = () =>
  new Worker(
    new URL(
      process.env.NODE_ENV === 'production'
        ? './device-player.js'
        : '/device-player.dev.js',
      window.location.href,
    ),
  );

// A canvas hands its drawing over once and for good, so each start has one of
// its own; it leaves with its workers.
const canvasIn = (host: HTMLElement) => {
  const canvas = document.createElement('canvas');
  canvas.className = 'device-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  host.append(canvas);
  return canvas;
};

export const startDevice = (
  host: HTMLElement,
  { code, pictures }: IDevicePiece,
  options: IDeviceClientOptions,
): IDeviceClient => {
  const { over } = options;
  const canvases = [host, ...(over ? [over] : [])].map(canvasIn);
  const address = URL.createObjectURL(
    new Blob([designScript(code)], { type: 'text/javascript' }),
  );
  const design = new Worker(address);
  const player = startPlayer();
  const line = new MessageChannel();
  const [drawn, drawnOver] = canvases.map((canvas) =>
    canvas.transferControlToOffscreen(),
  );
  const asks = new Map<number, (value: unknown) => void>();
  let lastAsk = 0;
  let isOver = false;
  let told = options;
  /** What has been said of it, for who takes it over. */
  let isShown = false;
  let painted: readonly [number, number] | undefined;
  let failure: string | undefined;
  let haveNeeds: (needs: IDeviceNeeds) => void = () => {};
  const needs = new Promise<IDeviceNeeds>((resolve) => {
    haveNeeds = resolve;
  });

  const fail = (message: string) => {
    if (!isOver) {
      failure = message;
      told.onFailed(message);
    }
  };
  const tellPlayer = (message: TToPlayer, given: Transferable[] = []) =>
    player.postMessage(message, given);
  const tellDesign = (message: TToDesign, given: Transferable[] = []) =>
    design.postMessage(message, given);
  const ask = (message: (id: number) => TToDesign): Promise<unknown> => {
    lastAsk += 1;
    const id = lastAsk;
    return new Promise((resolve) => {
      asks.set(id, resolve);
      tellDesign(message(id));
    });
  };

  /** The sound reaches it without the page, and its channels then do too. */
  let isAlone = false;
  let join: (() => IChannelsJoined) | undefined;
  const tellChannels = () => {
    const channels = join?.();
    tellPlayer({ kind: 'channels', channels }, channels ? [channels.port] : []);
  };

  design.onmessage = ({ data }: MessageEvent<TFromDesign>) => {
    if (data.kind === 'needs') {
      haveNeeds(data.needs);
    } else if (data.kind === 'answer') {
      asks.get(data.id)?.(data.value);
      asks.delete(data.id);
    } else {
      fail(data.message);
    }
  };
  design.onerror = (event) => fail(event.message);
  const hearing = hearWorkerErrors('device player');
  player.onmessage = ({
    data,
  }: MessageEvent<TFromPlayer | IWorkerUncaught>) => {
    if (data.kind === 'worker-uncaught') {
      hearing.heard(data.error);
    } else if (data.kind === 'shown') {
      canvases.forEach((canvas) => canvas.classList.add('is-shown'));
      isShown = true;
      told.onShown();
    } else if (data.kind === 'stands') {
      painted = [data.width, data.height];
    } else if (data.kind === 'failed') {
      fail(data.message);
    }
  };
  player.onerror = (event) => fail(hearing.failed(event));

  tellDesign({ kind: 'player', port: line.port1 }, [line.port1]);
  tellPlayer(
    {
      kind: 'open',
      canvas: drawn,
      over: drawnOver,
      design: line.port2,
      pictures,
    },
    [drawn, ...(drawnOver ? [drawnOver] : []), line.port2],
  );

  return {
    needs,
    size: (width, height, units) =>
      tellPlayer({ kind: 'size', width, height, units }),
    state: (state) => tellPlayer({ kind: 'state', state }),
    frame: (frame) => tellPlayer({ kind: 'frame', frame }),
    plan: async (state) =>
      (await ask((id) => ({ kind: 'plan', id, state }))) as
        IDevicePlan | undefined,
    at: (control, x, y) => ask((id) => ({ kind: 'at', id, control, x, y })),
    to: (control, part, x, y) =>
      ask((id) => ({ kind: 'to', id, control, part, x, y })),
    moveTo: (next, taking) => {
      told = taking;
      const [under, top] = canvases;
      next.append(under);
      if (top) {
        (taking.over ?? next).append(top);
      }
      if (failure !== undefined) {
        taking.onFailed(failure);
      } else if (isShown) {
        taking.onShown();
      }
    },
    painted: () => painted,
    hear: (port, ear) => {
      isAlone = true;
      tellPlayer({ kind: 'hear', port, ear }, [port]);
      if (join) {
        tellChannels();
      }
    },
    deafen: () => {
      isAlone = false;
      tellPlayer({ kind: 'deafen' });
    },
    // They are another song's from one moment to the next, and it may hear
    // alone for as long as the next look takes to be drawn.
    channels: (next) => {
      if (next !== join) {
        join = next;
        if (isAlone) {
          tellChannels();
        }
      }
    },
    dispose: () => {
      isOver = true;
      design.terminate();
      player.terminate();
      URL.revokeObjectURL(address);
      canvases.forEach((canvas) => canvas.remove());
      asks.clear();
    },
  };
};
