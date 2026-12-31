/** @jest-environment node */
import fs from 'fs';
import os from 'os';
import path from 'path';
import {
  bringChatInto,
  bringChatsInto,
  chatFolderKey,
  chatHolder,
  markChat,
  moveSharedChat,
  readChatLock,
  readChatMark,
  releaseChatLock,
  sharedChatDir,
  sharedChatsRoot,
  takeChatLock,
  touchChatLock,
  type IShareDeps,
} from '../../../main/studioShare/sharedChats';

// The chats FluidWallpapers and FluidEQ share (`sharedChats.ts`, Ivan
// 2026-12-02: "no copy", "both apps work on the same" chats): where they
// are, the one-writer lock, and the old chats brought in by renaming, with
// nothing lost when both apps had the same chat.

const ID = '11111111-2222-4333-8444-555555555555';
const BOOT = 1_700_000_000_000;

let outer: string;
beforeEach(() => {
  outer = fs.mkdtempSync(path.join(os.tmpdir(), 'shared-chats-'));
});
afterEach(() => {
  fs.rmSync(outer, { recursive: true, force: true });
});

/** A process of one of the apps, on a machine that started at BOOT. */
const machine = (pid: number, running: number[], boot = BOOT): IShareDeps => ({
  pid,
  boot,
  alive: (other) => running.includes(other),
  now: () => BOOT + 60_000,
});

const write = (file: string, text: string, mtimeMs?: number) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
  if (mtimeMs !== undefined) {
    fs.utimesSync(file, mtimeMs / 1000, mtimeMs / 1000);
  }
};

/** `file` held by another program that lets nobody read it, until the answer is called. */
const holdFile = (file: string): (() => void) => {
  const read = fs.readFileSync;
  const spy = jest.spyOn(fs, 'readFileSync').mockImplementation(((
    ...all: Parameters<typeof read>
  ) => {
    if (String(all[0]) === file) {
      throw Object.assign(new Error('EBUSY'), { code: 'EBUSY' });
    }
    return read(...all);
  }) as typeof read);
  return () => spy.mockRestore();
};

/** Folders named without regard to case, as Windows names them (`chatFolderKey`). */
const onWindows = process.platform === 'win32' ? describe : describe.skip;

const chat = (ids: string[], first?: string, sessionId?: string) =>
  JSON.stringify({
    ...(sessionId ? { sessionId } : {}),
    entries: ids.map((id, at) =>
      at === 0
        ? { kind: 'me', id, text: first ?? 'make it glow' }
        : { kind: 'claude', id, text: 'ok', steps: [], state: 'done' },
    ),
  });

const idsIn = (file: string): string[] =>
  (
    JSON.parse(fs.readFileSync(file, 'utf8')) as {
      entries: { id: string }[];
    }
  ).entries.map((entry) => entry.id);

describe('where the shared chats are', () => {
  it('lives in the user folder, outside AppData', () => {
    const home = path.join(outer, 'home');
    expect(sharedChatsRoot(home)).toBe(
      path.join(home, '.ivancosoftware', 'studio-chat'),
    );
  });

  it('keeps one chat per project folder, however each app writes the folder', () => {
    const root = path.join(outer, 'shared');
    // Folders as this platform writes them: `D:\Scenes\Coral reef` is one
    // long name on Linux, where a backslash separates nothing.
    const scenes = path.join(outer, 'Scenes');
    const dir = sharedChatDir(root, path.join(scenes, 'Coral reef'));
    expect(path.dirname(dir)).toBe(root);
    expect(path.basename(dir)).toMatch(/^coral reef-[0-9a-f]{16}$/i);
    expect(sharedChatDir(root, path.join(scenes, 'Coral'))).not.toBe(dir);
    // A name no folder could hold still makes a plain one.
    expect(
      path.basename(sharedChatDir(root, path.join(scenes, '珊瑚'))),
    ).toMatch(/^_+-[0-9a-f]{16}$/);
  });

  onWindows('on Windows', () => {
    it('takes a folder however it is spelled as the same one', () => {
      const root = path.join(outer, 'shared');
      const dir = sharedChatDir(root, 'D:\\Scenes\\Coral reef');
      expect(sharedChatDir(root, 'd:/scenes/coral reef/')).toBe(dir);
      expect(chatFolderKey('D:/Scenes/Coral reef\\')).toBe(
        'd:\\scenes\\coral reef',
      );
    });
  });
});

