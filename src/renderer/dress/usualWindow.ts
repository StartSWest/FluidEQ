/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useEffect, useState } from 'react';
import type { IWeekWindow } from '../../common/weekWindow';
import { windowNow } from './windowNow';

/**
 * THE WINDOW FROM BEFORE THE FREE WEEK, as a picture, for its last days to
 * stand beside the one they dressed: "your usual one comes back" was words
 * alone. It is the one the panel was opened over as the week began.
 */
export const keepUsualWindow = (account: string): Promise<boolean> => {
  const usual = windowNow();
  return usual
    ? (window.electron?.ipcRenderer?.keepUsualWindow?.(account, usual) ??
        Promise.resolve(false))
    : Promise.resolve(false);
};

/** The one kept for this account, or none; none until it has been read. */
export const useUsualWindow = (
  account: string | undefined,
): IWeekWindow | undefined => {
  const [usual, setUsual] = useState<IWeekWindow>();
  useEffect(() => {
    let isLive = true;
    const read =
      account === undefined
        ? undefined
        : window.electron?.ipcRenderer?.readUsualWindow?.(account);
    (read ?? Promise.resolve(false))
      .catch(() => false as const)
      .then((picture) => {
        if (isLive) {
          setUsual(picture || undefined);
        }
        return undefined;
      })
      .catch(() => undefined);
    return () => {
      isLive = false;
    };
  }, [account]);
  return usual;
};
