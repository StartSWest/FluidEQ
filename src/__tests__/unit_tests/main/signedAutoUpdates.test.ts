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

import type { NsisUpdater } from 'electron-updater';
import { verifyAuthenticodePublisher } from '../../../main/authenticode';
import {
  IReleaseAutoUpdateOptions,
  setUpReleaseAutoUpdates,
} from '../../../main/signedAutoUpdates';
import * as updateFeed from '../../../main/updateFeedSignature';
import {
  SIGNED_UPDATE_FEED_URL,
  bridgeVersionOf,
} from '../../../common/updateChannel';

const CURRENT_EXE = 'C:\\Program Files\\FluidEQ\\FluidEQ.exe';
const OFFICIAL_PUBLISHER = 'Ivan Carmenates Garcia';
const UPDATE_URL = 'https://updates.fluideq.example/releases/';

const makeHarness = () => {
  const listeners = new Map<string, (...args: any[]) => void>();
  const updater = {
    addAuthHeader: jest.fn(),
    checkForUpdates: jest.fn().mockResolvedValue(null),
    logger: undefined,
    on: jest.fn((event: string, listener: (...args: any[]) => void) => {
      listeners.set(event, listener);
      return updater;
    }),
    quitAndInstall: jest.fn(),
    setFeedURL: jest.fn(),
    verifyUpdateCodeSignature: jest.fn(),
  } as unknown as NsisUpdater;
  const logger = { error: jest.fn(), info: jest.fn(), warn: jest.fn() };
  const loadUpdater = jest.fn(() => updater);
  // A clock the test moves by hand. There is no timer in the module under
  // test, so ageing a check means moving this, not waiting.
  let clock = 1_000_000;
  const now = () => clock;
  const advance = (ms: number) => {
    clock += ms;
  };
  const verifyPublisher = jest.fn().mockResolvedValue({ valid: true });
  const verifyUnsigned = jest.fn().mockResolvedValue({ valid: true });

  const options: IReleaseAutoUpdateOptions = {
    executablePath: CURRENT_EXE,
    isPackaged: true,
    loadUpdater,
    logger,
    platform: 'win32',
    publisherName: OFFICIAL_PUBLISHER,
    isBridge: false,
    now,
    sendStatus: jest.fn(),
    updateUrl: UPDATE_URL,
    verifyPublisher,
    verifyUnsigned,
  };

  return {
    listeners,
    loadUpdater,
    logger,
    options,
    advance,
    now,
    updater,
    verifyPublisher,
    verifyUnsigned,
  };
};

/** A feed signed by the maker's key, but where a case says otherwise. */
let signedFeed: jest.SpyInstance;
beforeEach(() => {
  signedFeed = jest
    .spyOn(updateFeed, 'verifyUpdateFeedSignature')
    .mockReturnValue({ valid: true });
});
afterEach(() => signedFeed.mockRestore());

describe('a release whose feed the maker did not sign', () => {
  it('is not offered, nor taken at its word that it must be installed', async () => {
    signedFeed.mockRestore();
    const harness = makeHarness();
    const onManualCheckResult = jest.fn();
    const controller = await setUpReleaseAutoUpdates({
      ...harness.options,
      onManualCheckResult,
    });
    await controller?.checkNow();
    harness.listeners.get('update-available')?.({
      version: '99.0.0',
      files: [{ sha512: 'somebody else’s' }],
      vendor: { fluidEqMandatoryUpdate: 'required' },
    });
    harness.listeners.get('download-progress')?.({ percent: 40 });
    await harness.listeners.get('update-downloaded')?.({
      version: '99.0.0',
      downloadedFile: 'C:\\Temp\\FluidEQ-Setup.exe',
    });
    // Authenticode answers valid here; the feed, asked after it, refuses.
    await harness.verifyPublisher.mock.results[1]?.value;
    await Promise.resolve();

    expect(harness.options.sendStatus).not.toHaveBeenCalled();
    expect(onManualCheckResult).toHaveBeenCalledWith('failed', undefined);
    expect(controller?.isReadyToInstall()).toBe(false);
  });
});

