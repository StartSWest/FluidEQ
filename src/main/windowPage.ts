/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The window's page, let go and had again (`common/windowMode.ts`, "The page
 * let go"). Whether it may go is `windowUnload.ts`'s to decide; this is how.
 *
 * LET GO: a picture of the window as it stands is taken, what the page had
 * running in main is ended as it is before a reload, and the page is loaded
 * again asleep. Asleep, it asks for the picture and shows it.
 *
 * HAD AGAIN: the sleeping page is told to wake and starts the app under the
 * picture. Nothing is navigated on the way back, so nothing can flash.
 *
 * NO WAKING IS EVER LOST. A window that comes back while its page is still on
 * its way to sleep would send its word to a page not yet listening. So the
 * sleeping page asks as soon as it listens (`restReady`), and is answered by
 * what is wanted THEN: the picture to go on sleeping, or the word to wake.
 * And a sleeping page that is seen or touched wakes by itself and says so
 * (`pageWoke`): the page is never asleep in front of its listener, whatever
 * main believes.
 *
 * THE PICTURE IS DRAWN FOR NOBODY, ON PURPOSE. The frame Windows shows as a
 * window comes back is the last one its page painted, and a page loaded out
 * of sight paints none. So once the sleeping page says its picture is in
 * place, one more picture is taken of it and thrown away: taking it is what
 * has the page draw a frame while nobody sees it.
 *
 * WHAT IS ASKED OF THE APP FROM OUTSIDE ITS WINDOW WAITS FOR THE APP
 * (`toApp`, `sendToApp`): a press in the tray's menu, a taskbar button, a
 * link. Sent to a page asleep it was a button that did nothing. It wakes the
 * page and is said once the app has drawn itself, in the order it was asked.
 * What main only TELLS the page (a state, a reading) is not kept: the app
 * reads all of that anew as it loads.
 */
import type { NativeImage } from 'electron';
import {
  WINDOW_REST_PARAM,
  WINDOW_REST_PICTURE_CHANNEL,
  WINDOW_WAKE_CHANNEL,
} from '../common/windowMode';

/** Good enough to be looked at for a second, and a tenth of the pixels' weight. */
const PICTURE_QUALITY = 85;

/** What is used of the window's page; a `WebContents` is one. */
export interface IPageContents {
  capturePage: () => Promise<Pick<NativeImage, 'isEmpty' | 'toJPEG'>>;
  loadURL: (url: string) => Promise<void>;
  send: (channel: string, ...args: unknown[]) => void;
  isDestroyed: () => boolean;
}

export interface IWindowPageDeps {
  contents: IPageContents;
  /** The app's address, as it is loaded awake. */
  appUrl: () => string;
  /**
   * Ends what the page had running in main, as before a reload. Nothing of
   * it is playing, or the page would not be going.
   */
  endPageWork: () => Promise<unknown>;
  /** Still put away: the window may have come back while the picture was taken. */
  isAway: () => boolean;
  log: (message: string, error?: unknown) => void;
}

export interface IWindowPage {
  /** Lets the page go, if it is up and the window still away. */
  letGo: () => Promise<void>;
  /** The window is wanted: its page wakes, if it sleeps or is on its way to. */
  wake: () => void;
  /** The sleeping page listens (`WINDOW_REST_READY_CHANNEL`). */
  restReady: () => void;
  /** The sleeping page has its picture drawn (`WINDOW_REST_SHOWN_CHANNEL`). */
  restShown: () => void;
  /** The sleeping page woke by itself (`WINDOW_WOKE_CHANNEL`). */
  pageWoke: () => void;
  /** The app has drawn itself (`RENDERER_READY_EVENT`): the picture is done with. */
  appDrawn: () => void;
  /** Asleep, or on its way there: the app is not up to be asked anything. */
  isAsleep: () => boolean;
  /** Something for the app to do: now, or once it is woken and drawn. */
  toApp: (channel: string, ...args: unknown[]) => void;
}

/**
 * `up`: the app is loaded, or loading. `leaving`: its picture is being taken.
 * `asleep`: loaded asleep, or on its way. `waking`: told to wake, the app not
 * drawn yet.
 */
type TState = 'up' | 'leaving' | 'asleep' | 'waking';

export const restUrlOf = (appUrl: string): string => {
  const address = new URL(appUrl);
  address.searchParams.set(WINDOW_REST_PARAM, '1');
  return address.toString();
};

