/*
<FluidEQ: System-wide parametric audio equalizer interface>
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

import { execFile } from 'child_process';
import path from 'path';
import type { AppUpdater, NsisUpdater } from 'electron-updater';
import type { IAppUpdateStatus } from '../common/constants';
import { isMandatoryUpdate } from '../common/mandatoryUpdate';
import {
  SIGNED_UPDATE_CHANNEL,
  SIGNED_UPDATE_FEED_URL,
} from '../common/updateChannel';
import { POWERSHELL_PATH, utf8Command } from './powershell';
import {
  LINUX_UPDATE_FEED_KEYS,
  verifyDownloadedUpdateFeed,
  verifyUpdateFeedSignature,
} from './updateFeedSignature';

/**
 * How this Linux copy was installed, which decides how an update lands: an
 * AppImage replaces its own file, a .deb goes through the package manager.
 * Anything else — the unpacked folder, a tarball, a distribution's own
 * package — has nothing electron-updater can replace, so it gets no updater.
 */
export type TLinuxPackage = 'appimage' | 'deb';

/**
 * How stale a check has to be before another one is worth making.
 *
 * NOT AN INTERVAL, AND NOTHING COUNTS IT DOWN. There is no timer in this
 * module: callers announce that something happened — the machine woke, the
 * screen unlocked, the window came back, the tray was clicked — and
 * `checkIfDue` compares the clock against the last check it made. A four-hour
 * gap picks up a release the same day without hammering a feed that moves a
 * few times a month.
 *
 * A `setInterval` was the obvious way to do this and it is the wrong one for
 * an app that lives in the notification area for weeks. Timers do not run
 * while the machine is asleep, so on a laptop the schedule silently stops and
 * then drifts by however long the lid was shut; the check would land at some
 * arbitrary hour with nobody at the keyboard to see the toast. Waking on a
 * real event instead means the check happens exactly when a person is coming
 * back to the machine, which is the only moment the notification is any use.
 */
const UPDATE_CHECK_STALE_AFTER_MS = 4 * 60 * 60 * 1000;

interface IAuthenticodeSignature {
  path: string;
  simpleName: string;
  status: string;
  subject: string;
}

export interface ISignatureVerification {
  valid: boolean;
  reason?: string;
}

type SignatureInspector = (
  executablePath: string,
) => Promise<IAuthenticodeSignature>;

export type PublisherVerifier = (
  executablePath: string,
  publisherName: string,
) => Promise<ISignatureVerification>;

export type UnsignedVerifier = (
  executablePath: string,
) => Promise<ISignatureVerification>;

interface IUpdateLogger {
  error(message?: unknown): void;
  info(message: string, ...args: unknown[]): void;
  warn(message: string, ...args: unknown[]): void;
}

