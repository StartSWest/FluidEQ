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
 * running in main is ended as it is before a reload, the app's page is given
 * the picture to keep for the page that will stand in its place later, and
 * THE SLEEPER is loaded: a page of a few lines and of another origin, for
 * which Chromium starts a process of its own and ends the app's
 * (`sleeperPage.ts`). The sleeper asks for the picture and shows it.
 *
 * HAD AGAIN: the app's own address is loaded. Its page shows the picture it
 * was left to keep, from its first frame (`renderer/shell/restPicture.ts`),
 * and takes it away once the app has drawn itself under it: the same pixels
 * all the way, though three pages stood behind them.
 *
 * NO WAKING IS EVER LOST. A sleeper that is seen or touched says so
 * (`pageWoke`) and, its window in sight, the app is loaded: no window stays
 * asleep in front of its listener, whatever main was told. And main follows what stands in the
 * window by what the window itself reports (`navigating`, `navigated`), not
 * by what was asked of it: whoever loads the app, a recovery included, has
 * woken it.
 *
 * THE PICTURE IS DRAWN FOR NOBODY, ON PURPOSE. What a window shows as it
 * comes back is what its page last drew, and a page loaded out of sight
 * draws nothing: the sleeper would stand on the window's bare ground until
 * its first frame. So once it says its picture is in place it is shown to
 * itself (`restShown`): let off holding still out of sight, which has
 * Chromium show the page's surface, and held to it again in the same breath,
 * which hides nothing that is shown. Measured in a real Electron, 2026-12-27:
 * before, no picture could be had of a sleeper nobody had seen (it had drawn
 * none); after, there is one, its window still minimised, and an app loaded
 * out of sight later still calls itself hidden. A window closed to the tray
 * is shown the same: without it, the first 45 ms after it is shown again
 * have nothing to draw. Taking a picture of the sleeper, the first way this
 * was written, draws nothing: a page with no frame yet has none to give,
 * and the taking fails at once (or, of a hidden window, is never answered).
 *
 * WHAT IS ASKED OF THE APP FROM OUTSIDE ITS WINDOW WAITS FOR THE APP
 * (`toApp`, `sendToApp`): a press in the tray's menu, a taskbar button, a
 * link. Sent to a sleeper it was a button that did nothing. It has the app
 * loaded and is said once the app has arrived, in the order it was asked.
 * What main only TELLS the page (a state, a reading) is not kept: the app
 * reads all of that anew as it loads.
 */
import type { NativeImage } from 'electron';
import {
  WINDOW_REST_KEEP_CHANNEL,
  WINDOW_REST_PICTURE_CHANNEL,
} from '../common/windowMode';
import { isSleeperPage } from './sleeperPage';

/** Good enough to be looked at for a second, and a tenth of the pixels' weight. */
const PICTURE_QUALITY = 85;

/** What is used of the window's page; a `WebContents` is one. */
export interface IPageContents {
  capturePage: () => Promise<Pick<NativeImage, 'isEmpty' | 'toJPEG'>>;
  loadURL: (url: string) => Promise<void>;
  /** Whether the page holds still while out of sight, as the app's always does. */
  setBackgroundThrottling: (allowed: boolean) => void;
  send: (channel: string, ...args: unknown[]) => void;
  isDestroyed: () => boolean;
}

export interface IWindowPageDeps {
  contents: IPageContents;
  /** The app's address. */
  appUrl: () => string;
  /** The sleeper's address (`sleeperPage.ts`). */
  sleeperUrl: () => string;
  /**
   * Ends what the page had running in main, as before a reload. Nothing of
   * it is playing, or the page would not be going.
   */
  endPageWork: () => Promise<unknown>;
  /** Still put away: the window may have come back while the picture was taken. */
  isAway: () => boolean;
  /**
   * Told each time the sleeper stands in the window with its picture drawn:
   * from then until the window is wanted, nothing of the app is in it, and
   * what was only there to draw the app can be given back (`graphicsRest.ts`).
   */
  asleep?: () => void;
  /** Put away by minimising it, and not by hiding it: see `aboutToHide`. */
  isMinimized: () => boolean;
  /** FluidEQ is closing: its window goes, and there is nothing to give back. */
  isQuitting: () => boolean;
  /**
   * Something was just sent to the app: what the page said of itself before
   * it decides nothing any more (`windowUnload.ts`, `asked`).
   */
  onTold?: () => void;
  log: (message: string, error?: unknown) => void;
}

