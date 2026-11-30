/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { createServer, type Server } from 'node:net';
import {
  createListenerAccountCheck,
  listenerAccountOfPipe,
  type IAccountCalls,
} from '../../../main/desktopShare/listenerAccount';

// Whose account listens on the desktop-sharing pipe (spec §5.2.1): the link
// never says a word to a listener of another Windows account.

const calls = (over: Partial<IAccountCalls> = {}): IAccountCalls => ({
  serverProcessId: () => 4242,
  sameUser: () => true,
  ...over,
});

describe('the account listening on the pipe', () => {
  it('is ours when the serving process runs as our user', () => {
    const sameUser = jest.fn(() => true);
    const check = createListenerAccountCheck(() => calls({ sameUser }));
    expect(check('\\\\.\\pipe\\x')).toBe('ours');
    expect(sameUser).toHaveBeenCalledWith(4242);
  });

  it('is another when the serving process runs as someone else, or cannot be told', () => {
    const check = createListenerAccountCheck(() =>
      calls({ sameUser: () => false }),
    );
    expect(check('\\\\.\\pipe\\x')).toBe('another');
  });

  it('is none when there is nobody to ask, and asks no further', () => {
    const sameUser = jest.fn(() => true);
    const check = createListenerAccountCheck(() =>
      calls({ serverProcessId: () => undefined, sameUser }),
    );
    expect(check('\\\\.\\pipe\\x')).toBe('none');
    expect(sameUser).not.toHaveBeenCalled();
  });

  it('binds the native calls once, on the first question', () => {
    const bind = jest.fn(() => calls());
    const check = createListenerAccountCheck(bind);
    expect(bind).not.toHaveBeenCalled();
    check('\\\\.\\pipe\\x');
    check('\\\\.\\pipe\\y');
    expect(bind).toHaveBeenCalledTimes(1);
  });

  it('throws when Windows cannot say (the link counts that as another account)', () => {
    const check = createListenerAccountCheck(() =>
      calls({
        serverProcessId: () => {
          throw new Error('GetNamedPipeServerProcessId failed');
        },
      }),
    );
    expect(() => check('\\\\.\\pipe\\x')).toThrow(
      'GetNamedPipeServerProcessId',
    );
  });
});

(process.platform === 'win32' ? describe : describe.skip)(
  'the account listening on a real pipe',
  () => {
    let server: Server | undefined;

    afterEach(async () => {
      const open = server;
      server = undefined;
      if (open) {
        await new Promise<void>((resolve) => {
          open.close(() => resolve());
        });
      }
    });

    it('is ours for a pipe this process listens on', async () => {
      const name = `\\\\.\\pipe\\fw-account-test-${process.pid}`;
      const listening = createServer((socket) => {
        // The question opens the pipe once and closes it at once.
        socket.on('error', () => undefined);
      });
      server = listening;
      await new Promise<void>((resolve) => {
        listening.listen(name, resolve);
      });
      expect(listenerAccountOfPipe(name)).toBe('ours');
    });

    it('is none for a name nobody listens on', () => {
      expect(
        listenerAccountOfPipe(`\\\\.\\pipe\\fw-account-free-${process.pid}`),
      ).toBe('none');
    });
  },
);
