/* FluidEQ — GPL-3.0-or-later */
import { app, BrowserWindow, dialog } from 'electron';
import log from 'electron-log';
import ChannelEnum from '../common/channels';
import { translate } from '../common/i18n';
import { PRODUCT_NAME } from '../common/branding';
import { keepDeepErrorStacks } from '../common/errorStacks';
import { flushPendingWrites } from './asyncWriter';
import isSupersededNavigation from './navigationAbort';
import { crashDumpFolder } from './crashDumps';
import { getTrayLocale, isAppQuitting } from './tray';
import onWindowMessage from './ipc/windowMessages';
import {
  appRelaunchArguments,
  clearStartFailures,
  ERROR_RESTART_ARGUMENT,
  markLaunch,
  recordFatal,
  START_FAILURE_LIMIT,
  START_REPORT_ARGUMENT,
} from './startFailures';

// Kept outside the page: a counter in React or sessionStorage can disappear
// with the very native renderer crash it is supposed to contain. Successful
// page loads do not replenish it; startup crash loops must exhaust it too.
const AUTOMATIC_RELOAD_LIMIT = 2;

/** Enough to hold a crash loop's worth of entries without a dialog taller
 * than the screen: the message plus the first ten or so stack frames of a
 * React error is about 1.5 KB, and five entries stay readable on a 1080p
 * display in the native message box, which wraps but never scrolls. */
const FAILURE_JOURNAL_LIMIT = 5;
const FAILURE_ENTRY_LIMIT = 1_500;
const failureJournal: string[] = [];

/**
 * Keep the last few failures in memory so the recovery dialog can show them.
 *
 * In development the generic "could not recover safely" text hid the one thing
 * the developer needed — the React error, the renderer's exit reason, the
 * preload stack — and finding it meant opening the log file the dialog had just
 * refused to describe. Everything the window reports through LOG_ERROR and
 * everything main sees about the renderer process lands here, already redacted
 * by the caller, so the dialog can print it verbatim in a debug build.
 */
export const recordFailure = (source: string, detail: string) => {
  const stamp = new Date().toISOString().slice(11, 19);
  const body = detail.trim();
  const entry = `[${stamp}] ${source}${body ? `\n${body}` : ''}`;
  failureJournal.push(
    entry.length > FAILURE_ENTRY_LIMIT
      ? `${entry.slice(0, FAILURE_ENTRY_LIMIT)}\n…`
      : entry,
  );
  if (failureJournal.length > FAILURE_JOURNAL_LIMIT) {
    failureJournal.splice(0, failureJournal.length - FAILURE_JOURNAL_LIMIT);
  }
};

const describeError = (error: unknown) =>
  error instanceof Error
    ? (error.stack ?? `${error.name}: ${error.message}`)
    : String(error);

/** The journal, oldest first, followed by where the full log file lives. */
export const describeFailures = () =>
  [...failureJournal, log.transports.file.getFile().path].join('\n\n');

/**
 * Whether `address` is the app's own document, whatever its query and
 * fragment say.
 *
 * The page carries the window's mode in its query (`?windowMode=player`,
 * `windowModeStore.ts`), and comparing whole addresses called the player a
 * foreign page: its crash screen asked for a reload that was refused, and
 * said "reloading" for good with its Reload button doing nothing (Ivan,
 * 2026-09-24, a crash in the player).
 */
const isAppDocument = (address: string, appUrl: string) => {
  try {
    const page = new URL(address);
    const entry = new URL(appUrl);
    return page.origin === entry.origin && page.pathname === entry.pathname;
  } catch {
    // An address that does not parse (an empty one, before any load) is no
    // document of ours.
    return false;
  }
};