export interface IReleaseAutoUpdateOptions {
  executablePath: string;
  isPackaged: boolean;
  /** NSIS on Windows; on Linux the AppImage or .deb updater electron-updater picks. */
  loadUpdater: () => AppUpdater;
  logger: IUpdateLogger;
  platform: NodeJS.Platform;
  /** Linux only: how this copy was installed (`TLinuxPackage`). */
  linuxPackage?: TLinuxPackage;
  /**
   * The publisher every update must be signed by, compiled in by the release
   * build. Empty — a build from source, the weekly cold build — means no
   * updater at all on Windows. Linux has no Authenticode and ignores it.
   */
  publisherName: string;
  /**
   * This build is the bridge: the one unsigned 2.5 that 2.4.x copies take
   * from `latest.yml`, because their updater accepts only an unsigned
   * installer. It runs unsigned itself and moves the install onto the signed
   * line. Compiled in by `pnpm package:bridge`.
   */
  isBridge: boolean;
  sendStatus: (status: IAppUpdateStatus) => void;
  /**
   * Where the signed feed is read from. Empty means the public one
   * (`SIGNED_UPDATE_FEED_URL`); a build made to test the crossing names a
   * test repository's instead, at build time.
   */
  updateUrl: string;
  /**
   * Arm the "a real quit is happening" flag before app.quit() runs.
   *
   * Without this, the tray's `close` handler on the main window cancels the
   * exit — the same handler that stops the close button from ending the
   * process — and electron-updater's installer, which spawned detached, then
   * fails to replace a still-open executable. See tray.ts for the flag itself.
   * Passed as a hook rather than imported so this module stays free of the
   * tray it does not otherwise know about, and so a test can observe the
   * ordering without touching real Electron.
   */
  beforeQuit?: () => void;
  /**
   * Report the outcome of a check the user asked for by hand.
   *
   * Deliberately separate from `sendStatus`. `IAppUpdateStatus` describes an
   * update in flight and has no "nothing to do" phase on purpose — a periodic
   * check finding nothing happens several times a day and is not news. A
   * person who clicked "Check for updates" is owed an answer either way, and
   * this is the only channel that carries one.
   */
  onManualCheckResult?: (result: ManualCheckResult, version?: string) => void;
  /**
   * The clock `checkIfDue` reads. Injectable so a test can age a check
   * without waiting four hours, and so nothing here owns a timer.
   */
  now?: () => number;
  verifyPublisher?: PublisherVerifier;
  verifyUnsigned?: UnsignedVerifier;
}

export interface IAuthorizedAutoUpdater {
  /**
   * Close FluidEQ and apply the downloaded update.
   *
   * `isSilent` must be true on every real call. A visible NSIS run on an
   * update means a language dialog and a progress window with a button on it,
   * for a step nobody asked to watch — and the app is already gone by then, so
   * there is nothing the wizard can usefully ask. Silent also skips the
   * Equalizer APO block in installer.nsh, which has no business running again
   * over a machine that already has it. The argument survives only because the
   * tests drive both branches through it.
   */
  quitAndInstall(isSilent?: boolean, isForceRunAfter?: boolean): void;
  /**
   * Is there a downloaded installer that has passed release-channel
   * verification and is waiting to be run?
   *
   * The unattended install path asks this before deciding whether the moment
   * is right; `quitAndInstall` throws when it is not true, and a throw is not
   * a way to ask a question.
   */
  isReadyToInstall(): boolean;
  /**
   * Whether an install can run with nobody at the machine.
   *
   * False for a .deb: the package manager runs as root, so the install puts
   * the desktop's password prompt up, and an unattended install would raise
   * it in front of nobody — or in front of somebody who never asked. A .deb
   * update downloads by itself and installs when the button is pressed.
   */
  installsUnattended: boolean;
  /**
   * Run one update check now, whatever the clock says.
   *
   * The tray's "Check for updates" item calls this — somebody who asked is
   * not made to wait for the staleness window. Rejections are the caller's
   * to log.
   *
   * Whatever it finds is reported through `onManualCheckResult`, never
   * through the return value: the answer arrives on an updater event well
   * after the promise for the HTTP request has settled.
   */
  checkNow(): Promise<void>;
  /**
   * Check only if the last one has gone stale. Resolves to whether it ran.
   *
   * This is the background path, and it replaces what would otherwise be an
   * interval. Call it from anything that means a person has come back to the
   * machine — a wake, an unlock, the window being shown, the tray being
   * clicked. Firing it often is free; the staleness test does the deciding.
   */
  checkIfDue(): Promise<boolean>;
}

/**
 * How a check the user personally asked for turned out.
 *
 * Only exists for checks started from `checkNow`. A periodic check that finds
 * nothing must stay silent — that is the normal case, several times a day —
 * whereas somebody who clicked "Check for updates" asked a question and is
 * owed an answer even when the answer is "nothing to do".
 */
export type ManualCheckResult = 'up-to-date' | 'downloading' | 'failed';

/**
 * Where Linux copies update from: electron-updater's GitHub provider reads
 * `latest-linux.yml` from the newest release. Every Linux copy since 2.2.1
 * has this compiled in, so the release that is Latest must keep carrying
 * that file, signed with the Linux feed key.
 */
