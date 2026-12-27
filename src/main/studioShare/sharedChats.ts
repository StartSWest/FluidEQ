import { createHash, randomUUID } from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';

/**
 * The Studio's chats, kept in one place that FluidWallpapers and FluidEQ
 * both open and write (Ivan, 2026-12-02: "no copy", "both apps work on the
 * same" chats). A project's chat is the same chat in either app: the
 * member says something in one, and the other shows it.
 *
 * **Where.** `%USERPROFILE%\.ivancosoftware\studio-chat\<folder>-<hash>\`,
 * outside AppData, one folder per project folder. A project is known by its
 * folder, not its id: each FluidEQ (installed, development) and
 * FluidWallpapers give the same folder ids of their own, and Claude Code
 * itself keeps a folder's conversations by the folder. The Store's
 * FluidWallpapers is an MSIX package, and Windows sends every file a
 * package makes under AppData to the package's
 * own private copy (`Packages\<family>\LocalCache\…`), which no other app
 * sees: a chat kept in either app's userData could never be the other's.
 * The user's own folder is not redirected, so both apps, packaged or not,
 * open the very same files. Claude Code keeps its conversations beside it,
 * in `%USERPROFILE%\.claude`, for the same reason.
 *
 * **What is shared.** A project's chat (`chat.json`), the versions its
 * replies can bring back (`versions/`), its past chats (`past/`), the
 * draft and the chat's "Always allow" (`allowed-tools.json`). What each
 * app rebuilds for itself (the brief, the door's config, its relay's
 * files) stays in that app's own `studio-chat/` in its userData.
 *
 * **One writer at a time.** An app takes a chat's `writer.lock` before a
 * reply begins and lets go of it when the reply ends, so the two apps never
 * answer in one chat at once, and never continue one Claude Code
 * conversation together. While the other app holds it, a chat is shown as
 * it is and nothing is written to it. A lock whose app has ended (its
 * process is gone, or Windows started again since) is stale, and is taken;
 * so is one its holder has not refreshed for half an hour.
 *
 * **Bringing the old chats in.** Each app's old `studio-chat/<id>/` moves
 * here (`bringChatsInto`), file by file, by renaming: nothing is copied.
 * When the other app already brought the same chat, the two are merged and
 * nothing is lost: when one holds every entry of the other, the fuller one
 * stays; when they went separate ways, the newer stays the chat and the
 * other becomes one of its past chats.
 *
 * **An old chat read in place.** Neither app ever writes the other's
 * userData: each brings only its own old chats in. Until it does, the
 * other app reads that old chat where it is and shows it as the chat's
 * history; what is said after it is written here alone, under a `history`
 * field (`IChatHistoryMark`) naming the old chat's app and its last entry.
 * When that app brings its old chat in, the two become one chat: its
 * entries up to that one, then what was said here, each once. A chat put
 * aside with its history whole stays a past chat, and the old one goes.
 *
 * Nothing here follows a link: a linked file or folder is left where it is.
 *
 * SHARED WITH FLUIDEQ: copied byte for byte into FluidEQ at the same path.
 * Node only; no Electron.
 */

export type TStudioApp = 'fluidwallpapers' | 'fluideq';

export const CHAT_FILE = 'chat.json';
export const VERSIONS_DIR = 'versions';
export const PAST_DIR = 'past';
export const PAST_META_FILE = 'meta.json';
export const DRAFT_FILE = 'draft.json';
export const DRAFT_STAGE_FILE = 'draft-stage.jpg';
export const ALWAYS_FILE = 'allowed-tools.json';
/** The files of a project's chat that both apps share. */
export const SHARED_CHAT_FILES = [
  CHAT_FILE,
  DRAFT_FILE,
  DRAFT_STAGE_FILE,
  ALWAYS_FILE,
] as const;
/** And its folders. */
export const SHARED_CHAT_FOLDERS = [VERSIONS_DIR, PAST_DIR] as const;
/** Which app writes a chat now. */
export const CHAT_LOCK_FILE = 'writer.lock';
/** Which apps a chat has been used in, and the project's folder. */
export const CHAT_MARK_FILE = 'project.json';

