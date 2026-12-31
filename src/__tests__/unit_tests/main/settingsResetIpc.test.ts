/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import fs from 'fs';
import os from 'os';
import path from 'path';
import ts from 'typescript';
import type { IpcMainInvokeEvent, WebContents } from 'electron';
import {
  registerSettingsResetIpc,
  SETTINGS_RESET_CHANNEL,
  type ISettingsResetDeps,
} from 'main/ipc/settingsReset';
import {
  readMotionPreference,
  writeMotionPreference,
} from 'main/motionPreference';

type THandler = (event: IpcMainInvokeEvent) => unknown;
const mockHandlers = new Map<string, THandler>();
const mockLogin = { openAtLogin: true, refuse: false };

jest.mock('electron', () => ({
  ipcMain: {
    handle: (channel: string, handler: THandler) =>
      mockHandlers.set(channel, handler),
    removeHandler: (channel: string) => mockHandlers.delete(channel),
  },
  app: {
    isPackaged: true,
    getAppPath: () => 'C:\\FluidEQ\\resources\\app.asar',
    getLoginItemSettings: () => ({
      openAtLogin: mockLogin.openAtLogin,
      executableWillLaunchAtLogin: mockLogin.openAtLogin,
    }),
    setLoginItemSettings: ({ openAtLogin }: { openAtLogin: boolean }) => {
      if (mockLogin.refuse) {
        throw new Error('Access is denied.');
      }
      mockLogin.openAtLogin = openAtLogin;
    },
  },
}));

const contents = () => ({ mainFrame: {} }) as unknown as WebContents;

/** A request from `sender`'s own page, or from a frame inside it. */
const askFrom = (sender: WebContents, fromInnerFrame = false) => {
  const handler = mockHandlers.get(SETTINGS_RESET_CHANNEL);
  if (!handler) {
    throw new Error('the reset channel was never registered');
  }
  return handler({
    sender,
    senderFrame: fromInnerFrame ? {} : sender.mainFrame,
  } as unknown as IpcMainInvokeEvent);
};

/**
 * "Reset all settings", main's half: every setting main keeps goes back to a
 * new install's, a part that fails does not stop the rest, and nobody but
 * FluidEQ's own window may ask.
 */
// Windows' login items: Linux keeps its entry in the XDG autostart folder
// (`linuxAutostart.test.ts`). Pinned so a run on Linux tests the same thing.
const platform = Object.getOwnPropertyDescriptor(process, 'platform');
beforeAll(() => {
  Object.defineProperty(process, 'platform', { value: 'win32' });
});
afterAll(() => {
  if (platform) {
    Object.defineProperty(process, 'platform', platform);
  }
});

