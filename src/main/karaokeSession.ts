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

import { createHash } from 'crypto';
import fs from 'fs';
import path from 'path';
import log from 'electron-log';
import {
  forgetPath,
  scheduleWrite,
  scheduleWriteOperation,
  settlePath,
} from './asyncWriter';
import { isLocalRendererPath } from './rendererPaths';
import { volumeAnswers, volumeOf } from './volumes';
import {
  IKaraokeRestoredFile,
  IKaraokeRestoredFileBytes,
  IKaraokeRestoredSession,
  IKaraokeSessionFileReference,
  IKaraokeSessionSnapshot,
} from '../common/karaoke/sessionPersistence';
import {
  KARAOKE_AUDIO_EXTENSIONS,
  KARAOKE_IMAGE_EXTENSIONS,
  KARAOKE_LYRIC_EXTENSIONS,
  KARAOKE_VIDEO_EXTENSIONS,
} from '../common/karaoke/files';
import { decodeKaraokeText } from '../common/karaoke/textEncoding';

export const KARAOKE_SESSION_FILENAME = 'karaoke-session.json';
const MAX_FILES = 5_000;
/**
 * How many of a saved session's files are asked about at once: not 5,000 round
 * trips one after another, nor a thread pool every other read in main waits on.
 */
const STAT_CONCURRENCY = 32;

/**
 * The largest file handed back whole when a session is restored. The same
 * bound the Library's own playback blob keeps: past it, a file is long enough
 * that holding it in the window's heap costs more than it buys, and a path
 * that turns out to be something else entirely is refused rather than read.
 */
const MAX_RESTORED_FILE_BYTES = 96 * 1024 * 1024;
const MAX_LYRICS_BYTES = 4 * 1024 * 1024;
/**
 * Taken from the renderer's own list, not copied. A second copy that fell
 * behind would drop a whole format on restart without saying so — a widened
 * picker would accept an `.opus` song that the next launch quietly refused to
 * restore, which is the same failure the media set below already guards.
 */
const AUDIO_EXTENSIONS = new Set<string>(KARAOKE_AUDIO_EXTENSIONS);
/**
 * Derived like the two sets around it, and for the same reason: this one was
 * still a hand-written copy, so a new lyric adapter would have been offered by
 * the picker and accepted by the importer while the next launch refused to
 * restore it — silently, since a session that comes back without its lyrics
 * looks exactly like a song that never had any.
 */
const LYRIC_EXTENSIONS = new Set<string>(KARAOKE_LYRIC_EXTENSIONS);
/**
 * The stage's pictures and video, taken from the renderer's own lists rather
 * than copied. A second copy that fell behind would not fail loudly: it would
 * quietly drop one format's artwork on restart, which is the exact bug this
 * set exists to fix.
 */
const MEDIA_EXTENSIONS = new Set<string>([
  ...KARAOKE_IMAGE_EXTENSIONS,
  ...KARAOKE_VIDEO_EXTENSIONS,
]);
const MIME_TYPES: Record<string, string> = {
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  ogg: 'audio/ogg',
  opus: 'audio/ogg',
  flac: 'audio/flac',
  m4a: 'audio/mp4',
  aac: 'audio/aac',
  lrc: 'text/plain',
  elrc: 'text/plain',
  txt: 'text/plain',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  jfif: 'image/jpeg',
  png: 'image/png',
  apng: 'image/apng',
  webp: 'image/webp',
  gif: 'image/gif',
  avif: 'image/avif',
  bmp: 'image/bmp',
  ico: 'image/x-icon',
  svg: 'image/svg+xml',
  mp4: 'video/mp4',
  webm: 'video/webm',
  ogv: 'video/ogg',
  mov: 'video/quicktime',
  m4v: 'video/mp4',
  avi: 'video/x-msvideo',
  mpg: 'video/mpeg',
  mpeg: 'video/mpeg',
  flv: 'video/x-flv',
  wmv: 'video/x-ms-wmv',
  mkv: 'video/x-matroska',
  divx: 'video/x-msvideo',
};

interface IKaraokeStoredFile {
  localPath: string;
  relativePath: string;
}

interface IKaraokeStoredSession {
  version: 1;
  files: IKaraokeStoredFile[];
  playlistOrder: string[];
  selectedPlaylistId?: string;
  playheadMs: number;
}

const tokenPaths = new Map<string, string>();
/** Songs the tag editor renamed: the window still names them by the old path. */
const renamedPaths = new Map<string, string>();

