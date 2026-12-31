/* FluidEQ — GPL-3.0-or-later */
import { ipcMain, type BrowserWindow, type IpcMainInvokeEvent } from 'electron';
import log from 'electron-log';
import type { TOutputDelayCallback } from '../../common/outputDelay';
import type { IAudioDevice } from '../../common/profileTypes';
import {
  isEndpointGuid,
  SECOND_OUTPUTS_ADOPT,
  SECOND_OUTPUTS_GET,
  SECOND_OUTPUTS_TOGGLE,
  SECOND_OUTPUTS_VOLUME,
} from '../../common/secondOutputs';
import { discoverAudioDevices } from '../audioDevices';
import type { INativeOutputMirror } from '../remoteAudioCapture';
import type {
  ISecondOutputKeeper,
  ISecondOutputRoutes,
} from '../secondOutputKeeper';
import type { ISecondOutputs } from '../secondOutputRoute';

let stopAll: () => Promise<void> = () => Promise.resolve();
let outputSwitches = 0;
let outputsSettled = Promise.resolve();
let finishSwitches: (() => void) | undefined;
type TOutputChange = () => Promise<void>;
let retargetMain: (
  targetId: string,
  changeOutput: TOutputChange,
  afterChange?: TOutputChange,
) => Promise<void> = async (_targetId, changeOutput, afterChange) => {
  await stopAll();
  await changeOutput();
  await afterChange?.();
};
const duringOutputChange = async (work: TOutputChange) => {
  if (outputSwitches === 0) {
    outputsSettled = new Promise<void>((resolve) => {
      finishSwitches = resolve;
    });
  }
  outputSwitches += 1;
  try {
    await work();
  } finally {
    outputSwitches -= 1;
    if (outputSwitches === 0) {
      finishSwitches?.();
      finishSwitches = undefined;
    }
  }
};
export const withOutputMirrorsStopped = (changeOutput: TOutputChange) =>
  duringOutputChange(async () => {
    await stopAll();
    await changeOutput();
  });

/** Main selector: keep native streams, with the helper's stop fallback. */
export const withOutputMirrorsRetargeted = (
  targetId: string,
  changeOutput: TOutputChange,
  afterChange?: TOutputChange,
) =>
  duringOutputChange(() => retargetMain(targetId, changeOutput, afterChange));

/** Windows changed its default externally; the same routing applies. */
export const followOutputMirrorMain = (targetId: string) =>
  outputSwitches > 0
    ? Promise.resolve()
    : withOutputMirrorsRetargeted(targetId, async () => undefined);

let outputsRead: (devices: IAudioDevice[]) => void = () => undefined;

/**
 * Windows' outputs as main has just read and followed them
 * (`followOutputs.ts`), for whoever keeps the second outputs: an output
 * plugged in, pulled out or made the main one is how a second output comes
 * to play, stops, or trades places.
 */
export const tellSecondOutputs = (devices: IAudioDevice[]): void =>
  outputsRead(devices);

/**
 * Each second output open or closed, by its endpoint. Which way one plays —
 * straight from the FluidEQ Engine or as the helper's copy — is
 * `secondOutputs`' choice; which ones are wanted is the keeper's
 * (`secondOutputKeeper.ts`). What is here is the order of things: a start
 * against a stop that overtakes it, and both against a change of output.
 *
 * They belong to FluidEQ and end with it. They were a window's, each under
 * a token the page made up, and every one of them was closed when that page
 * went, reloaded or crashed.
 */
