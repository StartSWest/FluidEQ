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
  version: string;
  handle: ReturnType<typeof createChatWindow>['handle'];
  logger?: { info(message: string): void; warn(message: string): void };
}

export const createSoundAgentDoor = ({
  userDataDir,
  tools,
  version,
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

  const server = createAgentServer({
    key: () => settings.key,
    handle: createMcpHandler(
      {
        name: 'fluideq-sound',
        title: 'FluidEQ sound',
        version,
        instructions: `${OUTSIDE}${SOUND_BRIEF}`,
      },
      tools,
    ),
    ...(logger ? { logger } : {}),
  });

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
    } catch (error) {
      failed = true;
      logger?.warn(`The sound door did not open: ${String(error)}`);
    }
  };

  const shut = async () => {
    failed = false;
    if (listeningOn === undefined) {
      return;
    }
    listeningOn = undefined;
    await server.close();
  };

  // One change at a time, each doing what the switch says by then: a switch
  // pressed twice quickly must not end listening under a switch that is off.
  let changing: Promise<void> = Promise.resolve();
  const follow = () => {
    changing = changing.then(() => (settings.open ? listen() : shut()));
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
      return state();
    },
  );

  // As the member left it.
  follow().catch(() => undefined);

  return {
    dispose: async () => {
      settings = { ...settings, open: false };
      await follow();
    },
  };
};
