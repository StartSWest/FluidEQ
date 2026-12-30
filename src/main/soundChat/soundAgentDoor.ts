/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import fs from 'fs';
import path from 'path';
import { randomBytes } from 'crypto';
import SOUND_BRIEF from '../../common/soundChat/soundBrief';
import type { IStudioAgentDoor } from '../../common/studioAgent';
import writeFileAtomically from '../atomicWrite';
import {
  AGENT_HOST,
  AGENT_PATH,
  createAgentServer,
} from '../studioAgent/agentServer';
import { createMcpHandler, type IMcpTool } from '../studioAgent/mcpProtocol';
import type createChatWindow from '../studioChat/chatWindow';
import type { ISoundAgentActivity } from '../../common/soundChat/soundAgentActivity';
import type { TSoundAgentAbout, TSoundAgentLog } from './soundAgentLog';
import type { TSoundSongNotes } from './soundSongNotes';
import {
  AGENT_PROVIDERS,
  SOUND_DOOR_SERVER,
  type TAgentProviderId,
  type TAgentProviderStates,
} from '../../common/soundChat/agentProviders';
import type { TAgentRegistry } from './agentProviders/agentRegistry';
import { SOUND_SETUP_HEADER, withSetupNote } from './agentProviders/agentSetup';

/**
 * Tune with AI for an assistant of the member's own (Ivan, 2026-12-10: "use
 * your ai ... an mcp for this with same features that claude has now,
 * similar to what we did for scenes studio"). The Studio's door, for sound:
 * a local MCP server behind the member's switch and a key, holding the very
 * tools the chat's own Claude Code has and its brief as the server's
 * instructions, so any assistant that speaks MCP - Claude Code, Codex,
 * another - reads, measures, drafts and keeps as the chat does.
 *
 * Shut until the member opens it; on this computer only (`AGENT_HOST`), and
 * only for whoever holds the key (`agentServer.ts`). It hands out nothing
 * the chat does not: no files, no paths, numbers about the music and never
 * the audio.
 */

const DOOR_FILE = 'sound-agent.json';
/** Beside the Studio's 47391; another free one is taken when it is busy. */
const PREFERRED_PORT = 47392;

interface IDoorSettings {
  open: boolean;
  port: number;
  key: string;
}

const newKey = () => randomBytes(32).toString('base64url');

const readSettings = (file: string): IDoorSettings => {
  try {
    const raw: unknown = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (typeof raw === 'object' && raw !== null && !Array.isArray(raw)) {
      const { open, port, key } = raw as Record<string, unknown>;
      if (
        typeof open === 'boolean' &&
        typeof port === 'number' &&
        Number.isInteger(port) &&
        port > 0 &&
        port < 65536 &&
        typeof key === 'string' &&
        /^[A-Za-z0-9_-]{43}$/.test(key)
      ) {
        return { open, port, key };
      }
    }
  } catch {
    // Never opened, or a file that is not ours to trust: shut, new key.
  }
  return { open: false, port: PREFERRED_PORT, key: newKey() };
};

/** What an assistant from outside the chat is told on top of the brief. */
const OUTSIDE = [
  'You are connected to FluidEQ from outside its own chat, through the member\'s "Use your own AI" switch. Everything below holds as written.',
  'The member sees a draft in FluidEQ itself: the line over the Tune with AI pane says it is playing, with Keep and Bring back, and the DSP page lists it under Tune with AI. A measurement shows its progress there and the member can cancel it. Your words reach them only in your own window, so say there what you measured and what the draft does.',
  '',
].join('\n');

export interface ISoundAgentDoorDeps {
  userDataDir: string;
  tools: readonly IMcpTool[];
  /** What the assistant knows other players' songs by. */
  notes: Pick<TSoundSongNotes, 'tools'>;
  /** Where each call is written down for the window as it happens. */
  log: TSoundAgentLog;
  /** What a call was about, by name, for its line there. */
  about: TSoundAgentAbout;
  /** The server in every AI assistant on the computer, following the door. */
  registry: TAgentRegistry;
  version: string;
  /** An assistant began a conversation: nothing is measured in it yet. */
  onHello?: () => void;
  handle: ReturnType<typeof createChatWindow>['handle'];
  logger?: { info(message: string): void; warn(message: string): void };
}

