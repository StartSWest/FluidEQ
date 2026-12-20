/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useCallback, useEffect } from 'react';
import type { TWindowMode } from 'common/windowMode';
import { OPEN_AUTO_EQ_EVENT } from '../eq/autoEq/autoEqOpen';
import { setGraphCardTab } from '../graph/graphCardTab';
import {
  OPEN_PRESET_EDIT_PAGE_EVENT,
  presetEditPageOf,
} from '../eq/ownPresets/presetEditPages';
import { openTopic, startComposeIn } from '../forum/forumStore';
import {
  OPEN_FORUM_COMPOSE_EVENT,
  OPEN_FORUM_TOPIC_EVENT,
  PRESETS_BOARD,
  forumTopicOf,
} from '../forum/presetTopic';
import { OPEN_GAMING_LAB_EVENT } from '../games/gamingLabEvents';
import type { TPlayerPage } from '../player/PlayerTitleStrip';
import { setWindowMode } from '../player/windowModeStore';
import { OPEN_SOUND_CHAT_EVENT } from '../soundChat/soundChatOpen';
import { exitGraphFullScreen } from '../utils/graphStyle';
import { reportError } from '../utils/logger';
import { preloadTab } from '../workspacePages';
import type { TWorkspaceTab } from '../workspaceTabs';

interface IShellPageRequests {
  windowMode: TWindowMode;
  selectTopWorkspaceTab: (tab: TWorkspaceTab) => void;
  /** The EQ group's page the listener was last on: the amp's EQ goes there. */
  lastEqTab: TWorkspaceTab;
  /** Puts a page's graph on, whichever page is open (`useTabGraph`). */
  showGraphOn: (tab: TWorkspaceTab) => void;
  /** The page in front: what is asked for opens on it where it can. */
  activeWorkspaceTab: TWorkspaceTab;
}

/**
 * The pages the rest of the window asks the shell for, wherever the ask
 * comes from, and the amp's way back onto one of them.
 *
 * A page lives in the full window only. From the amp an ask that only
 * selected the tab changed the page behind the amp and showed nothing: Auto
 * EQ's song card named the preset playing as a press that did nothing there
 * (Ivan, 2026-11-28: "there is a pill there that takes to the preset but is
 * not doing"). So every ask goes through `showTab`, which from the amp is the
 * amp's own way out — the page loaded first, chosen, and then the window
 * back to the full app, so it comes back already showing that page rather
 * than the one it was left on and then changing. Whatever the ask set up
 * beforehand (the graph card's Preset tab and the preset on it, a Forum draft)
 * is held in its store until the page takes it.
 */