describe('resetting the settings main keeps', () => {
  let folder: string;
  let owner: WebContents;
  let deps: ISettingsResetDeps;
  let dispose: () => void;

  beforeEach(() => {
    folder = fs.mkdtempSync(path.join(os.tmpdir(), 'fluideq-reset-'));
    writeMotionPreference(folder, 'reduced');
    mockLogin.openAtLogin = true;
    mockLogin.refuse = false;
    owner = contents();
    deps = {
      userDataDir: folder,
      ownerContents: () => owner,
      resetLighting: jest.fn(),
      resetEngineKey: jest.fn(() => Promise.resolve()),
      resetFeatures: jest.fn(),
      unpinWindow: jest.fn(),
      showGraph: jest.fn(),
      logger: { error: jest.fn() },
    };
    ({ dispose } = registerSettingsResetIpc(deps));
  });
  afterEach(() => {
    dispose();
    fs.rmSync(folder, { recursive: true, force: true });
  });

  it('puts every one of them back as a new install has it', () => {
    askFrom(owner);

    expect(readMotionPreference(folder)).toBe('full');
    expect(mockLogin.openAtLogin).toBe(false);
    expect(deps.resetLighting).toHaveBeenCalledTimes(1);
    expect(deps.resetEngineKey).toHaveBeenCalledTimes(1);
    // Every part of FluidEQ on again, as a new install has them.
    expect(deps.resetFeatures).toHaveBeenCalledTimes(1);
    expect(deps.unpinWindow).toHaveBeenCalledTimes(1);
    // The graph's on/off switch, from the checklist (Ivan, 2026-10-26).
    expect(deps.showGraph).toHaveBeenCalledTimes(1);
    expect(deps.logger.error).not.toHaveBeenCalled();
  });

  it('resets the rest when Windows keeps the startup entry', () => {
    mockLogin.refuse = true;

    askFrom(owner);

    expect(mockLogin.openAtLogin).toBe(true);
    expect(deps.logger.error).toHaveBeenCalledWith(
      'Settings reset: could not reset the start with Windows',
      expect.any(Error),
    );
    expect(readMotionPreference(folder)).toBe('full');
    expect(deps.unpinWindow).toHaveBeenCalledTimes(1);
  });

  it('preserves app news history so resetting preferences cannot repeat dismissed news', () => {
    const history = JSON.stringify({
      items: [],
      seen: { public: { startsAt: 1793199600000, id: 25 } },
    });
    const remembered = path.join(folder, 'app-news.json');
    fs.writeFileSync(remembered, history);
    askFrom(owner);
    expect(fs.readFileSync(remembered, 'utf8')).toBe(history);
  });

  it('resets the rest when one part throws', () => {
    jest.mocked(deps.resetLighting).mockImplementation(() => {
      throw new Error('disposed');
    });

    askFrom(owner);

    expect(deps.logger.error).toHaveBeenCalledWith(
      'Settings reset: could not reset the desk lights',
      expect.any(Error),
    );
    expect(deps.resetEngineKey).toHaveBeenCalledTimes(1);
    expect(deps.unpinWindow).toHaveBeenCalledTimes(1);
  });

  it('accepts a synchronous reset callback returning its new state', async () => {
    jest
      .mocked(deps.resetLighting)
      .mockImplementation(() => ({ enabled: false }));
    await askFrom(owner);
    expect(deps.resetLighting).toHaveBeenCalledTimes(1);
    expect(deps.logger.error).not.toHaveBeenCalled();
  });

  it('waits for the engine shortcut choice to be saved', async () => {
    let finish: () => void = () => undefined;
    jest.mocked(deps.resetEngineKey).mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        }),
    );
    let answered = false;
    const answer = Promise.resolve(askFrom(owner)).then(() => {
      answered = true;
      return undefined;
    });
    await Promise.resolve();
    expect(answered).toBe(false);
    finish();
    await answer;
    expect(answered).toBe(true);
  });

  it('reports an asynchronous shortcut reset failure and resets the other settings', async () => {
    jest
      .mocked(deps.resetEngineKey)
      .mockRejectedValue(new Error('write refused'));
    await askFrom(owner);
    expect(deps.logger.error).toHaveBeenCalledWith(
      'Settings reset: could not reset the engine on/off key',
      expect.any(Error),
    );
    expect(readMotionPreference(folder)).toBe('full');
    expect(deps.resetLighting).toHaveBeenCalledTimes(1);
  });

  it('answers nobody but FluidEQ’s own window', () => {
    expect(() => askFrom(contents())).toThrow(
      'Only FluidEQ resets its settings.',
    );
    expect(() => askFrom(owner, true)).toThrow(
      'Only FluidEQ resets its settings.',
    );

    expect(readMotionPreference(folder)).toBe('reduced');
    expect(mockLogin.openAtLogin).toBe(true);
    expect(deps.resetEngineKey).not.toHaveBeenCalled();
  });
});

/**
 * Every file main keeps in the app's data folder is a setting the reset puts
 * back, something it keeps on purpose, or not a remembered choice at all —
 * and a new one fails here until somebody decides which (Ivan, 2026-10-26:
 * "list all things we can reset"). The window's half of the same rule is
 * `renderer/settingsReset.test.ts`.
 */
const REPO = path.resolve(__dirname, '../../../..');

/** Put back by "Reset all settings" (`main/ipc/settingsReset.ts`). */
const RESET_FILES = [
  'motion.json',
  'lighting.json',
  'engine-key.json',
  // Which parts of FluidEQ are switched off: all on again, as a new install.
  'features.json',
];

