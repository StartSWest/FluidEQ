/* FluidEQ — GPL-3.0-or-later */
import { isMainThread } from 'worker_threads';
import {
  createShareServiceProcess,
  findShareService,
} from './shareServiceProcess';
import type {
  IAudioMethods,
  TAudioEvent,
  TAudioMethod,
  TAudioRequest,
  TAudioResponse,
} from './protocol';

/**
 * What a request still waiting gets when the worker goes. `deliberate` is
 * true only when main stopped it on purpose — the app quitting
 * (`stopAudioWorker`, from `will-quit`) — and false when the worker died
 * or main could no longer talk to it. A start cut short by a quit is no
 * failure: on 2026-11-13 every restart of the dev app while Share Audio was
 * starting logged "the local link could not start" and an Electron handler
 * error, three times in two minutes, for a link that had done nothing wrong.
 */
export class AudioWorkerStopped extends Error {
  readonly deliberate: boolean;

  constructor(deliberate: boolean) {
    super('Share Audio worker stopped.');
    this.name = 'AudioWorkerStopped';
    this.deliberate = deliberate;
  }
}

/** Whether a request ended because main stopped the worker on purpose. */
export const stoppedOnPurpose = (error: unknown): boolean =>
  error instanceof AudioWorkerStopped && error.deliberate;

