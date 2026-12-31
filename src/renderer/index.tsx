/*
<AQUA: System-wide parametric audio equalizer interface>
Copyright (C) <2023>  <AQUA Dev Team>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
GNU General Public License for more details.

You should have received a copy of the GNU General Public License
along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/

// First, before anything that imports a stylesheet of its own: this is the
// order the whole window's CSS cascades in, and only the first import of a
// sheet places it. See the file.
import './styles/cascade';
import { useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { RENDERER_READY_EVENT } from 'common/constants';
import {
  WINDOW_COMING_CHANNEL,
  WINDOW_REST_KEEP_CHANNEL,
  WINDOW_REST_KEPT_CHANNEL,
  WINDOW_SETTLED_CHANNEL,
} from 'common/windowMode';
import { PRODUCT_NAME } from 'common/branding';
import type { TPageArrivals } from 'common/windowMode';
import type { IPageStages } from 'common/launchStages';
import { loadLocale, setPlatformText } from 'common/i18n';
import LINUX_TEXT from 'common/i18n/linux';
import App from './App';
import { preloadLaunchTour } from './components/featureTour/featureTourPage';
import ErrorBoundary from './ErrorBoundary';
import watchWindowCovered from './shell/windowCovered';
import { beginTakeOver } from './dsp/takeOver';
import watchAppSettled, { settlingUntil } from './shell/appSettled';
import watchAppUp from './shell/appUp';
import { dropRestPicture, keepRestPicture } from './shell/restPicture';
import watchWindowSeen from './shell/windowSeen';
import looksAtHand from './store/looksAtHand';
import { installGlobalErrorHandlers, reportError } from './utils/logger';
import installTooltipLayer from './utils/tooltipLayer';
import installTouchKeyboard from './utils/touchKeyboard';
import forgetReactTimings from './utils/forgetReactTimings';
import { readInitialLocale } from './utils/windowLocale';
import { preloadLaunchPages } from './workspacePages';

/** Now, on the clock main reads too: for the log's line about the launch. */
const now = () => performance.timeOrigin + performance.now();
const ran = now();

// Before the first render, whose own entries are the first React writes.
forgetReactTimings();

// The window title, which `index.ejs` also carries so that something sensible
// is on the taskbar before any JavaScript runs. Set again from branding
// because the title is not only cosmetic: main matches on it when it has to
// pick this window out of the list of capturable sources, so a rename that
// changed one and not the other would break the loopback capture quietly.
document.title = PRODUCT_NAME;

// Which system draws the window's corner, its rim and its buttons — a Mac
// does all three itself (`App.scss`, "on a Mac"). Before the first render, so
// no frame is ever drawn in the other system's clothes.
document.documentElement.dataset.platform = window.electron?.platform ?? '';

// Linux words where the shared ones speak of Windows (`common/i18n/linux`),
// before the first string is drawn.
if (window.electron?.platform === 'linux') {
  setPlatformText(LINUX_TEXT);
}

// Before anything renders, so a throw while building the first tree is caught
// as well. The boundary below only sees failures inside React's own render;
// these two cover the timers, the frame loops and the promises that make up
// most of what actually goes wrong at runtime.
installGlobalErrorHandlers();

// The app is on its way: the window is not shown at its launch until it is
// whole. Nothing after this line may leave that word unsaid (`sayWhole`).
window.electron?.ipcRenderer?.sendMessage(WINDOW_COMING_CHANNEL, []);
const sayWhole = (arrivals: TPageArrivals) =>
  window.electron?.ipcRenderer?.sendMessage(WINDOW_SETTLED_CHANNEL, [arrivals]);

// Asked by main as this page is about to be taken away, its window put away
// with nothing to do: keep the picture for the page that is loaded here when
// the window is wanted (`shell/restPicture.ts`). Answered whether or not it
// could be kept: main waits on the answer before it takes the page away.
window.electron?.ipcRenderer?.on(
  WINDOW_REST_KEEP_CHANNEL,
  (...args: unknown[]) => {
    window.electron.ipcRenderer.sendMessage(WINDOW_REST_KEPT_CHANNEL, [
      keepRestPicture(args[0]),
    ]);
  },
);

// Ctrl+wheel is Chromium's page zoom, and in a desktop app that reads as a
// malfunction: the entire UI scales, nothing announces why, and undoing it is
// not obvious. The Maker's canvas has its own Ctrl+wheel timeline zoom and
// preventDefault of its own; everywhere else the browser default is refused.
// Capture-phase and non-passive, because that is the only registration
// Chromium lets cancel a wheel.
window.addEventListener(
  'wheel',
  (event) => {
    if (event.ctrlKey) {
      event.preventDefault();
    }
  },
  { capture: true, passive: false },
);