describe('current executable update authorization', () => {
  it.each([
    ['development', { isPackaged: false }],
    ['macOS', { platform: 'darwin' as NodeJS.Platform }],
    // The unpacked folder: neither the AppImage nor the .deb, so nothing
    // could install an update over it.
    ['Linux copy from no package', { platform: 'linux' as NodeJS.Platform }],
    // A build from source or the weekly cold build: nothing pinned.
    ['missing publisher', { publisherName: '' }],
    ['bridge with no publisher', { publisherName: '', isBridge: true }],
    ['non-HTTPS feed', { updateUrl: 'http://updates.example.com/' }],
  ])(
    'does not initialize or check the updater for a %s build',
    async (_, patch) => {
      const harness = makeHarness();

      await setUpReleaseAutoUpdates({ ...harness.options, ...patch });

      expect(harness.loadUpdater).not.toHaveBeenCalled();
      expect(harness.updater.checkForUpdates).not.toHaveBeenCalled();
    },
  );

  it.each([
    ['unsigned', 'Windows reported signature status NotSigned'],
    ['wrong publisher', 'executable publisher is "Somebody Else"'],
    ['unverifiable', 'Authenticode verification could not be completed'],
  ])('fails closed when the current executable is %s', async (_, reason) => {
    const harness = makeHarness();
    harness.verifyPublisher.mockResolvedValue({ valid: false, reason });

    const result = await setUpReleaseAutoUpdates(harness.options);

    expect(result).toBeUndefined();
    expect(harness.loadUpdater).not.toHaveBeenCalled();
    expect(harness.updater.checkForUpdates).not.toHaveBeenCalled();
    expect(harness.logger.warn).toHaveBeenCalledWith(
      expect.stringContaining(reason),
    );
  });

  it('enables only the generic HTTPS feed for the official build', async () => {
    const harness = makeHarness();

    const result = await setUpReleaseAutoUpdates(harness.options);

    // A controller, not the updater itself. Handing the raw updater back would
    // hand out `quitAndInstall` unguarded, and installing is the one thing that
    // must stay behind the verification the controller performs.
    expect(result).toEqual({
      checkIfDue: expect.any(Function),
      checkNow: expect.any(Function),
      installsUnattended: true,
      isReadyToInstall: expect.any(Function),
      quitAndInstall: expect.any(Function),
    });
    expect(harness.verifyPublisher).toHaveBeenCalledWith(
      CURRENT_EXE,
      OFFICIAL_PUBLISHER,
    );
    expect(harness.updater.setFeedURL).toHaveBeenCalledWith({
      provider: 'generic',
      url: UPDATE_URL,
      channel: 'signed',
    });
    expect(harness.verifyUnsigned).not.toHaveBeenCalled();
    expect(harness.updater.checkForUpdates).toHaveBeenCalledTimes(1);
  });

  it('reads the public feed when no test feed is compiled in', async () => {
    const harness = makeHarness();

    await setUpReleaseAutoUpdates({ ...harness.options, updateUrl: '' });

    expect(harness.updater.setFeedURL).toHaveBeenCalledWith({
      provider: 'generic',
      url: SIGNED_UPDATE_FEED_URL,
      channel: 'signed',
    });
    // Never latest.yml: that name carries the bridge for 2.4.x copies.
    expect(SIGNED_UPDATE_FEED_URL).toBe(
      'https://github.com/StartSWest/FluidEQ/releases/latest/download/',
    );
  });
});

