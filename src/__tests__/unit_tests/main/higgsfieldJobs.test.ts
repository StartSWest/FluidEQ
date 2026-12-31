/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/
import fs from 'fs';
import path from 'path';

/**
 * A Higgsfield generation in the chat (Ivan, 2026-11-29: "it's kind of
 * showing that black loader but then after nothing shows"). Higgsfield's
 * tools hand back a job id, and a later jobs_wait the finished picture's
 * address: never the picture itself, which is all the chat looked for.
 *
 * The fixture is the stream of a real outpaint in his Studio, with its ids,
 * addresses and account taken out: generate_image answers `pending`, two
 * jobs_wait follow, the second with the picture's address.
 */

import type {
  IStudioChatStep,
  TStudioChatEntry,
} from '../../../common/studioChat';
import { readStreamLine } from '../../../main/studioChat/chatStream';
import { readEntry } from '../../../main/studioChat/chatTranscript';
import {
  higgsfieldJobsOf,
  settledMade,
  withHiggsfieldJobs,
  withMadePicture,
} from '../../../main/studioChat/higgsfieldJobs';

type TReply = Extract<TStudioChatEntry, { kind: 'claude' }>;

const JOB = '9d3026d0-8318-4d3c-8435-be3bfb48e616';
const OTHER = 'aeb97b1e-d37c-4a23-8c3e-23d6a0724ecf';
const URL = `https://d1fixture.cloudfront.net/user_fixture/hf_20261130_012653_${JOB}.png`;
const PICTURE = 'data:image/png;base64,iVBORw0K';

const fixture = fs
  .readFileSync(
    path.join(__dirname, '../../data/higgsfield-generation.jsonl'),
    'utf8',
  )
  .split(/\r?\n/)
  .filter(Boolean);

const reply = (steps: IStudioChatStep[] = []): TReply => ({
  kind: 'claude',
  id: 'reply',
  text: '',
  steps,
  state: 'working',
});

const make = (id: string): IStudioChatStep => ({
  id,
  kind: 'make',
  state: 'done',
});

describe('a Higgsfield tool’s answer, read for its jobs', () => {
  it('reads the stream’s steps, and each ending carries the jobs it named', () => {
    const ends = fixture
      .flatMap((line) => readStreamLine(line))
      .flatMap((event) => (event.type === 'step-end' ? [event] : []));
    expect(ends.map(({ id }) => id)).toEqual([
      'toolu_balance',
      'toolu_models',
      'toolu_generate',
      'toolu_wait1',
      'toolu_wait2',
    ]);
    // A balance and a model list are not jobs: no card for them.
    expect(ends[0].jobs).toBeUndefined();
    expect(ends[1].jobs).toBeUndefined();
    expect(ends[2].jobs).toEqual([
      { id: JOB, picture: true, state: 'working' },
    ]);
    expect(ends[3].jobs).toEqual([
      { id: JOB, picture: true, state: 'working' },
    ]);
    // The answer came as a block of text this time: read the same.
    expect(ends[4].jobs).toEqual([
      { id: JOB, picture: true, state: 'done', url: URL },
    ]);
  });

  it('reads a failure with Higgsfield’s own words, on one short line', () => {
    expect(
      higgsfieldJobsOf(
        JSON.stringify({
          jobs: [
            {
              job_id: JOB,
              status: 'nsfw',
              type: 'image',
              error: 'The prompt was flagged.\nTry another.',
            },
            { job_id: OTHER, status: 'failed', type: 'image' },
          ],
        }),
      ),
    ).toEqual([
      {
        id: JOB,
        picture: true,
        state: 'failed',
        said: 'The prompt was flagged. Try another.',
      },
      { id: OTHER, picture: true, state: 'failed' },
    ]);
  });

  it('keeps only an https address, and knows a video is not a picture', () => {
    expect(
      higgsfieldJobsOf(
        JSON.stringify({
          results: [
            {
              id: JOB,
              type: 'image',
              status: 'completed',
              result_url: 'http://plain.example.com/a.png',
            },
            {
              id: OTHER,
              type: 'video',
              status: 'completed',
              result_url: 'https://cdn.example.com/a.mp4',
            },
          ],
        }),
      ),
    ).toEqual([
      { id: JOB, picture: true, state: 'done' },
      {
        id: OTHER,
        picture: false,
        state: 'done',
        url: 'https://cdn.example.com/a.mp4',
      },
    ]);
  });

  it('passes over anything that is not a job: no id, no state, not JSON', () => {
    expect(higgsfieldJobsOf('Done.')).toEqual([]);
    expect(
      higgsfieldJobsOf(
        JSON.stringify({
          results: [{ media_id: JOB, status: 'uploaded' }],
          items: [{ id: 'gpt_image_2_6' }],
        }),
      ),
    ).toEqual([]);
    expect(higgsfieldJobsOf(undefined)).toEqual([]);
  });
});