/** Kept on purpose, with why. */
const KEPT_FILES = [
  // The sound: every output's EQ, layers and rack, the band layouts, what
  // each song remembers, and the files the outputs' sound moved out of.
  'device-profiles.json',
  'band-designs.json',
  'song-eq.json',
  'song-levels.json',
  'song-sound.json',
  // Which outputs a game's own sound has borrowed, so the music sound comes
  // back when the game ends: reset away, a game left playing kept its sound.
  'game-sound.json',
  // Each microphone's own rack and profile, the sound people hear of you.
  'mic-sound.json',
  'output-design-profiles-v1.json',
  'output-dsp-profiles-v1.json',
  // The engine and the outputs.
  'audio-engine.json',
  'output-formats.json',
  // Which second outputs are chosen and how loud each plays
  // (`secondOutputKeeper.ts`): kept by the page before main kept them, and
  // kept through a reset there too.
  'second-outputs.json',
  'remote-audio-lan.json',
  'remote-audio-links.json',
  // Share Audio's Fluid switch: how the linked computers' sound plays, a
  // choice about the sound like the link switches beside it.
  'remote-audio-smooth.json',
  // Where the window stands, its size and mode: a window that jumps or
  // changes shape on a reset reads as something breaking (checklist).
  'window-state.json',
  // What the listener made or keeps.
  'library-index.json',
  'library-playlists.json',
  '.migrated.json',
  'karaoke-session.json',
  'studio.json',
  'studio-notes.json',
  'studio-agent.json',
  // Tune with AI's, the same.
  'sound-agent.json',
  'my-curves.json',
  'user-presets.json',
  // A song's or an album's own preset, the copy in FluidEQ's own folder.
  'record-presets.json',
  // The rooms the listener brought to the Room (`rooms/ownRooms.ts`): theirs,
  // like a preset of their own. Which room plays is the sound's.
  'rooms.json',
  // The account, what it owns, and what it has agreed to or been told.
  'account.json',
  'entitlement.json',
  // Plus, the scene subscription, as the server last answered it
  // (`subscriptionRecord.ts`): reset away, a member would read as not
  // subscribed and their scenes' downloads would be judged ended.
  'plus-subscription.json',
  // The week of Plus with no card (`trialRecord.ts`): which reminder and
  // ending were put away. Reset away, both would come back.
  'plus-trial.json',
  'scene-store.json',
  // The Store's looks this account bought, and their signed files: what it
  // owns, which a reset must never take away.
  'look-store.json',
  'publications.json',
  // Which version went out from each project folder here, and what the
  // folder held then: a record of what was published, not a choice.
  'studio-published.json',
  // And which folders were compared with what came back and found edited
  // since: bookkeeping that spares reading a whole scene at every launch.
  'studio-published-checked.json',
  // Every idea the Studio's chat has shown this member (`ideasShown.ts`): a
  // record of what was seen, so the chat never proposes the same one twice;
  // reset away, the old ideas would come back.
  'studio-ideas-shown.json',
  'catalogue.json',
  'rejected.json',
  'removed.json',
  'blocked.json',
  'terms-agreed.json',
  'plus-terms-notice.json',
  'scene-announcements-seen.json',
  // Public copy and what was already read, not a preference to reset.
  'app-news.json',
  'scene-review-notice.json',
  // The looks last reported as worn, per account (`wornLooksSent.ts`): what
  // the server was told, so a launch tells it nothing twice.
  'worn-looks-sent.json',
  // The window dressed in the free week, as a picture for the question asked
  // when the week ends (`common/weekWindow.ts`): theirs, not a setting.
  'week-window.json',
  // And the one from before that week, shown beside it in its last days.
  'usual-window.json',
  // The default theme's newest version (`defaultLook.ts`): the app's own
  // base brought up to date, no choice of anybody's.
  'default-look.json',
  'forum-github.json',
  // The app's own bookkeeping, and the corrections it downloaded.
  'bug-report-mark.json',
  'unattended-update.json',
  'computer-id.json',
  // The day the engine was last counted (`engineCount.ts`): reset away, the
  // same computer would be counted twice that day, and the totals are daily.
  'engine-count.json',
  // The Store's counts not yet sent, and the day the last ones went
  // (`storeStepCount.ts`): reset away, a day could be sent twice.
  'store-steps.json',
  'listening-ledger.json',
  'usage-ledger.json',
  'scene-plays.json',
  'opra-version.json',
  // When the OPRA library was last checked and its validators
  // (`opraFeed.ts`): reset away, the next launch would ask GitHub again
  // inside the day and lose the rate limit's reset time.
  'opra-feed.json',
  // The launches that ended in a fatal error (`startFailures.ts`): reset
  // away mid-loop, a FluidEQ that cannot start would never reach the report.
  'start-failures.json',
  // Where the Library stood as FluidEQ closed with its page asleep: where
  // they were, as the queue it belongs to (`libraryLeft.ts`).
  'library-left.json',
  'index.json',
];