describe('checking without a timer, and on demand', () => {
  const FOUR_HOURS = 4 * 60 * 60 * 1000;

  it('does not check again while the last one is still fresh', async () => {
    const harness = makeHarness();
    const controller = await setUpReleaseAutoUpdates(harness.options);
    expect(harness.updater.checkForUpdates).toHaveBeenCalledTimes(1);

    harness.advance(FOUR_HOURS - 1);

    await expect(controller?.checkIfDue()).resolves.toBe(false);
    expect(harness.updater.checkForUpdates).toHaveBeenCalledTimes(1);
  });

  it('checks once the last one has gone stale', async () => {
    const harness = makeHarness();
    const controller = await setUpReleaseAutoUpdates(harness.options);

    harness.advance(FOUR_HOURS);

    await expect(controller?.checkIfDue()).resolves.toBe(true);
    expect(harness.updater.checkForUpdates).toHaveBeenCalledTimes(2);
  });

  it('collapses a burst of wake signals into one request', async () => {
    const harness = makeHarness();
    const controller = await setUpReleaseAutoUpdates(harness.options);
    harness.advance(FOUR_HOURS);

    // A wake is followed by an unlock is followed by the window being shown,
    // all within a second or two. That must be one check, not three.
    await controller?.checkIfDue();
    await controller?.checkIfDue();
    await controller?.checkIfDue();

    expect(harness.updater.checkForUpdates).toHaveBeenCalledTimes(2);
  });

  it('counts an explicit check, so a wake right after it does nothing', async () => {
    const harness = makeHarness();
    const controller = await setUpReleaseAutoUpdates(harness.options);
    harness.advance(FOUR_HOURS);

    await controller?.checkNow();
    expect(harness.updater.checkForUpdates).toHaveBeenCalledTimes(2);

    await expect(controller?.checkIfDue()).resolves.toBe(false);
    expect(harness.updater.checkForUpdates).toHaveBeenCalledTimes(2);
  });

  it('measures elapsed time, so sleeping through the window still checks on wake', async () => {
    const harness = makeHarness();
    const controller = await setUpReleaseAutoUpdates(harness.options);

    // A timer would not have fired at all across a suspend; a clock
    // comparison sees the whole three days the lid was shut.
    harness.advance(3 * 24 * 60 * 60 * 1000);

    await expect(controller?.checkIfDue()).resolves.toBe(true);
    expect(harness.updater.checkForUpdates).toHaveBeenCalledTimes(2);
  });

  it('checkNow runs an extra update check on demand', async () => {
    const harness = makeHarness();

    const result = await setUpReleaseAutoUpdates(harness.options);
    // The startup check has already fired.
    expect(harness.updater.checkForUpdates).toHaveBeenCalledTimes(1);

    await result?.checkNow();

    expect(harness.updater.checkForUpdates).toHaveBeenCalledTimes(2);
  });

  it('arms beforeQuit before handing off to electron-updater', async () => {
    const harness = makeHarness();
    const beforeQuit = jest.fn();
    const controller = await setUpReleaseAutoUpdates({
      ...harness.options,
      beforeQuit,
    });
    if (!controller) {
      throw new Error('setUpReleaseAutoUpdates returned no controller');
    }

    // Simulate the download reaching authorized state so quitAndInstall does
    // not throw the verification error. The build trusts a real feed key now,
    // and this made-up download carries no signature; the signature has its
    // own tests below, and this one is about the order of the quit.
    const verifyFeed = jest
      .spyOn(updateFeed, 'verifyDownloadedUpdateFeed')
      .mockResolvedValue({ valid: true });
    await harness.listeners.get('update-downloaded')?.({
      downloadedFile: 'C:\\Temp\\FluidEQ-Setup.exe',
      version: '1.3.2',
    });
    verifyFeed.mockRestore();

    controller.quitAndInstall(false, true);

    expect(beforeQuit).toHaveBeenCalledTimes(1);
    expect(harness.updater.quitAndInstall).toHaveBeenCalledTimes(1);
    // Ordering: beforeQuit must fire strictly before the underlying updater is
    // told to quit — otherwise the tray flag is not set when the close handler
    // runs, and the exit is cancelled.
    const beforeOrder = beforeQuit.mock.invocationCallOrder[0];
    const quitOrder = (harness.updater.quitAndInstall as jest.Mock).mock
      .invocationCallOrder[0];
    expect(beforeOrder).toBeLessThan(quitOrder);
  });

  it('tells the caller when a manual check finds nothing', async () => {
    const harness = makeHarness();
    const onManualCheckResult = jest.fn();
    const controller = await setUpReleaseAutoUpdates({
      ...harness.options,
      onManualCheckResult,
    });

    await controller?.checkNow();
    harness.listeners.get('update-not-available')?.({ version: '1.3.1' });

    expect(onManualCheckResult).toHaveBeenCalledWith('up-to-date', undefined);
  });

  // THE NEGATIVE CONTROL FOR THE TEST ABOVE. Without it, an implementation
  // that reported every 'update-not-available' — including the four-hourly
  // ones nobody asked about — would pass the positive test and toast the user
  // six times a day.
  it('stays silent when a periodic check finds nothing', async () => {
    const harness = makeHarness();
    const onManualCheckResult = jest.fn();
    await setUpReleaseAutoUpdates({
      ...harness.options,
      onManualCheckResult,
    });

    // No checkNow: this is the startup check and the scheduled ones.
    harness.listeners.get('update-not-available')?.({ version: '1.3.1' });

    expect(onManualCheckResult).not.toHaveBeenCalled();
  });

  it('reports the version when a manual check starts a download', async () => {
    const harness = makeHarness();
    const onManualCheckResult = jest.fn();
    const controller = await setUpReleaseAutoUpdates({
      ...harness.options,
      onManualCheckResult,
    });

    await controller?.checkNow();
    harness.listeners.get('update-available')?.({ version: '1.3.3' });

    expect(onManualCheckResult).toHaveBeenCalledWith('downloading', '1.3.3');
  });

  it('reports a manual check that errors', async () => {
    const harness = makeHarness();
    const onManualCheckResult = jest.fn();
    const controller = await setUpReleaseAutoUpdates({
      ...harness.options,
      onManualCheckResult,
    });

    await controller?.checkNow();
    harness.listeners.get('error')?.(new Error('feed unreachable'));

    expect(onManualCheckResult).toHaveBeenCalledWith('failed', undefined);
  });

  it('reports a manual check whose request rejects outright', async () => {
    const harness = makeHarness();
    const onManualCheckResult = jest.fn();
    const controller = await setUpReleaseAutoUpdates({
      ...harness.options,
      onManualCheckResult,
    });
    // AFTER setup, or the startup check consumes the rejection and this test
    // silently exercises nothing — which is exactly what it did at first.
    (harness.updater.checkForUpdates as jest.Mock).mockRejectedValueOnce(
      new Error('DNS failure'),
    );

    await expect(controller?.checkNow()).rejects.toThrow('DNS failure');

    expect(onManualCheckResult).toHaveBeenCalledWith('failed', undefined);
  });

  it('answers each manual check once, not once per later event', async () => {
    const harness = makeHarness();
    const onManualCheckResult = jest.fn();
    const controller = await setUpReleaseAutoUpdates({
      ...harness.options,
      onManualCheckResult,
    });

    await controller?.checkNow();
    harness.listeners.get('update-not-available')?.({ version: '1.3.1' });
    // A later periodic cycle must not re-answer a question already answered.
    harness.listeners.get('update-not-available')?.({ version: '1.3.1' });
    harness.listeners.get('error')?.(new Error('unrelated later failure'));

    expect(onManualCheckResult).toHaveBeenCalledTimes(1);
  });

  it('does not call beforeQuit when the installer is unauthorized', async () => {
    const harness = makeHarness();
    const beforeQuit = jest.fn();
    const controller = await setUpReleaseAutoUpdates({
      ...harness.options,
      beforeQuit,
    });
    if (!controller) {
      throw new Error('setUpReleaseAutoUpdates returned no controller');
    }

    expect(() => controller.quitAndInstall(false, true)).toThrow(
      /release-channel verification/,
    );
    expect(beforeQuit).not.toHaveBeenCalled();
    expect(harness.updater.quitAndInstall).not.toHaveBeenCalled();
  });
});