const useShellPageRequests = ({
  windowMode,
  selectTopWorkspaceTab,
  lastEqTab,
  showGraphOn,
  activeWorkspaceTab,
}: IShellPageRequests) => {
  const showTabFromAmp = useCallback(
    (tab: TWorkspaceTab) => {
      preloadTab(tab)
        .catch((error: unknown) => {
          reportError(`Loading the ${tab} page`, error);
        })
        .finally(() => {
          selectTopWorkspaceTab(tab);
          setWindowMode('app').catch(() => undefined);
        });
    },
    [selectTopWorkspaceTab],
  );

  const isAmp = windowMode === 'player';
  const showTab = useCallback(
    (tab: TWorkspaceTab) => {
      if (isAmp) {
        showTabFromAmp(tab);
      } else {
        selectTopWorkspaceTab(tab);
      }
    },
    [isAmp, selectTopWorkspaceTab, showTabFromAmp],
  );

  // Asked for the Gaming Lab — by the DSP page, paused while a game's own
  // sound is on, and by the presets pick, which while a game is loaded is
  // the way to its sound.
  useEffect(() => {
    const open = () => showTab('games');
    window.addEventListener(OPEN_GAMING_LAB_EVENT, open);
    return () => window.removeEventListener(OPEN_GAMING_LAB_EVENT, open);
  }, [showTab]);

  // Asked for Tune with AI, or Smart EQ beside it: its pane stands beside the
  // DSP page and the Library (`soundChatOpen.ts`). From the Library it comes
  // out there, beside the songs it was asked for (Ivan, 2026-12-11: "if I
  // click tune from lib it shows there instead of jumping to dsp"); from
  // anywhere else, on the DSP page.
  const soundChatTab = activeWorkspaceTab === 'library' ? 'library' : 'dsp';
  useEffect(() => {
    const open = () => showTab(soundChatTab);
    window.addEventListener(OPEN_SOUND_CHAT_EVENT, open);
    return () => window.removeEventListener(OPEN_SOUND_CHAT_EVENT, open);
  }, [showTab, soundChatTab]);

  // Asked for Auto EQ (the Output panel's note about the old switch, the
  // sound on a song's card): the EQ page, where its button opens its panel
  // (`autoEqOpen.ts`). Not from the amp, which has Auto EQ of its own under
  // its faders and opens it there, its sound unfolded (`PlayerSound`): the
  // amp's own controls open over the amp (Ivan, 2026-11-27).
  useEffect(() => {
    const open = () => {
      if (isAmp) {
        return;
      }
      // On the page the listener is on, since the graph's card is under
      // every page and holds Your EQ and its tools (Ivan, 2026-12-10: "it
      // toggles the graph on that current page ... instead of always going
      // to main EQ"): the card out of any larger mode, on its Your EQ tab,
      // where Auto EQ's button answers the ask as it mounts.
      if (activeWorkspaceTab === 'eq') {
        selectTopWorkspaceTab('eq');
        return;
      }
      exitGraphFullScreen();
      showGraphOn(activeWorkspaceTab);
      setGraphCardTab(activeWorkspaceTab, 'bands');
    };
    window.addEventListener(OPEN_AUTO_EQ_EVENT, open);
    return () => window.removeEventListener(OPEN_AUTO_EQ_EVENT, open);
  }, [activeWorkspaceTab, isAmp, selectTopWorkspaceTab, showGraphOn]);

  // Asked by a preset being edited, whose curve and rack are on the DSP
  // page, and for the presets (Auto EQ's song card, the titlebar's preset
  // plate): the same page with its graph's card on screen, out of any larger
  // mode, since the Preset tab asked for is that card's
  // (`openPresetTab.ts`).
  useEffect(() => {
    const open = (event: Event) => {
      const page = presetEditPageOf(event);
      if (!page) {
        return;
      }
      if (page === 'presets') {
        exitGraphFullScreen();
        showGraphOn('dsp');
      }
      showTab('dsp');
    };
    window.addEventListener(OPEN_PRESET_EDIT_PAGE_EVENT, open);
    return () => window.removeEventListener(OPEN_PRESET_EDIT_PAGE_EVENT, open);
  }, [showGraphOn, showTab]);

  // Asked by a preset's Share: the Forum, on the topic it wrote
  // (`presetTopic.ts`).
  useEffect(() => {
    const open = () => {
      startComposeIn(PRESETS_BOARD);
      showTab('forum');
    };
    window.addEventListener(OPEN_FORUM_COMPOSE_EVENT, open);
    return () => window.removeEventListener(OPEN_FORUM_COMPOSE_EVENT, open);
  }, [showTab]);

  // Asked by a community preset: the Forum, on its post — its Review, and
  // its Like where GitHub cannot be asked from the notes (`ForumPostPanel`).
  useEffect(() => {
    const open = (event: Event) => {
      const number = forumTopicOf(event);
      if (number !== undefined) {
        openTopic(number);
        showTab('forum');
      }
    };
    window.addEventListener(OPEN_FORUM_TOPIC_EVENT, open);
    return () => window.removeEventListener(OPEN_FORUM_TOPIC_EVENT, open);
  }, [showTab]);

  // The amp's own page buttons: its menu's pages, the song's source, the
  // queue's Library, the Curves menu's corrections. EQ is the EQ group's
  // page the listener was last on, Plus the Visualizers tab.
  return useCallback(
    (page: TPlayerPage) => {
      let tab: TWorkspaceTab = page === 'plus' ? 'community' : lastEqTab;
      if (page !== 'eq' && page !== 'plus') {
        tab = page;
      }
      showTabFromAmp(tab);
    },
    [lastEqTab, showTabFromAmp],
  );
};

export default useShellPageRequests;
