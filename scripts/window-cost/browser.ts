/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { spawn } from 'child_process';
import { once } from 'events';
import fs from 'fs';
import os from 'os';
import path from 'path';
import BUILT from './built';
import { findBrowser } from '../help-captures/cdp';

/**
 * One headless browser with a profile of its own and one page in it, driven
 * over DevTools: what each of its processes costs is read from the browser,
 * what the page did from the page.
 */

interface IAnswer {
  id?: number;
  method?: string;
  sessionId?: string;
  params?: unknown;
  result?: unknown;
  error?: { message: string };
}

export interface IProcessTime {
  type: string;
  id: number;
  cpuTime: number;
}

export interface IBrowser {
  /** To the browser itself. */
  browser<T = unknown>(method: string, params?: object): Promise<T>;
  /** To the page. */
  page<T = unknown>(method: string, params?: object): Promise<T>;
  evaluate<T = unknown>(expression: string): Promise<T>;
  /** The next event of one method, from the browser or the page. */
  next<T = unknown>(method: string): Promise<T>;
  close(): Promise<void>;
}

export interface IBrowserOptions {
  executable?: string;
  /** The page's graphics card rather than software. Only on a free PC. */
  isOnGpu: boolean;
  /**
   * Without the card, Windows' own software driver in place of Chromium's,
   * which no scene agrees to be drawn by.
   */
  canDrawScenes?: boolean;
  width: number;
  height: number;
  /** The server's port, where the covers' made-up host is found. */
  port: number;
}

/**
 * The longest any answer may take, a memory dump's among them. A run that
 * waits for ever keeps a browser drawing on a PC somebody else is using: one
 * did, for six minutes, on twenty cores.
 */
const ANSWER_MS = 90_000;

const graphicsOf = (isOnGpu: boolean, canDrawScenes: boolean): string[] => {
  if (isOnGpu) {
    return ['--use-angle=d3d11'];
  }
  return canDrawScenes
    ? ['--use-angle=d3d11-warp']
    : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
};

const opened = async (
  url: string,
): Promise<{ socket: WebSocket; send: (text: string) => void }> => {
  const socket = new WebSocket(url);
  await once(socket as unknown as NodeJS.EventEmitter, 'open');
  return { socket, send: (text) => socket.send(text) };
};

export const openBrowser = async ({
  executable,
  isOnGpu,
  canDrawScenes = false,
  width,
  height,
  port,
}: IBrowserOptions): Promise<IBrowser> => {
  fs.mkdirSync(BUILT, { recursive: true });
  const profile = fs.mkdtempSync(path.join(BUILT, 'profile-'));
  const child = spawn(
    findBrowser(executable),
    [
      '--headless=new',
      '--remote-debugging-port=0',
      `--user-data-dir=${profile}`,
      `--window-size=${width},${height}`,
      `--host-resolver-rules=MAP art 127.0.0.1:${port}`,
      '--force-device-scale-factor=1',
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-extensions',
      '--disable-component-update',
      '--disable-background-networking',
      '--disable-features=Translate,OptimizationHints,MediaRouter',
      '--mute-audio',
      // As the app starts its own window unless its Animations say reduced
      // (`motionPreference.ts`): Windows turns them off over a remote desktop,
      // and a bench that listened to it had fewer things moving than the app.
      '--force-prefers-no-reduced-motion',
      '--autoplay-policy=no-user-gesture-required',
      ...graphicsOf(isOnGpu, canDrawScenes),
      'about:blank',
    ],
    { stdio: ['ignore', 'ignore', 'pipe'] },
  );
  const url = await new Promise<string>((resolve, reject) => {
    let said = '';
    child.stderr.on('data', (chunk: Buffer) => {
      said += chunk.toString();
      const found = /DevTools listening on (ws:\/\/\S+)/.exec(said);
      if (found) {
        resolve(found[1]);
      }
    });
    child.once('exit', (code) =>
      reject(new Error(`The browser ended (${code}) before it listened`)),
    );
  });
  const { socket, send } = await opened(url);
  const waiting = new Map<
    number,
    { resolve: (value: unknown) => void; reject: (reason: Error) => void }
  >();
  const events = new Map<string, ((params: unknown) => void)[]>();
  let lastId = 0;
  socket.addEventListener('message', (event: MessageEvent<string>) => {
    const answer = JSON.parse(event.data) as IAnswer;
    if (answer.method !== undefined) {
      const heard = events.get(answer.method) ?? [];
      events.delete(answer.method);
      heard.forEach((listener) => listener(answer.params));
      return;
    }
    const asked = answer.id === undefined ? undefined : waiting.get(answer.id);
    if (!asked || answer.id === undefined) {
      return;
    }
    waiting.delete(answer.id);
    if (answer.error) {
      asked.reject(new Error(answer.error.message));
    } else {
      asked.resolve(answer.result);
    }
  });
  const call = <T>(
    method: string,
    params: object,
    sessionId?: string,
  ): Promise<T> => {
    lastId += 1;
    const id = lastId;
    send(JSON.stringify({ id, method, params, sessionId }));
    return new Promise<T>((resolve, reject) => {
      const late = AbortSignal.timeout(ANSWER_MS);
      const giveUp = () => {
        waiting.delete(id);
        reject(new Error(`The browser never answered ${method}`));
      };
      late.addEventListener('abort', giveUp, { once: true });
      waiting.set(id, {
        resolve: (value) => {
          late.removeEventListener('abort', giveUp);
          resolve(value as T);
        },
        reject: (reason) => {
          late.removeEventListener('abort', giveUp);
          reject(reason);
        },
      });
    });
  };
  const browser = <T>(method: string, params: object = {}) =>
    call<T>(method, params);
  const { targetInfos } = await browser<{
    targetInfos: { targetId: string; type: string }[];
  }>('Target.getTargets');
  const target = targetInfos.find(({ type }) => type === 'page');
  if (!target) {
    throw new Error('The browser opened no page.');
  }
  const { sessionId } = await browser<{ sessionId: string }>(
    'Target.attachToTarget',
    { targetId: target.targetId, flatten: true },
  );
  const page = <T>(method: string, params: object = {}) =>
    call<T>(method, params, sessionId);
  await page('Page.enable');
  await page('Performance.enable', { timeDomain: 'timeTicks' });
  return {
    browser,
    page,
    evaluate: async <T>(expression: string): Promise<T> => {
      const { result, exceptionDetails } = await page<{
        result: { value?: T };
        exceptionDetails?: {
          text: string;
          exception?: { description?: string };
        };
      }>('Runtime.evaluate', {
        expression,
        awaitPromise: true,
        returnByValue: true,
        userGesture: true,
      });
      if (exceptionDetails) {
        throw new Error(
          exceptionDetails.exception?.description ?? exceptionDetails.text,
        );
      }
      return result.value as T;
    },
    next: <T>(method: string) =>
      new Promise<T>((resolve, reject) => {
        AbortSignal.timeout(ANSWER_MS).addEventListener(
          'abort',
          () => reject(new Error(`The browser never said ${method}`)),
          { once: true },
        );
        events.set(method, [
          ...(events.get(method) ?? []),
          resolve as (params: unknown) => void,
        ]);
      }),
    close: async () => {
      const ended = once(child, 'exit');
      await browser('Browser.close').catch(() => child.kill());
      await ended;
      // The folder holds nothing but this run's own cache.
      fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
    },
  };
};

/** Fewer threads fighting for the numbers: everything here runs behind. */
export const stepAside = () =>
  os.setPriority(0, os.constants.priority.PRIORITY_BELOW_NORMAL);