const extensionForPath = (localPath: string): string =>
  path.extname(localPath).slice(1).toLowerCase();

const roleForPath = (
  localPath: string,
): IKaraokeRestoredFile['role'] | undefined => {
  const extension = extensionForPath(localPath);
  if (AUDIO_EXTENSIONS.has(extension)) {
    return 'audio';
  }
  if (LYRIC_EXTENSIONS.has(extension)) {
    return 'lyrics';
  }
  if (MEDIA_EXTENSIONS.has(extension)) {
    return 'media';
  }
  return undefined;
};

const tokenForPath = (localPath: string): string =>
  createHash('sha256').update(localPath).digest('hex').slice(0, 32);

const sessionPath = (userDataDir: string): string =>
  path.join(userDataDir, KARAOKE_SESSION_FILENAME);

const safeRelativePath = (value: unknown, fallback: string): string => {
  if (typeof value !== 'string' || !value.trim() || value.length > 2_048) {
    return fallback;
  }
  return value.replace(/^[/\\]+/, '');
};

const safeStringArray = (value: unknown): string[] =>
  Array.isArray(value)
    ? value.filter(
        (entry): entry is string =>
          typeof entry === 'string' && entry.length > 0 && entry.length < 2_048,
      )
    : [];

const resolveReferencePath = (
  reference: IKaraokeSessionFileReference,
): string | undefined => {
  let localPath = reference.token
    ? tokenPaths.get(reference.token)
    : reference.localPath;
  for (
    let next = localPath && renamedPaths.get(localPath);
    next;
    next = renamedPaths.get(next)
  ) {
    localPath = next;
  }
  return localPath;
};

/**
 * Whether a path is one a session may keep, before the disk is asked.
 *
 * Not a path on another machine, whatever else it is: `stat` on
 * `\\host\share` authenticates outbound as this user, and the path arrived
 * over IPC (`rendererPaths.ts`).
 */
const isKeepablePath = (localPath: unknown): localPath is string =>
  isLocalRendererPath(localPath) &&
  path.isAbsolute(localPath) &&
  roleForPath(localPath) !== undefined;

const storedFileFrom = (
  localPath: string,
  relativePath: unknown,
  stats: fs.Stats,
): IKaraokeStoredFile | undefined =>
  stats.isFile()
    ? {
        localPath,
        relativePath: safeRelativePath(relativePath, path.basename(localPath)),
      }
    : undefined;

interface IKaraokeFileCandidate {
  localPath: string | undefined;
  relativePath: unknown;
}

/** A stored file the disk still has, with what the disk said about it. */
interface IKaraokeFileOnDisk {
  file: IKaraokeStoredFile;
  stats: fs.Stats;
}

/**
 * `work` over `items`, `STAT_CONCURRENCY` at a time, results in order. Never
 * on main's own thread: a session is up to 5,000 files, and asked about one
 * `statSync` at a time it held every window's IPC for as long as that took.
 */
const inBatches = async <Item, Result>(
  items: readonly Item[],
  work: (item: Item) => Promise<Result>,
): Promise<Result[]> => {
  const results: Result[] = [];
  let next = 0;
  const askInTurn = async () => {
    while (next < items.length) {
      const at = next;
      next += 1;
      // eslint-disable-next-line no-await-in-loop -- each of the workers takes the next item once its last is done
      results[at] = await work(items[at]);
    }
  };
  await Promise.all(
    Array.from({ length: Math.min(STAT_CONCURRENCY, items.length) }, askInTurn),
  );
  return results;
};

// What the disk still has of the candidates, in order.
const statStoredFiles = async (
  candidates: readonly IKaraokeFileCandidate[],
): Promise<IKaraokeFileOnDisk[]> =>
  (
    await inBatches(candidates, ({ localPath, relativePath }) =>
      isKeepablePath(localPath)
        ? fs.promises.stat(localPath).then(
            (stats) => {
              const file = storedFileFrom(localPath, relativePath, stats);
              return file ? { file, stats } : undefined;
            },
            () => undefined,
          )
        : Promise.resolve(undefined),
    )
  ).filter((found): found is IKaraokeFileOnDisk => found !== undefined);

/**
 * The candidates on a drive that is not there now. A song deleted leaves the
 * list; one on a USB stick or a share that is not connected is waited for:
 * opening Karaoke without it once took its songs off the list for good.
 */
