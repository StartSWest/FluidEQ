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

Jest reads pragmas only from the file's first block comment, so it lives here
rather than in a comment of its own further down.

@jest-environment node

This file tests a main-process protocol handler, not anything DOM-shaped;
jsdom, this suite's default test environment, has no reason to run it.
*/

import path from 'path';

const handlers = new Map<string, (request: Request) => Promise<Response>>();

jest.mock('electron', () => ({
  protocol: {
    registerSchemesAsPrivileged: jest.fn(),
    handle: (
      scheme: string,
      fn: (request: Request) => Promise<Response>,
    ): void => {
      handlers.set(scheme, fn);
    },
  },
}));

// The handler serves byte ranges itself now — `net.fetch` on a `file://` URL
// answers every request with a plain 200 and no `Accept-Ranges` whatever
// headers it is given, which left every track unseekable. So the file system
// is what has to be stood in for here, not the network stack.
const FILE_SIZE = 5_000;
const statMock = jest.fn(() => Promise.resolve({ size: FILE_SIZE }));
/** Records the window each response was opened over, so a test can assert the
 * bytes actually read match the range that was promised in the headers. */
const readRanges: { start?: number; end?: number }[] = [];

jest.mock('fs/promises', () => ({
  stat: (...args: unknown[]) => statMock(...(args as [])),
}));

jest.mock('fs', () => ({
  createReadStream: (
    _path: string,
    options?: { start: number; end: number },
  ) => {
    readRanges.push({ start: options?.start, end: options?.end });
    const { Readable } = jest.requireActual('stream');
    const length =
      options === undefined ? FILE_SIZE : options.end - options.start + 1;
    return Readable.from([Buffer.alloc(Math.max(0, length))]);
  },
}));

/**
 * What main answers when a row asks for a cover's smaller picture: the file it
 * made, or nothing when there is no cover to make it from. The cover's own
 * path stays the real `artworkPath`.
 */
const mockEnsureSized = jest.fn<
  Promise<string | undefined>,
  [string, string, string]
>(() => Promise.resolve(undefined));

jest.mock('../../../main/library/libraryArtwork', () => ({
  ...jest.requireActual('../../../main/library/libraryArtwork'),
  ensureSizedArtwork: (dir: string, id: string, size: string) =>
    mockEnsureSized(dir, id, size),
}));

// eslint-disable-next-line import/first -- the mock must be installed first
// eslint-disable-next-line import/first
import {
  keptPictureUrl,
  LIBRARY_MEDIA_SCHEME,
  libraryMediaUrl,
  librarySizedArtUrl,
} from '../../../common/library/mediaUrl';
// eslint-disable-next-line import/first
import { artworkPath } from '../../../main/library/libraryArtwork';
// eslint-disable-next-line import/first
import {
  handleLibraryMedia,
  registerPrivilegedSchemes,
} from '../../../main/library/libraryProtocol';
// eslint-disable-next-line import/first
import { trackIdForPath } from '../../../main/library/libraryScanner';

beforeEach(() => {
  handlers.clear();
  statMock.mockClear();
  mockEnsureSized.mockReset();
  mockEnsureSized.mockResolvedValue(undefined);
  readRanges.length = 0;
});

/** The file each request opened, in order. */
const opened = (): unknown[] =>
  statMock.mock.calls.map((call) => (call as unknown[])[0]);