/**
 * A shared chat that goes on from an app's old chat, still in that app's
 * userData: `chat.json`'s `history` field. The old chat's entries up to
 * `last` come first, then the shared chat's own.
 */
export interface IChatHistoryMark {
  app: TStudioApp;
  /** The id of the old chat's last entry the shared chat goes on from. */
  last: string;
}

/** Where the shared chats are: `<home>/.ivancosoftware/studio-chat`. */
export const sharedChatsRoot = (home: string = os.homedir()): string =>
  path.join(home, '.ivancosoftware', 'studio-chat');

/**
 * A project folder as both apps compare it: absolute, without a trailing
 * separator, and on Windows with backslashes and in one case, so
 * `D:/Scenes/Coral` and `d:\scenes\coral\` are one project.
 */
export const chatFolderKey = (folder: string): string => {
  const resolved = path.resolve(folder).replace(/[\\/]+$/, '');
  return process.platform === 'win32'
    ? resolved.replace(/\//g, '\\').toLowerCase()
    : resolved;
};

/**
 * A project's shared chat folder: named after its folder (as its key writes
 * it), so it can be told apart by eye, and a hash of its key, so two
 * folders never share one.
 */
export const sharedChatDir = (root: string, folder: string): string => {
  const key = chatFolderKey(folder);
  const name =
    path
      .basename(key)
      .replace(/[^A-Za-z0-9 ._-]/g, '_')
      .replace(/^[. ]+|[. ]+$/g, '')
      .slice(0, 40) || 'project';
  const hasher = createHash('sha256');
  hasher.update(key);
  const hash = hasher.digest('hex').slice(0, 16);
  return path.join(root, `${name}-${hash}`);
};

/** What the lock and the merge ask of the machine; the tests fake it. */
export interface IShareDeps {
  /** This process. */
  pid?: number;
  /** When Windows last started, in ms since the epoch. */
  boot?: number;
  /** Whether a process is running. */
  alive?: (pid: number) => boolean;
  now?: () => number;
}

/** A lock is stale when its process started before Windows last did. */
const BOOT_SLACK_MS = 2 * 60 * 1000;
/**
 * A lock its holder has not refreshed for this long is stale whatever its
 * process: the holder refreshes it at every write of the chat
 * (`touchChatLock`), and a reply writes at each step. It covers a holder
 * that ended and whose process number Windows gave to another process,
 * which would otherwise hold the chat until Windows starts again.
 */
const LOCK_IDLE_MS = 30 * 60 * 1000;
/** A lock file that cannot be read yet is being written; past this, it is broken. */
const UNREADABLE_GRACE_MS = 10 * 1000;

const bootNow = () => Date.now() - os.uptime() * 1000;

const isAlive = (pid: number): boolean => {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    // EPERM: it is running, as someone this process may not signal.
    return (error as NodeJS.ErrnoException).code === 'EPERM';
  }
};

const depsOf = (deps: IShareDeps = {}) => ({
  pid: deps.pid ?? process.pid,
  boot: deps.boot ?? bootNow(),
  alive: deps.alive ?? isAlive,
  now: deps.now ?? Date.now,
});

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isApp = (value: unknown): value is TStudioApp =>
  value === 'fluidwallpapers' || value === 'fluideq';

/** A `history` field as written, or undefined for anything else. */
export const readChatHistoryMark = (
  raw: unknown,
): IChatHistoryMark | undefined =>
  isRecord(raw) &&
  isApp(raw.app) &&
  typeof raw.last === 'string' &&
  raw.last.length > 0
    ? { app: raw.app, last: raw.last }
    : undefined;

/** What stands at `target`, never followed: undefined when nothing does. */
const statOf = (target: string): fs.Stats | undefined => {
  try {
    return fs.lstatSync(target);
  } catch {
    return undefined;
  }
};