/** Named in the source and not a remembered choice of the app's. */
const NOT_SETTING_FILES = [
  // The Linux engine's current hardware/route snapshot, not a saved choice.
  'outputs.json',
  // What 2.4 and 2.5 pinned an older scene version with: named now only so
  // the launch can take it away (`keptVersions.ts`, 22a9cb0a0), never kept.
  'version-pins.json',
  // A song's own preset beside the song, in the member's music folder and
  // not in the app's (`recordPresets.ts`): the end of its file's name.
  '.fluideq.json',
  // Inside a Studio project, a scene or a chat's own folder.
  'pack.json',
  'scene.json',
  'world.json',
  'framing.json',
  '.fluideq-scene.json',
  'chat.json',
  // The message being written to Claude, beside its chat: the member's own
  // words, which no reset may take.
  'draft.json',
  'limits.json',
  'meta.json',
  'fluideq-mcp.json',
  // A chat's own: the queue, the member's own words like the draft; and what
  // holds a chat across a restart in development - the helper's address, what
  // it left, and what the chat knew - which is running state, not a choice.
  'queued.json',
  'relay.json',
  'relay-left.json',
  'relay-sessions.json',
  // The tools a chat's member allowed always, kept in that chat's own folder
  // (`chatAsks.ts`), and the conversations of the removed Animator chats,
  // kept so they never show as the scene's earlier chats
  // (`oldAnimatorChats.ts`).
  'allowed-tools.json',
  'retired-sessions.json',
  // The draft the sound chat is trying, in that chat's own folder
  // (`soundChat/soundChat.ts`): what its versions keep and bring back, part
  // of the conversation as a scene's files are part of a scene's.
  'profile.json',
  // Which of the tunings' drafts is on the output, beside their folders
  // (`soundChat/soundChat.ts`): the state of the conversations running at
  // once, not a choice the member made.
  'output.json',
  // The folders and selections Tune with AI tuned as one record, kept so a
  // conversation about one comes back (`soundChat/soundSongSets.ts`): the
  // chat's own record, not a choice.
  'song-sets.json',
  // The notes an assistant knows other players' songs by, kept so a
  // conversation that names one goes on finding it
  // (`soundChat/soundSongNotes.ts`): the chat's own record, not a choice.
  'song-notes.json',
  // The window theme that comes with the app, read from its own resources
  // (`plus/bundledLooks.ts`): part of the install, never the member's.
  'blued-steel.look-pack.json',
  // How a theme's drawing is framed, inside that drawing's own files
  // (`plus/lookPageFile.ts`): part of the theme, never the member's.
  'frame.json',
  // What the member's own AI did in its last sitting, shown again in Tune
  // with AI's pane after a restart (`soundChat/soundChat.ts`): the record of
  // a conversation, like a chat's own file, never a choice of the app's.
  'own-ai-sitting.json',
  // A chat shared with FluidWallpapers marks which apps it has been used in
  // and its project's folder (`sharedChats.ts`): the chat's own record,
  // inside its folder, never a choice of the app's.
  'project.json',
  // The settings file a chat in a scene from outside starts with, which
  // puts every command and outside tool to the member (`chatLaunch.ts`):
  // written by FluidEQ at each launch, never chosen by the member.
  'careful-settings.json',
  // An animation's undo history inside its Studio project
  // (`animationHistory.ts`): the member's work, not a remembered choice.
  'state.json',
  'animation.json',
  // What Claude Code said it offers, kept until the next start asks it again,
  // and the settings file that keeps the member's hooks out of that ask
  // (`claudeModels.ts`): a cache and a launch file, not a choice.
  'claude-models.json',
  'claude-models-settings.json',
  // Whether the member's Higgsfield is connected, as Claude Code last
  // answered (`higgsfieldWatch.ts`): a cache asked again on every ask.
  'higgsfield.json',
  // Another program's sign-in, read where it keeps it.
  '.credentials.json',
  // FluidWallpapers' own list of the projects it adopted from FluidEQ, read
  // in FluidWallpapers' data folder and never written by FluidEQ
  // (`fluidWallpapersStudio.ts`): another program's file, not a choice.
  'studio-adopted.json',
  // Where 2.5 kept the desktop backgrounds it played, before they moved to
  // FluidWallpapers, and the same record once its one notice was answered
  // (`fluidWallpapers/movedNotice.ts`): read only to tell that listener
  // once, and never written by a choice made in this FluidEQ.
  'desktop-backgrounds.json',
  'desktop-backgrounds.moved.json',
  // The gallery's public catalog as last downloaded (`sceneCatalog.ts`): a
  // copy of what the server publishes, fetched again when it changes.
  'scene-catalog.json',
  // Other AI assistants' own settings, in their own folders, where FluidEQ
  // keeps only its sound server's entry (`agentProviders/fileProviders.ts`):
  // never FluidEQ's to reset, and taken out by the member's own switch.
  'mcp-config.json',
  'mcp.json',
  'settings.json',
  'mcp_config.json',
  // Where Cursor and Devin keep which tools the member allowed, beside the
  // sound server's entry in the same assistants' folders.
  'permissions.json',
  'config.json',
  // Exports and project files the listener saves where they choose.
  'fluideq.json',
  'fluideq-dsp.json',
  'fluideq-karaoke.json',
];

