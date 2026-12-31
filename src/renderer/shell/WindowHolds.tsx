/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The holds the window's own work puts on its page (`useWindowHold.ts`,
 * `common/windowHold.ts`), for what is read off the window's stores. What is
 * known only where it happens holds the page from there: the capture taken as
 * work (`useLiveOutputSpectrum.ts`), the desk lights
 * (`DynamicLightingLoop.tsx`), Share Audio's links (`RemoteAudioContext.tsx`)
 * and the Karaoke Maker's models (`useMakerJobControls.ts`). Renders nothing.
 *
 * And the page's first word to main, said after everything mounted before it
 * has registered its own holds: effects run in the order things are mounted,
 * and this is mounted last.
 *
 * NOT BEFORE WHAT THE HOLDS ARE READ FROM HAS ARRIVED. The window's state and
 * the list of kept sounds come from main a moment after the page is up, and a
 * page that said "nothing holds me" before them would be let go from under an
 * Auto normalize or a song's sound it had not heard of yet: a FluidEQ that
 * starts in the tray is put away from its first line. Until then main counts
 * the page as loading, which holds it (`main/windowUnload.ts`).
 */
import { useEffect, useState } from 'react';
import { WINDOW_HOLD_ASK_CHANNEL } from 'common/windowHold';
import { usePlaybackOwner } from '../audio/playbackOwner';
import usePlayersAtWork from '../audio/playersAtWork';
import { useIsTakingOver } from '../dsp/takeOver';
import { useLibraryPlaysAlone } from '../library/player/useLibraryPlaysOn';
import { useSmartEq } from '../soundChat/smartEqStore';
import { useStudioChatWorkOf } from '../studio/chat/studioChatStore';
import { useContinuousEq } from '../utils/continuousEq';
import { useFluidEqShell } from '../utils/FluidEqContext';
import {
  announceWindowHolds,
  answerWindowHolds,
  holdWindow,
  sayWindowHoldsAgain,
  useWindowHold,
} from './useWindowHold';
import { watchWindowPutAway } from './windowAway';
import { isWindowBusy, watchWrittenText } from './windowBusy';

/** Every chat there is: the Studio's by project, Tune with AI's by tuning. */
const anyChat = () => true;

export default function WindowHolds() {
  const owner = usePlaybackOwner();
  const atWork = usePlayersAtWork();
  const isSmartEqRunning = useContinuousEq();
  const chatWork = useStudioChatWorkOf(anyChat);
  const smartPhase = useSmartEq().run?.phase;
  const { isLoading } = useFluidEqShell();
  const playsAlone = useLibraryPlaysAlone();
  const isTakingOver = useIsTakingOver();

  // Playing, and not paused: each of the two keeps its own place and is
  // back at it when the page is (`common/outOfSight.ts`).
  useWindowHold('player', atWork.media || atWork.karaoke);
  // Not a Library song under way with nothing left to decide about it, which
  // main has this page back for in time (`common/libraryPlaysOn.ts`).
  useWindowHold('library', atWork.library && !playsAlone);
  useWindowHold('smart-eq', isSmartEqRunning);
  // Heard here from another computer: the sound is its link's.
  useWindowHold('share-audio', owner === 'remote');
  useWindowHold(
    'chat',
    chatWork === 'working' ||
      chatWork === 'waiting' ||
      smartPhase === 'measuring' ||
      smartPhase === 'building' ||
      smartPhase === 'checking',
  );
  useEffect(() => {
    // Nor while a song is being taken over: what was asked of this page as it
    // slept, a pause among it, is sent at its first word, and is about a song
    // that has to be this page's by then.
    if (!isLoading && !isTakingOver) {
      announceWindowHolds();
    }
  }, [isLoading, isTakingOver]);
  // ASKED FOR SOMETHING WITH THE WINDOW AWAY, a song pressed on the taskbar,
  // it says its holds once that is done. Through a render, and that is the
  // point: what was asked came in just before this, and what it changed is in
  // place, with the holds it takes, by the time this one's effect runs.
  const [asking, setAsking] = useState(0);
  useEffect(() => {
    const stop = window.electron?.ipcRenderer?.on?.(
      WINDOW_HOLD_ASK_CHANNEL,
      (next) => {
        if (typeof next === 'number') {
          setAsking(next);
        }
      },
    );
    return () => {
      stop?.();
    };
  }, []);
  useEffect(() => {
    if (asking > 0) {
      answerWindowHolds(asking);
    }
  }, [asking]);
  // PUT AWAY, THE PAGE SAYS ITS HOLDS AGAIN, with what the listener was in
  // the middle of among them. Main waits for this word: what the page said
  // before may be a moment old (a song started as the window was minimised
  // reached main after the window did), and whether a dialog is open or a
  // reply half written is looked at only now, when it matters.
  useEffect(() => {
    watchWrittenText();
    let release: (() => void) | undefined;
    const stop = watchWindowPutAway((isAway) => {
      release?.();
      release = isAway && isWindowBusy() ? holdWindow('busy') : undefined;
      if (isAway) {
        sayWindowHoldsAgain();
      }
    });
    return () => {
      stop();
      release?.();
    };
  }, []);
  return null;
}