export const LINUX_GITHUB_UPDATE_FEED = {
  provider: 'github' as const,
  owner: 'StartSWest',
  repo: 'FluidEQ',
};

const buildPowershellScript = (executablePath: string) => {
  // A single-quoted PowerShell literal escapes an apostrophe by doubling it.
  // Keep the file name data, never syntax, even for an account name containing
  // an apostrophe. `-LiteralPath` then prevents wildcard interpretation.
  const literalPath = `'${executablePath.replace(/'/g, "''")}'`;
  return [
    `$signature = Get-AuthenticodeSignature -LiteralPath ${literalPath}`,
    '$certificate = $signature.SignerCertificate',
    '[pscustomobject]@{',
    '  path = [string]$signature.Path',
    '  status = [string]$signature.Status',
    "  subject = if ($null -eq $certificate) { '' } else { [string]$certificate.Subject }",
    "  simpleName = if ($null -eq $certificate) { '' } else { [string]$certificate.GetNameInfo([System.Security.Cryptography.X509Certificates.X509NameType]::SimpleName, $false) }",
    '} | ConvertTo-Json -Compress',
  ].join('\n');
};

/** Ask Windows, not the application, whether an executable is trusted. */
const inspectAuthenticodeSignature: SignatureInspector = (executablePath) =>
  new Promise((resolve, reject) => {
    execFile(
      POWERSHELL_PATH,
      [
        '-NoProfile',
        '-NonInteractive',
        '-InputFormat',
        'None',
        '-Command',
        // The path comes back to be compared, and a Windows account named in
        // Chinese or with an accent put it back in another code page.
        utf8Command(buildPowershellScript(executablePath)),
      ],
      { encoding: 'utf8', windowsHide: true },
      (error, stdout, stderr) => {
        if (error) {
          reject(error);
          return;
        }
        if (stderr.trim()) {
          reject(
            new Error(
              `Authenticode verification wrote to stderr: ${stderr.trim()}`,
            ),
          );
          return;
        }
        try {
          const parsed = JSON.parse(stdout) as Partial<IAuthenticodeSignature>;
          if (
            typeof parsed.path !== 'string' ||
            typeof parsed.status !== 'string' ||
            typeof parsed.subject !== 'string' ||
            typeof parsed.simpleName !== 'string'
          ) {
            throw new Error('PowerShell returned incomplete signature data');
          }
          resolve(parsed as IAuthenticodeSignature);
        } catch (parseError) {
          reject(
            new Error(
              `Could not read Authenticode verification result: ${
                (parseError as Error).message
              }`,
            ),
          );
        }
      },
    );
  });

const isDistinguishedName = (publisherName: string) =>
  /(?:^|,)\s*[A-Za-z][A-Za-z0-9.]*=/.test(publisherName);

/**
 * Verify both Windows' trust decision and the exact publisher pinned at build
 * time. Any missing field, command failure, invalid signature, or mismatch is
 * a rejection. The same verifier protects the running executable and every
 * downloaded installer.
 */
export const verifyAuthenticodePublisher = async (
  executablePath: string,
  publisherName: string,
  inspect: SignatureInspector = inspectAuthenticodeSignature,
): Promise<ISignatureVerification> => {
  const expected = publisherName.trim();
  if (!expected) {
    return {
      valid: false,
      reason: 'no official update publisher is configured',
    };
  }

  let signature: IAuthenticodeSignature;
  try {
    signature = await inspect(executablePath);
  } catch (error) {
    return {
      valid: false,
      reason: `Authenticode verification could not be completed: ${
        (error as Error).message
      }`,
    };
  }

  if (signature.status !== 'Valid') {
    return {
      valid: false,
      reason: `Windows reported signature status ${signature.status || 'unknown'}`,
    };
  }

  const actualPublisher = isDistinguishedName(expected)
    ? signature.subject
    : signature.simpleName;
  if (actualPublisher !== expected) {
    return {
      valid: false,
      reason: `executable publisher is "${actualPublisher || 'missing'}", expected "${expected}"`,
    };
  }

  if (
    path.resolve(signature.path).toLowerCase() !==
    path.resolve(executablePath).toLowerCase()
  ) {
    return {
      valid: false,
      reason: 'Windows verified a different executable path',
    };
  }

  return { valid: true };
};