const isPlainFolder = (target: string) =>
  statOf(target)?.isDirectory() === true;

const isPlainFile = (target: string) => statOf(target)?.isFile() === true;

/** Written whole or not at all: a temporary file beside it, renamed over it. */
const writeWhole = (file: string, text: string) => {
  const temporary = `${file}.${randomUUID()}.tmp`;
  fs.writeFileSync(temporary, text, { mode: 0o600 });
  try {
    fs.renameSync(temporary, file);
  } catch (error) {
    fs.rmSync(temporary, { force: true });
    throw error;
  }
};

/** The folder made if it is not there; refused when a link stands there. */
const ensurePlainFolder = (dir: string) => {
  const stats = statOf(dir);
  if (stats && !stats.isDirectory()) {
    throw new Error(`${dir} is not a plain folder`);
  }
  if (!stats) {
    fs.mkdirSync(dir, { recursive: true });
  }
};

// ---------------------------------------------------------------- the lock

export interface IChatLock {
  app: TStudioApp;
  pid: number;
  /** When Windows had started, as the holder saw it. */
  boot: number;
  /** When it was taken. */
  at: number;
}

const lockFileOf = (dir: string) => path.join(dir, CHAT_LOCK_FILE);

/**
 * Whether `file` is there and another program lets nobody read it now: a
 * scanner, a backup. What it says is not known then, and it is neither
 * broken nor empty.
 */
const isHeld = (file: string) => {
  try {
    fs.readFileSync(file);
    return false;
  } catch (error) {
    return (error as NodeJS.ErrnoException).code !== 'ENOENT';
  }
};

/** The lock as written, or undefined when there is none or it does not read. */
export const readChatLock = (dir: string): IChatLock | undefined => {
  try {
    const raw: unknown = JSON.parse(fs.readFileSync(lockFileOf(dir), 'utf8'));
    if (
      isRecord(raw) &&
      isApp(raw.app) &&
      Number.isInteger(raw.pid) &&
      typeof raw.boot === 'number' &&
      typeof raw.at === 'number'
    ) {
      return {
        app: raw.app,
        pid: raw.pid as number,
        boot: raw.boot,
        at: raw.at,
      };
    }
  } catch {
    // None, or one being written.
  }
  return undefined;
};

type TResolvedDeps = ReturnType<typeof depsOf>;

const isOurs = (lock: IChatLock, app: TStudioApp, deps: TResolvedDeps) =>
  lock.app === app && lock.pid === deps.pid;

/** How long since the lock was taken or last refreshed. */
const idleFor = (dir: string, deps: TResolvedDeps) => {
  const stats = statOf(lockFileOf(dir));
  return stats ? deps.now() - stats.mtimeMs : 0;
};

const isStale = (dir: string, lock: IChatLock, deps: TResolvedDeps) =>
  Math.abs(lock.boot - deps.boot) > BOOT_SLACK_MS ||
  !deps.alive(lock.pid) ||
  idleFor(dir, deps) > LOCK_IDLE_MS;

/**
 * Whether a lock file is there that makes no sense, and has not for a while.
 * Never one that cannot be read now, whose holder may be at work: taken for
 * broken, its lock was removed and both apps wrote the chat.
 */
const isBroken = (dir: string, deps: TResolvedDeps) => {
  const stats = statOf(lockFileOf(dir));
  return (
    stats !== undefined &&
    deps.now() - stats.mtimeMs > UNREADABLE_GRACE_MS &&
    !isHeld(lockFileOf(dir)) &&
    readChatLock(dir) === undefined
  );
};

/** The app that is not `app`: the one a lock not readable yet is taken to be. */
const otherApp = (app: TStudioApp): TStudioApp =>
  app === 'fluideq' ? 'fluidwallpapers' : 'fluideq';

/**
 * The app that writes this chat now, when it is another process than this
 * one: FluidEQ, or another FluidWallpapers (development beside the
 * installed one). Undefined when nobody does, or this process does.
 */
