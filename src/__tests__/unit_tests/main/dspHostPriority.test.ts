/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The Library's DSP host runs above normal priority on Windows, so nothing a
 * desktop wallpaper draws is ever scheduled ahead of the music. Every call
 * here goes to a stand-in: a real one would change some real process's
 * priority.
 */

import { constants } from 'os';
import log from 'electron-log';
import { raiseDspHostPriority } from '../../../main/dspHost/dspHostPriority';

jest.mock('electron-log', () => ({ warn: jest.fn() }));

const ABOVE_NORMAL = constants.priority.PRIORITY_ABOVE_NORMAL;

describe('the DSP host priority', () => {
  beforeEach(() => {
    (log.warn as jest.Mock).mockClear();
  });

  it('is raised above normal on Windows', () => {
    const setPriority = jest.fn();
    raiseDspHostPriority(4242, { platform: 'win32', setPriority });
    expect(setPriority).toHaveBeenCalledWith(4242, ABOVE_NORMAL);
    // Above normal outranks normal on the scale Node spells it in.
    expect(ABOVE_NORMAL).toBeLessThan(constants.priority.PRIORITY_NORMAL);
  });

  it('is left alone elsewhere, and for a host that never started', () => {
    const setPriority = jest.fn();
    raiseDspHostPriority(4242, { platform: 'darwin', setPriority });
    raiseDspHostPriority(4242, { platform: 'linux', setPriority });
    raiseDspHostPriority(undefined, { platform: 'win32', setPriority });
    raiseDspHostPriority(0, { platform: 'win32', setPriority });
    expect(setPriority).not.toHaveBeenCalled();
  });

  it('says so when Windows refuses, and the host still starts', () => {
    const setPriority = jest.fn(() => {
      throw new Error('EPERM');
    });
    expect(() =>
      raiseDspHostPriority(4242, { platform: 'win32', setPriority }),
    ).not.toThrow();
    expect(log.warn).toHaveBeenCalledWith(
      expect.stringMatching(/pid 4242.*EPERM/),
    );
  });
});
