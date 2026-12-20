/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The sound chat's cards across a restart of FluidEQ: a reply's steps are
 * read back from the chat's file, and a step this reader did not know was
 * dropped whole. Every card of Tune with AI - a draft's Before, Draft and
 * Keep with it - was gone that way, and the reply read as words alone.
 */
import { readEntry } from 'main/studioChat/chatTranscript';

const draftCard = {
  card: 'draft',
  name: 'Disco (modified)',
  basis: 'measured',
  rows: [
    {
      what: 'Band 1',
      detail: 'Peak · 900 Hz',
      from: '—',
      to: '−1.0',
      down: true,
      why: 'less honk',
    },
  ],
  curveOnly: false,
};

const reply = (steps: unknown[]) => ({
  kind: 'claude',
  id: 'r1',
  text: 'It is playing now.',
  state: 'done',
  steps,
});

describe('a saved reply of the sound chat', () => {
  it('keeps the step of a sound tool, with the card it drew', () => {
    const entry = readEntry(
      reply([
        {
          id: 's1',
          kind: 'sound',
          state: 'done',
          sound: { tool: 'try_draft', card: draftCard },
        },
      ]),
    );
    expect(entry?.kind).toBe('claude');
    const steps = entry?.kind === 'claude' ? entry.steps : [];
    expect(steps).toHaveLength(1);
    expect(steps[0].kind).toBe('sound');
    expect(steps[0].sound?.tool).toBe('try_draft');
    expect(steps[0].sound?.card).toMatchObject({
      card: 'draft',
      name: 'Disco (modified)',
    });
  });

  it('keeps a sound step that drew no card, and its tool', () => {
    const entry = readEntry(
      reply([
        {
          id: 's2',
          kind: 'sound',
          state: 'done',
          sound: { tool: 'read_sound' },
        },
      ]),
    );
    const steps = entry?.kind === 'claude' ? entry.steps : [];
    expect(steps[0].sound).toEqual({ tool: 'read_sound' });
  });

  it('reads no card it could not have drawn, and no tool it does not have', () => {
    const entry = readEntry(
      reply([
        {
          id: 's3',
          kind: 'sound',
          state: 'done',
          sound: { tool: 'try_draft', card: { card: 'draft', rows: 'no' } },
        },
        {
          id: 's4',
          kind: 'sound',
          state: 'done',
          sound: { tool: 'rm_rf', card: draftCard },
        },
      ]),
    );
    const steps = entry?.kind === 'claude' ? entry.steps : [];
    // The step stays, as the control: it is the card that is refused.
    expect(steps).toHaveLength(2);
    expect(steps[0].sound).toEqual({ tool: 'try_draft' });
    expect(steps[1].sound).toBeUndefined();
  });
});