describe('the update feed signature', () => {
  // Whoever can publish a release must not be able to ship an installer of
  // their own: a download whose feed the maker's key does not verify is never
  // authorized, however its Authenticode check went.
  it('never authorizes a download whose feed is not signed by a trusted key', async () => {
    const verifyFeed = jest
      .spyOn(updateFeed, 'verifyDownloadedUpdateFeed')
      .mockResolvedValue({
        valid: false,
        reason: 'the update feed is not signed',
      });
    try {
      const harness = makeHarness();
      const controller = await setUpReleaseAutoUpdates(harness.options);
      if (!controller) {
        throw new Error('setUpReleaseAutoUpdates returned no controller');
      }
      await harness.listeners.get('update-downloaded')?.({
        downloadedFile: 'C:/Temp/FluidEQ-Setup.exe',
        version: '1.3.2',
      });

      expect(verifyFeed).toHaveBeenCalled();
      expect(harness.logger.error).toHaveBeenCalledWith(
        expect.stringContaining('the update feed is not signed'),
      );
      expect(() => controller.quitAndInstall(false, true)).toThrow(
        /release-channel verification/,
      );
      expect(harness.updater.quitAndInstall).not.toHaveBeenCalled();
    } finally {
      verifyFeed.mockRestore();
    }
  });
});

