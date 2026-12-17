/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * A draft checked on a song before it is put on. A hot master could pass no
 * check at all: held under the ceiling it was 2 LU quieter than a sound that
 * lets it clip, and twelve drafts running were refused, the reply ending
 * with nothing to hear or keep (Ivan, 2026-12-11: "is not offering to keep
 * preset").
 */

import type { ISoundFigures } from '../../../common/soundChat/soundChat';
import createSoundTools, {
  type ISoundToolsDeps,
} from '../../../main/soundChat/soundTools';

type THeard = { peak: number; lufs: number };

const figures = ({ peak, lufs }: THeard): ISoundFigures =>
  ({
    seconds: 60,
    spectrumDb: [],
    truePeakDbtp: peak,
    integratedLufs: lufs,
    crestDb: 10,
  }) as unknown as ISoundFigures;

/** The tools over one song: how it plays before, and each draft in turn. */
const toolsFor = (before: THeard, drafts: THeard[]) => {
  const waiting = [...drafts];
  let isDraft = false;
  const put = jest.fn();
  const deps = {
    ask: async (what: { apply?: boolean }) => {
      if (what.apply) {
        put();
      }
      return {
        ok: true,
        value: { before: { settings: {} }, profile: {}, card: {}, kept: {} },
      };
    },
    library: {
      find: () => [],
      album: () => undefined,
      track: () => ({ id: 't', file: 'f', title: 'Fantasy', seconds: 200 }),
    },
    render: {
      render: async () => {
        const heard = isDraft ? (waiting.shift() ?? before) : before;
        isDraft = !isDraft;
        return { ok: true, figures: figures(heard) };
      },
      stop: async () => undefined,
    },
    measuring: () => ({
      signal: new AbortController().signal,
      end: () => undefined,
    }),
    progress: () => undefined,
    facts: {
      measured: () => true,
      heard: () => false,
      noteMeasured: () => undefined,
      noteHeard: () => undefined,
    },
    kept: { read: () => undefined, write: () => undefined },
    // No other tuning has the output.
    output: {
      take: async () => ({ ok: true }),
      release: () => undefined,
      doneListening: () => undefined,
    },
  } as unknown as ISoundToolsDeps;
  const tool = createSoundTools(deps).find(({ name }) => name === 'try_draft');
  if (!tool) {
    throw new Error('there is no try_draft');
  }
  return {
    put,
    attempt: async () => {
      const result = await tool.call({
        name: 'A draft',
        basis: 'measured',
        check_on: 't',
      });
      const [content] = result.content;
      return {
        refused: result.isError === true,
        said: content.type === 'text' ? content.text : '',
      };
    },
  };
};

/** "Fantasy" as it plays with no preset: mastered over the ceiling. */
const HOT: THeard = { peak: 3.2, lufs: -9.5 };
const CLEAN: THeard = { peak: -1.5, lufs: -12 };

describe('a draft checked on a song', () => {
  it('is put on over a hot master, as much quieter as its ceiling takes', async () => {
    const { attempt, put } = toolsFor(HOT, [{ peak: -1.1, lufs: -11.7 }]);
    expect((await attempt()).refused).toBe(false);
    expect(put).toHaveBeenCalledTimes(1);
  });

  it('is refused the same drop where the sound from before does not clip', async () => {
    const { attempt, put } = toolsFor(CLEAN, [{ peak: -1.1, lufs: -14.2 }]);
    const { refused, said } = await attempt();
    expect(refused).toBe(true);
    expect(said).toContain('between -1.0 and +1.0 LU');
    expect(put).not.toHaveBeenCalled();
  });

  it('is refused over the ceiling, and louder than before', async () => {
    const { attempt } = toolsFor(CLEAN, [
      { peak: 0.4, lufs: -12 },
      { peak: -1.1, lufs: -10 },
    ]);
    expect((await attempt()).refused).toBe(true);
    expect((await attempt()).refused).toBe(true);
  });

  it('is heard after three refusals, saying what it does not meet', async () => {
    const quiet = { peak: -1.1, lufs: -15 };
    const { attempt, put } = toolsFor(CLEAN, [quiet, quiet, quiet, quiet]);
    const first = [await attempt(), await attempt(), await attempt()];
    expect(first.every(({ refused }) => refused)).toBe(true);
    const last = await attempt();
    expect(last.refused).toBe(false);
    expect(last.said).toContain('Not all of the check was met');
    expect(put).toHaveBeenCalledTimes(1);
  });

  it('is never louder, nor hotter than now, however often it is refused', async () => {
    const loud = { peak: -1.1, lufs: -9 };
    const hot = { peak: 2, lufs: -12 };
    const { attempt, put } = toolsFor(CLEAN, [loud, loud, loud, loud, hot]);
    const all = [];
    for (let time = 0; time < 5; time += 1) {
      // eslint-disable-next-line no-await-in-loop -- one after another is what is tested
      all.push(await attempt());
    }
    expect(all.every(({ refused }) => refused)).toBe(true);
    expect(put).not.toHaveBeenCalled();
  });
});