// Every `title` in the window is shown by the app's own tooltip rather than
// the system's (`utils/tooltipLayer.ts`).
installTooltipLayer();
// Linux: a finger in any text field asks the system for its keyboard
// (`utils/touchKeyboard.ts`).
installTouchKeyboard();

/**
 * Says when React has put the app in place for the first time. Its effect
 * runs after the app's own, since it stands after the app in the tree: by
 * then whatever in the app listens to main is listening.
 */
const InPlace = ({ onInPlace }: { onInPlace: () => void }) => {
  useEffect(onInPlace, [onInPlace]);
  return null;
};

const container = document.getElementById('root') as HTMLElement;
const root = createRoot(container);

const start = () => {
  const loaded = now();
  const { up, painted, committed } = watchAppUp();
  const whole = watchAppSettled();
  const placed = () => {
    committed();
    whole.inPlace();
  };
  // The boundary outermost over the app on purpose. React tears down the
  // whole tree when a render throws, so without something above App a single
  // bad frame leaves an empty window with nothing on screen to explain it.
  root.render(
    <>
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
      <InPlace onInPlace={placed} />
    </>,
  );
  // Before it: what the page answers for `hidden` is what it goes by.
  watchWindowCovered();
  watchWindowSeen();

  /**
   * Tell main the window is worth showing.
   *
   * Electron's `ready-to-show` fires as soon as Chromium has a first frame,
   * which for a React app is an empty root div — so the window appeared blank
   * and then filled in. This waits for the frame after React's first commit,
   * which is the first one with an interface in it.
   *
   * Two frames rather than one: the first runs before the browser paints the
   * commit, the second after it. A page woken with its window still out of
   * sight draws none, and says it once the app is in place (`shell/appUp.ts`).
   */
  const sayUp = () => {
    const stages: IPageStages = { ran, loaded, painted: now() };
    window.electron.ipcRenderer.sendMessage(RENDERER_READY_EVENT, [stages]);
  };
  up.then(sayUp).catch((error: unknown) =>
    reportError('Telling main the window is up', error),
  );
  // Whole, which is later than up: everything that arrives after the app is
  // in place has arrived and been drawn (`shell/appSettled.ts`). A window
  // that came back unseen is shown on this word.
  whole.settled
    .then(sayWhole)
    .catch((error: unknown) =>
      reportError('Telling main the window is whole', error),
    );
  // Woken from sleep, the picture of where the window was left has stood
  // over all of this. It goes when the app has really been drawn under it,
  // never before: out of sight it stays, to be what is seen first.
  painted
    .then(dropRestPicture)
    .catch((error: unknown) =>
      reportError('Taking away the picture the window slept behind', error),
    );
};

// The language the window opens in is loaded before anything is drawn, so the
// first frame is already in it. English is in the bundle and resolves at once;
// any other is one local file of its own (`loadLocale`). A load that fails
// still starts the window, in English, rather than leaving it empty.
//
// The page it opens on likewise, alongside it: every page but the EQ's is a
// chunk of its own, and one drawn before its code arrived would leave the
// window's first frame empty where the page belongs. A page that cannot be
// fetched still starts the window; the failure is met again, and reported by
// the boundary below, only when that page is drawn.
Promise.all([
  settlingUntil('language', loadLocale(readInitialLocale())).catch(
    (error: unknown) => {
      reportError('Loading the interface language', error);
    },
  ),
  settlingUntil('open page', preloadLaunchPages()).catch((error: unknown) => {
    reportError('Loading the page the window opens on', error);
  }),
  // A Library song the page before this one left playing, before anything of
  // the player is there to touch it.
  settlingUntil('song', beginTakeOver()).catch((error: unknown) => {
    reportError('Taking over the song that plays', error);
  }),
  // What it wears, from this computer: opened before that, the window was
  // drawn in FluidEQ's own look and then again in its theme.
  settlingUntil('looks', looksAtHand()).catch((error: unknown) => {
    reportError('Reading the looks the window wears', error);
  }),
  // What's New, on the launch after an update that opens on it.
  settlingUntil('tour', preloadLaunchTour()).catch((error: unknown) => {
    reportError("Loading What's New", error);
  }),
])
  .finally(start)
  .catch((error: unknown) => {
    // An app that could not even be put in place is as whole as it will be.
    reportError('Starting the app', error);
    sayWhole([]);
  });
