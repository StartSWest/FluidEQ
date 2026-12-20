/**
 * Errors a worker could not handle, carried to the page that started it with
 * the worker's own stack.
 *
 * A worker's uncaught error reaches its page as an `ErrorEvent` on the
 * `Worker` object, and that event carries no `error`: only a message, and the
 * file, line and column of the throw. A rejected promise nobody caught does
 * not reach the page at all. So each of the scene workers (the scene's own,
 * the scene still worker, the label ink reader) relays both as a message of
 * their own (`relayUncaughtErrors`), and its client rebuilds a real `Error`
 * from it and reports it (`hearWorkerErrors`, `workerErrorHearing.ts`), so
 * the report reads the worker's stack, frame by frame, in the worker
 * script's own lines.
 *
 * The browser's own report goes on as before: an uncaught error still ends
 * the worker's work through its client's `onerror`, which now says where it
 * was thrown.
 *
 * This file is the worker's half and the shapes both halves share. It
 * imports nothing, so a worker's script carries no page code.
 */

/** A worker's error as it crosses to the page: plain data, which clones. */
export interface IWorkerError {
  /** `Error`, `TypeError`… `Error` for a thrown value that was not one. */
  name: string;
  message: string;
  /** The worker's stack, when the thrown value had one. */
  stack?: string;
  /**
   * Where an uncaught throw happened, as the browser reports it: the script's
   * address, its line and column. Absent for a rejection.
   */
  filename?: string;
  lineno?: number;
  colno?: number;
  /** A promise rejected with nobody to catch it, rather than a throw. */
  rejection: boolean;
}

/** The message a worker posts for an error it could not handle. */
export interface IWorkerUncaught {
  kind: 'worker-uncaught';
  error: IWorkerError;
}

const isText = (value: unknown): value is string => typeof value === 'string';

/**
 * Any thrown value as `IWorkerError`: an `Error`'s name, message and stack
 * (read by shape, so an error from another realm counts too), anything else
 * as the message of an `Error`.
 */
export const workerErrorOf = (
  thrown: unknown,
  rejection = false,
): IWorkerError => {
  if (typeof thrown === 'object' && thrown !== null) {
    const { name, message, stack } = thrown as Partial<Record<string, unknown>>;
    if (isText(message)) {
      return {
        name: isText(name) && name ? name : 'Error',
        message,
        ...(isText(stack) && stack ? { stack } : {}),
        rejection,
      };
    }
  }
  let message: string;
  try {
    message = String(thrown);
  } catch {
    message = 'A value that cannot be shown as text';
  }
  return { name: 'Error', message, rejection };
};

/** What a worker's global scope offers this file. */
export interface IWorkerScope {
  addEventListener(type: 'error', listener: (event: ErrorEvent) => void): void;
  addEventListener(
    type: 'unhandledrejection',
    listener: (event: PromiseRejectionEvent) => void,
  ): void;
  postMessage(message: IWorkerUncaught): void;
}

/**
 * The worker's half: posts every uncaught error and unhandled rejection of
 * `scope` to the page, as `IWorkerUncaught`. Neither is cancelled here, so
 * the browser goes on reporting an uncaught error to the page's `onerror` as
 * it always has. Call it first thing in a worker's script.
 */
export const relayUncaughtErrors = (scope: IWorkerScope): void => {
  const post = (error: IWorkerError) => {
    try {
      scope.postMessage({ kind: 'worker-uncaught', error });
    } catch {
      // A report that cannot be sent must not throw inside the handler of
      // the error it reports.
    }
  };
  scope.addEventListener('error', (event) => {
    post({
      // `error` is null for an error thrown by a script of another origin;
      // the message is all there is then.
      ...workerErrorOf(event.error ?? event.message),
      filename: event.filename,
      lineno: event.lineno,
      colno: event.colno,
    });
  });
  scope.addEventListener('unhandledrejection', (event) => {
    post(workerErrorOf(event.reason, true));
  });
};

/** Whether a message from a worker is its `IWorkerUncaught`. */
export const isWorkerUncaught = (data: unknown): data is IWorkerUncaught =>
  typeof data === 'object' &&
  data !== null &&
  (data as Partial<IWorkerUncaught>).kind === 'worker-uncaught' &&
  typeof (data as Partial<IWorkerUncaught>).error === 'object' &&
  (data as Partial<IWorkerUncaught>).error !== null;

/**
 * The page's `Error` for a worker's: its name, message and stack. Without a
 * stack (a thrown value that was not an `Error`), the one frame the browser
 * gave, where it was thrown, so the report still points at the line.
 */
export const errorFromWorker = (relayed: IWorkerError): Error => {
  const error = new Error(relayed.message);
  error.name = relayed.name;
  if (relayed.stack) {
    error.stack = relayed.stack;
  } else if (relayed.filename) {
    error.stack = `${relayed.name}: ${relayed.message}\n    at ${relayed.filename}:${relayed.lineno ?? 0}:${relayed.colno ?? 0}`;
  } else {
    // The page's own stack would point at the page, not at the worker.
    error.stack = `${relayed.name}: ${relayed.message}`;
  }
  return error;
};