export interface IAudioWorkerTransport {
  on(event: 'message', listener: (message: TAudioResponse) => void): unknown;
  on(event: 'error', listener: (error: Error) => void): unknown;
  on(event: 'exit', listener: (code: number) => void): unknown;
  postMessage(message: unknown): void;
  terminate(): Promise<number>;
  /** The service's process id while it runs, for the Processes list. */
  readonly pid?: number;
}
export const createAudioWorkerHost = (
  entry: string,
  spawn: (entry: string) => IAudioWorkerTransport = createShareServiceProcess,
) => {
  const worker = spawn(entry);
  const pending = new Map<
    number,
    {
      method: TAudioMethod;
      resolve(value: unknown): void;
      reject(error: Error): void;
    }
  >();
  const listeners = new Set<(event: TAudioEvent) => void>();
  const failures = new Set<() => void>();
  let nextId = 0;
  let ended = false;
  let helperPid: number | undefined;
  /** How the worker ended, for requests made after it. */
  let endedOnPurpose = false;
  const end = (deliberate: boolean) => {
    if (ended) {
      return;
    }
    ended = true;
    endedOnPurpose = deliberate;
    pending.forEach(({ reject }) => reject(new AudioWorkerStopped(deliberate)));
    pending.clear();
    const clients = [...failures];
    failures.clear();
    listeners.clear();
    clients.forEach((failed) => {
      try {
        failed();
      } catch {
        /* A failed consumer cannot prevent worker cleanup. */
      }
    });
    worker.terminate().catch(() => undefined);
  };
  // Everything inside the host that ends the worker is a failure; only
  // `stop`, which main calls, is on purpose.
  const fail = () => end(false);
  worker.on('error', fail);
  worker.on('exit', fail);
  worker.on('message', (message: TAudioResponse) => {
    if (ended) {
      return;
    }
    if (message.type === 'answer') {
      const request = pending.get(message.id);
      pending.delete(message.id);
      if (message.error) {
        // The failure as main knew it before the link moved out of it: the
        // system's code on the error, which the port fallback reads, and the
        // step and code in its text, where the log said "operation failed".
        const { code, syscall } = message;
        const system = [code, syscall].filter(Boolean).join(' ');
        const detail = [request?.method, system && `(${system})`]
          .filter(Boolean)
          .join(' ');
        request?.reject(
          Object.assign(
            new Error(detail ? `${message.error} ${detail}` : message.error),
            code ? { code } : {},
            syscall ? { syscall } : {},
          ),
        );
      } else {
        request?.resolve(message.value);
      }
    } else {
      if (message.event.type === 'helper-pid') {
        helperPid = message.event.pid;
      }
      try {
        [...listeners].forEach((listener) => listener(message.event));
      } catch {
        // A failed persistence/control callback cannot leave an unowned link
        // running with state that the next launch will not remember.
        fail();
      } finally {
        if (!ended && message.credit) {
          try {
            worker.postMessage({ type: 'credit', key: message.credit });
          } catch {
            fail();
          }
        }
      }
    }
  });
  return {
    helperPid: () => helperPid,
    servicePid: () => (ended ? undefined : worker.pid),
    request<K extends TAudioMethod>(
      method: K,
      ...args: IAudioMethods[K]['args']
    ): Promise<IAudioMethods[K]['result']> {
      if (ended) {
        return Promise.reject(new AudioWorkerStopped(endedOnPurpose));
      }
      if (pending.size >= 128) {
        return Promise.reject(new Error('Share Audio control queue is full.'));
      }
      nextId += 1;
      const id = nextId;
      return new Promise<IAudioMethods[K]['result']>((resolve, reject) => {
        pending.set(id, {
          method,
          resolve: (value) => resolve(value as IAudioMethods[K]['result']),
          reject,
        });
        try {
          worker.postMessage({
            type: 'request',
            id,
            method,
            args,
          } as TAudioRequest);
        } catch {
          pending.delete(id);
          reject(new Error('Share Audio control could not be sent.'));
          fail();
        }
      });
    },
    listen(listener: (event: TAudioEvent) => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    onFailure(listener: () => void) {
      failures.add(listener);
      return () => {
        failures.delete(listener);
      };
    },
    /** Ends the worker on purpose: what still waits ends as cancelled. */
    stop: () => end(true),
  };
};
export type TAudioWorkerHost = ReturnType<typeof createAudioWorkerHost>;
let enabled = false;
let decided = false;
let current: TAudioWorkerHost | undefined;
const workerListeners = new Set<(event: TAudioEvent) => void>();
export const listenAudioWorker = (listener: (event: TAudioEvent) => void) => {
  workerListeners.add(listener);
  return () => {
    workerListeners.delete(listener);
  };
};
export const audioWorkerHelperPid = () => current?.helperPid();
/** The service itself, whose children are the LAN audio helper. */
export const shareServicePid = () => current?.servicePid();

const runningListeners = new Set<(running: boolean) => void>();
/**
 * Told whenever the service starts or ends. It is main's child and ends with
 * it, so main stays while it runs (`appLeave.ts`): a link, or a computer
 * waiting to be found, would otherwise drop with Electron.
 */
export const onShareServiceRunning = (listener: (running: boolean) => void) => {
  runningListeners.add(listener);
  return () => {
    runningListeners.delete(listener);
  };
};
let toldRunning = false;
/** Said once per change: a stop that ends the service twice says so once. */
const tellRunning = () => {
  const running = current !== undefined;
  if (running !== toldRunning) {
    toldRunning = running;
    runningListeners.forEach((listener) => listener(running));
  }
};

// Set by Electron's IPC registration on Windows, where the link runs in
// `FluidEQ-Share.exe`. Node fixtures and the other platforms keep the link in
// this process until they explicitly enable the service.
export const enableAudioWorker = () => {
  if (!isMainThread || decided) {
    return;
  }
  decided = true;
  // A development tree whose native build predates the service keeps the
  // link in this process, which works on every platform, rather than none.
  enabled = findShareService() !== undefined;
};
export const audioWorkerEnabled = () => enabled && isMainThread;
export const stopAudioWorker = () => {
  current?.stop();
  current = undefined;
  enabled = false;
  decided = false;
  tellRunning();
};
export const getAudioWorker = (
  spawn?: (entry: string) => IAudioWorkerTransport,
): TAudioWorkerHost => {
  if (!current) {
    const entry = findShareService();
    if (!entry) {
      throw new Error('Share Audio worker is unavailable.');
    }
    current = createAudioWorkerHost(entry, spawn);
    current.listen((event) =>
      workerListeners.forEach((listener) => listener(event)),
    );
    current.onFailure(() => {
      current = undefined;
      tellRunning();
    });
    tellRunning();
  }
  return current;
};