export const installWindowRecovery = (
  window: BrowserWindow,
  /** The app's entry point, in the mode the window is in now: a recovered
   * player opens as the player. Always ours, never an address supplied by
   * the failed page. */
  appUrl: () => string,
  stopPlayback: () => Promise<void>,
  /** Debug builds put the failure journal in the dialog instead of the
   * reassurance written for users; the log entries are what a developer needs. */
  showFailureLog = false,
) => {
  const contents = window.webContents;
  let automaticReloads = 0;
  let recovering = false;
  let prompting = false;
  let loadingApp = false;
  let failedDuringLoad = false;
  let shuttingDown = false;
  const onQuit = () => {
    shuttingDown = true;
  };
  app.on('before-quit', onQuit);
  const available = () =>
    !shuttingDown &&
    !isAppQuitting() &&
    !window.isDestroyed() &&
    !contents.isDestroyed();

  /** Tell the page recovery has stopped. False when there is no page to tell,
   * which is the only case a native message box has to stand in for one. */
  const notice = (state: 'blocked' | 'failed') => {
    // Only the app document has a crash screen to update. After a teardown the
    // page is about:blank, which listens to nothing and would swallow the
    // message, leaving the window blank with no way out of the failure.
    if (
      !available() ||
      contents.isCrashed() ||
      contents.isLoading() ||
      !isAppDocument(contents.getURL(), appUrl())
    ) {
      return false;
    }
    // The journal only travels in a debug build. A user's crash screen shows
    // the one error React caught; a developer's shows every entry behind it.
    contents.send(
      ChannelEnum.RECOVERY_STATUS,
      state,
      showFailureLog ? describeFailures() : '',
    );
    return true;
  };

  const showFailure = async () => {
    if (!available() || prompting) {
      return;
    }
    prompting = true;
    try {
      const t = (
        key:
          | 'recovery.title'
          | 'recovery.stopped'
          | 'recovery.reload'
          | 'recovery.quit',
      ) => translate(getTrayLocale(), key);
      const { response } = await dialog.showMessageBox(window, {
        type: 'error',
        title: PRODUCT_NAME,
        message: t('recovery.title'),
        detail: showFailureLog ? describeFailures() : t('recovery.stopped'),
        buttons: [t('recovery.reload'), t('recovery.quit')],
        defaultId: 0,
        cancelId: 1,
        noLink: true,
      });
      if (available()) {
        if (response === 0) {
          recover(false).catch(log.error);
        } else {
          app.quit();
        }
      }
    } catch (error) {
      log.error('Could not show recovery controls', error);
    } finally {
      prompting = false;
    }
  };

  const recover = async (automatic: boolean) => {
    if (!available() || (prompting && automatic)) {
      return;
    }
    if (recovering) {
      if (loadingApp) {
        failedDuringLoad = true;
      }
      return;
    }
    const exhausted = automatic && automaticReloads >= AUTOMATIC_RELOAD_LIMIT;
    if (automatic && !exhausted) {
      automaticReloads += 1;
    }
    recovering = true;
    let needsPrompt = false;
    // Destroy the failed document before draining writes and stopping its
    // native player. React cleanup cannot run after a C++ renderer crash,
    // and a still-live failed page could otherwise start playback again.
    const discardPage = async () => {
      try {
        await contents.loadURL('about:blank');
      } finally {
        // Even a failed navigation must stop the native audio owner.
        await stopPlayback();
        await flushPendingWrites();
      }
    };
    try {
      log.warn('Recovering FluidEQ window', { automatic, automaticReloads });
      if (exhausted) {
        log.error('Automatic window recovery budget exhausted');
        recordFailure('Automatic window recovery budget exhausted', '');
        // Hand the end of the road back to the page whenever the page can
        // still paint. Its crash screen scrolls, selects, copies and is
        // written in the app's own language; a native message box does none
        // of that, and in development it turned a React stack into an
        // unreadable wall. The box is the fallback for a dead document, not
        // the default. Nothing is blanked here: the screen is the last thing
        // left saying what happened.
        const shown = notice('blocked');
        if (shown) {
          // The page keeps its DOM, but not the audio it can no longer own.
          await stopPlayback();
          await flushPendingWrites();
        } else {
          await discardPage();
        }
        needsPrompt = !shown;
      } else {
        await discardPage();
        if (!available()) {
          return;
        }
        // Always our entry point, never a URL supplied by the failed page.
        loadingApp = true;
        await contents.loadURL(appUrl());
      }
    } catch (error) {
      // Replaced by a newer navigation, which loads the page itself: not a
      // failure to report or to stop retrying for (`navigationAbort.ts`).
      if (isSupersededNavigation(error)) {
        log.info('Window recovery load replaced by a newer navigation');
        return;
      }
      log.error('Window recovery failed; automatic retry stopped', error);
      recordFailure(
        'Window recovery failed; automatic retry stopped',
        describeError(error),
      );
      needsPrompt = !notice('failed');
    } finally {
      loadingApp = false;
      recovering = false;
    }
    // Finish this flight before a dialog can start the next. Otherwise the
    // old finally block could clear the new flight's reentrancy guard.
    if (needsPrompt) {
      failedDuringLoad = false;
      await showFailure();
    } else if (failedDuringLoad) {
      failedDuringLoad = false;
      await recover(true);
    }
  };

  const request = (event: Electron.IpcMainEvent, args: unknown) => {
    if (
      !available() ||
      event.sender !== contents ||
      event.senderFrame !== contents.mainFrame ||
      !isAppDocument(contents.getURL(), appUrl()) ||
      !Array.isArray(args) ||
      args.length !== 1 ||
      (args[0] !== 'automatic' && args[0] !== 'manual')
    ) {
      return;
    }
    recover(args[0] === 'automatic').catch(log.error);
  };
  const stopRecoverRequests = onWindowMessage(
    ChannelEnum.RECOVER_WINDOW,
    request,
  );
  contents.on('render-process-gone', (_event, details) => {
    if (details.reason !== 'clean-exit') {
      log.error('Renderer process gone', details);
      recordFailure(
        `Renderer process gone: ${details.reason} (exit code ${details.exitCode})`,
        '',
      );
      recover(true).catch(log.error);
    }
  });
  contents.on('preload-error', (_event, path, error) => {
    log.error('Main window preload failed', error);
    recordFailure(`Main window preload failed: ${path}`, describeError(error));
    recover(true).catch(log.error);
  });
  contents.once('destroyed', () => {
    stopRecoverRequests();
    app.removeListener('before-quit', onQuit);
  });
  return () => recover(true);
};