export const chatHolder = (
  dir: string,
  app: TStudioApp,
  deps?: IShareDeps,
): TStudioApp | undefined => {
  const resolved = depsOf(deps);
  const lock = readChatLock(dir);
  if (!lock) {
    // A lock still being written is someone's, for its first moments.
    const stats = statOf(lockFileOf(dir));
    return stats && !isBroken(dir, resolved) ? otherApp(app) : undefined;
  }
  return isOurs(lock, app, resolved) || isStale(dir, lock, resolved)
    ? undefined
    : lock.app;
};

/** The lock is this process's now. */
interface ILockTaken {
  taken: true;
}

/** Another app holds the lock. */
interface ILockHeld {
  taken: false;
  heldBy: TStudioApp;
}

export type TTakeLock = ILockTaken | ILockHeld;

/**
 * Takes the chat's lock for this process: made only where none is, so two
 * apps asking at once cannot both have it. One this process holds already
 * is kept; a stale or broken one is taken over.
 */
export const takeChatLock = (
  dir: string,
  app: TStudioApp,
  deps?: IShareDeps,
): TTakeLock => {
  const resolved = depsOf(deps);
  ensurePlainFolder(dir);
  const file = lockFileOf(dir);
  const lock: IChatLock = {
    app,
    pid: resolved.pid,
    boot: Math.round(resolved.boot),
    at: resolved.now(),
  };
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      fs.writeFileSync(file, JSON.stringify(lock), { flag: 'wx', mode: 0o600 });
      return { taken: true };
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'EEXIST') {
        throw error;
      }
    }
    const held = readChatLock(dir);
    if (held && isOurs(held, app, resolved)) {
      return { taken: true };
    }
    if (held ? !isStale(dir, held, resolved) : !isBroken(dir, resolved)) {
      return {
        taken: false,
        heldBy: held?.app ?? otherApp(app),
      };
    }
    fs.rmSync(file, { force: true });
  }
  const held = readChatLock(dir);
  return held && isOurs(held, app, resolved)
    ? { taken: true }
    : {
        taken: false,
        heldBy: held?.app ?? otherApp(app),
      };
};

/** The lock refreshed, only when this process holds it: it is still writing. */
export const touchChatLock = (
  dir: string,
  app: TStudioApp,
  deps?: IShareDeps,
): void => {
  const resolved = depsOf(deps);
  const held = readChatLock(dir);
  if (held && isOurs(held, app, resolved)) {
    const now = new Date(resolved.now());
    fs.utimesSync(lockFileOf(dir), now, now);
  }
};

/** Lets go of the chat's lock, only when this process holds it. */
export const releaseChatLock = (
  dir: string,
  app: TStudioApp,
  deps?: IShareDeps,
): void => {
  const resolved = depsOf(deps);
  const held = readChatLock(dir);
  if (held && isOurs(held, app, resolved)) {
    fs.rmSync(lockFileOf(dir), { force: true });
  }
};

// ---------------------------------------------------------------- the mark

export interface IChatMark {
  /** The apps this chat has been used in. */
  apps: TStudioApp[];
  /** The project's folder, as the app that first marked it knew it. */
  folder?: string;
}

/** The chat's mark, or an empty one. */
export const readChatMark = (dir: string): IChatMark => {
  try {
    const raw: unknown = JSON.parse(
      fs.readFileSync(path.join(dir, CHAT_MARK_FILE), 'utf8'),
    );
    if (isRecord(raw)) {
      return {
        apps: Array.isArray(raw.apps)
          ? raw.apps.filter(
              (one, at, all): one is TStudioApp =>
                isApp(one) && all.indexOf(one) === at,
            )
          : [],
        ...(typeof raw.folder === 'string' && path.isAbsolute(raw.folder)
          ? { folder: raw.folder }
          : {}),
      };
    }
  } catch {
    // None yet.
  }
  return { apps: [] };
};