describe('the one-writer lock', () => {
  const dir = () => path.join(outer, 'shared', ID);

  it('is taken by one app, and the other is told who has it', () => {
    const wallpapers = machine(100, [100, 200]);
    const fluideq = machine(200, [100, 200]);
    expect(takeChatLock(dir(), 'fluidwallpapers', wallpapers)).toEqual({
      taken: true,
    });
    expect(takeChatLock(dir(), 'fluideq', fluideq)).toEqual({
      taken: false,
      heldBy: 'fluidwallpapers',
    });
    expect(chatHolder(dir(), 'fluideq', fluideq)).toBe('fluidwallpapers');
    // Its own holder sees nobody else.
    expect(chatHolder(dir(), 'fluidwallpapers', wallpapers)).toBeUndefined();
    // Taking it again keeps it.
    expect(takeChatLock(dir(), 'fluidwallpapers', wallpapers)).toEqual({
      taken: true,
    });
  });

  it('is let go of only by its holder', () => {
    const wallpapers = machine(100, [100, 200]);
    const fluideq = machine(200, [100, 200]);
    takeChatLock(dir(), 'fluidwallpapers', wallpapers);
    releaseChatLock(dir(), 'fluideq', fluideq);
    expect(readChatLock(dir())?.app).toBe('fluidwallpapers');
    releaseChatLock(dir(), 'fluidwallpapers', wallpapers);
    expect(readChatLock(dir())).toBeUndefined();
    expect(takeChatLock(dir(), 'fluideq', fluideq)).toEqual({ taken: true });
  });

  it('is taken over when its app ended without letting go', () => {
    takeChatLock(dir(), 'fluidwallpapers', machine(100, [100]));
    // FluidWallpapers crashed: process 100 is gone.
    const fluideq = machine(200, [200]);
    expect(chatHolder(dir(), 'fluideq', fluideq)).toBeUndefined();
    expect(takeChatLock(dir(), 'fluideq', fluideq)).toEqual({ taken: true });
    expect(readChatLock(dir())?.app).toBe('fluideq');
  });

  it('is taken over after Windows started again, even if its process number came back', () => {
    takeChatLock(dir(), 'fluidwallpapers', machine(100, [100]));
    const afterRestart = machine(200, [100, 200], BOOT + 3_600_000);
    expect(takeChatLock(dir(), 'fluideq', afterRestart)).toEqual({
      taken: true,
    });
  });

  it('tells two processes of the same app apart', () => {
    takeChatLock(dir(), 'fluidwallpapers', machine(100, [100, 300]));
    expect(
      takeChatLock(dir(), 'fluidwallpapers', machine(300, [100, 300])),
    ).toEqual({ taken: false, heldBy: 'fluidwallpapers' });
  });

  it('is taken over when its holder stopped refreshing it, even if its process number is alive', () => {
    const wallpapers = machine(100, [100, 200]);
    takeChatLock(dir(), 'fluidwallpapers', wallpapers);
    const lock = path.join(dir(), 'writer.lock');
    // Written a moment ago: held.
    fs.utimesSync(lock, (BOOT + 50_000) / 1000, (BOOT + 50_000) / 1000);
    expect(chatHolder(dir(), 'fluideq', machine(200, [100, 200]))).toBe(
      'fluidwallpapers',
    );
    // Refreshed by its holder at each write.
    fs.utimesSync(lock, BOOT / 1000 - 3600, BOOT / 1000 - 3600);
    touchChatLock(dir(), 'fluidwallpapers', wallpapers);
    expect(fs.statSync(lock).mtimeMs).toBe(BOOT + 60_000);
    // Never by another app.
    touchChatLock(dir(), 'fluideq', machine(200, [100, 200]));
    fs.utimesSync(lock, BOOT / 1000 - 3600, BOOT / 1000 - 3600);
    touchChatLock(dir(), 'fluideq', machine(200, [100, 200]));
    expect(fs.statSync(lock).mtimeMs).toBe(BOOT - 3_600_000);
    // An hour without a write: process 100 is some other program now.
    expect(chatHolder(dir(), 'fluideq', machine(200, [100, 200]))).toBe(
      undefined,
    );
    expect(takeChatLock(dir(), 'fluideq', machine(200, [100, 200]))).toEqual({
      taken: true,
    });
  });

  it('is its holder’s still while another program lets nobody read it', () => {
    const lock = path.join(dir(), 'writer.lock');
    takeChatLock(dir(), 'fluidwallpapers', machine(100, [100, 200]));
    // Taken a minute ago, by an app thinking since.
    fs.utimesSync(lock, BOOT / 1000, BOOT / 1000);
    const real = fs.readFileSync;
    // Windows' own answers: held to a reader, and there to a maker.
    const reading = jest
      .spyOn(fs, 'readFileSync')
      .mockImplementation((file, options) => {
        if (file === lock) {
          throw Object.assign(new Error('EBUSY'), { code: 'EBUSY' });
        }
        return real(file, options ?? null);
      });
    const fluideq = machine(200, [100, 200]);
    expect(chatHolder(dir(), 'fluideq', fluideq)).toBe('fluidwallpapers');
    expect(takeChatLock(dir(), 'fluideq', fluideq)).toEqual({
      taken: false,
      heldBy: 'fluidwallpapers',
    });
    reading.mockRestore();
    expect(readChatLock(dir())?.app).toBe('fluidwallpapers');
  });

  it('takes over a lock file that never read, once it is old', () => {
    write(path.join(dir(), 'writer.lock'), '{', BOOT - 60_000);
    expect(takeChatLock(dir(), 'fluideq', machine(200, [200]))).toEqual({
      taken: true,
    });
  });
});