describe('downloaded installer verification', () => {
  it('returns an error for an installer signed by the wrong publisher', async () => {
    const harness = makeHarness();
    harness.verifyPublisher.mockImplementation(async (executablePath) =>
      executablePath === CURRENT_EXE
        ? { valid: true }
        : { valid: false, reason: 'wrong official publisher' },
    );
    await setUpReleaseAutoUpdates(harness.options);

    await expect(
      harness.updater.verifyUpdateCodeSignature(
        ['forged metadata publisher'],
        'C:\\Temp\\FluidEQ-Setup.exe',
      ),
    ).resolves.toBe('wrong official publisher');
    expect(harness.verifyPublisher).toHaveBeenLastCalledWith(
      'C:\\Temp\\FluidEQ-Setup.exe',
      OFFICIAL_PUBLISHER,
    );
  });

  it('accepts an installer only when the pinned publisher verifies', async () => {
    const harness = makeHarness();
    await setUpReleaseAutoUpdates(harness.options);

    await expect(
      harness.updater.verifyUpdateCodeSignature(
        [OFFICIAL_PUBLISHER],
        'C:\\Temp\\FluidEQ-Setup.exe',
      ),
    ).resolves.toBeNull();
  });
});

describe('the bridge from unsigned 2.4.x onto the signed line', () => {
  const bridge = () => {
    const harness = makeHarness();
    // The bridge's own executable is unsigned; only a signed installer moves on.
    harness.verifyPublisher.mockImplementation(async (executablePath) =>
      executablePath === CURRENT_EXE
        ? {
            valid: false,
            reason: 'Windows reported signature status NotSigned',
          }
        : { valid: true },
    );
    return { harness, options: { ...harness.options, isBridge: true } };
  };

  it('runs unsigned and reads the signed feed', async () => {
    const { harness, options } = bridge();

    const controller = await setUpReleaseAutoUpdates(options);

    expect(controller).toBeDefined();
    expect(harness.verifyUnsigned).toHaveBeenCalledWith(CURRENT_EXE);
    expect(harness.verifyPublisher).not.toHaveBeenCalledWith(
      CURRENT_EXE,
      expect.anything(),
    );
    expect(harness.updater.setFeedURL).toHaveBeenCalledWith({
      provider: 'generic',
      url: UPDATE_URL,
      channel: 'signed',
    });
    expect(harness.updater.checkForUpdates).toHaveBeenCalledTimes(1);
  });

  it('turns itself off when it is not the unsigned build it says it is', async () => {
    const { harness, options } = bridge();
    harness.verifyUnsigned.mockResolvedValue({
      valid: false,
      reason: 'executable is signed by "Somebody Else"',
    });

    expect(await setUpReleaseAutoUpdates(options)).toBeUndefined();
    expect(harness.loadUpdater).not.toHaveBeenCalled();
  });

  it('accepts an installer only when the pinned publisher verifies it', async () => {
    const { harness, options } = bridge();
    await setUpReleaseAutoUpdates(options);

    await expect(
      harness.updater.verifyUpdateCodeSignature(
        [],
        'C:/Temp/FluidEQ-Setup-2.5.0.exe',
      ),
    ).resolves.toBeNull();
    expect(harness.verifyPublisher).toHaveBeenLastCalledWith(
      'C:/Temp/FluidEQ-Setup-2.5.0.exe',
      OFFICIAL_PUBLISHER,
    );
  });

  it.each([
    ['unsigned', 'Windows reported signature status NotSigned'],
    ['signed by somebody else', 'executable publisher is "Somebody Else"'],
  ])('never installs an installer that is %s', async (_, reason) => {
    const { harness, options } = bridge();
    harness.verifyPublisher.mockResolvedValue({ valid: false, reason });
    harness.verifyUnsigned.mockResolvedValue({ valid: true });
    const controller = await setUpReleaseAutoUpdates(options);
    if (!controller) {
      throw new Error('setUpReleaseAutoUpdates returned no controller');
    }

    await expect(
      harness.updater.verifyUpdateCodeSignature([], 'C:/Temp/x.exe'),
    ).resolves.toBe(reason);
    await harness.listeners.get('update-downloaded')?.({
      downloadedFile: 'C:/Temp/x.exe',
      version: '2.5.0',
    });

    expect(controller.isReadyToInstall()).toBe(false);
    expect(() => controller.quitAndInstall(true, true)).toThrow(
      /release-channel verification/,
    );
    expect(harness.updater.quitAndInstall).not.toHaveBeenCalled();
  });
});