export interface IWindowPage {
  /**
   * The window is about to be hidden: its picture is asked for now, and the
   * promise settles once it has been answered or refused. THE WINDOW IS
   * HIDDEN THEN, AND NOT BEFORE (`mainWindow.ts`).
   *
   * ASKED OF A HIDDEN WINDOW, A PICTURE IS NEVER ANSWERED, neither taken nor
   * refused (Electron 43.9.2, measured 2026-12-27; a minimised one answers in
   * 22 ms). The page waited on it for good, so a window closed to the tray
   * was never once let go: every log of the first copies said what kept the
   * page, and with nothing keeping it said nothing at all.
   *
   * NOR IS ONE ASKED FOR IN THE TURN THE WINDOW IS HIDDEN TO BE COUNTED ON.
   * That raced the hiding: answered in 17 ms in one real window, and never
   * in another (20 s and counting, its app drawing 240 frames a second),
   * which left that window never let go once more, and its page calling
   * itself visible for as long as the ask stayed open. With the window
   * hidden once the picture is in hand, it comes in 20 ms and the page is
   * let go in 61 to 75.
   */
  aboutToHide: () => Promise<void>;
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
  /**
   * The app's page has answered about the picture it was given to keep
   * (`WINDOW_REST_KEPT_CHANNEL`): kept, or it could not be.
   */
  pictureKept: (isKept: boolean) => void;
  /**
   * The window is being taken to another document, by whoever: this keeper,
   * a recovery, a reload (`did-start-navigation` of its main frame).
   */
  navigating: (url: string) => void;
  /** A document has taken its place in the window (`did-navigate`). */
  navigated: (url: string) => void;
  /** The sleeper listens, and asks for its picture (`WINDOW_REST_READY_CHANNEL`). */
  restReady: () => void;
  /** The sleeper has its picture in place (`WINDOW_REST_SHOWN_CHANNEL`). */
  restShown: () => void;
  /** The sleeper was seen or touched (`WINDOW_WOKE_CHANNEL`). */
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
  /**
   * Asleep with its sleeper drawn and nothing on its way to take its place:
   * nothing of the app is in the window.
   */
  isSleeping: () => boolean;
  /**
   * What the sleeper had drawn is gone with the process that drew it
   * (`graphicsRest.ts`), and another is up: it is shown to itself again.
   */
  redrawSleeper: () => void;
  /** Something for the app to do: now, or once it is woken and has arrived. */
  toApp: (channel: string, ...args: unknown[]) => void;
}

/** Chromium's number for a load given up, `ERR_ABORTED`. */
const LOAD_ABORTED = -3;

/**
 * A load that another load took the place of, as Electron reports it. By its
 * number: the name is not always there ("Error:  (-3) loading 'file://…'", a
 * real log of 2026-12-27).
 */
const wasOvertaken = (error: unknown): boolean =>
  typeof error === 'object' &&
  error !== null &&
  'errno' in error &&
  error.errno === LOAD_ABORTED;

/**
 * `up`: the app is loaded, or loading. `leaving`: its picture is being taken
 * and kept. `asleep`: the sleeper is loaded, or on its way. `waking`: the app
 * is being loaded in its place, and has not said it is up.
 */
type TState = 'up' | 'leaving' | 'asleep' | 'waking';

