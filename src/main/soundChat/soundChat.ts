/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import fs from 'fs';
import path from 'path';
import os from 'os';
import { app, shell, type WebContents } from 'electron';
import {
  SOUND_CHAT_KEY,
  readSoundAnswer,
  type ISoundProgress,
  type TSoundAnswer,
  type TSoundAsk,
  type TSoundAskWhat,
  type TSoundKept,
} from '../../common/soundChat/soundChat';
import {
  OWN_AI_OUTPUT_KEY,
  isSoundChatKey,
  soundChatFolderName,
  soundRecordOfKey,
} from '../../common/soundChat/soundChatKeys';
import type createChatWindow from '../studioChat/chatWindow';
import createWindowAsks from '../studioChat/windowAsks';
import { createSoundRender } from './soundRender';
import { createSoundAgentDoor } from './soundAgentDoor';
import createSmartMeasure from './smartMeasure';
import createSoundLibrary, { type ISoundLibrary } from './soundLibrary';
import findKaraokeSongFile from '../karaokeSongFile';
import { createOutputLock } from './outputLock';
import { createSoundSongSets } from './soundSongSets';
import { createSoundSongNotes } from './soundSongNotes';
import writeFileAtomically from '../atomicWrite';
import { createSoundTuning, type TSoundTuning } from './soundTuning';
import { readSoundAgentActivity } from '../../common/soundChat/soundAgentActivity';
import { scheduleWrite } from '../asyncWriter';
import { createSoundAgentLog, type TSoundAgentAbout } from './soundAgentLog';
import { createAgentRegistry } from './agentProviders/agentRegistry';
import {
  agentOpener,
  launchAgent,
  systemLaunch,
} from './agentProviders/agentOpen';
import { systemEnv } from '../studioChat/claudeCode';
import { keepWindowPage } from '../windowUnload';
import createClaudeCodeProvider from './agentProviders/claudeCodeProvider';
import {
  createFileProviders,
  createRetiredProviders,
} from './agentProviders/fileProviders';
import { SOUND_DOOR_SERVER } from '../../common/soundChat/agentProviders';
import { recordName } from '../../common/recordName';
import { albumKeyOfPinId } from '../../common/soundChat/soundPins';

/**
 * The sound chat, as the Studio's chat carries it: a chat like a scene's,
 * with a folder of its own where a scene has its project, a brief of its
 * own, and a door whose tools read and write the sound instead of a scene.
 *
 * Everything else - the member's own Claude Code and how it is started and
 * stopped, the conversation and its past ones, the queue, the cards that
 * ask, why a reply stopped, the accounts - is the Studio chat's, unchanged
 * (`studioChat.ts`), reached with this chat's key where a scene's chat is
 * reached with its project's.
 *
 * Its Claude Code is closed where a scene's is the member's whole Claude
 * Code: it has FluidEQ's sound tools and the web to read, and nothing else -
 * no files, no shell, none of the member's plugins or tool servers
 * (`chatLaunch.ts`, `closed`). Tuning a sound needs nothing from outside,
 * and a member who opens it is not handing it their machine.
 */

/** Which tuning's draft is on the output, kept beside the tunings' folders. */
const OUTPUT_FILE = 'output.json';

/** What the Library offers the sound chat: its questions, and a song's file. */
export type { ISoundLibrary } from './soundLibrary';

