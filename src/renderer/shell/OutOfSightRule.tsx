/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, useRef } from 'react';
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
import { stopAllPlayback } from '../audio/playbackOwner';
import usePlayersAtWork from '../audio/playersAtWork';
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
 * Between one song and the next it is the same question still, and one
 * answered with "keep" is not asked again until the window has been back.
 *
 * Stopped is the player's own stop, the one another player starting uses: it
 * notes its place as it pauses, which is where the window opens on it again.
 */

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
  const atWork = usePlayersAtWork();
  const isAway = useWindowPutAway();
  const choices = useOutOfSight();
  let player: TOutOfSightPlayer | undefined;
  if (atWork.media) {
    player = 'video';
  } else if (atWork.karaoke) {
    player = 'karaoke';
  }
  const choice = player === undefined ? undefined : choices[player];

  /** Answered with "keep" since the window was put away. */
  const keptRef = useRef(new Set<TOutOfSightPlayer>());

  useEffect(() => {
    if (!isAway) {
      keptRef.current.clear();
      return undefined;
    }
    if (player === undefined) {
      return undefined;
    }
    if (choice === 'free') {
      stopAllPlayback();
      return undefined;
    }
    const bridge = window.electron?.ipcRenderer;
    if (choice !== 'ask' || !bridge || keptRef.current.has(player)) {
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
      always: t('outOfSight.card.always'),
      foot: t('outOfSight.card.foot'),
      close: t('support.close'),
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
        const [answered, answer, isForGood] = args;
        if (!isOutOfSightPlayer(answered) || !isOutOfSightAnswer(answer)) {
          return;
        }
        if (isForGood === true) {
          // The choice from here on, and what the effect above then does:
          // `free` stops what plays, `keep` leaves it.
          setOutOfSight(answered, answer);
        } else if (answer === 'free') {
          stopAllPlayback();
        } else {
          keptRef.current.add(answered);
        }
      },
    );
    return () => {
      stop?.();
    };
  }, []);

  return null;
}
