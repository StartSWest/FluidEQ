/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { execFileSync } from 'node:child_process';
import {
  createSessionIdReader,
  currentSessionId,
} from '../../../main/desktopShare/windowsSession';

// FluidWallpapers' cases for the same reader (its coexistence.test.ts), and
// one real call: the session id is what keeps two signed-in users' pipes
// apart, so the koffi signature is checked against Windows itself.

describe('the Windows session id', () => {
  it("reads this process's session, binding once, on first use", () => {
    const call = jest.fn((processId: number, out: number[]) => {
      out[0] = processId === 4242 ? 2 : 9;
      return 1;
    });
    const bind = jest.fn(() => call);
    const read = createSessionIdReader(bind, 4242);
    expect(bind).not.toHaveBeenCalled();
    expect(read()).toBe(2);
    expect(read()).toBe(2);
    expect(bind).toHaveBeenCalledTimes(1);
  });

  it('throws when Windows says it failed', () => {
    const read = createSessionIdReader(() => () => 0, 4242);
    expect(() => read()).toThrow(/ProcessIdToSessionId failed/);
  });

  it('throws on an id Windows never gives', () => {
    const read = createSessionIdReader(
      () => (_processId, out) => {
        out[0] = -1;
        return 1;
      },
      4242,
    );
    expect(() => read()).toThrow(/ProcessIdToSessionId gave -1/);
  });
});

(process.platform === 'win32' ? describe : describe.skip)(
  'the real session id',
  () => {
    it('is the session tasklist reports for this process', () => {
      // `tasklist /fo csv /nh` prints "name","pid","session name","session#","memory".
      const row = execFileSync(
        'tasklist',
        ['/fi', `PID eq ${process.pid}`, '/fo', 'csv', '/nh'],
        { encoding: 'utf8', windowsHide: true },
      );
      const fields = row.trim().split('","');
      expect(fields).toHaveLength(5);
      expect(currentSessionId()).toBe(Number(fields[3]));
    });
  },
);