const JSON_NAME = /^[\w.-]+\.json$/;

const sourceFiles = (dir: string): string[] =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      return entry.name === '__tests__' || entry.name === 'i18n'
        ? []
        : sourceFiles(full);
    }
    return /\.tsx?$/.test(entry.name) && !entry.name.endsWith('.d.ts')
      ? [full]
      : [];
  });

/** Every JSON file name main or the shared code writes out whole. */
const fileNamesInSource = (): Map<string, string> => {
  const names = new Map<string, string>();
  ['src/main', 'src/common']
    .flatMap((root) => sourceFiles(path.join(REPO, root)))
    .forEach((file) => {
      const source = ts.createSourceFile(
        file,
        fs.readFileSync(file, 'utf8'),
        ts.ScriptTarget.Latest,
        false,
      );
      const visit = (node: ts.Node) => {
        if (
          (ts.isStringLiteral(node) ||
            ts.isNoSubstitutionTemplateLiteral(node)) &&
          JSON_NAME.test(node.text) &&
          !names.has(node.text)
        ) {
          names.set(node.text, path.relative(REPO, file));
        }
        ts.forEachChild(node, visit);
      };
      visit(source);
    });
  return names;
};

describe('the files main keeps', () => {
  const names = fileNamesInSource();
  const listed = [...RESET_FILES, ...KEPT_FILES, ...NOT_SETTING_FILES];

  it('finds the files it is meant to judge', () => {
    // The positive control: a scan that read nothing would pass the rest.
    expect(names.get('motion.json')).toBe(
      path.join('src', 'main', 'motionPreference.ts'),
    );
    expect(names.has('audio-engine.json')).toBe(true);
  });

  it('knows whether every one of them is a setting', () => {
    const undecided = [...names.keys()].filter(
      (name) => !listed.includes(name),
    );
    expect(undecided.map((name) => `${name} (${names.get(name)})`)).toEqual([]);
  });

  it('puts each in one list only', () => {
    expect(
      listed.filter((name, index) => listed.indexOf(name) !== index),
    ).toEqual([]);
  });

  it('lists nothing the source no longer names', () => {
    expect(listed.filter((name) => !names.has(name))).toEqual([]);
  });
});