/**
 * Names `app` in the chat's mark, and the folder when none is named yet. One
 * that cannot be read now is left as it is, for the next reply to mark.
 */
export const markChat = (dir: string, app: TStudioApp, folder?: string) => {
  if (isHeld(path.join(dir, CHAT_MARK_FILE))) {
    return;
  }
  const mark = readChatMark(dir);
  const apps = mark.apps.includes(app) ? mark.apps : [...mark.apps, app];
  const named =
    mark.folder ?? (folder && path.isAbsolute(folder) ? folder : undefined);
  if (apps === mark.apps && named === mark.folder) {
    return;
  }
  ensurePlainFolder(dir);
  writeWhole(
    path.join(dir, CHAT_MARK_FILE),
    JSON.stringify({ apps, ...(named ? { folder: named } : {}) }),
  );
};

// ---------------------------------------------------------------- the move

/** Removed without following a link: a link itself goes, never what it names. */
const removeHere = (target: string) => {
  const stats = statOf(target);
  if (!stats) {
    return;
  }
  if (stats.isSymbolicLink() || !stats.isDirectory()) {
    fs.rmSync(target, { force: true });
    return;
  }
  fs.readdirSync(target).forEach((name) => removeHere(path.join(target, name)));
  fs.rmdirSync(target);
};

/**
 * Copied whole to where nothing stands yet; one with a link in it is not.
 * Never by `fs.cpSync`, which gives the new folder the read-only mark OneDrive
 * puts on its own, nor removed by `fs.rmSync`, which cannot take such a one
 * away: in Electron it empties it, waits, and fails.
 */
const copyHere = (from: string, to: string) => {
  const stats = statOf(from);
  if (stats?.isDirectory()) {
    fs.mkdirSync(to);
    fs.readdirSync(from).forEach((name) =>
      copyHere(path.join(from, name), path.join(to, name)),
    );
  } else if (stats?.isFile()) {
    fs.copyFileSync(from, to, fs.constants.COPYFILE_EXCL);
  } else {
    throw new Error('A link is left where it is');
  }
};

/** Moved by renaming; across drives, copied then removed. */
const move = (from: string, to: string) => {
  try {
    fs.renameSync(from, to);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EXDEV' || statOf(to)) {
      throw error;
    }
    try {
      copyHere(from, to);
    } catch (failed) {
      // Half of a chat is no chat: the whole one is where it was.
      removeHere(to);
      throw failed;
    }
    removeHere(from);
  }
};

/** The plain folders inside `dir`, by name. */
const foldersIn = (dir: string): string[] => {
  try {
    return fs
      .readdirSync(dir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name);
  } catch {
    return [];
  }
};

interface IReadChat {
  /** The file as written, every field kept. */
  raw: Record<string, unknown>;
  entries: Record<string, unknown>[];
  ids: string[];
  sessionId?: string;
  title: string;
  history?: IChatHistoryMark;
}

const TITLE_LENGTH = 80;

/** A chat file's entry ids, its conversation and its title, as `pastChats` titles one. */
const readChatFile = (file: string): IReadChat | undefined => {
  try {
    const raw: unknown = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (!isRecord(raw) || !Array.isArray(raw.entries)) {
      return undefined;
    }
    const entries = raw.entries.filter(isRecord);
    const history = readChatHistoryMark(raw.history);
    const first = entries.find((entry) => entry.kind === 'me');
    const line =
      typeof first?.text === 'string'
        ? (first.text.split(/\r?\n/)[0] ?? '').trim()
        : '';
    return {
      raw,
      entries,
      ...(history ? { history } : {}),
      ids: entries.flatMap((entry) =>
        typeof entry.id === 'string' ? [entry.id] : [],
      ),
      ...(typeof raw.sessionId === 'string'
        ? { sessionId: raw.sessionId }
        : {}),
      title:
        line.length > TITLE_LENGTH
          ? `${line.slice(0, TITLE_LENGTH - 1).trimEnd()}…`
          : line,
    };
  } catch {
    return undefined;
  }
};

