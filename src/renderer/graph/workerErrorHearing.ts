import { reportWorkerError } from '../utils/logger';
import { errorFromWorker, type IWorkerError } from './workerErrors';

/**
 * The page's half of `workerErrors.ts`: each scene worker's client hears
 * what its worker relays, reports it with the worker's stack, and says
 * where an uncaught error was thrown.
 */

/** The script's file name alone: an address may hold the user's folders. */
const scriptName = (address: string): string => {
  const path = address.split(/[?#]/)[0];
  return path.slice(path.lastIndexOf('/') + 1) || path;
};

/** `scene-renderer.js:1:2345`, or nothing when the browser said nowhere. */
const placeOf = (filename?: string, lineno?: number, colno?: number) =>
  filename ? `${scriptName(filename)}:${lineno ?? 0}:${colno ?? 0}` : '';

/** The page's half, for one worker: see `hearWorkerErrors`. */
export interface IWorkerErrorHearing {
  /** An `IWorkerUncaught` came from the worker: reported, with its stack. */
  heard(relayed: IWorkerError): void;
  /**
   * The worker's `onerror`: says what failed and where, for the client's own
   * failure handling. An error already heard is cancelled here, so it is not
   * reported a second time without its stack.
   */
  failed(event: ErrorEvent): string;
}

/** How many heard errors wait for their `ErrorEvent` at most. */
const PENDING_MAX = 8;

/**
 * The client's side of `relayUncaughtErrors` for one worker, named `worker`
 * in its reports (`scene`, `scene still`, `label ink`).
 *
 * An uncaught error arrives twice: first as the worker's own message, then
 * as the browser's `ErrorEvent` on the `Worker`, which, unless cancelled,
 * the browser reports once more (the spec sends it on to the page's
 * `window.onerror`; Chromium prints it in the worker's console). The message
 * is reported, and logged on the page with its stack; the event is matched
 * to it by place and cancelled. An event nothing matches — a worker script
 * that did not load, which runs no code to relay anything — is left alone,
 * as before.
 */
export const hearWorkerErrors = (worker: string): IWorkerErrorHearing => {
  /** Places of uncaught errors heard and not yet matched to their event. */
  const pending: string[] = [];
  return {
    heard: (relayed) => {
      if (!relayed.rejection && relayed.filename) {
        pending.push(placeOf(relayed.filename, relayed.lineno, relayed.colno));
        // An event that never came (a worker ended first) is forgotten.
        if (pending.length > PENDING_MAX) {
          pending.shift();
        }
      }
      reportWorkerError(
        worker,
        errorFromWorker(relayed),
        relayed.rejection ? 'rejection' : 'error',
      );
    },
    failed: (event) => {
      const place = placeOf(event.filename, event.lineno, event.colno);
      const at = place ? pending.indexOf(place) : -1;
      if (at !== -1) {
        pending.splice(at, 1);
        event.preventDefault();
      }
      const message = event.message || `The ${worker} worker failed`;
      return place ? `${message} (${place})` : message;
    },
  };
};
