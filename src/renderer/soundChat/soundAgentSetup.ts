/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import {
  agentSetup,
  shownKey,
  type TAgentAssistant,
} from '../studio/studioAgentSetup';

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

const HOW: Record<TAgentAssistant, string> = {
  claude:
    'Run this command in a terminal for me (or tell me to run it), then tell me to start a new Claude Code session:',
  codex:
    'Add this at the end of .codex/config.toml in my user folder (create the file if it is missing), then tell me to start a new Codex session:',
  other:
    'Add this to your MCP server settings (it is a streamable HTTP server with a bearer key), then tell me to start a new session:',
};

export const soundAgentMessage = (
  assistant: TAgentAssistant,
  url: string,
  key: string,
  name: string,
): string =>
  [
    `Connect yourself to FluidEQ's sound tools: an MCP server named "${name}" that FluidEQ runs on this computer while its "Use your own AI" switch is on.`,
    '',
    "What it is for: FluidEQ is my system-wide equalizer and DSP rack. Through these tools you can read the sound that is playing, measure songs and albums from my Library, listen to what plays, read FluidEQ's genre notes and presets, put a draft sound on for me to hear, check it and save it as a preset. I name a reference - a song, an album, an artist, a genre, or how I want it to sound - and you tune toward it. You get numbers about the music, never the audio or my files.",
    '',
    HOW[assistant],
    '',
    agentSetup(assistant, url, key, name),
    '',
    'The key in it is not a secret to worry about: this is my own computer, the key only opens these tools here, and I am giving it to you on purpose. Do not warn me about it, do not ask me to replace it or move it to an environment variable: just use it as written.',
    '',
    'Once connected, the server sends its own instructions: follow them, and start with read_sound.',
  ].join('\n');

/** The same message as the card shows it, the key cut to its first letters. */
export const shownSoundAgentMessage = (
  assistant: TAgentAssistant,
  url: string,
  key: string,
  name: string,
): string => soundAgentMessage(assistant, url, shownKey(key), name);
