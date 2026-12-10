/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * "Copy setup" on Tune with AI's own-AI card gives a message for the
 * assistant: what the tools are for, what to do, and the configuration.
 */
import {
  shownSoundAgentMessage,
  soundAgentMessage,
} from 'renderer/soundChat/soundAgentSetup';
import { AGENT_ASSISTANTS } from 'renderer/studio/studioAgentSetup';

const URL = 'http://127.0.0.1:47392/mcp';
const KEY = 'QjJF8vTzE7lxtf8gDMUX';

describe("the own-AI card's setup", () => {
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

  it('shows the same message on the card with the key cut short', () => {
    const shown = shownSoundAgentMessage('codex', URL, KEY, 'fluideq-sound');
    expect(shown).not.toContain(KEY);
    expect(shown).toContain('Bearer QjJF…');
    // The control: the copied one carries it whole.
    expect(soundAgentMessage('codex', URL, KEY, 'fluideq-sound')).toContain(
      KEY,
    );
  });
});