/** An uncaught main-process error leaves application invariants unknown.
 * Logging alone suppresses Node's exit and keeps that damaged process alive.
 * A fresh process may recover; continuing to write settings in this one may not.
 * Native aborts in main never enter JS handlers and require external supervision.
 */
export const installMainFailureRecovery = (
  userDataDir: string = app.getPath('userData'),
) => {
  let exiting = false;
  let shuttingDown = false;
  const isReport = process.argv.includes(START_REPORT_ARGUMENT);
  app.on('before-quit', () => {
    shuttingDown = true;
  });
  // A quit somebody asked for ends a start that went well: the count of
  // failed starts goes back to nothing (`startFailures.ts`). `app.exit`, which
  // the fatal path uses, emits no `will-quit`, so a crash never clears it.
  app.on('will-quit', () => {
    if (!isReport) {
      clearStartFailures(userDataDir);
    }
  });
  const fatal = (reason: unknown) => {
    if (exiting) {
      app.exit(1);
      return;
    }
    exiting = true;
    try {
      log.error('Fatal main-process error', reason);
      // The report window's own process never relaunches: it is the end of
      // the road, and a failure in it is a failure to show one window.
      if (app.isPackaged && !isReport && !shuttingDown && !isAppQuitting()) {
        const { decision, state } = recordFatal(
          userDataDir,
          Date.now(),
          reason,
          process.argv.includes(ERROR_RESTART_ARGUMENT),
        );
        const args = appRelaunchArguments(process.argv);
        if (decision === 'report') {
          log.error(
            `${PRODUCT_NAME} could not start ${state.failedStarts} times in a row (${state.cause ?? 'no cause recorded'}); relaunching into the report window instead of the app.`,
          );
          app.relaunch({ args: [...args, START_REPORT_ARGUMENT] });
        } else if (decision === 'relaunch') {
          log.warn(
            state.failedStarts > 0
              ? `Relaunching after a failed start (${state.failedStarts} of ${START_FAILURE_LIMIT} in a row).`
              : 'Relaunching after a fatal error.',
          );
          app.relaunch({ args: [...args, ERROR_RESTART_ARGUMENT] });
        } else {
          log.error(
            'Not relaunching: this process was already a relaunch after a fatal error.',
          );
        }
      }
    } finally {
      // Do not run async save/quit hooks against potentially partial state.
      // The replacement reads only the last settings already on disk.
      app.exit(1);
    }
  };
  process.on('uncaughtException', fatal);
  process.on('unhandledRejection', fatal);
};

