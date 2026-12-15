/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The message "Other AI" copies for an assistant FluidEQ does not add
 * itself to: what the tools are for, the configuration, and - since it was
 * pasted into a Codex that was connected already, which reconfigured and
 * asked for a new session again (2026-12-15) - a first look at whether the
 * tools are there before anything is changed.
 */
import soundAgentMessage from 'renderer/soundChat/soundAgentSetup';
import { AGENT_ASSISTANTS } from 'renderer/studio/studioAgentSetup';

const URL = 'http://127.0.0.1:47392/mcp';
const KEY = 'QjJF8vTzE7lxtf8gDMUX';

describe("the own-AI card's setup message", () => {
  it.each(AGENT_ASSISTANTS)(
    'tells %s what the tools are for, how to connect and not to fuss over the key',
    (assistant) => {
      const text = soundAgentMessage(assistant, URL, KEY, 'fluideq-sound');
      expect(text).toContain('What it is for');
      expect(text).toContain('fluideq-sound');
      expect(text).toContain(URL);
      expect(text).toContain(`Bearer ${KEY}`);
      expect(text).toContain('Do not warn me about it');
      expect(text).toContain('read_sound');
    },
  );

  it.each(AGENT_ASSISTANTS)(
    'has %s check its own tools before changing a setting or asking for a new session',
    (assistant) => {
      const text = soundAgentMessage(assistant, URL, KEY, 'fluideq-sound');
      const check = text.indexOf('If you already have read_sound');
      const setup = text.indexOf('Only if you do not have those tools yet');
      const newSession = text.indexOf('tell me once to start a new session');
      expect(check).toBeGreaterThan(0);
      // The check comes first; the setup and the new session only after it.
      expect(setup).toBeGreaterThan(check);
      expect(newSession).toBeGreaterThan(setup);
      expect(text).toContain('do not tell me to start a new session');
    },
  );

  it('says how to connect in another assistant than the one it was written for', () => {
    const claude = soundAgentMessage('claude', URL, KEY, 'fluideq-sound');
    expect(claude).toContain('That setup is written for Claude Code');
    expect(claude).toContain(
      `as a streamable HTTP MCP server named "fluideq-sound" at ${URL} that sends the header "Authorization: Bearer ${KEY}"`,
    );
    expect(soundAgentMessage('codex', URL, KEY, 'fluideq-sound')).toContain(
      'That setup is written for Codex',
    );
    // The control: a message for any assistant has nobody else to redirect.
    expect(soundAgentMessage('other', URL, KEY, 'fluideq-sound')).not.toContain(
      'That setup is written for',
    );
  });
});