const filesOnAbsentDrives = async (
  candidates: readonly IKaraokeFileCandidate[],
  found: readonly IKaraokeFileOnDisk[],
): Promise<IKaraokeStoredFile[]> => {
  const present = new Set(found.map(({ file }) => file.localPath));
  const missing = candidates.flatMap(({ localPath, relativePath }) =>
    isKeepablePath(localPath) && !present.has(localPath)
      ? [
          {
            localPath,
            relativePath: safeRelativePath(
              relativePath,
              path.basename(localPath),
            ),
          },
        ]
      : [],
  );
  // Not the path's own root, which on Linux is `/` for a stick that is not
  // plugged in too (`volumes.ts`).
  const driveOf = ({ localPath }: IKaraokeStoredFile) => volumeOf(localPath);
  const drives = [...new Set(missing.map(driveOf))];
  const absent = new Set(
    (
      await inBatches(drives, (drive) =>
        volumeAnswers(drive).then(
          () => undefined,
          () => drive,
        ),
      )
    ).filter((drive) => drive !== undefined),
  );
  return missing.filter((file) => absent.has(driveOf(file)));
};

/** What of a saved session a drive not connected holds, by session file. */
const waitingForDrives = new Map<string, readonly IKaraokeStoredFile[]>();

/** The files to write down: those there, and those on a drive that is not. */
const filesToStore = async (
  filePath: string,
  candidates: readonly IKaraokeFileCandidate[],
): Promise<IKaraokeStoredFile[]> => {
  const all: IKaraokeFileCandidate[] = [
    ...candidates,
    // The window never saw these, so it cannot name them.
    ...(waitingForDrives.get(filePath) ?? []),
  ];
  const found = await statStoredFiles(all);
  const files = [
    ...found.map(({ file }) => file),
    ...(await filesOnAbsentDrives(all, found)),
  ];
  const seen = new Set<string>();
  return files
    .filter(({ localPath }) => {
      const key = localPath.toLowerCase();
      const isNew = !seen.has(key);
      seen.add(key);
      return isNew;
    })
    .slice(0, MAX_FILES);
};

interface IKaraokeStoredOnDisk extends Omit<IKaraokeStoredSession, 'files'> {
  files: IKaraokeFileOnDisk[];
}

const NO_SESSION: IKaraokeStoredOnDisk = {
  version: 1,
  files: [],
  playlistOrder: [],
  playheadMs: 0,
};

/**
 * The saved session and what the disk still has of its files, each asked
 * about once: the restore reads its sizes and dates from the same answer
 * rather than asking every file a second time.
 */
const readStoredSession = async (
  userDataDir: string,
): Promise<IKaraokeStoredOnDisk> => {
  let candidate: Partial<IKaraokeStoredSession> | undefined;
  try {
    candidate = JSON.parse(
      await fs.promises.readFile(sessionPath(userDataDir), 'utf8'),
    ) as Partial<IKaraokeStoredSession> | undefined;
  } catch {
    return NO_SESSION;
  }
  if (candidate?.version !== 1 || !Array.isArray(candidate.files)) {
    return NO_SESSION;
  }
  const seen = new Set<string>();
  const candidates: IKaraokeFileCandidate[] = [];
  candidate.files.slice(0, MAX_FILES).forEach((file) => {
    const localPath: unknown = file?.localPath;
    if (!isKeepablePath(localPath) || seen.has(localPath.toLowerCase())) {
      return;
    }
    seen.add(localPath.toLowerCase());
    candidates.push({ localPath, relativePath: file?.relativePath });
  });
  const files = await statStoredFiles(candidates);
  waitingForDrives.set(
    sessionPath(userDataDir),
    await filesOnAbsentDrives(candidates, files),
  );
  return {
    version: 1,
    files,
    playlistOrder: safeStringArray(candidate.playlistOrder),
    selectedPlaylistId:
      typeof candidate.selectedPlaylistId === 'string'
        ? candidate.selectedPlaylistId
        : undefined,
    playheadMs:
      typeof candidate.playheadMs === 'number' &&
      Number.isFinite(candidate.playheadMs)
        ? Math.max(0, candidate.playheadMs)
        : 0,
  };
};

const activateTokens = (files: readonly IKaraokeStoredFile[]) => {
  tokenPaths.clear();
  files.forEach((file) => {
    tokenPaths.set(tokenForPath(file.localPath), file.localPath);
  });
};

/**
 * What each session file was last written from, so a snapshot that asks for
 * exactly that again is neither checked against the disk nor written.
 */
const lastWritten = new Map<string, string>();
/**
 * Each session file's saves and clears, one at a time and the newest waiting
 * one replacing any older (`scheduleWriteOperation`). A restore waits for them.
 */