it('a chat’s mark that cannot be read now is not written over', () => {
  const dir = path.join(outer, 'shared', ID);
  const folder = path.resolve(outer, 'Coral');
  markChat(dir, 'fluideq', folder);
  const free = holdFile(path.join(dir, 'project.json'));
  markChat(dir, 'fluidwallpapers', path.resolve(outer, 'Elsewhere'));
  free();
  expect(readChatMark(dir)).toEqual({ apps: ['fluideq'], folder });
  markChat(dir, 'fluidwallpapers');
  expect(readChatMark(dir)).toEqual({
    apps: ['fluideq', 'fluidwallpapers'],
    folder,
  });
});

describe('bringing an old chat in', () => {
  const from = () => path.join(outer, 'legacy', ID);
  const to = () => path.join(outer, 'shared', ID);
  const deps = machine(100, [100]);

  it('moves the shared parts, and leaves what only the app uses', () => {
    write(path.join(from(), 'chat.json'), chat(['m1', 'r1']));
    write(path.join(from(), 'versions', 'r1', 'pack.json'), '{}');
    write(path.join(from(), 'past', 'p1', 'chat.json'), chat(['x']));
    write(path.join(from(), 'draft.json'), '{"text":"hi"}');
    write(path.join(from(), 'allowed-tools.json'), '[]');
    write(path.join(from(), 'brief.txt'), 'the brief');
    expect(bringChatInto(from(), to(), 'fluidwallpapers', deps)).toBe('moved');
    expect(idsIn(path.join(to(), 'chat.json'))).toEqual(['m1', 'r1']);
    expect(fs.existsSync(path.join(to(), 'versions', 'r1', 'pack.json'))).toBe(
      true,
    );
    expect(fs.existsSync(path.join(to(), 'past', 'p1', 'chat.json'))).toBe(
      true,
    );
    expect(fs.existsSync(path.join(to(), 'draft.json'))).toBe(true);
    expect(fs.existsSync(path.join(to(), 'allowed-tools.json'))).toBe(true);
    // Nothing shared is left behind, and nothing of the app's own came.
    expect(fs.readdirSync(from())).toEqual(['brief.txt']);
    expect(fs.existsSync(path.join(to(), 'brief.txt'))).toBe(false);
  });

  it('moves them whole from another drive, a read-only folder too', () => {
    write(path.join(from(), 'chat.json'), chat(['m1', 'r1']));
    write(path.join(from(), 'versions', 'r1', 'pack.json'), '{}');
    // Another drive: nothing can be renamed onto it. And the Node inside
    // Electron, which refuses a read-only folder (`removeWithoutFollowing.ts`).
    const refuse = (code: string) => () => {
      throw Object.assign(new Error(code), { code });
    };
    const renamed = fs.renameSync;
    const spies = [
      jest
        .spyOn(fs, 'renameSync')
        .mockImplementation((source, target) =>
          String(source).startsWith(from())
            ? refuse('EXDEV')()
            : renamed(source, target),
        ),
      jest.spyOn(fs, 'rmSync').mockImplementation((target) => {
        if (fs.statSync(target, { throwIfNoEntry: false })?.isDirectory()) {
          refuse('EPERM')();
        }
        fs.unlinkSync(target);
      }),
    ];
    try {
      expect(bringChatInto(from(), to(), 'fluideq', deps)).toBe('moved');
    } finally {
      spies.forEach((spy) => spy.mockRestore());
    }
    expect(idsIn(path.join(to(), 'chat.json'))).toEqual(['m1', 'r1']);
    expect(fs.existsSync(path.join(to(), 'versions', 'r1', 'pack.json'))).toBe(
      true,
    );
    expect(fs.existsSync(path.join(from(), 'versions'))).toBe(false);
    expect(fs.existsSync(path.join(from(), 'chat.json'))).toBe(false);
  });

  it('has nothing to bring from a folder with no chat', () => {
    write(path.join(from(), 'brief.txt'), 'the brief');
    expect(bringChatInto(from(), to(), 'fluidwallpapers', deps)).toBe(
      'nothing',
    );
    expect(fs.existsSync(to())).toBe(false);
  });

  it('keeps the shared chat when ours is a copy it went on from', () => {
    // FluidWallpapers copied FluidEQ's chat at adoption; FluidEQ went on.
    write(path.join(to(), 'chat.json'), chat(['m1', 'r1', 'm2', 'r2']), BOOT);
    write(path.join(to(), 'versions', 'r1', 'pack.json'), 'theirs');
    write(path.join(from(), 'chat.json'), chat(['m1', 'r1']), BOOT + 1000);
    write(path.join(from(), 'versions', 'r1', 'pack.json'), 'ours');
    expect(bringChatInto(from(), to(), 'fluidwallpapers', deps)).toBe('merged');
    expect(idsIn(path.join(to(), 'chat.json'))).toEqual([
      'm1',
      'r1',
      'm2',
      'r2',
    ]);
    expect(
      fs.readFileSync(path.join(to(), 'versions', 'r1', 'pack.json'), 'utf8'),
    ).toBe('theirs');
    expect(fs.existsSync(path.join(to(), 'past'))).toBe(false);
    expect(fs.readdirSync(from())).toEqual([]);
  });

  it('takes ours when it went on from the shared one', () => {
    write(path.join(to(), 'chat.json'), chat(['m1', 'r1']), BOOT + 5000);
    write(path.join(from(), 'chat.json'), chat(['m1', 'r1', 'm2', 'r2']), BOOT);
    write(path.join(from(), 'versions', 'r2', 'pack.json'), 'ours');
    expect(bringChatInto(from(), to(), 'fluidwallpapers', deps)).toBe('merged');
    expect(idsIn(path.join(to(), 'chat.json'))).toEqual([
      'm1',
      'r1',
      'm2',
      'r2',
    ]);
    expect(fs.existsSync(path.join(to(), 'versions', 'r2', 'pack.json'))).toBe(
      true,
    );
  });

  it('keeps both when they went separate ways: the newer is the chat, the older a past chat', () => {
    write(
      path.join(to(), 'chat.json'),
      chat(['m1', 'r1', 'f2'], 'make it glow', 'session-feq'),
      BOOT,
    );
    write(path.join(to(), 'versions', 'f2', 'pack.json'), 'feq');
    write(
      path.join(from(), 'chat.json'),
      chat(['m1', 'r1', 'w2'], 'make it glow', 'session-fw'),
      BOOT + 1000,
    );
    write(path.join(from(), 'versions', 'w2', 'pack.json'), 'fw');
    expect(bringChatInto(from(), to(), 'fluidwallpapers', deps)).toBe('merged');
    expect(idsIn(path.join(to(), 'chat.json'))).toEqual(['m1', 'r1', 'w2']);
    expect(fs.existsSync(path.join(to(), 'versions', 'w2', 'pack.json'))).toBe(
      true,
    );
    const [aside] = fs.readdirSync(path.join(to(), 'past'));
    const past = path.join(to(), 'past', aside as string);
    expect(idsIn(path.join(past, 'chat.json'))).toEqual(['m1', 'r1', 'f2']);
    expect(fs.existsSync(path.join(past, 'versions', 'f2', 'pack.json'))).toBe(
      true,
    );
    expect(
      JSON.parse(fs.readFileSync(path.join(past, 'meta.json'), 'utf8')),
    ).toEqual({
      title: 'make it glow',
      savedAt: BOOT,
      sessionId: 'session-feq',
    });
  });

  it('puts ours aside when the shared one is newer and they went separate ways', () => {
    write(path.join(to(), 'chat.json'), chat(['m1', 'f2']), BOOT + 1000);
    write(path.join(from(), 'chat.json'), chat(['m1', 'w2']), BOOT);
    expect(bringChatInto(from(), to(), 'fluidwallpapers', deps)).toBe('merged');
    expect(idsIn(path.join(to(), 'chat.json'))).toEqual(['m1', 'f2']);
    const [aside] = fs.readdirSync(path.join(to(), 'past'));
    expect(
      idsIn(path.join(to(), 'past', aside as string, 'chat.json')),
    ).toEqual(['m1', 'w2']);
  });

  it('joins the past chats, one copy of each', () => {
    write(path.join(to(), 'chat.json'), chat(['m1']), BOOT + 1000);
    write(path.join(to(), 'past', 'p1', 'chat.json'), chat(['a']));
    write(path.join(from(), 'chat.json'), chat(['m1']), BOOT);
    write(path.join(from(), 'past', 'p1', 'chat.json'), chat(['a']));
    write(path.join(from(), 'past', 'p2', 'chat.json'), chat(['b']));
    bringChatInto(from(), to(), 'fluidwallpapers', deps);
    expect(fs.readdirSync(path.join(to(), 'past')).sort()).toEqual([
      'p1',
      'p2',
    ]);
    expect(fs.existsSync(path.join(from(), 'past'))).toBe(false);
  });

  it('keeps the newer draft', () => {
    write(path.join(to(), 'chat.json'), chat(['m1']), BOOT);
    write(path.join(to(), 'draft.json'), 'old', BOOT);
    write(path.join(from(), 'chat.json'), chat(['m1']), BOOT);
    write(path.join(from(), 'draft.json'), 'new', BOOT + 1000);
    bringChatInto(from(), to(), 'fluidwallpapers', deps);
    expect(fs.readFileSync(path.join(to(), 'draft.json'), 'utf8')).toBe('new');
    expect(fs.existsSync(path.join(from(), 'draft.json'))).toBe(false);
  });

  it('waits while the other app writes the shared chat', () => {
    takeChatLock(to(), 'fluideq', machine(200, [100, 200]));
    write(path.join(from(), 'chat.json'), chat(['m1']));
    expect(
      bringChatInto(from(), to(), 'fluidwallpapers', machine(100, [100, 200])),
    ).toBe('held');
    expect(fs.existsSync(path.join(from(), 'chat.json'))).toBe(true);
  });

  it('never follows a link', () => {
    const elsewhere = path.join(outer, 'elsewhere');
    write(path.join(elsewhere, 'pack.json'), 'theirs');
    write(path.join(from(), 'chat.json'), chat(['m1']));
    fs.symlinkSync(elsewhere, path.join(from(), 'versions'), 'junction');
    bringChatInto(from(), to(), 'fluidwallpapers', deps);
    expect(fs.existsSync(path.join(to(), 'versions'))).toBe(false);
    expect(fs.existsSync(path.join(elsewhere, 'pack.json'))).toBe(true);
  });
});

