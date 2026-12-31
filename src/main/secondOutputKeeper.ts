/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import fs from 'fs';
import log from 'electron-log';
import { isEligibleMirrorTarget } from '../common/audioDeviceBridge';
import type { TOutputDelayCallback } from '../common/outputDelay';
import type { IAudioDevice } from '../common/profileTypes';
import {
  afterMainOutputChanged,
  type ISecondOutputChoice,
  type ISecondOutputDelay,
  type ISecondOutputsState,
  NO_SECOND_OUTPUTS,
  readSecondOutputChoice,
  sameEndpoint,
  secondOutputVolume,
  toggledSecondOutput,
  withSecondOutputVolume,
} from '../common/secondOutputs';
import { scheduleWrite } from './asyncWriter';

/**
 * The listener's second outputs, kept playing by main.
 *
 * Which outputs are chosen and how loud each plays is kept here, in a file
 * of its own, and every chosen output that can play is playing: from the
 * first reading of Windows' outputs at the launch, through an output
 * plugged in or pulled out, through the main output moving, with a window
 * or without one. The window shows what this says and sends what a hand
 * changed (`common/secondOutputs.ts`).
 *
 * It was the window's. The page kept the choice in its own storage and
 * asked main to start each output, and main tied every one of them to that
 * page: the page gone, reloaded or crashed closed them all. So a second
 * output stopped whenever the window did, and nothing could ever put the
 * window away while one played.
 *
 * How each output plays, straight from the engine or as the helper's copy,
 * is not decided here (`secondOutputRoute.ts`), and neither is the order
 * of a start against a change of output (`ipc/outputMirror.ts`): this asks
 * for what is wanted and is told what became of it.
 */

/**
 * The chosen outputs that can play now, as Windows spells each: active, and
 * not the main output, which would be played into itself.
 */
export const wantedSecondOutputs = (
  choice: ISecondOutputChoice,
  devices: IAudioDevice[],
  mainGuid: string | undefined,
): string[] =>
  devices
    .filter(
      (device) =>
        choice.guids.some((guid) => sameEndpoint(guid, device.guid)) &&
        isEligibleMirrorTarget(device, mainGuid),
    )
    .map((device) => device.guid);

/** One second output open or closed, by its endpoint (`ipc/outputMirror.ts`). */
export interface ISecondOutputRoutes {
  /**
   * Opens it. False when it was stopped, or everything was, before it had
   * opened: nothing plays then, and nothing is owed.
   */
  start: (
    guid: string,
    volume: number,
    onFailure: () => void,
    onDelay: TOutputDelayCallback,
  ) => Promise<boolean>;
  stop: (guid: string) => Promise<void>;
  setVolume: (guid: string, volume: number) => Promise<void>;
  /**
   * Every one of them was closed at once, around a change Windows restarts
   * an output's streams for. Heard as it happens: what is asked for from
   * inside it waits for that change to end.
   */
  onReset: (listener: () => void) => void;
}

export interface ISecondOutputKeeperParts {
  routes: ISecondOutputRoutes;
  /** The choice as it was last kept; undefined when none ever was. */
  load: () => ISecondOutputChoice | undefined;
  save: (choice: ISecondOutputChoice) => void;
  /** The window, if there is one, shows this. */
  tell: (state: ISecondOutputsState) => void;
  tellDelay: (guid: string, delay: ISecondOutputDelay) => void;
}

export interface ISecondOutputKeeper {
  state: () => ISecondOutputsState;
  /** Windows' outputs as main has just read and followed them. */
  outputsRead: (devices: IAudioDevice[]) => void;
  /** An output chosen, or let go. */
  toggle: (guid: string) => void;
  setVolume: (guid: string, volume: number) => void;
  /**
   * The choice the window's page kept before main kept one. Taken once, by
   * a keeper that has never had a choice, and never over one it has.
   */
  adopt: (raw: unknown) => void;
  /** FluidEQ is ending: nothing is started again. */
  close: () => void;
}

/** An output being opened, or open. */
interface IRoute {
  isRunning: boolean;
  /** Let go while it was still opening: it closes itself when it has. */
  isCancelled: boolean;
}