describe('answering a fluideq-media request for an id the index no longer knows (blocker 4)', () => {
  it('logs the id and what it resolved to before answering 404', async () => {
    // Before this fix, a click on a track whose file the protocol could not
    // resolve loaded the bar, showed Play, and then did nothing forever --
    // with no message on screen and no line in the log to start a bug report
    // from. This is the positive control for that: proof the log line
    // actually carries the id, not just proof a 404 came back (a bare
    // `expect(response.status).toBe(404)` would pass identically whether or
    // not anything was ever logged).
    const consoleError = jest
      .spyOn(console, 'error')
      .mockImplementation(() => undefined);
    handleLibraryMedia({
      userDataDir: 'C:\\unused',
      getTrackPath: () => undefined,
    });
    const handler = handlers.get(LIBRARY_MEDIA_SCHEME);
    const id = trackIdForPath('C:\\Music\\gone.mp3');
    const request = new Request(libraryMediaUrl('track', id));

    const response = await handler?.(request);

    expect(response?.status).toBe(404);
    expect(statMock).not.toHaveBeenCalled();
    expect(
      consoleError.mock.calls.some((call) => String(call[0]).includes(id)),
    ).toBe(true);
    consoleError.mockRestore();
  });

  it('serves a known track instead, right beside the refusal above', async () => {
    // The positive control the refusal test itself needs: proof the same
    // handler, given an id the index actually has, really does open the file
    // rather than refusing every id alike.
    const trackPath = 'C:\\Music\\known.mp3';
    const id = trackIdForPath(trackPath);
    handleLibraryMedia({
      userDataDir: 'C:\\unused',
      getTrackPath: (asked) => (asked === id ? trackPath : undefined),
    });
    const handler = handlers.get(LIBRARY_MEDIA_SCHEME);
    const request = new Request(libraryMediaUrl('track', id));

    const response = await handler?.(request);

    expect(response?.status).toBe(200);
    expect(statMock).toHaveBeenCalledTimes(1);
    // `Accept-Ranges` on the plain response is what tells the element it may
    // ask for a range at all. Without it Chromium never sends one, never
    // marks the resource seekable, and `currentTime` assignments reset the
    // playhead to zero instead of moving it.
    expect(response?.headers.get('accept-ranges')).toBe('bytes');
    expect(response?.headers.get('content-length')).toBe(String(FILE_SIZE));
    expect(response?.headers.get('content-type')).toBe('audio/mpeg');
    /**
     * What makes the audio audible to Web Audio rather than merely playable.
     *
     * This scheme is a different origin from the renderer's page, so without
     * an allow-origin header the media is tainted — and Chromium's rule for
     * tainted media is that a `MediaElementAudioSourceNode` built on it emits
     * silence while the element goes on decoding. Measured in the running
     * window: the element was `paused: false` at 109.8s of 199s, volume 1,
     * unmuted, and an analyser on the source node read -Infinity dB.
     */
    expect(response?.headers.get('access-control-allow-origin')).toBe('*');
  });

  it('answers a Range request with 206 and the window it promised', async () => {
    // This is what makes a seek a seek. Measured in the running window before
    // it: mid-song, `buffered.end = 165.43` and `duration = 210.55` but
    // `seekable.end = 0` — assigning `currentTime` to a resource with an
    // empty seekable range does not move the playhead, it resets it, which is
    // the "it jumps back to the start" this was reported as. Delegating to
    // `net.fetch` could never fix it: on a `file://` URL it answers 200 with
    // no `Accept-Ranges` whatever headers it is handed.
    const trackPath = 'C:\\Music\\seekable.mp3';
    const id = trackIdForPath(trackPath);
    handleLibraryMedia({
      userDataDir: 'C:\\unused',
      getTrackPath: (asked) => (asked === id ? trackPath : undefined),
    });
    const handler = handlers.get(LIBRARY_MEDIA_SCHEME);

    const ranged = await handler?.(
      new Request(libraryMediaUrl('track', id), {
        headers: { Range: 'bytes=4096-' },
      }),
    );

    expect(ranged?.status).toBe(206);
    expect(ranged?.headers.get('content-range')).toBe(
      `bytes 4096-${FILE_SIZE - 1}/${FILE_SIZE}`,
    );
    expect(ranged?.headers.get('content-length')).toBe(
      String(FILE_SIZE - 4096),
    );
    // The bytes actually opened match the window promised in the headers. A
    // handler that returned the right headers over the whole file would look
    // correct here and hand the element the wrong audio.
    expect(readRanges).toEqual([{ start: 4096, end: FILE_SIZE - 1 }]);
    // The 206 needs it as much as the 200: every request after the first is a
    // range, so allowing only the opening response would taint the media a
    // second into playback.
    expect(ranged?.headers.get('access-control-allow-origin')).toBe('*');
    expect(ranged?.headers.get('access-control-expose-headers')).toContain(
      'Content-Range',
    );

    // The other half of the discrimination: a request with no Range must get
    // the whole file and a 200. A handler that always answered 206 would
    // satisfy every assertion above and break the first load of every track.
    readRanges.length = 0;
    const plain = await handler?.(new Request(libraryMediaUrl('track', id)));

    expect(plain?.status).toBe(200);
    expect(plain?.headers.get('content-range')).toBeNull();
    expect(readRanges).toEqual([{ start: undefined, end: undefined }]);
  });
});