describe('an old chat read in place, then brought in by its own app', () => {
  // FluidWallpapers shows FluidEQ's old chat where it is and writes only
  // what is said after it, with a `history` field; the FluidEQ that shares
  // the chats brings its old chat in at its start.
  const from = () => path.join(outer, 'legacy', ID);
  const to = () => path.join(outer, 'shared', ID);
  const deps = machine(100, [100]);

  /** A shared chat going on from the old chat's entry `last`. */
  const goingOn = (ids: string[], last: string, sessionId?: string) =>
    JSON.stringify({
      ...(JSON.parse(chat(ids, 'and slower', sessionId)) as object),
      context: { used: 1000, size: 200000 },
      history: { app: 'fluideq', last },
    });

  const read = (file: string) =>
    JSON.parse(fs.readFileSync(file, 'utf8')) as Record<string, unknown>;

  it('joins the two into one chat: the old entries, then what was said since, each once', () => {
    write(
      path.join(from(), 'chat.json'),
      chat(['m1', 'r1'], 'make it glow', 'session-feq'),
      BOOT,
    );
    write(path.join(from(), 'versions', 'r1', 'pack.json'), 'feq');
    write(
      path.join(to(), 'chat.json'),
      goingOn(['m2', 'r2'], 'r1', 'session-feq'),
      BOOT + 1000,
    );
    write(path.join(to(), 'versions', 'r2', 'pack.json'), 'fw');

    expect(bringChatInto(from(), to(), 'fluideq', deps)).toBe('merged');

    const joined = read(path.join(to(), 'chat.json'));
    expect(idsIn(path.join(to(), 'chat.json'))).toEqual([
      'm1',
      'r1',
      'm2',
      'r2',
    ]);
    expect(joined.history).toBeUndefined();
    expect(joined.sessionId).toBe('session-feq');
    expect(joined.context).toEqual({ used: 1000, size: 200000 });
    // Both chats' versions, side by side.
    expect(fs.readdirSync(path.join(to(), 'versions')).sort()).toEqual([
      'r1',
      'r2',
    ]);
    // One chat: no past chat made, nothing left behind.
    expect(fs.existsSync(path.join(to(), 'past'))).toBe(false);
    expect(fs.readdirSync(from())).toEqual([]);
  });

  it('shows an entry the shared chat holds too only once', () => {
    write(path.join(from(), 'chat.json'), chat(['m1', 'r1']), BOOT);
    write(path.join(to(), 'chat.json'), goingOn(['r1', 'm2'], 'r1'), BOOT);

    bringChatInto(from(), to(), 'fluideq', deps);

    expect(idsIn(path.join(to(), 'chat.json'))).toEqual(['m1', 'r1', 'm2']);
  });

  it('keeps the shared chat its own conversation once it has one', () => {
    write(
      path.join(from(), 'chat.json'),
      chat(['m1', 'r1'], 'make it glow', 'session-feq'),
    );
    write(path.join(to(), 'chat.json'), goingOn(['m2'], 'r1', 'session-fw'));

    bringChatInto(from(), to(), 'fluideq', deps);

    expect(read(path.join(to(), 'chat.json')).sessionId).toBe('session-fw');
  });

  it('keeps what the old app said after it as a past chat: nothing lost', () => {
    // An older FluidEQ went on in its old chat meanwhile.
    write(path.join(from(), 'chat.json'), chat(['m1', 'r1', 'm3', 'r3']), BOOT);
    write(path.join(to(), 'chat.json'), goingOn(['m2', 'r2'], 'r1'), BOOT);

    bringChatInto(from(), to(), 'fluideq', deps);

    expect(idsIn(path.join(to(), 'chat.json'))).toEqual([
      'm1',
      'r1',
      'm2',
      'r2',
    ]);
    const past = fs.readdirSync(path.join(to(), 'past'));
    expect(past).toHaveLength(1);
    expect(
      idsIn(path.join(to(), 'past', past[0] as string, 'chat.json')),
    ).toEqual(['m1', 'r1', 'm3', 'r3']);
    expect(fs.existsSync(path.join(from(), 'chat.json'))).toBe(false);
  });

  it('lets the old chat go when it was put aside whole, its history with it', () => {
    write(path.join(from(), 'chat.json'), chat(['m1', 'r1']), BOOT + 1000);
    write(path.join(to(), 'chat.json'), chat([]), BOOT);
    write(path.join(to(), 'past', 'p1', 'chat.json'), chat(['m1', 'r1', 'm2']));

    bringChatInto(from(), to(), 'fluideq', deps);

    expect(idsIn(path.join(to(), 'chat.json'))).toEqual([]);
    expect(fs.readdirSync(path.join(to(), 'past'))).toEqual(['p1']);
    expect(fs.existsSync(path.join(from(), 'chat.json'))).toBe(false);
  });

  it('lets it go too when the chat put aside kept only its latest entries', () => {
    write(
      path.join(from(), 'chat.json'),
      chat(['m1', 'r1', 'm2']),
      BOOT + 1000,
    );
    write(path.join(to(), 'chat.json'), chat([]), BOOT);
    write(path.join(to(), 'past', 'p1', 'chat.json'), chat(['r1', 'm2', 'r2']));

    bringChatInto(from(), to(), 'fluideq', deps);

    expect(fs.readdirSync(path.join(to(), 'past'))).toEqual(['p1']);
    expect(fs.existsSync(path.join(from(), 'chat.json'))).toBe(false);
  });

  it("goes on only from its own app's old chat", () => {
    write(path.join(from(), 'chat.json'), chat(['m1', 'r1']), BOOT);
    write(path.join(to(), 'chat.json'), goingOn(['m2'], 'r1'), BOOT + 1000);

    // FluidWallpapers' own old chat, with the same ids: not FluidEQ's.
    bringChatInto(from(), to(), 'fluidwallpapers', deps);

    expect(read(path.join(to(), 'chat.json')).history).toEqual({
      app: 'fluideq',
      last: 'r1',
    });
    expect(idsIn(path.join(to(), 'chat.json'))).toEqual(['m2']);
    expect(fs.readdirSync(path.join(to(), 'past'))).toHaveLength(1);
  });
});