describe('Windows Authenticode results', () => {
  const validSignature = {
    path: CURRENT_EXE,
    simpleName: OFFICIAL_PUBLISHER,
    status: 'Valid',
    subject: `CN=${OFFICIAL_PUBLISHER}`,
  };

  it('accepts an exact publisher match from a valid Windows signature', async () => {
    await expect(
      verifyAuthenticodePublisher(
        CURRENT_EXE,
        OFFICIAL_PUBLISHER,
        async () => validSignature,
      ),
    ).resolves.toEqual({ valid: true });
  });

  it('rejects an unsigned executable', async () => {
    const result = await verifyAuthenticodePublisher(
      CURRENT_EXE,
      OFFICIAL_PUBLISHER,
      async () => ({ ...validSignature, status: 'NotSigned' }),
    );
    expect(result).toEqual({
      valid: false,
      reason: expect.stringContaining('NotSigned'),
    });
  });

  it('rejects a valid signature from the wrong publisher', async () => {
    const result = await verifyAuthenticodePublisher(
      CURRENT_EXE,
      OFFICIAL_PUBLISHER,
      async () => ({ ...validSignature, simpleName: 'Somebody Else' }),
    );
    expect(result).toEqual({
      valid: false,
      reason: expect.stringContaining('Somebody Else'),
    });
  });

  it('rejects when Windows verification cannot run', async () => {
    const result = await verifyAuthenticodePublisher(
      CURRENT_EXE,
      OFFICIAL_PUBLISHER,
      async () => {
        throw new Error('PowerShell unavailable');
      },
    );
    expect(result).toEqual({
      valid: false,
      reason: expect.stringContaining('could not be completed'),
    });
  });
});

/**
 * The mandatory dialog stays on "Installing…" until something says otherwise;
 * it used to give up after twenty seconds on a clock. What says otherwise is
 * the updater's own `error` once the installer has been handed over, and it
 * has to arrive as the install failing — not as a download, which offers the
 * wrong way out, and not as nothing at all.
 */
describe('an installer that does not start', () => {
  const readyMandatory = async () => {
    const harness = makeHarness();
    const controller = await setUpReleaseAutoUpdates(harness.options);
    if (!controller) {
      throw new Error('setUpReleaseAutoUpdates returned no controller');
    }
    harness.listeners.get('update-available')?.({
      version: '1.3.2',
      vendor: { fluidEqMandatoryUpdate: 'required' },
    });
    const verifyFeed = jest
      .spyOn(updateFeed, 'verifyDownloadedUpdateFeed')
      .mockResolvedValue({ valid: true });
    await harness.listeners.get('update-downloaded')?.({
      downloadedFile: 'C:\\Temp\\FluidEQ-Setup.exe',
      version: '1.3.2',
    });
    verifyFeed.mockRestore();
    return { harness, controller };
  };

  it('reports the install as failed once it was handed over', async () => {
    const { harness, controller } = await readyMandatory();

    controller.quitAndInstall(false, true);
    harness.listeners.get('error')?.(new Error('installer missing'));

    expect(harness.options.sendStatus).toHaveBeenLastCalledWith({
      phase: 'failed',
      isMandatory: true,
      failure: 'install',
    });
  });

  it('says nothing about an install for an error before the hand-over', async () => {
    // The control: the same error with no install asked for is a check
    // failing after the download, which leaves a ready installer ready.
    const { harness } = await readyMandatory();

    harness.listeners.get('error')?.(new Error('feed unreachable'));

    expect(harness.options.sendStatus).not.toHaveBeenCalledWith(
      expect.objectContaining({ phase: 'failed' }),
    );
  });
});