const sessionWork = new Map<string, Promise<void>>();

const inTurn = (filePath: string, work: () => Promise<void>): Promise<void> => {
  const done = scheduleWriteOperation(filePath, work);
  sessionWork.set(filePath, done);
  return done;
};

/**
 * Keep a snapshot of the Karaoke workspace for the next launch.
 *
 * Every save stood on main's own thread: a `statSync` for each of up to 5,000
 * playlist files, then a `writeFileSync`, changed or not. Now the files are
 * asked about off that thread, the file goes through the writer (temporary
 * file, then rename), a snapshot identical to the last one written costs
 * nothing, a save superseded before it started is skipped, and quitting waits
 * for what is on its way (`flushPendingWrites`).
 */
export const saveKaraokeSession = (
  userDataDir: string,
  snapshot: IKaraokeSessionSnapshot,
): Promise<void> => {
  const filePath = sessionPath(userDataDir);
  // Resolved as the save arrives, which is what the synchronous save saw: a
  // clear sent after it empties the token map before this runs.
  const candidates: IKaraokeFileCandidate[] = snapshot.files
    .slice(0, MAX_FILES)
    .map((reference) => ({
      localPath: resolveReferencePath(reference),
      relativePath: reference.relativePath,
    }));
  const playlistOrder = safeStringArray(snapshot.playlistOrder);
  const selectedPlaylistId =
    typeof snapshot.selectedPlaylistId === 'string'
      ? snapshot.selectedPlaylistId
      : undefined;
  const playheadMs =
    Number.isFinite(snapshot.playheadMs) && snapshot.playheadMs > 0
      ? snapshot.playheadMs
      : 0;
  const asked = JSON.stringify([
    candidates,
    playlistOrder,
    selectedPlaylistId,
    playheadMs,
  ]);
  return inTurn(filePath, async () => {
    if (lastWritten.get(filePath) === asked) {
      return;
    }
    const stored: IKaraokeStoredSession = {
      version: 1,
      files: await filesToStore(filePath, candidates),
      playlistOrder,
      selectedPlaylistId,
      playheadMs,
    };
    // A failure is thrown to the window, which forgets what it last sent and
    // sends the same snapshot again at its next save, and it is not
    // remembered as written here either. The queue goes on past it
    // (`scheduleWriteOperation`), so a save asked for behind it still lands.
    try {
      await fs.promises.mkdir(userDataDir, { recursive: true });
      await scheduleWrite(filePath, JSON.stringify(stored, null, 2));
    } catch (error) {
      log.warn('The Karaoke session could not be saved', error);
      throw error;
    }
    lastWritten.set(filePath, asked);
    // DELIBERATELY NOT `activateTokens(stored.files)`.
    //
    // A token is `sha256(path)`, so a caller that names a path can work out
    // its own token — and activating on save made this pair of channels an
    // arbitrary read of any media file on the machine in one round trip: save
    // a session naming somebody's photo, then ask for its bytes. The window
    // has the file it just saved; it does not need main to read it back. Only
    // a session RESTORED from disk hands out tokens, which is the case the
    // read-back exists for: files the window no longer holds because the app
    // was closed.
  });
};

/**
 * A song of the list was renamed by the tag editor: the list keeps it. Read
 * back by its old path at the next launch, it was a file that is not there.
 */
export const followKaraokeSessionFile = async (
  userDataDir: string,
  from: string,
  to: string,
): Promise<void> => {
  if (from === to) {
    return;
  }
  // Undo gives a file its old name back.
  renamedPaths.delete(to);
  renamedPaths.set(from, to);
  tokenPaths.forEach((localPath, token) => {
    if (localPath === from) {
      tokenPaths.set(token, to);
    }
  });
  const filePath = sessionPath(userDataDir);
  await sessionWork.get(filePath)?.catch(() => undefined);
  let stored: IKaraokeStoredSession;
  try {
    stored = JSON.parse(
      await fs.promises.readFile(filePath, 'utf8'),
    ) as IKaraokeStoredSession;
  } catch {
    // No list, or not one: nothing to follow in.
    return;
  }
  if (
    !Array.isArray(stored?.files) ||
    !stored.files.some((file) => file?.localPath === from)
  ) {
    return;
  }
  lastWritten.delete(filePath);
  await inTurn(filePath, () =>
    scheduleWrite(
      filePath,
      JSON.stringify(
        {
          ...stored,
          files: stored.files.map((file) =>
            file?.localPath === from ? { ...file, localPath: to } : file,
          ),
        },
        null,
        2,
      ),
    ),
  );
};