describe('bringing every old chat in', () => {
  const legacy = () => path.join(outer, 'userData', 'studio-chat');
  const shared = () => path.join(outer, 'shared');
  let FOLDER = '';
  beforeEach(() => {
    FOLDER = path.join(outer, 'Scenes', 'Coral');
  });

  it('brings each project under its folder, marks it, and skips the rest', () => {
    const other = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';
    const forgotten = 'bbbbbbbb-bbbb-4ccc-8ddd-eeeeeeeeeeee';
    write(path.join(legacy(), ID, 'chat.json'), chat(['m1']));
    write(path.join(legacy(), other, 'brief.txt'), 'no chat');
    write(path.join(legacy(), forgotten, 'chat.json'), chat(['m7']));
    write(path.join(legacy(), `.adopting-${ID}`, 'chat.json'), chat(['m9']));
    write(
      path.join(legacy(), encodeURIComponent(`${ID}#animator:x`), 'chat.json'),
      chat(['m8']),
    );
    write(path.join(legacy(), 'limits.json'), '{}');
    const folderOf = (id: string) =>
      id === ID || id === other ? FOLDER : undefined;
    const brought = bringChatsInto(legacy(), shared(), 'fluideq', {
      folderOf,
      deps: machine(100, [100]),
    });
    expect(brought).toEqual({
      moved: [ID],
      merged: [],
      held: [],
      unknown: [forgotten],
    });
    const dir = sharedChatDir(shared(), FOLDER);
    expect(idsIn(path.join(dir, 'chat.json'))).toEqual(['m1']);
    expect(readChatMark(dir)).toEqual({ apps: ['fluideq'], folder: FOLDER });
    expect(fs.readdirSync(shared())).toEqual([path.basename(dir)]);
    // The forgotten project's chat stays where it was.
    expect(fs.existsSync(path.join(legacy(), forgotten, 'chat.json'))).toBe(
      true,
    );
    // A second start finds nothing more to bring.
    expect(
      bringChatsInto(legacy(), shared(), 'fluideq', {
        folderOf,
        deps: machine(100, [100]),
      }),
    ).toEqual({ moved: [], merged: [], held: [], unknown: [forgotten] });
  });

  onWindows('on Windows', () => {
    it('brings the chats two lists keep for one folder into one, nothing lost', () => {
      // FluidEQ installed and in development give the folder ids of their own.
      const installed = path.join(outer, 'fluideq-app', 'studio-chat');
      const development = path.join(outer, 'FluidEQ', 'studio-chat');
      const devId = 'cccccccc-bbbb-4ccc-8ddd-eeeeeeeeeeee';
      write(
        path.join(installed, ID, 'chat.json'),
        chat(['i1', 'i2']),
        BOOT + 1000,
      );
      write(path.join(development, devId, 'chat.json'), chat(['d1']), BOOT);
      bringChatsInto(installed, shared(), 'fluideq', {
        folderOf: (id) => (id === ID ? FOLDER : undefined),
        deps: machine(100, [100]),
      });
      expect(
        bringChatsInto(development, shared(), 'fluideq', {
          folderOf: (id) =>
            id === devId ? `${FOLDER.toUpperCase()}\\` : undefined,
          deps: machine(100, [100]),
        }).merged,
      ).toEqual([devId]);
      const dir = sharedChatDir(shared(), FOLDER);
      expect(idsIn(path.join(dir, 'chat.json'))).toEqual(['i1', 'i2']);
      const [aside] = fs.readdirSync(path.join(dir, 'past'));
      expect(
        idsIn(path.join(dir, 'past', aside as string, 'chat.json')),
      ).toEqual(['d1']);
    });
  });
});