/**
 * Linux has no Authenticode: the feed's signature is what vouches for an
 * update there, the SHA-512 it names is what electron-updater checks the
 * download against, and a .deb's install is the desktop's password prompt.
 */
describe('updates on Linux', () => {
  // A Linux build trusts only its own list; the real one is made on the
  // machine that builds the Linux packages.
  let linuxKeys: jest.ReplaceProperty<Readonly<Record<string, string>>>;
  beforeEach(() => {
    linuxKeys = jest.replaceProperty(updateFeed, 'LINUX_UPDATE_FEED_KEYS', {
      'fluideq-linux-feed-test':
        'MCowBQYDK2VwAyEAtestOnlyNotARealPublicKey000000000=',
    });
  });
  afterEach(() => {
    linuxKeys.restore();
  });

  const onLinux = (
    harness: ReturnType<typeof makeHarness>,
    linuxPackage: 'appimage' | 'deb',
    extra: Partial<IReleaseAutoUpdateOptions> = {},
  ) =>
    setUpReleaseAutoUpdates({
      ...harness.options,
      platform: 'linux',
      linuxPackage,
      // Windows' pins, which a Linux build must ignore: GitHub is its feed.
      verifyUnsigned: jest.fn().mockResolvedValue({ valid: false }),
      ...extra,
    });

  const download = async (harness: ReturnType<typeof makeHarness>) => {
    await harness.listeners.get('update-downloaded')?.({
      downloadedFile: '/tmp/fluideq-app-updater/FluidEQ-2.2.1-amd64.deb',
      version: '2.2.1',
    });
  };

  it('takes GitHub Releases and asks Windows nothing', async () => {
    const harness = makeHarness();
    const original = harness.updater.verifyUpdateCodeSignature;

    const controller = await onLinux(harness, 'deb');

    expect(controller).toBeDefined();
    expect(harness.updater.setFeedURL).toHaveBeenCalledWith({
      provider: 'github',
      owner: 'StartSWest',
      repo: 'FluidEQ',
    });
    expect(harness.verifyPublisher).not.toHaveBeenCalled();
    expect(harness.updater.verifyUpdateCodeSignature).toBe(original);
    expect(harness.updater.checkForUpdates).toHaveBeenCalledTimes(1);
  });

  it('lets an AppImage install by itself and a .deb only when asked', async () => {
    const appImage = await onLinux(makeHarness(), 'appimage');
    const deb = await onLinux(makeHarness(), 'deb');

    expect(appImage?.installsUnattended).toBe(true);
    expect(deb?.installsUnattended).toBe(false);
  });

  it('authorizes a download whose feed the maker signed, and no other', async () => {
    const verifyFeed = jest.spyOn(updateFeed, 'verifyDownloadedUpdateFeed');
    try {
      const signed = makeHarness();
      const trusted = await onLinux(signed, 'deb');
      verifyFeed.mockResolvedValue({ valid: true });
      await download(signed);
      expect(trusted?.isReadyToInstall()).toBe(true);
      expect(signed.options.sendStatus).toHaveBeenCalledWith({
        phase: 'ready',
        version: '2.2.1',
      });

      const unsigned = makeHarness();
      const refused = await onLinux(unsigned, 'deb');
      verifyFeed.mockResolvedValue({
        valid: false,
        reason: 'the update feed is not signed',
      });
      await download(unsigned);
      expect(refused?.isReadyToInstall()).toBe(false);
      expect(unsigned.logger.error).toHaveBeenCalledWith(
        expect.stringContaining('the update feed is not signed'),
      );
    } finally {
      verifyFeed.mockRestore();
    }
  });

  it('is off in a Linux build that trusts no Linux key, whatever Windows trusts', async () => {
    linuxKeys.replaceValue({});
    const harness = makeHarness();
    expect(await onLinux(harness, 'appimage')).toBeUndefined();
    expect(harness.loadUpdater).not.toHaveBeenCalled();
  });

  it('checks a Linux feed against the Linux keys, and a Windows feed against Windows keys', async () => {
    const verifyFeed = jest
      .spyOn(updateFeed, 'verifyDownloadedUpdateFeed')
      .mockResolvedValue({ valid: true });
    try {
      const linux = makeHarness();
      await onLinux(linux, 'deb');
      await download(linux);
      expect(verifyFeed).toHaveBeenLastCalledWith(
        expect.anything(),
        '/tmp/fluideq-app-updater/FluidEQ-2.2.1-amd64.deb',
        updateFeed.LINUX_UPDATE_FEED_KEYS,
      );

      // The control: Windows' check is the one it always was, its own keys
      // by default, so a key on the Linux machine never signs for Windows.
      const windows = makeHarness();
      await setUpReleaseAutoUpdates(windows.options);
      await download(windows);
      expect(
        verifyFeed.mock.calls[verifyFeed.mock.calls.length - 1],
      ).toHaveLength(2);
    } finally {
      verifyFeed.mockRestore();
    }
  });

  const ready = async (beforeQuit: jest.Mock) => {
    const harness = makeHarness();
    const controller = await onLinux(harness, 'deb', { beforeQuit });
    if (!controller) {
      throw new Error('setUpReleaseAutoUpdates returned no controller');
    }
    const verifyFeed = jest
      .spyOn(updateFeed, 'verifyDownloadedUpdateFeed')
      .mockResolvedValue({ valid: true });
    await download(harness);
    verifyFeed.mockRestore();
    return { harness, controller };
  };

  it('arms the quit only once the install has run', async () => {
    const beforeQuit = jest.fn();
    const { harness, controller } = await ready(beforeQuit);

    controller.quitAndInstall(true, true);

    const installOrder = (harness.updater.quitAndInstall as jest.Mock).mock
      .invocationCallOrder[0];
    expect(beforeQuit.mock.invocationCallOrder[0]).toBeGreaterThan(
      installOrder,
    );
  });

  it('stays open and says so when the password prompt is refused', async () => {
    // electron-updater raises `error` inside the call when the package
    // manager fails, before it would quit.
    const beforeQuit = jest.fn();
    const { harness, controller } = await ready(beforeQuit);
    (harness.updater.quitAndInstall as jest.Mock).mockImplementation(() =>
      harness.listeners.get('error')?.(new Error('Request dismissed')),
    );

    expect(() => controller.quitAndInstall(true, true)).toThrow(
      /could not be installed/,
    );
    expect(beforeQuit).not.toHaveBeenCalled();
    expect(controller.isReadyToInstall()).toBe(true);
  });
});

describe('the bridge version', () => {
  // The semver copy electron-updater itself compares with, so this holds the
  // rule the updater applies, not a look-alike.
  // eslint-disable-next-line global-require, import/no-dynamic-require -- resolved through electron-updater on purpose
  const semver = require(
    require.resolve('semver', { paths: [require.resolve('electron-updater')] }),
  ) as {
    gt: (a: string, b: string) => boolean;
    lt: (a: string, b: string) => boolean;
  };

  it('sits above every 2.4.x and below the signed 2.5.0', () => {
    const bridge = bridgeVersionOf('2.5.0');
    expect(bridge).toBe('2.5.0-bridge');
    ['2.4.0', '2.4.1', '2.4.99'].forEach((old) => {
      expect(semver.gt(bridge, old)).toBe(true);
    });
    expect(semver.lt(bridge, '2.5.0')).toBe(true);
  });

  it('is built only from a plain release version', () => {
    expect(() => bridgeVersionOf('2.5.0-beta.1')).toThrow(/plain release/);
    expect(() => bridgeVersionOf('2.5')).toThrow(/plain release/);
  });
});