/**
 * Prove that Windows considers an executable genuinely unsigned. A valid
 * signature from any publisher is not an "unsigned build" and cannot enter the
 * GitHub channel; an indeterminate or broken signature also fails closed.
 */
export const verifyAuthenticodeUnsigned = async (
  executablePath: string,
  inspect: SignatureInspector = inspectAuthenticodeSignature,
): Promise<ISignatureVerification> => {
  let signature: IAuthenticodeSignature;
  try {
    signature = await inspect(executablePath);
  } catch (error) {
    return {
      valid: false,
      reason: `Authenticode verification could not be completed: ${
        (error as Error).message
      }`,
    };
  }

  if (
    path.resolve(signature.path).toLowerCase() !==
    path.resolve(executablePath).toLowerCase()
  ) {
    return {
      valid: false,
      reason: 'Windows verified a different executable path',
    };
  }

  if (signature.status !== 'NotSigned') {
    return {
      valid: false,
      reason:
        signature.status === 'Valid'
          ? `executable is signed by "${signature.simpleName || signature.subject || 'an unknown publisher'}"`
          : `Windows reported signature status ${signature.status || 'unknown'}`,
    };
  }

  if (signature.simpleName || signature.subject) {
    return {
      valid: false,
      reason: 'Windows returned a signer for an allegedly unsigned executable',
    };
  }

  return { valid: true };
};

const readHttpsUpdateUrl = (raw: string): string | undefined => {
  try {
    const updateUrl = new URL(raw.trim());
    if (updateUrl.protocol !== 'https:') {
      return undefined;
    }
    return updateUrl.toString();
  } catch {
    return undefined;
  }
};

/**
 * Decide from compile-time pins and Windows' own word about this executable
 * whether this copy updates, and from where. Every update, on every build
 * that has an updater, must be signed by the pinned publisher and match a
 * feed signed with the feed key. A release checks that it is itself signed by
 * that publisher; the bridge checks that it is itself unsigned, which is what
 * it is. A build with no publisher pinned has no updater. Anything ambiguous
 * returns before the updater, its listeners or the network are touched.
 */
