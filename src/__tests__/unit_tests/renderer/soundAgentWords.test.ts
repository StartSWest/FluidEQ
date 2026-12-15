/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * An AI of the member's own at work, as its lines in the pane say it: in
 * FluidEQ's words, from the tool's own answer, never from prose.
 */
import { translate, type Translate } from 'common/i18n';
import type { ISoundAgentStep } from 'common/soundChat/soundAgentActivity';
import soundAgentClientName from 'renderer/soundChat/soundAgentClient';
import { soundAgentLine } from 'renderer/soundChat/soundAgentWords';

const t: Translate = (key, vars) => translate('en', key, vars);

const step = (rest: Partial<ISoundAgentStep>): ISoundAgentStep => ({
  id: 1,
  rev: 1,
  tool: 'read_sound',
  at: 0,
  state: 'done',
  ...rest,
});

const noPreset = () => undefined;

describe('the lines of an AI of the member’s own', () => {
  it('says what was read of the sound, the headphone correction by its own name', () => {
    const line = soundAgentLine(
      step({
        answer: JSON.stringify({
          output: 'Razer Kraken V4 Pro',
          rackOn: false,
          yourSound: {
            layers: [
              {
                what: 'Headphone',
                name: 'Kraken V4',
                strengthPercent: 100,
                heard: true,
              },
              { what: 'Tone', name: 'Bass +2.0', heard: false },
            ],
          },
          curve: [],
        }),
      }),
      t,
      noPreset,
    );
    expect(line.title).toBe('Read the sound playing');
    expect(line.detail).toBe(
      'Razer Kraken V4 Pro · Headphone Kraken V4 100 % · Curve empty · Filters off',
    );
  });

  it('draws the card from the answer, and names a running call by its subject', () => {
    const measured = soundAgentLine(
      step({
        tool: 'measure_track',
        subject: 'Voyager - Daft Punk',
        answer: JSON.stringify({
          card: 'measure',
          basis: 'measured',
          title: 'Voyager',
          figures: {
            seconds: 60,
            spectrumDb: Array.from({ length: 31 }, () => -30),
          },
        }),
      }),
      t,
      noPreset,
    );
    expect(measured.title).toBe('Measured Voyager - Daft Punk');
    expect(measured.card?.card).toBe('measure');
    const running = soundAgentLine(
      step({ tool: 'measure_album', state: 'running' }),
      t,
      noPreset,
    );
    expect(running).toEqual({ title: 'Measuring the album an album' });
  });

  it('names a preset by the member’s language, and draws nothing from prose', () => {
    const notes = soundAgentLine(
      step({ tool: 'read_genre_notes', presetId: 'house', state: 'running' }),
      t,
      (id) => (id === 'house' ? 'House' : undefined),
    );
    expect(notes.title).toBe('Reading the notes of House');
    const prose = soundAgentLine(
      step({ tool: 'try_draft', subject: 'Mine', answer: 'not json' }),
      t,
      noPreset,
    );
    expect(prose).toEqual({ title: 'Put a draft on: Mine' });
  });

  it('knows the assistants by the names their makers give them', () => {
    expect(soundAgentClientName('codex-mcp-client')).toBe('Codex');
    expect(soundAgentClientName('claude-code')).toBe('Claude Code');
    expect(soundAgentClientName('  ')).toBeUndefined();
    expect(soundAgentClientName('my-own-agent')).toBe('my-own-agent');
  });
});