const holdsAll = (outer: IReadChat, inner: IReadChat) => {
  const known = new Set(outer.ids);
  return inner.ids.every((id) => known.has(id));
};

/**
 * Whether `outer` begins with `inner`, up to and with its last entry: every
 * entry of `inner`, or its latest ones where a long chat kept only those.
 */
const goesOnFrom = (outer: IReadChat, inner: IReadChat) => {
  const end = outer.ids.indexOf(inner.ids[inner.ids.length - 1] ?? '');
  const known = new Set(inner.ids);
  return end >= 0 && outer.ids.slice(0, end + 1).every((id) => known.has(id));
};

/** Whether one of `to`'s past chats is `chat`, put aside whole and gone on. */
const pastHolds = (to: string, chat: IReadChat) =>
  foldersIn(path.join(to, PAST_DIR)).some((id) => {
    const past = readChatFile(path.join(to, PAST_DIR, id, CHAT_FILE));
    return past !== undefined && goesOnFrom(past, chat);
  });

/**
 * The entry of `ours` that `theirs` goes on from, by its `history` field:
 * its index, or -1 when `theirs` does not go on from `app`'s old chat.
 */
const historyEnd = (theirs: IReadChat, ours: IReadChat, app: TStudioApp) =>
  theirs.history?.app === app ? ours.ids.indexOf(theirs.history.last) : -1;

/**
 * `theirs` written whole again as the one chat it goes on from: `ours`'
 * entries up to and with `end`, then its own, each once. Its conversation,
 * context and the rest stay its own; the history field goes.
 */
const joinHistory = (
  toChat: string,
  theirs: IReadChat,
  ours: IReadChat,
  end: number,
) => {
  const head = ours.entries.slice(0, end + 1);
  const known = new Set(ours.ids.slice(0, end + 1));
  const joined: Record<string, unknown> = {
    ...(ours.sessionId ? { sessionId: ours.sessionId } : {}),
    ...theirs.raw,
    entries: [
      ...head,
      ...theirs.entries.filter(
        (entry) => typeof entry.id !== 'string' || !known.has(entry.id),
      ),
    ],
  };
  delete joined.history;
  writeWhole(toChat, JSON.stringify(joined));
};

/** Each entry of `from` moved into `to` where `to` has none of that name; the rest removed. */
const mergeFolder = (from: string, to: string) => {
  if (!isPlainFolder(from)) {
    return;
  }
  if (!statOf(to)) {
    move(from, to);
    return;
  }
  if (!isPlainFolder(to)) {
    return;
  }
  fs.readdirSync(from).forEach((name) => {
    const source = path.join(from, name);
    const target = path.join(to, name);
    if (statOf(source)?.isSymbolicLink()) {
      return;
    }
    if (statOf(target)) {
      // The same reply's version, or the same past chat, under its own id:
      // one copy of it is enough.
      removeHere(source);
    } else {
      move(source, target);
    }
  });
  if (fs.readdirSync(from).length === 0) {
    fs.rmdirSync(from);
  }
};

/**
 * `chat.json` and its versions put aside as a past chat of `to`, under a new
 * id; without `versions`, the chat alone.
 */
const putAside = (
  chatFile: string,
  versions: string | undefined,
  to: string,
  savedAt: number,
) => {
  const read = readChatFile(chatFile);
  const dir = path.join(to, PAST_DIR, randomUUID());
  fs.mkdirSync(dir, { recursive: true });
  writeWhole(
    path.join(dir, PAST_META_FILE),
    JSON.stringify({
      title: read?.title ?? '',
      savedAt,
      ...(read?.sessionId ? { sessionId: read.sessionId } : {}),
    }),
  );
  if (versions !== undefined && isPlainFolder(versions)) {
    move(versions, path.join(dir, VERSIONS_DIR));
  }
  move(chatFile, path.join(dir, CHAT_FILE));
};

