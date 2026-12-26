/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IScenePack } from 'common/scenePacks';
import type {
  IPreparedScene,
  ISceneRendererHandlers,
} from './sceneRunnerTypes';
import {
  createSceneWorkerClient,
  type ISceneWorkerClient,
} from './sceneWorkerClient';

/**
 * A scene built in a worker of its own on a canvas nobody sees, for the runner
 * that will draw it (`useSceneRunner`'s `adopt`): Auto's next scene
 * (`scenePreload.ts`) and the graph style of a theme about to go on
 * (`drawnStyleAhead.ts`). Nothing is drawn: the worker draws only what a page
 * frame asks of it.
 */
export interface ISceneAhead {
  /** Built, or why not: nothing when it was let go first. */
  settled: Promise<'ready' | 'failed' | undefined>;
  /** Once, by the runner that draws it; nothing while it is not ready. */
  take: () => IPreparedScene | undefined;
  /** A load still linking is retired, not ended (`sceneWorkerClient.ts`). */
  letGo: () => void;
}

export const buildSceneAhead = (
  load: () => Promise<IScenePack | undefined>,
  unwatched: boolean,
  /** It broke after it was built, before anybody took it. */
  onLost: () => void,
): ISceneAhead => {
  let client: ISceneWorkerClient | undefined;
  let ready: Omit<IPreparedScene, 'bind' | 'client'> | undefined;
  let handlers: ISceneRendererHandlers | undefined;
  let isOver = false;
  let isTaken = false;

  const build = async (): Promise<'ready' | 'failed' | undefined> => {
    const pack = await load();
    if (isOver) {
      return undefined;
    }
    client =
      pack &&
      // A canvas in no page: nothing of it can be seen until the runner moves
      // it into its own host.
      createSceneWorkerClient(
        document.createElement('div'),
        (reason, log) => {
          if (handlers) {
            handlers.failed(reason, log);
          } else if (!isOver) {
            ready = undefined;
            onLost();
          }
        },
        () => handlers?.recovered(),
      );
    if (!pack || !client) {
      return 'failed';
    }
    const result = await client.load(pack, unwatched);
    if (isOver) {
      return undefined;
    }
    if (result.kind !== 'ready') {
      return 'failed';
    }
    ready = { pack, result };
    return 'ready';
  };

  return {
    settled: build().catch(() => (isOver ? undefined : 'failed')),
    take: () => {
      if (!client || !ready || isOver || isTaken) {
        return undefined;
      }
      isTaken = true;
      return {
        client,
        ...ready,
        bind: (next) => {
          handlers = next;
        },
      };
    },
    letGo: () => {
      if (!isTaken && !isOver) {
        isOver = true;
        client?.dispose();
      }
    },
  };
};