export const createSecondOutputRoutes = (
  secondOutputs: ISecondOutputs,
): ISecondOutputRoutes & {
  /** Every one closed; resolves when they have, and what was opening has. */
  reset: () => Promise<void>;
} => {
  const mirrors = new Map<string, INativeOutputMirror>();
  const pending = new Set<string>();
  const inFlight = new Set<Promise<void>>();
  let generation = 0;
  let onReset: () => void = () => undefined;
  const keyOf = (guid: string) => guid.toLowerCase();
  const reset = () => {
    generation += 1;
    const stopping = [...mirrors.values()].map((mirror) => mirror.close());
    mirrors.clear();
    pending.clear();
    // Told at once, with nothing of the old ones left in the way: the
    // keeper asks for what it wants again, and those starts wait below for
    // the change this is part of to end.
    onReset();
    return Promise.all([...stopping, ...inFlight]).then(() => undefined);
  };
  stopAll = reset;
  retargetMain = async (targetId, changeOutput, afterChange) => {
    // Already-started work settles first; new starts wait at outputsSettled.
    // There is no receiver readiness wait, only ownership of local handles.
    await Promise.all([...inFlight]);
    const devices = await discoverAudioDevices();
    const target = devices.find((device) => device.id === targetId);
    if (!target?.isActive) {
      throw new Error('The selected audio output is no longer available.');
    }
    await secondOutputs.retargetMain(target, changeOutput, afterChange);
  };

  const start = async (
    guid: string,
    volume: number,
    onFailure: () => void,
    onDelay: TOutputDelayCallback,
  ): Promise<boolean> => {
    const key = keyOf(guid);
    if (
      pending.has(key) ||
      mirrors.has(key) ||
      !isEndpointGuid(guid) ||
      typeof volume !== 'number' ||
      !Number.isFinite(volume) ||
      volume < 0 ||
      volume > 1
    ) {
      throw new Error('Invalid second output request.');
    }
    pending.add(key);
    const startedGeneration = generation;
    // Windows can announce the new default before its switch request
    // returns. Preserved secondary selections wait for that request rather
    // than becoming permanent playback failures. These waiters cannot join
    // inFlight: stopAll waits for it before the switch can finish.
    while (outputSwitches > 0) {
      await outputsSettled;
    }
    if (!pending.has(key) || generation !== startedGeneration) {
      return false;
    }
    let finish: () => void = () => undefined;
    const completion = new Promise<void>((resolve) => {
      finish = resolve;
    });
    inFlight.add(completion);
    let failed = false;
    const failure = () => {
      failed = true;
      mirrors.get(key)?.close();
      mirrors.delete(key);
      onFailure();
    };
    try {
      const devices = await discoverAudioDevices();
      const device = devices.find(
        (candidate) => candidate.guid.toLowerCase() === key,
      );
      const main = devices.find(
        (candidate) => candidate.isDefault && candidate.isActive,
      );
      if (!device?.isActive || device.isDefault || !main) {
        throw new Error(
          'The second output is unavailable or is now the main output.',
        );
      }
      if (!pending.has(key) || generation !== startedGeneration) {
        return false;
      }
      const mirror = await secondOutputs.start(
        main,
        device,
        volume,
        failure,
        onDelay,
      );
      if (failed || !pending.has(key) || generation !== startedGeneration) {
        await mirror.close();
        return false;
      }
      mirrors.set(key, mirror);
      return true;
    } finally {
      pending.delete(key);
      inFlight.delete(completion);
      finish();
    }
  };

  const stop = async (guid: string): Promise<void> => {
    const key = keyOf(guid);
    pending.delete(key);
    const stopping = mirrors.get(key)?.close();
    mirrors.delete(key);
    await stopping;
  };

  const setVolume = async (guid: string, volume: number): Promise<void> => {
    const key = keyOf(guid);
    if (
      typeof volume !== 'number' ||
      !Number.isFinite(volume) ||
      volume < 0 ||
      volume > 1
    ) {
      throw new Error('Invalid second output volume.');
    }
    try {
      await mirrors.get(key)?.setVolume(volume);
    } catch (error) {
      log.error('Second output volume failed', error);
      mirrors.get(key)?.close();
      mirrors.delete(key);
      throw error;
    }
  };

  return {
    start,
    stop,
    setVolume,
    onReset: (listener) => {
      onReset = listener;
    },
    reset,
  };
};

/**
 * The window's side of the second outputs: it asks what is chosen and what
 * plays, and sends what a hand changed. Only the app's own page is
 * answered, by its contents and its frame.
 */
export const registerSecondOutputsIpc = (
  getWindow: () => BrowserWindow | null,
  keeper: ISecondOutputKeeper,
): void => {
  outputsRead = keeper.outputsRead;
  const fromWindow = (event: IpcMainInvokeEvent): boolean => {
    const window = getWindow();
    return (
      window !== null &&
      !window.isDestroyed() &&
      event.sender === window.webContents &&
      event.senderFrame === window.webContents.mainFrame
    );
  };
  ipcMain.handle(SECOND_OUTPUTS_GET, (event) =>
    fromWindow(event) ? keeper.state() : undefined,
  );
  ipcMain.handle(SECOND_OUTPUTS_TOGGLE, (event, guid: unknown) => {
    if (fromWindow(event) && isEndpointGuid(guid)) {
      keeper.toggle(guid);
    }
  });
  ipcMain.handle(
    SECOND_OUTPUTS_VOLUME,
    (event, guid: unknown, volume: unknown) => {
      if (
        fromWindow(event) &&
        isEndpointGuid(guid) &&
        typeof volume === 'number' &&
        Number.isFinite(volume)
      ) {
        keeper.setVolume(guid, volume);
      }
    },
  );
  ipcMain.handle(SECOND_OUTPUTS_ADOPT, (event, choice: unknown) => {
    if (fromWindow(event)) {
      keeper.adopt(choice);
    }
  });
};
