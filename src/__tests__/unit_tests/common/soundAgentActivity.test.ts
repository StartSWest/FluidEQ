/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * What the window holds of an AI of the member's own at work: changes laid
 * on in the order main sends them, and the whole list read on opening
 * taking over only when it is the newer.
 */
import {
  SOUND_AGENT_STEPS_KEPT,
  newerSoundAgentActivity,
  readSoundAgentActivity,
  readSoundAgentChange,
  withSoundAgentChange,
  type ISoundAgentActivity,
  type ISoundAgentStep,
} from 'common/soundChat/soundAgentActivity';

const step = (
  id: number,
  rev: number,
  state: ISoundAgentStep['state'] = 'running',
): ISoundAgentStep => ({ id, rev, tool: 'measure_track', at: 1000, state });

const EMPTY: ISoundAgentActivity = { rev: 0, steps: [] };

describe('the activity of an AI of the member’s own', () => {
  it('answers a call in place, and keeps the newer of two of its states', () => {
    let now = withSoundAgentChange(EMPTY, { kind: 'step', step: step(1, 1) });
    now = withSoundAgentChange(now, { kind: 'step', step: step(1, 2, 'done') });
    expect(now.steps).toEqual([step(1, 2, 'done')]);
    // An older change arriving late changes nothing.
    const late = withSoundAgentChange(now, { kind: 'step', step: step(1, 1) });
    expect(late).toBe(now);
  });

  it('keeps only the newest calls', () => {
    let now = EMPTY;
    for (let id = 1; id <= SOUND_AGENT_STEPS_KEPT + 5; id += 1) {
      now = withSoundAgentChange(now, { kind: 'step', step: step(id, id) });
    }
    expect(now.steps).toHaveLength(SOUND_AGENT_STEPS_KEPT);
    expect(now.steps[0].id).toBe(6);
  });

  it('says who connected, and forgets everything when cleared', () => {
    let now = withSoundAgentChange(EMPTY, { kind: 'step', step: step(1, 1) });
    now = withSoundAgentChange(now, {
      kind: 'door',
      rev: 2,
      client: { name: 'codex-mcp-client', since: 5 },
    });
    expect(now.client?.name).toBe('codex-mcp-client');
    expect(now.steps).toHaveLength(1);
    now = withSoundAgentChange(now, { kind: 'cleared', rev: 3 });
    expect(now).toEqual({ rev: 3, steps: [] });
  });

  it('takes the list read on opening only when it is newer than what it built', () => {
    const built = withSoundAgentChange(EMPTY, {
      kind: 'step',
      step: step(4, 9, 'done'),
    });
    const older: ISoundAgentActivity = { rev: 8, steps: [step(4, 8)] };
    const newer: ISoundAgentActivity = {
      rev: 9,
      steps: [step(3, 7, 'done'), step(4, 9, 'done')],
    };
    expect(newerSoundAgentActivity(built, older)).toBe(built);
    expect(newerSoundAgentActivity(built, newer)).toBe(newer);
  });

  it('reads only what main sends, field by field', () => {
    expect(
      readSoundAgentChange({
        kind: 'step',
        step: { ...step(1, 1), tool: 'rm_rf' },
      }),
    ).toBeUndefined();
    expect(
      readSoundAgentChange({
        kind: 'step',
        step: { ...step(1, 1), answer: 'x'.repeat(70_000) },
      }),
    ).toEqual({
      kind: 'step',
      step: step(1, 1),
    });
    expect(
      readSoundAgentChange({
        kind: 'door',
        rev: 2,
        client: { name: '', since: 1 },
      }),
    ).toEqual({
      kind: 'door',
      rev: 2,
      client: { name: '', since: 1 },
    });
    expect(
      readSoundAgentActivity({ rev: 1, steps: [step(1, 1), { id: 'x' }] })
        ?.steps,
    ).toEqual([step(1, 1)]);
    expect(readSoundAgentActivity(null)).toBeUndefined();
  });
});