const USER_DATA = 'C:\\data';

describe('serving a cover', () => {
  const ART_ID = 'a1b2c3d4';
  const coverPath = (): string => {
    const resolved = artworkPath(USER_DATA, ART_ID);
    if (resolved === undefined) {
      throw new Error('expected artworkPath to resolve for a valid hex id');
    }
    return resolved;
  };

  it('serves a smaller picture main made, and the cover where it could not', async () => {
    const smallPath = 'C:\\data\\library-art\\small\\a1b2c3d4.jpg';
    mockEnsureSized.mockResolvedValueOnce(smallPath);
    handleLibraryMedia({
      userDataDir: USER_DATA,
      getTrackPath: () => undefined,
    });
    const handler = handlers.get(LIBRARY_MEDIA_SCHEME);

    const made = await handler?.(
      new Request(librarySizedArtUrl(ART_ID, 'small')),
    );
    expect(made?.status).toBe(200);
    expect(mockEnsureSized).toHaveBeenCalledWith(USER_DATA, ART_ID, 'small');
    expect(opened()).toEqual([smallPath]);

    // Nothing could be made (no cover to make it from, one that will not
    // decode): the row still gets a picture, the cover itself.
    statMock.mockClear();
    const fallback = await handler?.(
      new Request(librarySizedArtUrl(ART_ID, 'medium')),
    );
    expect(fallback?.status).toBe(200);
    expect(mockEnsureSized).toHaveBeenLastCalledWith(
      USER_DATA,
      ART_ID,
      'medium',
    );
    expect(opened()).toEqual([coverPath()]);
    expect(fallback?.headers.get('content-type')).toBe('image/jpeg');

    // A cover asked for without a size never makes one.
    mockEnsureSized.mockClear();
    statMock.mockClear();
    await handler?.(new Request(libraryMediaUrl('art', ART_ID)));
    expect(mockEnsureSized).not.toHaveBeenCalled();
    expect(opened()).toEqual([coverPath()]);
  });
});

describe("serving a kept picture of the gallery's or the Store's", () => {
  it('opens the file on the shelf the address names', async () => {
    const name = 'ab'.repeat(32);
    handleLibraryMedia({
      userDataDir: USER_DATA,
      getTrackPath: () => undefined,
    });
    const handler = handlers.get(LIBRARY_MEDIA_SCHEME);
    const gallery = await handler?.(
      new Request(keptPictureUrl('gallery', name)),
    );
    await handler?.(new Request(keptPictureUrl('looks', name)));
    expect(gallery?.status).toBe(200);
    expect(gallery?.headers.get('content-type')).toBe('image/webp');
    expect(opened()).toEqual([
      path.join(USER_DATA, 'gallery-pictures', `${name}.webp`),
      path.join(USER_DATA, 'look-pictures', `${name}.webp`),
    ]);
  });
});