/**
 * A console nobody is reading is never a reason to die (2.5.2: a fatal
 * "EPIPE: broken pipe, write" when the process was started with its stdout
 * a pipe that had closed). A write to a closed stdout or stderr fails on the
 * stream, asynchronously, and with no listener that failure is an uncaught
 * exception. Here it is a note in the log file, once, and the console
 * transport stops writing to where nothing arrives.
 */
export const guardConsoleStreams = (
  streams: readonly NodeJS.WriteStream[] = [process.stdout, process.stderr],
) => {
  let noted = false;
  streams.forEach((stream) => {
    stream.on('error', (error: NodeJS.ErrnoException) => {
      if (error.code !== 'EPIPE' && error.code !== 'ERR_STREAM_DESTROYED') {
        log.error('The console stream failed', error);
        return;
      }
      log.transports.console.level = false;
      if (!noted) {
        noted = true;
        log.warn(
          `The console is closed (${error.code}); logging goes to the file only.`,
        );
      }
    });
  });
};

/**
 * Log failures and replace a damaged main process once in packaged builds.
 *
 * Window recovery is owned by mainWindow; native inference and DSP failures
 * are contained in child processes. Without these logs, the only trace is
 * the window disappearing, and the bug report that follows says "it closed",
 * which is not something anybody can fix.
 *
 * Installed by main.ts at module scope rather than inside `whenReady`, because
 * the window that never opens is exactly the failure worth catching, and by
 * `whenReady` a good deal of the app has already run.
 */
export const installCrashLogging = (
  /**
   * Whether a helper process that went was ended by FluidEQ itself, as the
   * graphics process of a window that sleeps is (`graphicsRest.ts`). Asked
   * once for each that goes, and it is that answer's own business to keep
   * count: any it does not own went by itself.
   */
  wasMeant: (details: { type: string }) => boolean = () => false,
) => {
  keepDeepErrorStacks();

  // Moved up from the updater's setup, which does not run until a window is
  // being built. Everything logged before that point was going to the console
  // and no further — including, by definition, every failure to get that far.
  log.transports.file.level = 'info';

  // Without this, `electron-log/renderer` has no way back to the file: the
  // modules that use it — the DSP diagnostics and the taskbar transport —
  // wrote their lines to a devtools console nobody has open and reported
  // "logger isn't initialized" instead. Everything the window logs has to
  // reach the file, because the file is what a bug report carries.
  log.initialize();

  guardConsoleStreams();
  installMainFailureRecovery();
  // When this launch began, for the count of failed starts. Not for the
  // report window's own process, which is not a start of the app.
  if (!process.argv.includes(START_REPORT_ARGUMENT)) {
    markLaunch(app.getPath('userData'), Date.now());
  }

  // The window's own process, or a video player's, dying underneath us. The
  // reason is Chromium's — 'crashed', 'oom', 'killed' — and it is the only
  // evidence there is for a page that took its process with it.
  app.on('render-process-gone', (_event, contents, details) => {
    log.error(
      `Render process gone (${contents.getType()}): ${details.reason}`,
      { ...details, dumps: crashDumpFolder() },
    );
  });

  app.on('child-process-gone', (_event, details) => {
    if (wasMeant(details)) {
      // Said, and not as an error: a report that carried it as a crash
      // would send whoever reads it after a card that never failed.
      log.info(
        `Child process gone (${details.type}): ended on purpose (${details.reason})`,
      );
      return;
    }
    log.error(`Child process gone (${details.type}): ${details.reason}`, {
      ...details,
      dumps: crashDumpFolder(),
    });
  });
};