export interface ISoundChatDeps {
  userDataDir: string;
  pageOf(): WebContents | undefined;
  handle: ReturnType<typeof createChatWindow>['handle'];
  /** The signal of the reply running in a sound chat's key, aborted with it. */
  signalOf(key: string): AbortSignal;
  /** The Library, once FluidEQ has opened it. */
  library(): ISoundLibrary | undefined;
  version: string;
  logger?: { info(message: string): void; warn(message: string): void };
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export const createSoundChat = ({
  userDataDir,
  pageOf,
  handle,
  signalOf,
  library,
  version,
  logger,
}: ISoundChatDeps) => {
  // Apart from the scenes' chats, whose folder is swept and shared by name:
  // each tuning's folder under it, the general one where it always was.
  const root = path.join(userDataDir, 'sound-chat');
  const folderOf = (key: string) => path.join(root, soundChatFolderName(key));
  /** What a tuning's conversation measured and heard (`soundTuning.ts`). */
  const factsOf = (name: string) => path.join(root, 'facts', `${name}.json`);

  const asks = createWindowAsks<TSoundAsk, TSoundAnswer>({
    channel: 'sound-chat-ask',
    pageOf,
    signalOf,
    read: readSoundAnswer,
    keep: () => keepWindowPage('sound-agent'),
  });
  /** Work the window does for the tuning `key`, asked of it with the key. */
  const askFor =
    (key: string) =>
    async (what: TSoundAskWhat): Promise<TSoundAnswer> => {
      const answer = await asks.ask(
        isSoundChatKey(key) ? key : SOUND_CHAT_KEY,
        {
          ...what,
          chat: isSoundChatKey(key) ? key : SOUND_CHAT_KEY,
        } as Omit<TSoundAsk, 'id'>,
      );
      return answer === 'no-window'
        ? {
            ok: false,
            reason:
              "FluidEQ's window is not there to do this, or the member stopped the reply.",
          }
        : answer;
    };

  // The sets of songs asked for - a folder, a playlist, a selection - kept
  // under the ids their pins carry (`soundSongSets.ts`).
  const songSets = createSoundSongSets(root, logger);
  const songs = createSoundLibrary(
    library,
    (songId) => findKaraokeSongFile(userDataDir, songId),
    songSets.read,
  );
  // One set of notes for every assistant, the member's own included.
  const notes = createSoundSongNotes(root, logger);
  // Smart EQ reads the same Library with no chat and no assistant between
  // (`smartMeasure.ts`), and measures with a player of its own. It had the
  // chat's: each stops the player when its own work ends, so a Smart EQ run
  // ending took the player from under a reply that was measuring, and a
  // reply ending took it from under Smart EQ.
  const smart = createSmartMeasure({
    library: songs,
    render: createSoundRender(logger),
    pageOf,
    handle,
    ...(logger ? { logger } : {}),
  });

  // The output, which one tuning has at a time; the window shows who.
  // The tuning whose draft is on the output is written down, so a restart
  // finds the draft still the one being judged: its tuning holds the output
  // again until the member keeps it or brings their sound back.
  const holderFile = path.join(root, OUTPUT_FILE);
  const output = createOutputLock({
    changed: (state) => {
      pageOf()?.send('sound-output-lock', state);
      try {
        if (state.holder?.why === 'draft') {
          fs.mkdirSync(root, { recursive: true });
          writeFileAtomically(
            holderFile,
            JSON.stringify({ key: state.holder.key }),
          );
        } else {
          fs.rmSync(holderFile, { force: true });
        }
      } catch (error) {
        logger?.warn(
          `The sound chat could not note who has the output: ${String(error)}`,
        );
      }
    },
  });

  /** A record's name as the member knows it, for whoever waits on it. */
  const nameOf = (key: string): string => {
    if (key === OWN_AI_OUTPUT_KEY) {
      return 'your own AI';
    }
    const record = soundRecordOfKey(key);
    if (record?.kind === 'album' && record.id) {
      // The key holds the album's pin id; the Library knows it by its key.
      const album = songs.album(albumKeyOfPinId(record.id));
      if (album) {
        return recordName(album.title, album.artist);
      }
    }
    if (record?.kind === 'songs' && record.id) {
      const set = songSets.read(record.id);
      if (set) {
        return set.name;
      }
    }
    if (record?.kind === 'song' && record.id) {
      const track = songs.track(record.id);
      if (track) {
        return recordName(track.title, track.artist);
      }
    }
    return record?.kind === 'live' ? 'the song playing' : 'Tune with AI';
  };

  // One tuning per record, made the first time its key is used.
  const tunings = new Map<string, TSoundTuning>();
  const tuningOf = (key: string): TSoundTuning | undefined => {
    if (!isSoundChatKey(key)) {
      return undefined;
    }
    const known = tunings.get(key);
    if (known) {
      return known;
    }
    const made = createSoundTuning({
      key,
      name: () => nameOf(key),
      folder: folderOf(key),
      factsFile: factsOf(soundChatFolderName(key)),
      ask: askFor(key),
      songs,
      notes,
      output,
      replySignal: () => signalOf(key),
      progress: (progress: ISoundProgress) =>
        pageOf()?.send('sound-chat-progress', { ...progress, chat: key }),
      version,
      ...(logger ? { logger } : {}),
    });
    tunings.set(key, made);
    return made;
  };
  const general = (): TSoundTuning => {
    const made = tuningOf(SOUND_CHAT_KEY);
    if (!made) {
      throw new Error('The sound chat has no general tuning.');
    }
    return made;
  };

  // What a call of the member's own AI was about, by the names the member
  // knows: the song or album of an id, the words searched for, a preset.
  const text = (value: unknown) =>
    typeof value === 'string' && value.trim() ? value.trim() : undefined;
  const songName = (id: unknown) => {
    const track = typeof id === 'string' ? songs.track(id) : undefined;
    return track ? recordName(track.title, track.artist) : undefined;
  };
  const about: TSoundAgentAbout = (tool, args) => {
    const subject = (() => {
      switch (tool) {
        case 'find_tracks':
          return text(args.query);
        case 'measure_track':
        case 'check_draft':
          return songName(args.track);
        case 'measure_album': {
          const album =
            typeof args.album === 'string'
              ? songs.album(args.album)
              : undefined;
          return album ? recordName(album.title, album.artist) : undefined;
        }
        case 'listen_live':
          return text(args.song);
        case 'try_draft':
        case 'keep_as_preset':
          return text(args.name);
        default:
          return undefined;
      }
    })();
    const presetArg: Record<string, unknown> = {
      read_preset: args.preset,
      read_genre_notes: args.genre,
    };
    const presetId = text(presetArg[tool]);
    return {
      ...(subject ? { subject } : {}),
      ...(presetId ? { presetId } : {}),
    };
  };
  // The last sitting of the member's own AI, read back so the pane shows it
  // after FluidEQ closed or restarted (`soundAgentLog.ts` has why).
  const sittingFile = path.join(
    userDataDir,
    'sound-chat',
    'own-ai-sitting.json',
  );
  const readSitting = () => {
    try {
      return readSoundAgentActivity(
        JSON.parse(fs.readFileSync(sittingFile, 'utf8')) as unknown,
      );
    } catch {
      // None kept yet, or unreadable: the pane starts empty, as it always did.
      return undefined;
    }
  };
  const initialSitting = readSitting();
  let sittingFolderMade = false;
  const ownLog = createSoundAgentLog(
    (change) => pageOf()?.send('sound-agent-activity-change', change),
    Date.now,
    {
      ...(initialSitting ? { initial: initialSitting } : {}),
      // Atomic and coalescing: a burst of calls ends in a few writes.
      save: (activity) => {
        if (!sittingFolderMade) {
          fs.mkdirSync(path.dirname(sittingFile), { recursive: true });
          sittingFolderMade = true;
        }
        scheduleWrite(sittingFile, JSON.stringify(activity)).catch(
          (error: unknown) =>
            logger?.warn(
              `The own AI sitting could not be kept: ${String(error)}`,
            ),
        );
      },
    },
  );
  // The member's own AI keeps its draft where the general tuning keeps
  // its, as it always did, and waits its turn for the output as any
  // tuning does.
  const ownTuning = createSoundTuning({
    key: OWN_AI_OUTPUT_KEY,
    name: () => nameOf(OWN_AI_OUTPUT_KEY),
    folder: folderOf(SOUND_CHAT_KEY),
    factsFile: factsOf('own-ai'),
    ask: askFor(SOUND_CHAT_KEY),
    songs,
    notes,
    output,
    replySignal: () => undefined,
    progress: (progress: ISoundProgress) =>
      pageOf()?.send('sound-chat-progress', {
        ...progress,
        chat: SOUND_CHAT_KEY,
      }),
    version,
    ...(logger ? { logger } : {}),
  });
  const ownDoor = createSoundAgentDoor({
    userDataDir,
    tools: ownTuning.tools,
    notes,
    log: ownLog,
    about,
    // What was measured is kept on disk with the draft, and it was measured
    // for the conversation before: the next one could call a draft it never
    // listened to measured.
    onHello: () => ownTuning.forgetFacts(),
    // FluidEQ adds itself to every AI assistant on the computer, by
    // itself (Ivan, 2026-12-15: "never pending on any other ai").
    registry: createAgentRegistry({
      providers: [
        createClaudeCodeProvider(SOUND_DOOR_SERVER),
        ...createFileProviders(SOUND_DOOR_SERVER),
      ],
      retired: createRetiredProviders(SOUND_DOOR_SERVER),
      send: (states) => pageOf()?.send('sound-agent-providers-change', states),
      // Each assistant started on a new conversation from its line, as its
      // maker documents (`agentOpen.ts`).
      openerOf: (id) =>
        agentOpener(id, {
          ...systemEnv(),
          hasScheme: (scheme) =>
            app.getApplicationNameForProtocol(`${scheme}://`) !== '',
        }),
      launch: (opener) =>
        launchAgent(
          opener,
          systemLaunch((url) => shell.openExternal(url), os.homedir()),
        ),
      ...(logger ? { logger } : {}),
    }),
    version,
    handle,
    ...(logger ? { logger } : {}),
  });

  handle('sound-chat-answer', undefined, (raw) => {
    if (isRecord(raw)) {
      asks.answer(raw.id, raw.answer);
    }
  });
  // A draft on the output when FluidEQ last closed is still the one being
  // judged: its tuning holds the output again, so no other puts a draft over
  // it before the member keeps it or brings their sound back.
  try {
    const raw: unknown = JSON.parse(fs.readFileSync(holderFile, 'utf8'));
    const key = isRecord(raw) && typeof raw.key === 'string' ? raw.key : '';
    const tuning = key === OWN_AI_OUTPUT_KEY ? ownTuning : tuningOf(key);
    if (tuning?.kept.read()?.kind === 'draft') {
      output
        .take(
          tuning.key,
          nameOf(tuning.key),
          'draft',
          new AbortController().signal,
        )
        .catch(() => undefined);
    } else {
      fs.rmSync(holderFile, { force: true });
    }
  } catch {
    // No draft was on the output, or the note is not ours: nobody holds it.
  }

  // The member's Cancel: one tuning's, or every tuning's from a window
  // that does not say which.
  handle('sound-chat-cancel', undefined, (key) => {
    // The window shows the member's own AI's measuring as the general
    // tuning's (`SoundAgentFeed`): its Cancel is that line's too.
    if (key === SOUND_CHAT_KEY) {
      general().cancel();
      ownTuning.cancel();
      return;
    }
    if (typeof key === 'string') {
      tuningOf(key)?.cancel();
      return;
    }
    tunings.forEach((tuning) => tuning.cancel());
    ownTuning.cancel();
  });
  /** The tuning whose draft is on the output; the general one when none is. */
  const onOutput = (): TSoundTuning => {
    const holder = output.holder();
    if (holder?.key === OWN_AI_OUTPUT_KEY) {
      return ownTuning;
    }
    return (holder ? tuningOf(holder.key) : undefined) ?? general();
  };
  handle<TSoundKept | undefined>('sound-chat-kept', undefined, () =>
    onOutput().kept.read(),
  );
  // What the member's own Keep and Bring back left playing: the tuning on
  // the output wrote it, and once it is not a draft the output is free.
  handle('sound-chat-playing', undefined, (raw) => {
    const tuning = onOutput();
    const next =
      isRecord(raw) && (raw.kind === 'draft' || raw.kind === 'before')
        ? (raw as unknown as TSoundKept)
        : undefined;
    tuning.kept.write(next);
    if (next?.kind !== 'draft') {
      output.release(tuning.key);
    }
  });
  // A set of songs to tune, kept for its pin; and read back for its Keep.
  handle('sound-set-put', undefined, (raw) => songSets.put(raw));
  handle('sound-set-read', undefined, (id) => songSets.read(id));
  // The request written for the member's own AI, as that AI may have it.
  handle('sound-request-for-ai', undefined, (raw) =>
    typeof raw === 'string' ? notes.hide(raw) : undefined,
  );
  handle('sound-output-lock-read', undefined, () => ({
    ...(output.holder() ? { holder: output.holder() } : {}),
    waiting: output.waiting(),
  }));

  return {
    /** The tuning of a sound chat key; nothing for a scene's chat. */
    tuningOf,
    /** Where a sound chat key's Claude Code works. */
    folderOf,
    dispose: async () => {
      asks.dispose();
      await ownDoor.dispose();
      await smart.dispose();
      await ownTuning.dispose();
      await Promise.all(
        [...tunings.values()].map((tuning) => tuning.dispose()),
      );
    },
  };
};