/** The newer of two plain files stays at `to`; the other goes. */
const keepNewer = (from: string, to: string) => {
  const source = statOf(from);
  if (!source?.isFile()) {
    return;
  }
  const target = statOf(to);
  if (!target) {
    move(from, to);
  } else if (target.isFile() && source.mtimeMs > target.mtimeMs) {
    fs.rmSync(to, { force: true });
    move(from, to);
  } else {
    fs.rmSync(from, { force: true });
  }
};

export type TBroughtChat = 'moved' | 'merged' | 'nothing' | 'held';

/**
 * One project's old chat folder (`from`, in an app's userData) brought into
 * its shared folder (`to`), by renaming. What only that app uses stays in
 * `from`. Refused while another process writes the shared chat.
 */
export const bringChatInto = (
  from: string,
  to: string,
  app: TStudioApp,
  deps?: IShareDeps,
): TBroughtChat => {
  if (!isPlainFolder(from) || path.resolve(from) === path.resolve(to)) {
    return 'nothing';
  }
  const items = [...SHARED_CHAT_FILES, ...SHARED_CHAT_FOLDERS].filter(
    (name) => {
      const stats = statOf(path.join(from, name));
      return stats !== undefined && !stats.isSymbolicLink();
    },
  );
  if (items.length === 0) {
    return 'nothing';
  }
  if (statOf(to) && !isPlainFolder(to)) {
    return 'nothing';
  }
  if (chatHolder(to, app, deps)) {
    return 'held';
  }
  ensurePlainFolder(to);
  const fresh = items.every((name) => !statOf(path.join(to, name)));
  if (fresh) {
    items.forEach((name) => move(path.join(from, name), path.join(to, name)));
    return 'moved';
  }

  const fromChat = path.join(from, CHAT_FILE);
  const toChat = path.join(to, CHAT_FILE);
  const fromVersions = path.join(from, VERSIONS_DIR);
  const toVersions = path.join(to, VERSIONS_DIR);
  if (isPlainFile(fromChat)) {
    if (!isPlainFile(toChat)) {
      move(fromChat, toChat);
    } else {
      const theirs = readChatFile(toChat);
      const ours = readChatFile(fromChat);
      const theirsAt = statOf(toChat)?.mtimeMs ?? 0;
      const oursAt = statOf(fromChat)?.mtimeMs ?? 0;
      const end = ours && theirs ? historyEnd(theirs, ours, app) : -1;
      if (ours && theirs && holdsAll(theirs, ours)) {
        // Every entry of ours is there already.
        fs.rmSync(fromChat, { force: true });
      } else if (ours && pastHolds(to, ours)) {
        // Put aside whole, history and all, by the app that read it in place.
        fs.rmSync(fromChat, { force: true });
      } else if (ours && theirs && end >= 0) {
        // Theirs goes on from ours: one chat. What ours said after the
        // entry theirs goes on from is another way, kept as a past chat;
        // its versions join the chat's, which they belong to as well.
        joinHistory(toChat, theirs, ours, end);
        if (end < ours.ids.length - 1) {
          putAside(fromChat, undefined, to, oursAt);
        } else {
          fs.rmSync(fromChat, { force: true });
        }
      } else if (ours && theirs && holdsAll(ours, theirs)) {
        // Ours goes further: it takes the place of theirs.
        fs.rmSync(toChat, { force: true });
        move(fromChat, toChat);
      } else if (oursAt > theirsAt) {
        // Two ways apart: the newer is the chat, the older a past one.
        putAside(toChat, toVersions, to, theirsAt);
        move(fromChat, toChat);
      } else {
        putAside(fromChat, fromVersions, to, oursAt);
      }
    }
  }
  mergeFolder(fromVersions, toVersions);
  mergeFolder(path.join(from, PAST_DIR), path.join(to, PAST_DIR));
  [DRAFT_FILE, DRAFT_STAGE_FILE, ALWAYS_FILE].forEach((name) =>
    keepNewer(path.join(from, name), path.join(to, name)),
  );
  return 'merged';
};

