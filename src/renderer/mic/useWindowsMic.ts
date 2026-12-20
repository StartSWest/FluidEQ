/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Windows' microphone for apps and calls (`common/windowsMic.ts`), for the
 * Mic tab: read when the tab opens and each time the window takes the focus
 * back (Windows' own Sound page is where it changes otherwise), and set when
 * a mic is picked.
 *
 * `windows` is undefined until the first answer and null where Windows could
 * not be asked. A read that lands while a set is on its way is dropped: it
 * was asked before the change and would put the old mic back on screen.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import type { IWindowsMic } from '../../common/windowsMic';
import { reportError } from '../utils/logger';
import { getWindowsMic, setWindowsMic } from '../utils/micSoundApi';

export type TWindowsMicSet = 'idle' | 'working' | 'failed';

export interface IWindowsMicHook {
  windows: IWindowsMic | null | undefined;
  setting: TWindowsMicSet;
  /** Makes `guid` Windows' microphone for apps and calls. */
  use: (guid: string) => void;
}

const useWindowsMic = (): IWindowsMicHook => {
  const [windows, setWindows] = useState<IWindowsMic | null>();
  const [setting, setSetting] = useState<TWindowsMicSet>('idle');
  /** Sets on their way, and how many were ever started. */
  const sets = useRef(0);
  const started = useRef(0);
  const alive = useRef(true);

  const read = useCallback(() => {
    // A read is kept only if no set started after it was asked, nor runs now:
    // otherwise it may hold the places from before the change.
    const startedBefore = started.current;
    const current = () =>
      alive.current && sets.current === 0 && started.current === startedBefore;
    getWindowsMic()
      .then((places) => {
        if (current()) {
          setWindows(places);
        }
        return undefined;
      })
      .catch((error: unknown) => {
        reportError('reading Windows’ microphone', error);
        if (current()) {
          setWindows(null);
        }
      });
  }, []);

  useEffect(() => {
    alive.current = true;
    read();
    window.addEventListener('focus', read);
    return () => {
      alive.current = false;
      window.removeEventListener('focus', read);
    };
  }, [read]);

  const use = useCallback((guid: string) => {
    sets.current += 1;
    started.current += 1;
    setSetting('working');
    setWindowsMic(guid)
      .then((places) => {
        sets.current -= 1;
        if (!alive.current) {
          return undefined;
        }
        if (places) {
          setWindows(places);
        }
        // The last of several quick picks decides what the button says.
        if (sets.current === 0) {
          setSetting(places ? 'idle' : 'failed');
        }
        return undefined;
      })
      .catch((error: unknown) => {
        sets.current -= 1;
        reportError('making a microphone Windows’ microphone', error);
        if (alive.current && sets.current === 0) {
          setSetting('failed');
        }
      });
  }, []);

  return { windows, setting, use };
};

export default useWindowsMic;
