import {
  errorFromWorker,
  isWorkerUncaught,
  relayUncaughtErrors,
  workerErrorOf,
  type IWorkerScope,
  type IWorkerUncaught,
} from '../../../../renderer/graph/workerErrors';
import { hearWorkerErrors } from '../../../../renderer/graph/workerErrorHearing';
import { reportWorkerError } from '../../../../renderer/utils/logger';

jest.mock('../../../../renderer/utils/logger', () => ({
  reportWorkerError: jest.fn(),
}));

const reported = reportWorkerError as jest.MockedFunction<
  typeof reportWorkerError
>;

const SCRIPT = 'file:///C:/Users/ana/AppData/app/renderer/scene-renderer.js';

/** A worker's global scope: its listeners, run by hand, and what it posted. */
const fakeScope = () => {
  const listeners = new Map<string, (event: never) => void>();
  const posted: IWorkerUncaught[] = [];
  const scope: IWorkerScope = {
    addEventListener: (type: string, listener: (event: never) => void) => {
      listeners.set(type, listener);
    },
    postMessage: (message) => {
      posted.push(message);
    },
  };
  const fire = (type: string, event: object) =>
    listeners.get(type)?.(event as never);
  return { scope, posted, fire, listeners };
};

/** The `ErrorEvent` a page's `Worker` gets, with a spy for cancelling it. */
const errorEvent = (fields: Partial<ErrorEvent>) => {
  const preventDefault = jest.fn();
  return {
    event: { preventDefault, ...fields } as unknown as ErrorEvent,
    preventDefault,
  };
};

beforeEach(() => {
  reported.mockClear();
});

describe('workerErrorOf', () => {
  it('keeps an error’s name, message and stack', () => {
    const thrown = new TypeError('no context');
    expect(workerErrorOf(thrown)).toEqual({
      name: 'TypeError',
      message: 'no context',
      stack: thrown.stack,
      rejection: false,
    });
  });

  it('reads an error from another realm by its shape', () => {
    expect(
      workerErrorOf(
        { name: 'RangeError', message: 'too big', stack: 's' },
        true,
      ),
    ).toEqual({
      name: 'RangeError',
      message: 'too big',
      stack: 's',
      rejection: true,
    });
  });

  it('makes anything else the message of an Error', () => {
    expect(workerErrorOf('lost')).toEqual({
      name: 'Error',
      message: 'lost',
      rejection: false,
    });
    expect(workerErrorOf(undefined, true)).toEqual({
      name: 'Error',
      message: 'undefined',
      rejection: true,
    });
  });

  it('survives a value that cannot be turned into text', () => {
    const hostile = Object.create(null) as object;
    expect(workerErrorOf(hostile).message).toBe(
      'A value that cannot be shown as text',
    );
  });
});

describe('relayUncaughtErrors', () => {
  it('posts an uncaught error with its stack and where it was thrown', () => {
    const { scope, posted, fire } = fakeScope();
    relayUncaughtErrors(scope);
    const thrown = new Error('boom');
    fire('error', {
      error: thrown,
      message: 'Uncaught Error: boom',
      filename: SCRIPT,
      lineno: 1,
      colno: 4242,
    });
    expect(posted).toEqual([
      {
        kind: 'worker-uncaught',
        error: {
          name: 'Error',
          message: 'boom',
          stack: thrown.stack,
          filename: SCRIPT,
          lineno: 1,
          colno: 4242,
          rejection: false,
        },
      },
    ]);
  });

  it('posts the message alone when the browser gives no error', () => {
    const { scope, posted, fire } = fakeScope();
    relayUncaughtErrors(scope);
    fire('error', {
      error: null,
      message: 'Script error.',
      filename: '',
      lineno: 0,
      colno: 0,
    });
    expect(posted[0].error).toMatchObject({
      name: 'Error',
      message: 'Script error.',
      rejection: false,
    });
  });

  it('posts a rejection nobody caught', () => {
    const { scope, posted, fire } = fakeScope();
    relayUncaughtErrors(scope);
    const reason = new Error('decode failed');
    fire('unhandledrejection', { reason });
    expect(posted).toEqual([
      {
        kind: 'worker-uncaught',
        error: {
          name: 'Error',
          message: 'decode failed',
          stack: reason.stack,
          rejection: true,
        },
      },
    ]);
  });

  it('never throws from the handler when the post fails', () => {
    const { scope, fire } = fakeScope();
    scope.postMessage = () => {
      throw new Error('DataCloneError');
    };
    relayUncaughtErrors(scope);
    expect(() =>
      fire('unhandledrejection', { reason: new Error('x') }),
    ).not.toThrow();
  });
});

