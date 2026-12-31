/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import sweepPage from '../../../main/pageSweep';

/** A page's debugging line, which remembers what was done with it. */
const pageWith = ({
  isHeld = false,
  answers = () => Promise.resolve({}),
}: { isHeld?: boolean; answers?: () => Promise<unknown> } = {}) => {
  const done: string[] = [];
  let isAttached = isHeld;
  return {
    done,
    page: {
      isDestroyed: () => false,
      debugger: {
        isAttached: () => isAttached,
        attach: () => {
          isAttached = true;
          done.push('attach');
        },
        detach: () => {
          isAttached = false;
          done.push('detach');
        },
        sendCommand: (command: string) => {
          done.push(command);
          return answers();
        },
      },
    } as unknown as Parameters<typeof sweepPage>[0],
  };
};

describe('what a page let go of, collected', () => {
  it('is asked for over a line opened for it and closed after', async () => {
    const { page, done } = pageWith();
    await expect(sweepPage(page)).resolves.toBe(true);
    expect(done).toEqual(['attach', 'HeapProfiler.collectGarbage', 'detach']);
  });

  it('leaves a line somebody else holds as it is', async () => {
    const { page, done } = pageWith({ isHeld: true });
    await expect(sweepPage(page)).resolves.toBe(false);
    expect(done).toEqual([]);
  });

  it('closes the line when the page does not do it, and says so', async () => {
    const { page, done } = pageWith({
      answers: () => Promise.reject(new Error('target closed')),
    });
    await expect(sweepPage(page)).resolves.toBe(false);
    expect(done[done.length - 1]).toBe('detach');
  });

  it('asks nothing of a page that is gone', async () => {
    const { page, done } = pageWith();
    await expect(sweepPage({ ...page, isDestroyed: () => true })).resolves.toBe(
      false,
    );
    expect(done).toEqual([]);
  });
});