export const createSoundAgentDoor = ({
  userDataDir,
  tools,
  notes,
  log,
  about,
  registry,
  version,
  onHello,
  handle,
  logger,
}: ISoundAgentDoorDeps) => {
  const file = path.join(userDataDir, DOOR_FILE);
  let settings = readSettings(file);
  let listeningOn: number | undefined;
  let failed = false;

  const save = () => {
    try {
      // Only this account reads it: the key is in it.
      writeFileAtomically(file, JSON.stringify(settings), 0o600);
    } catch (error) {
      logger?.warn(`Could not save the sound door: ${String(error)}`);
    }
  };

  // Told once per knock with an old key, not once per retry: a client
  // that keeps knocking would otherwise push the same line again and again.
  let toldOldKey = false;
  const answer = createMcpHandler(
    {
      name: SOUND_DOOR_SERVER,
      title: 'FluidEQ sound',
      version,
      instructions: `${OUTSIDE}${SOUND_BRIEF}`,
    },
    // Outside the log, which is the window's and names songs by their ids.
    notes.tools(log.watched(tools, about)),
    {
      initialized: (client) => {
        toldOldKey = false;
        onHello?.();
        log.connected(client);
      },
    },
  );
  const server = createAgentServer({
    key: () => settings.key,
    // An assistant on an older setup is told, as it says hello, that a new
    // conversation has the newest (`agentSetup.ts`).
    handle: async (message, headers) =>
      withSetupNote(
        await answer(message),
        headers[SOUND_SETUP_HEADER.toLowerCase()],
      ),
    wrongKey: () => {
      if (!toldOldKey) {
        toldOldKey = true;
        log.oldKey();
      }
    },
    ...(logger ? { logger } : {}),
  });

  /**
   * The assistants brought to where the door is, without the door waiting
   * on them: a Claude Code command takes a second or two. Quitting waits
   * for the last, so FluidEQ never ends with one half done.
   */
  let registering: Promise<void> = Promise.resolve();
  const register = (at: { url: string; key: string } | undefined) => {
    registering = registry.follow(at).catch(() => undefined);
  };

  /** Where the door listens and with which key, for the assistants. */
  const where = () =>
    listeningOn === undefined
      ? undefined
      : {
          url: `http://${AGENT_HOST}:${listeningOn}${AGENT_PATH}`,
          key: settings.key,
        };

  const state = (): IStudioAgentDoor =>
    settings.open && listeningOn !== undefined
      ? {
          open: true,
          url: `http://${AGENT_HOST}:${listeningOn}${AGENT_PATH}`,
          key: settings.key,
        }
      : { open: false, ...(failed ? { failed: true } : {}) };

  const listen = async () => {
    if (listeningOn !== undefined) {
      return;
    }
    try {
      listeningOn = await server.listen(settings.port);
      failed = false;
      if (listeningOn !== settings.port) {
        // Kept, so the address the member copied stays right next time.
        settings = { ...settings, port: listeningOn };
        save();
      }
      logger?.info("The sound door for the member's own AI is open.");
      // Open, it keeps nothing: the window's page is kept, and woken if it
      // sleeps, by each thing an assistant asks of it and for as long as
      // that takes (`soundChat.ts`, `windowAsks.ts`).
      register(where());
    } catch (error) {
      failed = true;
      logger?.warn(`The sound door did not open: ${String(error)}`);
    }
  };

  /**
   * The server stops. Switched off by the member, it also leaves every
   * assistant it was added to; FluidEQ quitting leaves it there, since the
   * switch is still on and the next launch opens it again.
   */
  const shut = async (byMember: boolean) => {
    failed = false;
    toldOldKey = false;
    if (byMember) {
      // Only then: what the sitting held is kept on disk to be there after
      // FluidEQ is closed and opened, and the quit came through here too.
      log.clear();
      register(undefined);
    }
    if (listeningOn === undefined) {
      return;
    }
    listeningOn = undefined;
    await server.close();
  };

  // One change at a time, each doing what the switch says by then: a switch
  // pressed twice quickly must not end listening under a switch that is off.
  let changing: Promise<void> = Promise.resolve();
  // `byMember`: the member's own switch. At launch the door only follows
  // what was saved: a switch left off is no reason to run every
  // assistant's commands again on every start.
  const follow = (byMember = true) => {
    changing = changing.then(() => (settings.open ? listen() : shut(byMember)));
    return changing;
  };

  const shutState: IStudioAgentDoor = { open: false };
  handle<Promise<IStudioAgentDoor>>(
    'sound-agent-door',
    Promise.resolve(shutState),
    async () => {
      // A door left open when FluidEQ closed is opening again at launch.
      await changing;
      return state();
    },
  );
  handle<Promise<IStudioAgentDoor>>(
    'sound-agent-door-set',
    Promise.resolve(shutState),
    async (open) => {
      if (typeof open === 'boolean') {
        settings = { ...settings, open };
        save();
        await follow();
      }
      return state();
    },
  );
  handle<Promise<IStudioAgentDoor>>(
    'sound-agent-new-key',
    Promise.resolve(shutState),
    async () => {
      // Read on every request, so the old key stops working at once.
      settings = { ...settings, key: newKey() };
      save();
      toldOldKey = false;
      log.keyChanged();
      if (listeningOn !== undefined) {
        register(where());
      }
      return state();
    },
  );

  // What the member's own AI has done since the door opened, read once
  // when the pane opens; each change after it is pushed.
  handle<ISoundAgentActivity>(
    'sound-agent-activity',
    { rev: 0, steps: [] },
    () => log.read(),
  );

  // Each AI assistant's state on the card, and its Retry.
  handle<TAgentProviderStates | undefined>(
    'sound-agent-providers',
    undefined,
    () => registry.read(),
  );
  handle<Promise<void>>(
    'sound-agent-provider-retry',
    Promise.resolve(),
    (id) =>
      typeof id === 'string' &&
      (AGENT_PROVIDERS as readonly string[]).includes(id)
        ? registry.retry(id as TAgentProviderId)
        : Promise.resolve(),
  );
  handle<Promise<void>>(
    'sound-agent-provider-update',
    Promise.resolve(),
    (id) =>
      typeof id === 'string' &&
      (AGENT_PROVIDERS as readonly string[]).includes(id)
        ? registry.update(id as TAgentProviderId)
        : Promise.resolve(),
  );
  handle<Promise<boolean>>(
    'sound-agent-provider-open',
    Promise.resolve(false),
    (id) =>
      typeof id === 'string' &&
      (AGENT_PROVIDERS as readonly string[]).includes(id)
        ? registry.open(id as TAgentProviderId)
        : Promise.resolve(false),
  );

  // As the member left it.
  follow(false).catch(() => undefined);

  return {
    dispose: async () => {
      // Quitting: the door shuts, the assistants keep the server.
      await changing;
      await shut(false);
      await registering;
    },
  };
};
