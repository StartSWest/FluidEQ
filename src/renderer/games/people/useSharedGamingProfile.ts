/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useEffect, useState } from 'react';
import {
  findGamingShareCode,
  readGamingShareCode,
  type TGamingCodeRead,
} from '../../../common/gamingShare/gamingShareCode';

/** What a text holds, while it is being read and once it is. */
export type TSharedGamingRead =
  TGamingCodeRead | { ok: false; problem: 'reading' };

/**
 * The Gaming profile a text carries (a post, a pasted code), read by the
 * strict decoder (`readGamingShareCode`), or undefined when there is no code
 * in it at all. Nothing in the text but the code decides anything.
 */
const useSharedGamingProfile = (
  text: string,
): TSharedGamingRead | undefined => {
  const hasCode = findGamingShareCode(text) !== undefined;
  const [read, setRead] = useState<TSharedGamingRead | undefined>(
    hasCode ? { ok: false, problem: 'reading' } : undefined,
  );
  useEffect(() => {
    if (!hasCode) {
      setRead(undefined);
      return undefined;
    }
    let isCurrent = true;
    setRead({ ok: false, problem: 'reading' });
    readGamingShareCode(text)
      .then((answer) => {
        if (isCurrent) {
          setRead(answer);
        }
        return answer;
      })
      .catch(() => {
        if (isCurrent) {
          setRead({ ok: false, problem: 'damaged' });
        }
      });
    return () => {
      isCurrent = false;
    };
  }, [hasCode, text]);
  return read;
};

export default useSharedGamingProfile;