export const createWindowPage = ({
  contents,
  appUrl,
  sleeperUrl,
  endPageWork,
  isAway,
  isMinimized,
  isQuitting,
  onTold,
  asleep,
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
  // ONLY THE APP THAT IS STAYING IS LISTENED TO. From the moment the window
  // is taken to another document until that one is in, the page that still
  // answers is on its way out. Its word that it is up, believed, had what
  // was asked of the app sent to a page with milliseconds to live: a press
  // in the tray's menu lost for good. True while the app's own document
  // stands in the window with nothing on its way to take its place.
  let isAppIn = true;
  /** The sleeper stands in the window, shown to itself (`restShown`). */
  let isSleeperDrawn = false;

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

  /** The window taken to `url` by this keeper. */
  const load = (url: string): Promise<void> => {
    isAppIn = false;
    isSleeperDrawn = false;
    return contents.loadURL(url);
  };

  /** Settled by the app's page answering about the picture (`pictureKept`). */
  let kept: (() => void) | undefined;
  const settleKept = () => {
    const settle = kept;
    kept = undefined;
    settle?.();
  };
  /**
   * The picture given to the app's page to keep. Its own storage, since the
   * page that shows it later is of the same origin and another process, and
   * nothing else of the page lives that long. Waited for: taken away before
   * it has the picture, the window would come back to its bare ground.
   */
  const keepPicture = (): Promise<void> =>
    new Promise((resolve) => {
      kept = resolve;
      tell(WINDOW_REST_KEEP_CHANNEL, picture);
    });

  /** Read anew each time: it moves while a step of `letGo` is waited on. */
  const stateNow = (): TState => state;

  /** Whether it is still to go: not woken meanwhile, and the window still away. */
  const isStillLeaving = () =>
    state === 'leaving' && isAway() && !contents.isDestroyed();

  const letGo = async () => {
    if (state !== 'up' || contents.isDestroyed() || isQuitting()) {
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
      await keepPicture();
      if (!isStillLeaving()) {
        // Staying after all: the picture it was given is of a leaving that
        // never happened, and would stand over the app at its next reload.
        tell(WINDOW_REST_KEEP_CHANNEL, '');
        return;
      }
      state = 'asleep';
      hasArrived = false;
      log('The window is put away with nothing to do: its page is let go.');
      await load(sleeperUrl());
    } catch (error) {
      if (stateNow() === 'waking') {
        // Wanted again while the sleeper was still loading: the app's
        // address took its place, which ends the sleeper's loading as a
        // failure. It is none, and the app is on its way already.
        return;
      }
      if (isQuitting()) {
        // The window closed under the sleeper on its way in.
        return;
      }
      if (stateNow() === 'asleep' && wasOvertaken(error)) {
        // The sleeper took the place of an app that was still loading, and
        // Electron ends whoever waits on the window with that one's end. The
        // sleeper is on its way: anything else in its place would have been
        // heard of (`navigating`), and this would not be asleep.
        return;
      }
      // Left with a page that may be neither: the app is loaded, which is the
      // window working and its memory kept.
      log('The page could not be let go; loading the app again', error);
      picture = '';
      if (!contents.isDestroyed()) {
        state = 'up';
        load(appUrl()).catch((again: unknown) => {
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

  /**
   * Shown to itself, and nothing more (see the note above): the second call
   * puts the rule back before anything can be loaded under the looser one,
   * and the app keeps holding still when nobody sees it.
   */
  const showSleeperToItself = () => {
    contents.setBackgroundThrottling(false);
    contents.setBackgroundThrottling(true);
  };

  const wake = () => {
    if (state === 'leaving') {
      // Not gone yet: `letGo` sees this at its next step and stops.
      state = 'up';
      return;
    }
    if (state !== 'asleep' || contents.isDestroyed()) {
      return;
    }
    state = 'waking';
    load(appUrl()).catch((error: unknown) => {
      if (state !== 'waking' || wasOvertaken(error)) {
        // Another load took this one's place, which ends it as a failure
        // and is none: whatever is on its way is followed as it comes in.
        return;
      }
      log('The app could not be loaded for a window that is wanted', error);
      // The next waking tries again.
      state = 'asleep';
    });
  };

  return {
    aboutToHide: async () => {
      if (state !== 'up' || contents.isDestroyed()) {
        return;
      }
      pictureAsked = takePicture().catch((error: unknown) => {
        log('No picture of the window as it was hidden', error);
        return '';
      });
      await pictureAsked;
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
      // (`index.tsx`): the picture kept here is of a window that has moved on.
      picture = '';
      pictureAsked = undefined;
      wake();
    },
    pictureKept: (isKept) => {
      if (kept && !isKept) {
        log(
          'The picture of the window could not be kept by its page: it will come back on its bare ground.',
        );
      }
      settleKept();
    },
    navigating: (url) => {
      isAppIn = false;
      if (state === 'leaving') {
        // Reloaded under its own leaving: the page that was to keep the
        // picture is gone, and so is the leaving.
        state = 'up';
      } else if (state === 'asleep' && !isSleeperPage(url)) {
        // Loaded by something that knows nothing of this, a recovery: the
        // app is on its way all the same.
        state = 'waking';
      }
      settleKept();
    },
    navigated: (url) => {
      isAppIn = !isSleeperPage(url);
      if (isAppIn && state === 'asleep') {
        // The app is in, whoever asked for it: it is waking.
        state = 'waking';
      }
    },
    restReady: () => {
      // Only a sleeper that is to go on sleeping gets its picture: one that
      // listens after the app was asked for is a page on its way out.
      if (state === 'asleep') {
        tell(WINDOW_REST_PICTURE_CHANNEL, picture);
      }
    },
    restShown: () => {
      if (state !== 'asleep' || contents.isDestroyed()) {
        return;
      }
      showSleeperToItself();
      isSleeperDrawn = true;
      asleep?.();
    },
    pageWoke: () => {
      // SEEN ONLY IF ITS WINDOW IS. Whatever takes a picture of a page out
      // of sight has the page call itself visible for that moment, and the
      // page cannot tell that from its window coming back (a real Electron,
      // 2026-12-27: said at every picture taken of a minimised window).
      // Believed, the app would be loaded again with nobody there.
      if (isAway()) {
        return;
      }
      // It came into sight or was touched: seen, as in `seen`.
      picture = '';
      wake();
    },
    appDrawn: () => {
      if (!isAppIn) {
        return;
      }
      if (state === 'waking') {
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
      if (!isAppIn) {
        return;
      }
      hasArrived = true;
      if (state === 'waking') {
        // Its first word before its first frame: read and listening is up.
        state = 'up';
      }
      tellAsked();
    },
    isAsleep: () => state === 'asleep' || state === 'waking',
    isSleeping: () => state === 'asleep' && isSleeperDrawn,
    redrawSleeper: () => {
      if (state === 'asleep' && isSleeperDrawn && !contents.isDestroyed()) {
        showSleeperToItself();
      }
    },
    toApp: (channel, ...args) => {
      if (state === 'asleep' || state === 'waking' || !hasArrived) {
        asked.push([channel, args]);
        wake();
        return;
      }
      if (state === 'leaving') {
        // Asked something while its picture is taken, the page stays: told
        // as it went, it would be taken away a moment later with the thing
        // never done.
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