export const setUpReleaseAutoUpdates = async (
  options: IReleaseAutoUpdateOptions,
): Promise<IAuthorizedAutoUpdater | undefined> => {
  const {
    beforeQuit,
    executablePath,
    isBridge,
    isPackaged,
    linuxPackage,
    loadUpdater,
    logger,
    onManualCheckResult,
    platform,
    publisherName,
    sendStatus,
    updateUrl: rawUpdateUrl,
    now = Date.now,
    verifyPublisher = verifyAuthenticodePublisher,
    verifyUnsigned = verifyAuthenticodeUnsigned,
  } = options;

  if (platform !== 'win32' && platform !== 'linux') {
    logger.info(
      'Updates disabled: only packaged Windows and Linux builds can update.',
    );
    return undefined;
  }
  if (!isPackaged) {
    logger.info('Updates disabled: this is a development build.');
    return undefined;
  }
  const isLinux = platform === 'linux';
  if (isLinux && !linuxPackage) {
    logger.info(
      'Updates disabled: this Linux copy is neither the AppImage nor the .deb, so nothing could install an update over it.',
    );
    return undefined;
  }
  // Linux has no Authenticode, so the feed's own signature is all that
  // vouches for an update there, and a build that trusts no feed key would
  // take whatever the repository's releases name.
  if (isLinux && Object.keys(LINUX_UPDATE_FEED_KEYS).length === 0) {
    logger.warn(
      'Updates disabled: this Linux build trusts no update feed key.',
    );
    return undefined;
  }

  const expectedPublisher = publisherName.trim();
  if (!isLinux && !expectedPublisher) {
    if (isBridge) {
      logger.warn(
        'Updates disabled: a bridge build with no publisher to hand over to.',
      );
    } else {
      logger.info(
        'Updates disabled: this is not an official release (no publisher is pinned).',
      );
    }
    return undefined;
  }

  // Linux keeps the feed every Linux copy since 2.2.1 reads —
  // `latest-linux.yml` on the newest GitHub release, signed with the Linux
  // key — so a 2.6 package updates the same way the copies it replaces do.
  // The signed line's address and `signed.yml` are Windows'.
  const updateUrl = isLinux
    ? undefined
    : readHttpsUpdateUrl(rawUpdateUrl.trim() || SIGNED_UPDATE_FEED_URL);
  if (!isLinux && !updateUrl) {
    logger.warn('Updates disabled: the update feed is not an HTTPS address.');
    return undefined;
  }

  if (!isLinux) {
    const currentSignature = isBridge
      ? await verifyUnsigned(executablePath)
      : await verifyPublisher(executablePath, expectedPublisher);
    if (!currentSignature.valid) {
      logger.warn(
        `Updates disabled: current executable does not match its release channel (${currentSignature.reason || 'signature verification failed'}).`,
      );
      return undefined;
    }
  }

  // Loading electron-updater constructs its singleton. Keep that construction
  // beyond every trust check so an ambiguous build never initializes it.
  const updater = loadUpdater();
  updater.logger = logger;
  // Stays off, and not because updates should be reluctant. electron-updater's
  // own quit handler calls `install()` straight on its singleton, which walks
  // past the verification below — and on the bridge, whose own
  // app-update.yml names no publisher, the `update-downloaded` listener here
  // is the only Authenticode check there is. Installing on quit would
  // therefore run an installer nothing had vouched for. The unattended path in
  // main goes through `quitAndInstall`, which is gated on
  // `isInstallerAuthorized`, and gets the same "no clicks" outcome without the
  // hole.
  updater.autoInstallOnAppQuit = false;
  // The channel through the feed's own configuration, not `updater.channel`:
  // that setter also switches downgrades on, and the signed line never moves
  // backwards.
  updater.setFeedURL(
    updateUrl === undefined
      ? LINUX_GITHUB_UPDATE_FEED
      : { provider: 'generic', url: updateUrl, channel: SIGNED_UPDATE_CHANNEL },
  );

  // On Linux a package carries no signature of its own to check: what
  // vouches for it is the SHA-512 electron-updater has already matched
  // against the feed, and the feed's signature, checked below like every
  // channel's.
  const verifyInstaller = (
    installerPath: string,
  ): Promise<ISignatureVerification> =>
    isLinux
      ? Promise.resolve({ valid: true })
      : verifyPublisher(installerPath, expectedPublisher);

  // electron-updater calls this in its NSIS download path when app-update.yml
  // contains publisherName. The bridge's does not, so the update-downloaded
  // listener below repeats the check unconditionally and the returned
  // controller gates the only installation path.
  if (!isLinux) {
    (updater as NsisUpdater).verifyUpdateCodeSignature = async (
      _publisherNames,
      installerPath,
    ) => {
      const verification = await verifyInstaller(installerPath);
      return verification.valid
        ? null
        : verification.reason || 'Authenticode verification failed';
    };
  }

  let isMandatoryPending = false;
  /** The update last heard of was signed by a key this build trusts. */
  let isFeedTrusted = false;
  let hasDownloaded = false;
  let isInstallerAuthorized = false;
  let installerGeneration = 0;
  /**
   * The installer has been handed over and the app is on its way out. An
   * `error` from here on is the install failing — the installer not starting,
   * or not there — and is the one thing that can take the mandatory dialog's
   * "Installing…" down now that it no longer gives up on a clock.
   */
  let isInstalling = false;

  /**
   * Whether a check the user started is still waiting for its verdict.
   *
   * Set by `checkNow` and cleared by whichever updater event answers it
   * first. A periodic check that resolves while this is set will answer the
   * manual one instead — which is not a bug: "is there an update" has one
   * true answer at any moment, and whose request produced it does not change
   * it. What the flag prevents is the opposite and much worse case, a
   * periodic check nobody asked about raising a toast.
   */
  let isManualCheckPending = false;

  const settleManualCheck = (result: ManualCheckResult, version?: string) => {
    if (!isManualCheckPending) {
      return;
    }
    isManualCheckPending = false;
    onManualCheckResult?.(result, version);
  };

  updater.on('update-not-available', () => {
    settleManualCheck('up-to-date');
  });

  updater.on('update-available', (info) => {
    installerGeneration += 1;
    hasDownloaded = false;
    isInstallerAuthorized = false;
    // Before a word of it is shown. Its installer would be refused anyway,
    // but a release somebody else put up could say "you must update", and
    // the window that says so offers the page to get it from by hand.
    const feed = verifyUpdateFeedSignature(info);
    isFeedTrusted = feed.valid;
    if (!feed.valid) {
      logger.error(
        `Update ${info.version} ignored: ${feed.reason || 'its feed is not trusted'}`,
      );
      settleManualCheck('failed');
      return;
    }
    if (isMandatoryUpdate(info)) {
      isMandatoryPending = true;
      logger.info(`Update ${info.version} is marked mandatory`);
    }
    // The download that follows can take minutes, and for a tray-resident
    // window there is nothing on screen saying so. Answering the manual check
    // here rather than waiting for 'ready' is what stops the click looking
    // like it did nothing.
    settleManualCheck('downloading', info.version);
    sendStatus({
      phase: 'available',
      version: info.version,
      ...(isMandatoryPending ? { isMandatory: true } : {}),
    });
  });

  updater.on('download-progress', (progress) => {
    if (!isFeedTrusted) {
      return;
    }
    sendStatus({
      phase: 'downloading',
      percent: Math.round(progress.percent),
      ...(isMandatoryPending ? { isMandatory: true } : {}),
    });
  });

  updater.on('update-downloaded', (info) => {
    installerGeneration += 1;
    const generation = installerGeneration;
    hasDownloaded = false;
    isInstallerAuthorized = false;
    // A rejection and a failed verification are the same outcome to a user, so
    // they share one path: the installer stays unauthorized and the only route
    // that can run it refuses.
    const rejectDownload = (reason: string) => {
      if (generation !== installerGeneration) {
        return;
      }
      logger.error(`Downloaded update rejected: ${reason}`);
      if (isMandatoryPending) {
        sendStatus({ phase: 'failed', isMandatory: true, failure: 'download' });
      }
    };

    const authorize = async () => {
      try {
        const verification = await verifyInstaller(info.downloadedFile);
        if (generation !== installerGeneration) {
          return;
        }
        if (!verification.valid) {
          rejectDownload(
            verification.reason || 'Authenticode verification failed',
          );
          return;
        }
        // Authenticate the selected bytes even for cached or SHA-256-only
        // downloads. Linux keeps trusting its own maker's key, never Windows'.
        const feed = isLinux
          ? await verifyDownloadedUpdateFeed(
              info,
              info.downloadedFile,
              LINUX_UPDATE_FEED_KEYS,
            )
          : await verifyDownloadedUpdateFeed(info, info.downloadedFile);
        if (generation !== installerGeneration) {
          return;
        }
        if (!feed.valid) {
          rejectDownload(feed.reason || 'the update feed is not trusted');
          return;
        }

        hasDownloaded = true;
        isInstallerAuthorized = true;
        sendStatus({
          phase: 'ready',
          version: info.version,
          ...(isMandatoryPending ? { isMandatory: true } : {}),
        });
      } catch (error) {
        rejectDownload(
          `Authenticode verification failed (${(error as Error).message})`,
        );
      }
    };

    return authorize().catch(() => undefined);
  });

  updater.on('error', (error) => {
    if (isInstalling) {
      isInstalling = false;
      logger.error(
        `The update installer did not start: ${(error as Error).message}`,
      );
      if (isMandatoryPending) {
        sendStatus({ phase: 'failed', isMandatory: true, failure: 'install' });
      }
      return;
    }
    logger.info('Update check failed', error);
    settleManualCheck('failed');
    if (isMandatoryPending && !hasDownloaded) {
      sendStatus({ phase: 'failed', isMandatory: true, failure: 'download' });
    }
  });

  const checkForUpdates = async () => {
    await updater.checkForUpdates();
  };

  /**
   * A check the user asked for, which owes them an answer.
   *
   * The flag is armed before the request and disarmed by whichever event
   * answers it. A throw here — the feed is unreachable in a way that
   * rejects rather than emitting 'error' — is
   * itself an answer, so it settles the check before propagating.
   */
  const checkNow = async () => {
    isManualCheckPending = true;
    // An explicit check counts as a check: without this the next wake event
    // would fire another one seconds later for no reason.
    lastCheckAt = now();
    try {
      await checkForUpdates();
    } catch (error) {
      settleManualCheck('failed');
      throw error;
    }
  };

  let lastCheckAt = now();
  checkForUpdates().catch((error) => {
    logger.info('Update check could not start', error);
  });

  /**
   * Check, but only if the last one is old enough to be worth repeating.
   *
   * Called from the events that mean a person is back at the machine — see
   * the note on UPDATE_CHECK_STALE_AFTER_MS for why those and not a timer.
   * Several of them can fire together (a wake is usually followed by an
   * unlock, which is usually followed by the window being shown), so the age
   * test is what keeps three signals from becoming three requests.
   *
   * The timestamp moves before the request rather than after it, so a check
   * that is slow or that fails does not invite the next event to start
   * another one on top of it.
   */
  const checkIfDue = async () => {
    const elapsed = now() - lastCheckAt;
    if (elapsed < UPDATE_CHECK_STALE_AFTER_MS) {
      return false;
    }
    lastCheckAt = now();
    await checkForUpdates();
    return true;
  };

  if (isLinux) {
    logger.info(
      `Linux ${linuxPackage} updates enabled from GitHub Releases: ${LINUX_GITHUB_UPDATE_FEED.owner}/${LINUX_GITHUB_UPDATE_FEED.repo}`,
    );
  } else {
    logger.info(
      isBridge
        ? `Bridge build: moving onto the signed line from ${updateUrl}${SIGNED_UPDATE_CHANNEL}.yml, signed by "${expectedPublisher}"`
        : `Signed updates enabled from ${updateUrl}${SIGNED_UPDATE_CHANNEL}.yml`,
    );
  }

  return {
    quitAndInstall(isSilent, isForceRunAfter) {
      if (!isInstallerAuthorized) {
        throw new Error(
          'The downloaded installer has not passed release-channel verification.',
        );
      }
      if (isLinux) {
        // On Linux the install runs inside this call — the package manager
        // behind the desktop's password prompt, or the AppImage moved over
        // its own file — and electron-updater quits only afterwards, on the
        // next turn. A refused prompt fails it here, raising `error` before
        // the call returns; the quit flag is armed only once it has worked,
        // or a cancelled password would leave the app quitting on the next
        // close of its window instead of going to the tray.
        isInstalling = true;
        updater.quitAndInstall(isSilent, isForceRunAfter);
        if (!isInstalling) {
          throw new Error('The update could not be installed.');
        }
        beforeQuit?.();
        return;
      }
      // Arm the tray's "real quit" flag before app.quit() runs — otherwise the
      // window's close handler cancels the exit and the detached installer
      // fails to replace a still-open executable. See the note on
      // `beforeQuit` in IReleaseAutoUpdateOptions above.
      beforeQuit?.();
      isInstalling = true;
      updater.quitAndInstall(isSilent, isForceRunAfter);
    },
    isReadyToInstall: () => isInstallerAuthorized,
    installsUnattended: linuxPackage !== 'deb',
    checkNow,
    checkIfDue,
  };
};