export interface IBroughtChats {
  moved: string[];
  merged: string[];
  /** Written by another app now: brought at a later start. */
  held: string[];
  /** Ids no list names a folder for: left where they are. */
  unknown: string[];
}

/**
 * The project id a folder in an app's old chats folder is named for, or
 * undefined for one that is not a project's: a temporary or hidden one, or
 * an old animator's (`<id>#animator:…`).
 */
const projectIdOf = (name: string): string | undefined => {
  if (name.startsWith('.')) {
    return undefined;
  }
  try {
    const id = decodeURIComponent(name);
    return id.length > 0 && !id.includes('#') ? id : undefined;
  } catch {
    return undefined;
  }
};

/**
 * Every project's old chat folder in `legacyRoot` (an app's
 * `<userData>/studio-chat/<project id>`) brought into `sharedRoot`, under
 * the folder that app's list names for the id, and marked as used in
 * `owner`. A chat whose id no list names stays where it is; one being
 * written by another app now is left for a later start; one that fails is
 * left as it is.
 */
export const bringChatsInto = (
  legacyRoot: string,
  sharedRoot: string,
  owner: TStudioApp,
  {
    folderOf,
    deps,
    logger,
  }: {
    /** The project folder the app's own list names for an id. */
    folderOf: (projectId: string) => string | undefined;
    deps?: IShareDeps;
    logger?: { warn(message: string): void };
  },
): IBroughtChats => {
  const brought: IBroughtChats = {
    moved: [],
    merged: [],
    held: [],
    unknown: [],
  };
  if (!isPlainFolder(legacyRoot)) {
    return brought;
  }
  foldersIn(legacyRoot).forEach((name) => {
    const projectId = projectIdOf(name);
    if (projectId === undefined) {
      return;
    }
    const from = path.join(legacyRoot, name);
    const folder = folderOf(projectId);
    if (folder === undefined || !path.isAbsolute(folder)) {
      if (
        [...SHARED_CHAT_FILES, ...SHARED_CHAT_FOLDERS].some((item) =>
          statOf(path.join(from, item)),
        )
      ) {
        brought.unknown.push(projectId);
      }
      return;
    }
    const to = sharedChatDir(sharedRoot, folder);
    try {
      const outcome = bringChatInto(from, to, owner, deps);
      if (outcome === 'moved' || outcome === 'merged') {
        markChat(to, owner, folder);
        brought[outcome].push(projectId);
      } else if (outcome === 'held') {
        brought.held.push(projectId);
      }
    } catch (error) {
      logger?.warn(
        `The chat of ${projectId} was not brought into the shared chats: ${String(error)}`,
      );
    }
  });
  return brought;
};

/**
 * A project's shared chat follows its folder when the folder is renamed or
 * moved: merged into what is already there, as `bringChatInto` merges.
 * Left as it is while another app writes it.
 */
export const moveSharedChat = (
  sharedRoot: string,
  fromFolder: string,
  toFolder: string,
  app: TStudioApp,
  deps?: IShareDeps,
): TBroughtChat => {
  const from = sharedChatDir(sharedRoot, fromFolder);
  const to = sharedChatDir(sharedRoot, toFolder);
  if (path.resolve(from) === path.resolve(to)) {
    return 'nothing';
  }
  if (chatHolder(from, app, deps)) {
    return 'held';
  }
  const outcome = bringChatInto(from, to, app, deps);
  if (outcome === 'moved' || outcome === 'merged') {
    const mark = readChatMark(from);
    writeWhole(
      path.join(to, CHAT_MARK_FILE),
      JSON.stringify({
        apps: [...new Set([...mark.apps, ...readChatMark(to).apps, app])],
        folder: toFolder,
      }),
    );
    removeHere(path.join(from, CHAT_MARK_FILE));
    releaseChatLock(from, app, deps);
    if (isPlainFolder(from) && fs.readdirSync(from).length === 0) {
      fs.rmdirSync(from);
    }
  }
  return outcome;
};