export const createSecondOutputKeeper = ({
  routes,
  load,
  save,
  tell,
  tellDelay,
}: ISecondOutputKeeperParts): ISecondOutputKeeper => {
  let choice = load();
  let devices: IAudioDevice[] = [];
  /** Windows' main output as last read; undefined before the first reading. */
  let mainGuid: string | undefined;
  let isClosed = false;
  const live = new Map<string, IRoute>();
  // Chosen, could have played, and did not. Not tried again until the
  // choice or the main output moves: an output that fails once a second
  // would be opened once a second.
  const failed = new Set<string>();
  const delays = new Map<string, ISecondOutputDelay>();

  const chosen = (): ISecondOutputChoice => choice ?? NO_SECOND_OUTPUTS;

  const state = (): ISecondOutputsState => ({
    isKept: choice !== undefined,
    guids: [...chosen().guids],
    volumes: { ...chosen().volumes },
    running: [...live]
      .filter(([, route]) => route.isRunning)
      .map(([guid]) => guid),
    failed: [...failed],
    delays: Object.fromEntries(delays),
  });
  const publish = () => tell(state());

  const keep = (next: ISecondOutputChoice) => {
    choice = next;
    save(next);
  };

  const stop = (guid: string) => {
    routes
      .stop(guid)
      .catch((error: unknown) =>
        log.error('A second output did not close', error),
      );
  };

  const fail = (guid: string, error: unknown) => {
    log.error('Second output failed', error);
    live.delete(guid);
    delays.delete(guid);
    failed.add(guid);
    stop(guid);
  };

  /**
   * The level it is kept at, put on an output that plays. One that cannot
   * take it has failed.
   */
  const setLevel = (guid: string, route: IRoute) => {
    routes
      .setVolume(guid, secondOutputVolume(chosen(), guid))
      .catch((error: unknown) => {
        if (live.get(guid) === route) {
          fail(guid, error);
          publish();
        }
      });
  };

  // Declared before `start`, which ends in it: an output that settles is
  // looked at again, since what is wanted may have moved while it opened.
  let reconcile: () => void = () => undefined;

  const start = (guid: string) => {
    const route: IRoute = { isRunning: false, isCancelled: false };
    live.set(guid, route);
    const isMine = () => live.get(guid) === route;
    const open = async () => {
      let isOpen = false;
      try {
        isOpen = await routes.start(
          guid,
          secondOutputVolume(chosen(), guid),
          () => {
            if (isMine() && !route.isCancelled) {
              fail(guid, new Error('Second output playback stopped.'));
              publish();
            }
          },
          (milliseconds, kind = 'buffer') => {
            if (isMine()) {
              const delay = { milliseconds, kind };
              delays.set(guid, delay);
              tellDelay(guid, delay);
            }
          },
        );
      } catch (error) {
        if (isMine()) {
          if (route.isCancelled) {
            live.delete(guid);
          } else {
            fail(guid, error);
          }
          reconcile();
        }
        return;
      }
      if (!isMine()) {
        // Everything was closed while it opened, or it failed on the way:
        // the routes closed it themselves, and it is nobody's. Not stopped
        // from here: by now the same endpoint may be opening again, and a
        // stop would take that one down.
        return;
      }
      if (route.isCancelled) {
        live.delete(guid);
        if (isOpen) {
          stop(guid);
        }
        reconcile();
        return;
      }
      if (!isOpen) {
        fail(guid, new Error('The second output stopped while opening.'));
        reconcile();
        return;
      }
      route.isRunning = true;
      publish();
      // The level may have been moved while it opened.
      setLevel(guid, route);
    };
    open().catch((error: unknown) =>
      log.error('A second output could not be kept', error),
    );
  };

  reconcile = () => {
    if (isClosed) {
      return;
    }
    const wanted = wantedSecondOutputs(chosen(), devices, mainGuid);
    const isWanted = (guid: string) =>
      wanted.some((each) => sameEndpoint(each, guid));
    [...live].forEach(([guid, route]) => {
      if (isWanted(guid)) {
        return;
      }
      if (route.isRunning) {
        live.delete(guid);
        delays.delete(guid);
        stop(guid);
      } else if (!route.isCancelled) {
        // Still opening: told to stop, and taken off the list when it has.
        route.isCancelled = true;
        stop(guid);
      }
    });
    [...failed].forEach((guid) => {
      if (!isWanted(guid)) {
        failed.delete(guid);
      }
    });
    // Nothing is opened before Windows has said which output is the main
    // one: until then any of them could be it.
    if (mainGuid !== undefined) {
      wanted.forEach((guid) => {
        if (!live.has(guid) && !failed.has(guid)) {
          start(guid);
        }
      });
    }
    publish();
  };

  routes.onReset(() => {
    // Every output was closed under this: none is open, none is opening,
    // and what failed before may play now. Asked for again at once; the
    // starts wait for the change that closed them to end.
    live.clear();
    failed.clear();
    delays.clear();
    reconcile();
  });

  return {
    state,

    outputsRead: (next) => {
      const nextMain = next.find((device) => device.isDefault)?.guid;
      // A move between two known outputs, never the first reading of a
      // launch: that one is finding out, and must not cost the choice kept
      // from the last session.
      if (
        choice !== undefined &&
        mainGuid !== undefined &&
        nextMain !== undefined &&
        !sameEndpoint(mainGuid, nextMain)
      ) {
        const after = afterMainOutputChanged(choice, mainGuid, nextMain);
        if (after !== choice) {
          keep(after);
        }
      }
      if ((mainGuid ?? '').toLowerCase() !== (nextMain ?? '').toLowerCase()) {
        // What failed against one main output may play against another.
        failed.clear();
      }
      devices = next;
      mainGuid = nextMain;
      reconcile();
    },

    toggle: (guid) => {
      keep(toggledSecondOutput(chosen(), guid));
      reconcile();
    },

    setVolume: (guid, volume) => {
      keep(withSecondOutputVolume(chosen(), guid, volume));
      const route = live.get(guid);
      if (route?.isRunning) {
        setLevel(guid, route);
      }
      publish();
    },

    adopt: (raw) => {
      if (choice !== undefined) {
        return;
      }
      keep(readSecondOutputChoice(raw) ?? NO_SECOND_OUTPUTS);
      reconcile();
    },

    close: () => {
      isClosed = true;
      live.clear();
    },
  };
};

/**
 * The choice in its file, read once at the launch and written at each
 * change. A file that is not there is no choice yet; one that cannot be
 * read is the same, said in the log.
 */
export const secondOutputChoiceFile = (
  filePath: string,
): Pick<ISecondOutputKeeperParts, 'load' | 'save'> => ({
  load: () => {
    try {
      return readSecondOutputChoice(
        JSON.parse(fs.readFileSync(filePath, 'utf8')),
      );
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
        log.warn('Could not read the second outputs', error);
      }
      return undefined;
    }
  },
  save: (choice) => {
    scheduleWrite(filePath, JSON.stringify(choice, null, 2)).catch(
      (error: unknown) => log.error('Could not keep the second outputs', error),
    );
  },
});