describe('isWorkerUncaught', () => {
  it('tells the relay from every other reply', () => {
    expect(
      isWorkerUncaught({
        kind: 'worker-uncaught',
        error: { name: 'Error', message: 'x', rejection: false },
      }),
    ).toBe(true);
    expect(isWorkerUncaught({ kind: 'error', log: 'x' })).toBe(false);
    expect(isWorkerUncaught({ kind: 'worker-uncaught' })).toBe(false);
    expect(isWorkerUncaught({ id: 1, levels: [] })).toBe(false);
    expect(isWorkerUncaught(null)).toBe(false);
  });
});

describe('errorFromWorker', () => {
  it('is an Error with the worker’s name, message and stack', () => {
    const error = errorFromWorker({
      name: 'TypeError',
      message: 'x is undefined',
      stack: `TypeError: x is undefined\n    at draw (${SCRIPT}:1:99)`,
      rejection: false,
    });
    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe('TypeError');
    expect(error.message).toBe('x is undefined');
    expect(error.stack).toBe(
      `TypeError: x is undefined\n    at draw (${SCRIPT}:1:99)`,
    );
  });

  it('points at where it was thrown when there is no stack', () => {
    const error = errorFromWorker({
      name: 'Error',
      message: 'lost',
      filename: SCRIPT,
      lineno: 1,
      colno: 7,
      rejection: false,
    });
    expect(error.stack).toBe(`Error: lost\n    at ${SCRIPT}:1:7`);
  });

  it('carries no page frames when it knows nothing of where', () => {
    const error = errorFromWorker({
      name: 'Error',
      message: 'lost',
      rejection: true,
    });
    expect(error.stack).toBe('Error: lost');
  });
});

describe('hearWorkerErrors', () => {
  const relayed = {
    name: 'Error',
    message: 'boom',
    stack: `Error: boom\n    at f (${SCRIPT}:1:4242)`,
    filename: SCRIPT,
    lineno: 1,
    colno: 4242,
    rejection: false,
  };

  it('reports what the worker relayed, as an Error with its stack', () => {
    hearWorkerErrors('scene').heard(relayed);
    expect(reported).toHaveBeenCalledTimes(1);
    const [worker, error, how] = reported.mock.calls[0];
    expect(worker).toBe('scene');
    expect(error.stack).toBe(relayed.stack);
    expect(how).toBe('error');
  });

  it('reports a rejection as one', () => {
    hearWorkerErrors('label ink').heard({
      name: 'Error',
      message: 'gone',
      rejection: true,
    });
    expect(reported.mock.calls[0][2]).toBe('rejection');
  });

  it('cancels the browser’s event for an error it heard, and names its place by file alone', () => {
    const hearing = hearWorkerErrors('scene');
    hearing.heard(relayed);
    const { event, preventDefault } = errorEvent({
      message: 'Uncaught Error: boom',
      filename: SCRIPT,
      lineno: 1,
      colno: 4242,
    });
    expect(hearing.failed(event)).toBe(
      'Uncaught Error: boom (scene-renderer.js:1:4242)',
    );
    expect(preventDefault).toHaveBeenCalledTimes(1);
    // Matched once: the same place again is a new error, not heard.
    const again = errorEvent({
      message: 'Uncaught Error: boom',
      filename: SCRIPT,
      lineno: 1,
      colno: 4242,
    });
    hearing.failed(again.event);
    expect(again.preventDefault).not.toHaveBeenCalled();
  });

  it('leaves an event it did not hear alone: a script that never loaded', () => {
    const { event, preventDefault } = errorEvent({
      message: '',
      filename: '',
      lineno: 0,
      colno: 0,
    });
    expect(hearWorkerErrors('scene still').failed(event)).toBe(
      'The scene still worker failed',
    );
    expect(preventDefault).not.toHaveBeenCalled();
  });
});