describe('a job’s card, on the step that started it', () => {
  it('opens working on the generation, and jobs_wait’s answers fill it', () => {
    let shown = reply([make('generate')]);
    shown = withHiggsfieldJobs(shown, 'generate', [
      { id: JOB, picture: true, state: 'working' },
    ]);
    expect(shown.steps).toEqual([
      { ...make('generate'), made: { job: JOB, state: 'working' } },
    ]);

    // Each wait is a step of its own; the card stays on the generation.
    shown = { ...shown, steps: [...shown.steps, make('wait1')] };
    shown = withHiggsfieldJobs(shown, 'wait1', [
      { id: JOB, picture: true, state: 'working' },
    ]);
    shown = { ...shown, steps: [...shown.steps, make('wait2')] };
    shown = withHiggsfieldJobs(shown, 'wait2', [
      { id: JOB, picture: true, state: 'done', url: URL },
    ]);
    expect(shown.steps).toEqual([
      { ...make('generate'), made: { job: JOB, state: 'fetching' } },
      make('wait1'),
      make('wait2'),
    ]);

    shown = withMadePicture(shown, JOB, PICTURE);
    expect(shown.steps[0]).toEqual({
      ...make('generate'),
      picture: PICTURE,
      made: { job: JOB, state: 'done' },
    });
  });

  it('a picture that could not be brought in says so on its card', () => {
    const fetching = withHiggsfieldJobs(reply([make('generate')]), 'generate', [
      { id: JOB, picture: true, state: 'done', url: URL },
    ]);
    expect(withMadePicture(fetching, JOB, undefined).steps[0].made).toEqual({
      job: JOB,
      state: 'failed',
      reason: 'unreadable',
    });
  });

  it('a failed job says Higgsfield refused it, in its words', () => {
    const shown = withHiggsfieldJobs(
      withHiggsfieldJobs(reply([make('generate')]), 'generate', [
        { id: JOB, picture: true, state: 'working' },
      ]),
      'generate',
      [{ id: JOB, picture: true, state: 'failed', said: 'Out of credits.' }],
    );
    expect(shown.steps[0].made).toEqual({
      job: JOB,
      state: 'failed',
      reason: 'refused',
      said: 'Out of credits.',
    });
  });

  it('several pictures of one generation get a card each, in order', () => {
    const shown = withHiggsfieldJobs(
      reply([make('generate'), make('next')]),
      'generate',
      [
        { id: JOB, picture: true, state: 'working' },
        { id: OTHER, picture: true, state: 'working' },
      ],
    );
    expect(shown.steps).toEqual([
      { ...make('generate'), made: { job: JOB, state: 'working' } },
      {
        id: `generate/${OTHER}`,
        kind: 'make',
        state: 'done',
        made: { job: OTHER, state: 'working' },
      },
      make('next'),
    ]);
  });

  it('a finished job nobody started here gets its card on the step that told of it', () => {
    const shown = withHiggsfieldJobs(reply([make('wait')]), 'wait', [
      { id: JOB, picture: true, state: 'done', url: URL },
    ]);
    expect(shown.steps[0].made).toEqual({ job: JOB, state: 'fetching' });
  });

  it('never goes back: a picture shown stays shown when asked of again', () => {
    const done = withMadePicture(
      withHiggsfieldJobs(reply([make('generate')]), 'generate', [
        { id: JOB, picture: true, state: 'done', url: URL },
      ]),
      JOB,
      PICTURE,
    );
    const again = withHiggsfieldJobs(
      { ...done, steps: [...done.steps, make('show')] },
      'show',
      [{ id: JOB, picture: true, state: 'working' }],
    );
    expect(again.steps[0]).toEqual(done.steps[0]);
    expect(again.steps[1]).toEqual(make('show'));
  });

  it('a video, audio or model job gets no picture card', () => {
    const shown = withHiggsfieldJobs(reply([make('generate')]), 'generate', [
      { id: JOB, picture: false, state: 'working' },
    ]);
    expect(shown.steps[0].made).toBeUndefined();
  });

  it('only a Higgsfield step takes jobs', () => {
    const write: IStudioChatStep = { id: 'w', kind: 'write', state: 'done' };
    const shown = reply([write]);
    expect(
      withHiggsfieldJobs(shown, 'w', [
        { id: JOB, picture: true, state: 'working' },
      ]),
    ).toBe(shown);
  });
});

describe('a card read back after FluidEQ closed', () => {
  it('a saved chat keeps each card, each field checked', () => {
    const saved = readEntry({
      ...reply([
        {
          ...make('generate'),
          picture: PICTURE,
          made: { job: JOB, state: 'done' },
        },
        {
          ...make('other'),
          made: {
            job: OTHER,
            state: 'failed',
            reason: 'refused',
            said: 'Flagged.',
            // A field FluidEQ does not know is the other app's, and stays.
            extra: 'kept',
          } as IStudioChatStep['made'],
        },
        { ...make('odd'), made: { job: '../../x', state: 'done' } },
        { ...make('late'), made: { job: JOB, state: 'fetching' } },
      ]),
      state: 'done',
    });
    expect(saved?.kind === 'claude' && saved.steps.map((s) => s.made)).toEqual([
      { job: JOB, state: 'done' },
      {
        job: OTHER,
        state: 'failed',
        reason: 'refused',
        said: 'Flagged.',
        extra: 'kept',
      },
      undefined,
      { job: JOB, state: 'failed', reason: 'unreadable' },
    ]);
  });

  it('a picture that arrives after its card read back as not brought in still lands', () => {
    const late = reply([
      {
        ...make('g'),
        made: { job: JOB, state: 'failed', reason: 'unreadable' },
      },
    ]);
    expect(withMadePicture(late, JOB, PICTURE).steps[0]).toMatchObject({
      picture: PICTURE,
      made: { job: JOB, state: 'done' },
    });
    expect(withMadePicture(late, JOB, undefined)).toBe(late);
  });

  it('a picture still being brought in reads as not brought in', () => {
    expect(settledMade({ job: JOB, state: 'fetching' })).toEqual({
      job: JOB,
      state: 'failed',
      reason: 'unreadable',
    });
    expect(settledMade({ job: JOB, state: 'working' })).toEqual({
      job: JOB,
      state: 'working',
    });
  });
});
