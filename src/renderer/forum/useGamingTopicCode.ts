/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useEffect, useState } from 'react';
import {
  readGamingShareCode,
  type ISharedGamingProfile,
} from '../../common/gamingShare/gamingShareCode';
import { gamingProfileCode } from '../utils/gamingShareApi';
import type { ITopicGaming } from './gamingTopic';

export type TGamingTopicCode =
  | { state: 'reading' }
  | { state: 'failed' }
  | { state: 'ready'; code: string; profile: ISharedGamingProfile };

/**
 * The code of the profile a topic carries, asked of main again whenever the
 * poster changes a choice (the Room, the correction, the games), and read
 * back by the strict decoder, so the card shows exactly what the post will
 * hold. A change made while an answer is on its way wins over that answer.
 */
const useGamingTopicCode = (
  gaming: ITopicGaming | undefined,
): TGamingTopicCode | undefined => {
  const [answer, setAnswer] = useState<TGamingTopicCode | undefined>();
  const profileId = gaming?.profileId;
  const room = gaming?.room ?? true;
  const headphone = gaming?.headphone ?? false;
  const madeFor = JSON.stringify(gaming?.madeFor ?? []);

  useEffect(() => {
    if (!profileId) {
      setAnswer(undefined);
      return undefined;
    }
    let isCurrent = true;
    setAnswer({ state: 'reading' });
    const games = JSON.parse(madeFor) as string[];
    gamingProfileCode(profileId, { room, headphone, madeFor: games })
      .then(async (code) => {
        const read = await readGamingShareCode(code);
        if (isCurrent) {
          setAnswer(
            read.ok
              ? { state: 'ready', code, profile: read.profile }
              : { state: 'failed' },
          );
        }
        return read.ok;
      })
      .catch(() => {
        if (isCurrent) {
          setAnswer({ state: 'failed' });
        }
      });
    return () => {
      isCurrent = false;
    };
  }, [profileId, room, headphone, madeFor]);

  return answer;
};

export default useGamingTopicCode;