export const restoreKaraokeSession = async (
  userDataDir: string,
): Promise<IKaraokeRestoredSession | undefined> => {
  // After every save and clear asked before it, whatever became of them (a
  // failure is logged where it happened): they land after their handler
  // returns now, and a restore reading first — the tab left with a save on
  // its way and opened again — would bring back the playlist before it.
  await sessionWork.get(sessionPath(userDataDir))?.catch(() => undefined);
  const stored = await readStoredSession(userDataDir);
  if (!stored.files.length) {
    tokenPaths.clear();
    return undefined;
  }
  activateTokens(stored.files.map(({ file }) => file));
  const restored = await inBatches(
    stored.files,
    async ({ file, stats }): Promise<IKaraokeRestoredFile | undefined> => {
      const role = roleForPath(file.localPath);
      if (!role || (role === 'lyrics' && stats.size > MAX_LYRICS_BYTES)) {
        return undefined;
      }
      // Bytes, then the renderer's own decoder: `'utf8'` here made a restored
      // CP1252 or UTF-16 file read differently from the same file freshly
      // opened, so a song that imported correctly came back mangled. A file
      // gone since it was asked about leaves the session rather than failing
      // the whole restore.
      const text =
        role === 'lyrics'
          ? await fs.promises.readFile(file.localPath).then(
              (bytes) => decodeKaraokeText(bytes),
              () => undefined,
            )
          : undefined;
      if (role === 'lyrics' && text === undefined) {
        return undefined;
      }
      return {
        token: tokenForPath(file.localPath),
        name: path.basename(file.localPath),
        relativePath: file.relativePath,
        type: MIME_TYPES[extensionForPath(file.localPath)] ?? '',
        lastModified: stats.mtimeMs,
        role,
        ...(text === undefined ? {} : { text }),
      };
    },
  );
  const files = restored.filter(
    (file): file is IKaraokeRestoredFile => file !== undefined,
  );
  if (!files.some((file) => file.role === 'audio')) {
    return undefined;
  }
  return {
    files,
    playlistOrder: stored.playlistOrder,
    selectedPlaylistId: stored.selectedPlaylistId,
    playheadMs: stored.playheadMs,
  };
};

export const readRestoredKaraokeFile = (
  token: string,
): Promise<IKaraokeRestoredFileBytes | undefined> => {
  const localPath = tokenPaths.get(token);
  const role = localPath ? roleForPath(localPath) : undefined;
  // Lyrics are excluded because they already arrived as text with the session;
  // serving them here would be a second, byte-for-byte copy of what the
  // renderer holds.
  if (!localPath || (role !== 'audio' && role !== 'media')) {
    return Promise.resolve(undefined);
  }
  return fs.promises
    .stat(localPath)
    .then(async (stats) => {
      // The whole file goes into the window's heap, so the size is asked
      // before the bytes are: a song is megabytes, and a path that turns out
      // to be a disc image is refused rather than read into memory.
      if (stats.size > MAX_RESTORED_FILE_BYTES) {
        return undefined;
      }
      const data = await fs.promises.readFile(localPath);
      return {
        data: new Uint8Array(data),
        lastModified: stats.mtimeMs,
        type: MIME_TYPES[extensionForPath(localPath)] ?? '',
      };
    })
    .catch(() => undefined);
};

/**
 * Where a restored song's audio lives, for the Library's native player to
 * open — the path the window itself named when the session was saved, and
 * only an audio file's: the player decodes nothing else, and a picture's
 * token is no business of a decoder's. Also what a restored song's length
 * is read from (`karaokeSessionDuration.ts`).
 */
export const restoredKaraokeAudioPath = (token: string): string | undefined => {
  const localPath = tokenPaths.get(token);
  return localPath && roleForPath(localPath) === 'audio'
    ? localPath
    : undefined;
};

export const clearKaraokeSession = (userDataDir: string): Promise<void> => {
  tokenPaths.clear();
  const filePath = sessionPath(userDataDir);
  // In turn with the saves, so a save asked for before the clear cannot land
  // after it and bring the cleared playlist back at the next launch.
  return inTurn(filePath, async () => {
    lastWritten.delete(filePath);
    waitingForDrives.delete(filePath);
    await settlePath(filePath).catch(() => undefined);
    try {
      await fs.promises.rm(filePath, { force: true });
    } catch {
      // A locked profile should not prevent the user from clearing the UI.
    }
    forgetPath(filePath);
  });
};