describe('the Range header grammar', () => {
  it('reads the forms a media element actually sends, and refuses the rest', async () => {
    const { parseByteRange } =
      await import('../../../main/library/libraryProtocol');

    // The common one: everything from here on.
    expect(parseByteRange('bytes=100-', 1000)).toEqual({
      start: 100,
      end: 999,
    });
    // A closed window, and one that runs past the end is clamped rather than
    // refused — Chromium asks for more than it can have all the time.
    expect(parseByteRange('bytes=10-20', 1000)).toEqual({ start: 10, end: 20 });
    expect(parseByteRange('bytes=900-5000', 1000)).toEqual({
      start: 900,
      end: 999,
    });
    // A suffix range: the last N bytes, which is how some demuxers find a
    // trailer.
    expect(parseByteRange('bytes=-200', 1000)).toEqual({
      start: 800,
      end: 999,
    });

    // Everything below has to fall through to "serve the whole file", because
    // answering 206 to a request whose bounds we did not understand hands the
    // element bytes it did not ask for.
    expect(parseByteRange(null, 1000)).toBeUndefined();
    expect(parseByteRange('bytes=1000-', 1000)).toBeUndefined();
    expect(parseByteRange('bytes=50-10', 1000)).toBeUndefined();
    expect(parseByteRange('bytes=0-10, 20-30', 1000)).toBeUndefined();
    expect(parseByteRange('items=0-10', 1000)).toBeUndefined();
    expect(parseByteRange('bytes=-', 1000)).toBeUndefined();
  });
});

/**
 * The half of the CORS fix that no response header can show.
 *
 * `Access-Control-Allow-Origin` on the body is useless unless the scheme was
 * declared CORS-enabled before `app.whenReady()`, and a scheme registered
 * without it fails exactly like the header being absent: the media plays and
 * Web Audio hears silence. It also cannot be corrected at runtime, so nothing
 * short of a test catches a regression here before a user does.
 */
describe('the scheme privileges', () => {
  it('declares the scheme CORS-enabled, or Web Audio gets silence', () => {
    // eslint-disable-next-line @typescript-eslint/no-var-requires, global-require -- the electron mock is only resolvable after the mocks above have run
    const { protocol } = require('electron');
    registerPrivilegedSchemes();
    const [[[registered]]] = (protocol.registerSchemesAsPrivileged as jest.Mock)
      .mock.calls;
    expect(registered.scheme).toBe(LIBRARY_MEDIA_SCHEME);
    expect(registered.privileges.corsEnabled).toBe(true);
    // The ones that were already load-bearing, so this cannot pass by having
    // replaced the privileges wholesale.
    expect(registered.privileges.stream).toBe(true);
    expect(registered.privileges.supportFetchAPI).toBe(true);
    expect(registered.privileges.bypassCSP).toBe(false);
  });

  /**
   * The window's scripts keep their compiled code only because `file` is a
   * code-cache scheme (`fileCodeCache.ts`), and Electron takes the list in one
   * call per process — a second call elsewhere would be the bug. And nothing
   * beyond the two privileges that needs: `file` given `bypassCSP`, CORS or
   * service workers would widen what every local page may do for no reason.
   */
  it('makes file a code-cache scheme in the same one call, and nothing more', () => {
    // eslint-disable-next-line @typescript-eslint/no-var-requires, global-require -- the electron mock is only resolvable after the mocks above have run
    const { protocol } = require('electron');
    const register = protocol.registerSchemesAsPrivileged as jest.Mock;
    register.mockClear();
    registerPrivilegedSchemes();
    expect(register).toHaveBeenCalledTimes(1);
    const [[schemes]] = register.mock.calls as [
      { scheme: string; privileges: Record<string, boolean> }[],
    ][];
    expect(schemes.map((entry) => entry.scheme)).toEqual([
      LIBRARY_MEDIA_SCHEME,
      'file',
    ]);
    expect(schemes[1].privileges).toEqual({ standard: true, codeCache: true });
    // The media scheme beside it is untouched by the addition.
    expect(schemes[0].privileges.corsEnabled).toBe(true);
    expect(schemes[0].privileges.codeCache).toBeUndefined();
  });
});
