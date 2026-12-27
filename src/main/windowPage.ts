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
  /** Put away by minimising it, and not by hiding it: see `aboutToHide`. */
  isMinimized: () => boolean;
  /**
   * Something was just sent to the app: what the page said of itself before
   * it decides nothing any more (`windowUnload.ts`, `asked`).
   */
  onTold?: () => void;
  log: (message: string, error?: unknown) => void;
}

export interface IWindowPage {
  /**
   * The window is about to be hidden, in this very turn: its picture is asked
   * for now.
   *
   * ASKED OF A HIDDEN WINDOW, A PICTURE IS NEVER ANSWERED, neither taken nor
   * refused (Electron 43.9.2, measured 2026-12-27; a minimised one answers in
   * 22 ms, and one asked for before it is hidden in 17). The page waited on it
   * for good, so a window closed to the tray was never once let go: every log
   * of the first copies said what kept the page, and with nothing keeping it
   * said nothing at all.
   */
  aboutToHide: () => void;
  /** Lets the page go, if it is up and the window still away. */
  letGo: () => Promise<void>;
  /** On its way out, the page has something to do after all: it stays. */
  stay: () => void;
  /**
   * The app is wanted, whoever wants it: its page wakes, if it sleeps or is
   * on its way to. The window may well stay out of sight (the tray's menu,
   * an assistant of the member's own asking something).
   */
  wake: () => void;
  /**
   * The window is back in sight: its page wakes, and the next time it goes
   * a new picture of it is taken.
   */
  seen: () => void;
  /** The sleeping page listens (`WINDOW_REST_READY_CHANNEL`). */
  restReady: () => void;
  /** The sleeping page has its picture drawn (`WINDOW_REST_SHOWN_CHANNEL`). */
  restShown: () => void;
  /** The sleeping page woke by itself (`WINDOW_WOKE_CHANNEL`). */
  pageWoke: () => void;
  /**
   * The app is up (`RENDERER_READY_EVENT`): drawn, or put in place out of
   * sight where no frame is drawn.
   */
  appDrawn: () => void;
  /**
   * The page has said what holds it (`common/windowHold.ts`), which it does
   * once it has read what it keeps: now it can be asked things, and what
   * was asked of it while it slept is sent.
   */
  arrived: () => void;
  /** Asleep, or on its way there: the app is not up to be asked anything. */
  isAsleep: () => boolean;
  /** Something for the app to do: now, or once it is woken and has arrived. */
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
  isMinimized,
  onTold,
  log,
}: IWindowPageDeps): IWindowPage => {
  let state: TState = 'up';
  /** The window as it was left, a data URL; '' when none could be taken. */
  let picture = '';
  /** The picture asked for as the window was about to be hidden. */
  let pictureAsked: Promise<string> | undefined;
  const takePicture = async (): Promise<string> => {
    const taken = await contents.capturePage();
    return taken.isEmpty()
      ? ''
      : `data:image/jpeg;base64,${taken.toJPEG(PICTURE_QUALITY).toString('base64')}`;
  };
  /** What was asked of the app while it slept, oldest first. */
  const asked: [channel: string, args: unknown[]][] = [];
  // ASKED ONLY ONCE IT HAS ARRIVED. An app in place has drawn itself, and has
  // not yet read the sound, the outputs or the lists from disk: an assistant
  // asking what plays of a page woken for that very question would be told
  // of an empty FluidEQ, and a tray command would act on one. So a page that
  // slept is asked nothing until its first word. A page never let go is told
  // things as it always was, whether or not it ever speaks.
  let hasArrived = true;

  const tell = (channel: string, ...args: unknown[]) => {
    if (!contents.isDestroyed()) {
      contents.send(channel, ...args);
    }
  };

  /** What was asked of it while it could not hear, sent to an app that can. */
  const tellAsked = () => {
    if (asked.length === 0 || (state !== 'up' && state !== 'leaving')) {
      return;
    }
    // With something to do, a page on its way out stays (see `toApp`).
    state = 'up';
    asked.splice(0).forEach(([channel, args]) => tell(channel, ...args));
    onTold?.();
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
      // NO NEW PICTURE OF A PAGE NOBODY SAW. Woken with its window still out
      // of sight, the app came up under the picture it slept behind and
      // drew no frame: a capture now would be that same picture, pressed
      // into a JPEG once more, and softer at every turn of an assistant
      // that asks something every minute.
      if (picture === '') {
        // Said before it is waited for: a page that stays on after this has
        // stopped here, and a report can tell.
        log('The window is put away with nothing to do: taking its picture.');
        let taken = '';
        if (pictureAsked) {
          taken = await pictureAsked;
        } else if (isMinimized()) {
          taken = await takePicture();
        }
        if (!isStillLeaving()) {
          return;
        }
        picture = taken;
      }
      await endPageWork();
      if (!isStillLeaving()) {
        return;
      }
      state = 'asleep';
      hasArrived = false;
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
    aboutToHide: () => {
      if (state !== 'up' || contents.isDestroyed()) {
        return;
      }
      pictureAsked = takePicture().catch((error: unknown) => {
        log('No picture of the window as it was hidden', error);
        return '';
      });
    },
    letGo,
    stay: () => {
      if (state === 'leaving') {
        // `letGo` sees this at its next step and stops.
        state = 'up';
      }
    },
    wake,
    seen: () => {
      // Whatever it stood behind is taken away by the page once it paints
      // (`start.tsx`): the picture kept here is of a window that has moved on.
      picture = '';
      pictureAsked = undefined;
      wake();
    },
    restReady: () => {
      if (state === 'asleep') {
        tell(WINDOW_REST_PICTURE_CHANNEL, picture);
      } else {
        tell(WINDOW_WAKE_CHANNEL);
      }
    },
    restShown: () => {
      // A hidden window answers no such ask (`aboutToHide`), and a page with
      // one still open counts as looked at for as long as it is.
      if (state !== 'asleep' || contents.isDestroyed() || !isMinimized()) {
        return;
      }
      // Thrown away: taking it is what draws the frame (see the note above).
      contents.capturePage().catch((error: unknown) => {
        log('The sleeping page could not be drawn out of sight', error);
      });
    },
    pageWoke: () => {
      // It came into sight or was touched: seen, as in `seen`.
      picture = '';
      if (state === 'asleep') {
        state = 'waking';
      }
    },
    appDrawn: () => {
      if (state === 'waking' || state === 'asleep') {
        // `asleep` too: loaded whole by something that knows nothing of this.
        state = 'up';
      }
      if (state === 'up' && !isAway()) {
        // In sight, it has painted: its next leaving takes a new picture.
        picture = '';
      }
      if (hasArrived) {
        tellAsked();
      }
    },
    arrived: () => {
      hasArrived = true;
      if (state === 'waking' || state === 'asleep') {
        // Its first word before its first frame: read and listening is up.
        state = 'up';
      }
      tellAsked();
    },
    isAsleep: () => state === 'asleep' || state === 'waking',
    toApp: (channel, ...args) => {
      if (state === 'asleep' || state === 'waking' || !hasArrived) {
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
      onTold?.();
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

/** Whether the app in `contents` sleeps or is waking: not up to answer yet. */
export const isAppAsleep = (contents: object): boolean =>
  pages.get(contents)?.isAsleep() === true;

/**
 * Something asked of the app in `page` by whoever waits on its answer, and
 * so holds a page it knows is there: through its keeper where the window
 * has one, woken for it if it sleeps, and straight to it where it has none.
 */
export const askApp = (
  page: Pick<IPageContents, 'send'>,
  channel: string,
  ...args: unknown[]
): void => {
  const kept = pages.get(page);
  if (kept) {
    kept.toApp(channel, ...args);
  } else {
    page.send(channel, ...args);
  }
};
