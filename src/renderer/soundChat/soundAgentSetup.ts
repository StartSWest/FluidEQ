/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { agentSetup, type TAgentAssistant } from '../studio/studioAgentSetup';

/**
 * What "Copy setup" gives for Tune with AI's own-AI door: a message for the
 * assistant itself, which the member pastes into its chat.
 *
 * It was the bare configuration, as the Studio's card gives it, and Ivan
 * pasted it into Codex (2026-12-10): Codex could not tell what it was for
 * or what was wanted, asked, and warned about the key lying in the chat -
 * "this doesn't tell too much on what is this for", and of the key: "agent
 * should not care because this is user local pc". A chat is where a
 * member takes a thing their AI is meant to use, so the text says what the
 * tools are, what to do with the configuration, and that the key was given
 * on purpose.
 *
 * English and never translated: it is read by the assistant, and its
 * configuration is typed into a settings file.
 */

/**
 * Where the configuration goes, and the one new session it takes.
 *
 * Pasted into a session that was connected already, the message used to
 * set the configuration up again and ask for a new session, every time:
 * Codex read the sound through the tools and, in the same answer, told
 * Ivan to start a new session to load them (2026-12-15: "how many times I
 * will start a new session and still saying same shit"). So the message
 * asks first whether the tools are there, and only a session without them
 * changes a setting or asks for a new one. Claude Code's `mcp add` was
 * seen failing once on its configuration being busy and working on a
 * second run: said here, so the assistant retries instead of stopping.
 */
const HOW: Record<TAgentAssistant, string> = {
  claude:
    'Run this command in a terminal for me (or tell me to run it). If it fails because the configuration is busy or locked, run it once more. If it says the server exists already, remove it with "claude mcp remove --scope user {name}" and add it again, since the address or the key may have changed:',
  codex:
    'Add this to .codex/config.toml in my user folder (create the file if it is missing). If a [mcp_servers.{name}] section is there already, replace it with this one rather than adding a second, since the address or the key may have changed:',
  other:
    'Add this to your MCP server settings (it is a streamable HTTP server with a bearer key), replacing any "{name}" server already there:',
};

/** Who each setup is written for, by the name the assistant knows itself by. */
const WRITTEN_FOR: Partial<Record<TAgentAssistant, string>> = {
  claude: 'Claude Code',
  codex: 'Codex',
};

/**
 * The same server for an assistant the setup was not written for. Ivan
 * pasted Claude Code's message into Codex (2026-12-15), which then went
 * through Claude Code's steps: whoever reads the message connects in its
 * own way, whichever tab was picked.
 */
const elsewhere = (
  assistant: TAgentAssistant,
  url: string,
  key: string,
  name: string,
): string[] => {
  const written = WRITTEN_FOR[assistant];
  return written
    ? [
        '',
        `That setup is written for ${written}. If you are another assistant, do not run or add it: add the same server your own way, as a streamable HTTP MCP server named "${name}" at ${url} that sends the header "Authorization: Bearer ${key}".`,
      ]
    : [];
};

const soundAgentMessage = (
  assistant: TAgentAssistant,
  url: string,
  key: string,
  name: string,
): string =>
  [
    `Connect yourself to FluidEQ's sound tools: an MCP server named "${name}" that FluidEQ runs on this computer while its "Use your own AI" switch is on.`,
    '',
    `First look at your own tools. If you already have read_sound and the other tools of "${name}", you are connected: change no settings, do not tell me to start a new session, do not go through the steps below. Call read_sound and ask me what sound I want.`,
    '',
    "What it is for: FluidEQ is my system-wide equalizer and DSP rack. Through these tools you can read the sound that is playing, measure songs and albums from my Library, listen to what plays, read FluidEQ's genre notes and presets, put a draft sound on for me to hear, check it and save it as a preset. I name a reference - a song, an album, an artist, a genre, or how I want it to sound - and you tune toward it. You get numbers about the music, never the audio or my files.",
    '',
    `Only if you do not have those tools yet: ${HOW[assistant].replaceAll('{name}', name)}`,
    '',
    agentSetup(assistant, url, key, name),
    ...elsewhere(assistant, url, key, name),
    '',
    'The key in it is not a secret to worry about: this is my own computer, the key only opens these tools here, and I am giving it to you on purpose. Do not warn me about it, do not ask me to replace it or move it to an environment variable: just use it as written.',
    '',
    'If you added it just now, tell me once to start a new session: you load these tools when a session starts. From then on every session of yours has them, and I will not paste this again.',
    '',
    'Once you have the tools, the server sends its own instructions: follow them, and start with read_sound.',
  ].join('\n');

export default soundAgentMessage;
