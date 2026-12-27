/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect } from 'react';
import {
  isOutOfSightAnswer,
  isOutOfSightPlayer,
  OUT_OF_SIGHT_ANSWER_CHANNEL,
  OUT_OF_SIGHT_ASK_CHANNEL,
  OUT_OF_SIGHT_CLOSE_CHANNEL,
  OUT_OF_SIGHT_MB,
  type IOutOfSightCard,
  type TOutOfSightPlayer,
} from 'common/outOfSight';
import { PRODUCT_NAME } from 'common/branding';
import {
  stopAllPlayback,
  usePlaybackOwner,
  type TPlaybackOwner,
} from '../audio/playbackOwner';
import { useTranslation } from '../utils/I18nContext';
import { setOutOfSight, useOutOfSight } from '../utils/outOfSight';
import { useWindowPutAway } from './windowAway';

/**
 * A video or a Karaoke song playing as the window is put away
 * (`common/outOfSight.ts`): kept playing, stopped where it stands, or asked
 * about on the desktop, by what its listener chose. Renders nothing.
 *
 * The question is main's to draw and this window's to word, since the
 * language is the window's. It stands until it is answered, and for as long
 * as it is still a question: opened again, or the song over, it is taken
 * away unanswered and asked the next time. Nothing is stopped meanwhile.
 *
 * Stopped is the player's own stop, the one another player starting uses: it
 * notes its place as it pauses, which is where the window opens on it again.
 */

/** The players that are the window's own, by who is playing. */
const PLAYER_OF: Partial<Record<TPlaybackOwner, TOutOfSightPlayer>> = {
  media: 'video',
  karaoke: 'karaoke',
};

/**
 * The words of each player's own question, written out: none is built. Its
 * name is its tab's, as the window says it everywhere else.
 */
const CARD_WORDS = {
  video: {
    name: 'tabs.media',
    title: 'outOfSight.card.video.title',
    detail: 'outOfSight.card.video.detail',
  },
  karaoke: {
    name: 'tabs.karaoke',
    title: 'outOfSight.card.karaoke.title',
    detail: 'outOfSight.card.karaoke.detail',
  },
} as const;

export default function OutOfSightRule() {
  const { t } = useTranslation();
  const owner = usePlaybackOwner();
  const isAway = useWindowPutAway();
  const choices = useOutOfSight();
  const player = owner === undefined ? undefined : PLAYER_OF[owner];
  const choice = player === undefined ? undefined : choices[player];

  useEffect(() => {
    if (!isAway || player === undefined) {
      return undefined;
    }
    if (choice === 'free') {
      stopAllPlayback();
      return undefined;
    }
    const bridge = window.electron?.ipcRenderer;
    if (choice !== 'ask' || !bridge) {
      return undefined;
    }
    const words = { product: PRODUCT_NAME, mb: OUT_OF_SIGHT_MB };
    const own = CARD_WORDS[player];
    const card: IOutOfSightCard = {
      player,
      what: t('outOfSight.card.what', { ...words, name: t(own.name) }),
      title: t(own.title),
      detail: t(own.detail, words),
      keep: t('outOfSight.keep'),
      free: t('outOfSight.card.free', words),
      foot: t('outOfSight.card.foot'),
    };
    bridge.sendMessage(OUT_OF_SIGHT_ASK_CHANNEL, [card]);
    // No longer a question: the window is back, the song is over, or it has
    // been answered.
    return () => bridge.sendMessage(OUT_OF_SIGHT_CLOSE_CHANNEL, []);
  }, [choice, isAway, player, t]);

  useEffect(() => {
    const stop = window.electron?.ipcRenderer?.on(
      OUT_OF_SIGHT_ANSWER_CHANNEL,
      (...args: unknown[]) => {
        const [answered, answer] = args;
        if (isOutOfSightPlayer(answered) && isOutOfSightAnswer(answer)) {
          // The choice from here on, and what the effect above then does:
          // `free` stops what plays, `keep` leaves it.
          setOutOfSight(answered, answer);
        }
      },
    );
    return () => {
      stop?.();
    };
  }, []);

  return null;
}