export const createWindowPage = ({
  contents,
  appUrl,
  endPageWork,
  isAway,
  log,
}: IWindowPageDeps): IWindowPage => {
  let state: TState = 'up';
  /** The window as it was left, a data URL; '' when none could be taken. */
  let picture = '';
  /** What was asked of the app while it slept, oldest first. */
  const asked: [channel: string, args: unknown[]][] = [];

  const tell = (channel: string, ...args: unknown[]) => {
    if (!contents.isDestroyed()) {
      contents.send(channel, ...args);
    }
  };

  /** Whether it is still to go: not woken meanwhile, and the window still away. */
  const isStillLeaving = () =>
    state === 'leaving' && isAway() && !contents.isDestroyed();

  const letGo = async () => {
    if (state !== 'up' || contents.isDestroyed()) {
      return;
    }
    state = 'leaving';
    try {
      const taken = await contents.capturePage();
      if (!isStillLeaving()) {
        return;
      }
      picture = taken.isEmpty()
        ? ''
        : `data:image/jpeg;base64,${taken.toJPEG(PICTURE_QUALITY).toString('base64')}`;
      await endPageWork();
      if (!isStillLeaving()) {
        return;
      }
      state = 'asleep';
      log('The window is put away with nothing to do: its page is let go.');
      await contents.loadURL(restUrlOf(appUrl()));
    } catch (error) {
      // Left with a page that may be neither: the app is loaded, which is the
      // window working and its memory kept.
      log('The page could not be let go; loading the app again', error);
      picture = '';
      if (!contents.isDestroyed()) {
        state = 'up';
        contents.loadURL(appUrl()).catch((again: unknown) => {
          log('The app could not be loaded again after that', again);
        });
      }
    } finally {
      if (state === 'leaving') {
        // Woken, or the window back, before the page had gone anywhere.
        state = 'up';
        picture = '';
      }
    }
  };

  const wake = () => {
    if (state === 'leaving') {
      // Not gone yet: `letGo` sees this at its next step and stops.
      state = 'up';
      return;
    }
    if (state !== 'asleep') {
      return;
    }
    state = 'waking';
    // Heard only if the sleeping page listens already; if not, it asks as
    // soon as it does, and is answered by this state.
    tell(WINDOW_WAKE_CHANNEL);
  };

  return {
    letGo,
    wake,
    restReady: () => {
      if (state === 'asleep') {
        tell(WINDOW_REST_PICTURE_CHANNEL, picture);
      } else {
        tell(WINDOW_WAKE_CHANNEL);
      }
    },
    restShown: () => {
      if (state !== 'asleep' || contents.isDestroyed()) {
        return;
      }
      // Thrown away: taking it is what draws the frame (see the note above).
      contents.capturePage().catch((error: unknown) => {
        log('The sleeping page could not be drawn out of sight', error);
      });
    },
    pageWoke: () => {
      if (state === 'asleep') {
        state = 'waking';
      }
    },
    appDrawn: () => {
      if (state === 'waking' || state === 'asleep') {
        // `asleep` too: loaded whole by something that knows nothing of this.
        state = 'up';
      }
      if (state === 'up') {
        picture = '';
        asked.splice(0).forEach(([channel, args]) => tell(channel, ...args));
      }
    },
    isAsleep: () => state === 'asleep' || state === 'waking',
    toApp: (channel, ...args) => {
      if (state === 'asleep' || state === 'waking') {
        asked.push([channel, args]);
        wake();
        return;
      }
      if (state === 'leaving') {
        // Asked something while its picture is taken, the page stays: told
        // as it went, it would be loaded asleep a moment later with the
        // thing never done.
        state = 'up';
      }
      tell(channel, ...args);
    },
  };
};

/**
 * Each window's page, for whoever has something for its app to do and holds
 * only the window: the tray's menu, a link, the taskbar's buttons.
 */
const pages = new WeakMap<object, IWindowPage>();

export const registerWindowPage = (contents: object, page: IWindowPage) => {
  pages.set(contents, page);
};

/** Something for the app in `contents` to do: see `toApp`. */
export const sendToApp = (
  contents: Pick<IPageContents, 'send' | 'isDestroyed'>,
  channel: string,
  ...args: unknown[]
): void => {
  const page = pages.get(contents);
  if (page) {
    page.toApp(channel, ...args);
  } else if (!contents.isDestroyed()) {
    contents.send(channel, ...args);
  }
};

/** The app in `contents` is about to be needed: its page wakes, if it sleeps. */
export const wakeApp = (contents: object): void => pages.get(contents)?.wake();