describe('a chat following its folder', () => {
  const shared = () => path.join(outer, 'shared');
  let OLD = '';
  let NEW = '';
  beforeEach(() => {
    OLD = path.join(outer, 'Scenes', 'Coral');
    NEW = path.join(outer, 'Scenes', 'Coral reef');
  });

  it('moves with a renamed folder', () => {
    const from = sharedChatDir(shared(), OLD);
    write(path.join(from, 'chat.json'), chat(['m1']));
    write(
      path.join(from, 'project.json'),
      JSON.stringify({ apps: ['fluideq'], folder: OLD }),
    );
    expect(
      moveSharedChat(
        shared(),
        OLD,
        NEW,
        'fluidwallpapers',
        machine(100, [100]),
      ),
    ).toBe('moved');
    const to = sharedChatDir(shared(), NEW);
    expect(idsIn(path.join(to, 'chat.json'))).toEqual(['m1']);
    expect(readChatMark(to)).toEqual({
      apps: ['fluideq', 'fluidwallpapers'],
      folder: NEW,
    });
    expect(fs.existsSync(from)).toBe(false);
  });

  // By copying then: `fs.cpSync` gave the copy the read-only mark of a folder
  // OneDrive keeps, and Electron's `fs.rmSync` could not take the old one away.
  it('moves whole to another drive, and one that cannot stays whole where it was', () => {
    const across = jest.spyOn(fs, 'renameSync').mockImplementation(() => {
      throw Object.assign(new Error('EXDEV'), { code: 'EXDEV' });
    });
    const asked = [jest.spyOn(fs, 'cpSync'), jest.spyOn(fs, 'rmSync')];
    const old = path.join(outer, 'old');
    const files = {
      [`${ID}/chat.json`]: chat(['m1']),
      [`${ID}/versions/1/scene.frag`]: 'one',
      [`${ID}/versions/1/art/a.png`]: 'picture',
    };
    Object.entries(files).forEach(([file, text]) =>
      write(path.join(old, file), text),
    );
    const bring = () =>
      bringChatsInto(old, shared(), 'fluideq', {
        folderOf: () => OLD,
        deps: machine(100, [100]),
      });
    const copy = fs.copyFileSync;
    const full = jest
      .spyOn(fs, 'copyFileSync')
      .mockImplementation((from, to) => {
        if (String(from).endsWith('a.png')) {
          throw Object.assign(new Error('ENOSPC'), { code: 'ENOSPC' });
        }
        copy(from, to);
      });
    const dir = sharedChatDir(shared(), OLD);
    try {
      bring();
    } catch {
      // Refused or thrown, what matters is what stands on the disk.
    }
    expect(
      fs.readFileSync(path.join(old, ID, 'versions/1/art/a.png'), 'utf8'),
    ).toBe('picture');
    expect(fs.existsSync(path.join(dir, 'versions', '1'))).toBe(false);

    full.mockRestore();
    bring();
    expect(idsIn(path.join(dir, 'chat.json'))).toEqual(['m1']);
    expect(
      fs.readFileSync(path.join(dir, 'versions/1/art/a.png'), 'utf8'),
    ).toBe('picture');
    expect(fs.existsSync(path.join(old, ID, 'versions'))).toBe(false);
    expect(across).toHaveBeenCalled();
    expect(asked[0]).not.toHaveBeenCalled();
    expect(
      asked[1].mock.calls.map(([, options]) => options),
    ).not.toContainEqual(expect.objectContaining({ recursive: true }));
    jest.restoreAllMocks();
  });

  it('stays while the other app writes it', () => {
    const from = sharedChatDir(shared(), OLD);
    write(path.join(from, 'chat.json'), chat(['m1']));
    takeChatLock(from, 'fluideq', machine(200, [100, 200]));
    expect(
      moveSharedChat(
        shared(),
        OLD,
        NEW,
        'fluidwallpapers',
        machine(100, [100, 200]),
      ),
    ).toBe('held');
    expect(fs.existsSync(path.join(from, 'chat.json'))).toBe(true);
  });
});
