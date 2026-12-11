/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The chat asking before it builds: what it may put in front of a member,
 * what is sent back to it to do again, and how either shows in the chat and
 * is still there after a restart.
 */

import fs from 'fs';
import os from 'os';
import path from 'path';
import { createIdeaTools } from '../../../main/studioChat/ideaTools';
import createScenesTool, { sheetOf } from '../../../main/studioChat/scenesTool';
import { stepOf } from '../../../main/studioChat/chatStream';
import { readEntry } from '../../../main/studioChat/chatTranscript';
import type { ISheetCodec } from '../../../main/studioChat/sheetFiles';
import type { IPixels } from '../../../main/studioChat/sheetRig';

const tool = (name: string) => {
  const found = createIdeaTools().find((each) => each.name === name);
  if (!found) {
    throw new Error(`No ${name}`);
  }
  return found;
};

const idea = (form: string, more: Record<string, unknown> = {}) => ({
  name: `The ${form}`,
  line: 'What they would see.',
  form,
  material: form === 'tubes' ? 'glass' : 'light',
  colours: ['#0e3b43', '#f4d58d'],
  ground: '#061417',
  ...more,
});
const FOUR = ['leds', 'tubes', 'scope', 'wave'].map((form) => idea(form));
const words = async (name: string, args: Record<string, unknown>) => {
  const { content, isError } = await tool(name).call(args);
  return {
    isError: isError === true,
    text: content.map((part) => (part.type === 'text' ? part.text : '')).join(),
  };
};

describe('show_ideas', () => {
  it('shows four, and tells the reply to end there', async () => {
    const answer = await words('show_ideas', { ideas: FOUR });
    expect(answer.isError).toBe(false);
    expect(answer.text).toMatch(/End your reply now/);
  });

  it.each([
    ['three', FOUR.slice(0, 3), /four ideas/],
    [
      'the same thing twice',
      [...FOUR.slice(0, 3), idea('leds', { name: 'Again' })],
      /form of its own/,
    ],
    [
      'four made of one thing',
      FOUR.map((each) => ({ ...each, material: 'light' })),
      /two materials/,
    ],
    [
      'a rainbow',
      [
        ...FOUR.slice(0, 3),
        idea('wave', { colours: ['#ff0000', '#00ff00', '#0000ff'] }),
      ],
      /"The wave" goes all the way round/,
    ],
  ])('sends back %s', async (_, ideas, why) => {
    const answer = await words('show_ideas', { ideas });
    expect(answer.isError).toBe(true);
    expect(answer.text).toMatch(why);
  });
});

describe('ask_member', () => {
  it('asks, and tells the reply to end there', async () => {
    const answer = await words('ask_member', {
      question: 'What should it feel like?',
      answers: [{ label: 'Elegant' }, { label: 'Punchy' }],
    });
    expect(answer).toMatchObject({ isError: false });
    expect(answer.text).toMatch(/End your reply now/);
    expect(
      await words('ask_member', { question: 'Well?', answers: [] }),
    ).toMatchObject({ isError: true });
  });
});

describe('in the chat', () => {
  const asked = {
    question: 'What should it feel like?',
    answers: [{ label: 'Elegant' }, { label: 'Punchy' }],
  };

  it('each is a step with its card, read off the call itself', () => {
    expect(
      stepOf('1', 'mcp__fluideq__show_ideas', { ideas: FOUR }),
    ).toMatchObject({ kind: 'ideas', state: 'running' });
    expect(
      stepOf('1', 'mcp__fluideq__show_ideas', { ideas: FOUR }).ideas,
    ).toHaveLength(4);
    expect(stepOf('2', 'mcp__fluideq__ask_member', asked)).toMatchObject({
      kind: 'question',
      question: asked,
    });
    expect(stepOf('3', 'mcp__fluideq__see_my_scenes', {}).kind).toBe('scenes');
    // Another server's tool of the same name draws nothing here.
    expect(
      stepOf('4', 'mcp__other__show_ideas', { ideas: FOUR }),
    ).not.toHaveProperty('ideas');
  });

  it('is still there after a restart, and only what could be drawn', () => {
    const saved = (step: object) =>
      readEntry(
        JSON.parse(
          JSON.stringify({
            kind: 'claude',
            id: 'r',
            text: '',
            state: 'done',
            steps: [step],
          }),
        ),
      );
    const shown = {
      id: 's',
      kind: 'ideas',
      state: 'done',
      ideas: stepOf('1', 'mcp__fluideq__show_ideas', { ideas: FOUR }).ideas,
    };
    expect(saved(shown)).toMatchObject({ steps: [shown] });
    const question = {
      id: 'q',
      kind: 'question',
      state: 'done',
      question: asked,
    };
    expect(saved(question)).toMatchObject({ steps: [question] });
    expect(
      JSON.stringify(
        saved({ ...shown, ideas: [idea('dragon'), idea('kraken')] }),
      ),
    ).not.toContain('dragon');
  });
});

describe('see_my_scenes', () => {
  let root: string;
  beforeEach(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'scenes-'));
  });
  afterEach(() => {
    fs.rmSync(root, { recursive: true, force: true });
  });

  const flat = (width: number, height: number, value: number): IPixels => ({
    data: new Uint8Array(width * height * 4).fill(value),
    width,
    height,
  });
  const decoded: string[] = [];
  const codec: ISheetCodec = {
    decode: (bytes) => {
      const said = Buffer.from(bytes).toString();
      decoded.push(said);
      return said === 'broken' ? undefined : flat(16, 9, 90);
    },
    encodePng: () => Buffer.alloc(0),
    resize: (_, width, height) => flat(width, height, 200),
    shown: (picture) => Buffer.from(`${picture.width}x${picture.height}`),
  };
  /** A project's folder, worked on `at` seconds into 2026. */
  const project = (name: string, at: number, preview?: string) => {
    const folder = path.join(root, name);
    fs.mkdirSync(folder);
    fs.writeFileSync(path.join(folder, 'scene.frag'), '');
    const when = new Date(Date.UTC(2026, 0, 1) + at * 1000);
    fs.utimesSync(path.join(folder, 'scene.frag'), when, when);
    if (preview !== undefined) {
      fs.writeFileSync(path.join(folder, 'preview.png'), preview);
    }
    return folder;
  };
  const see = async (folder: string, folders: string[]) => {
    decoded.length = 0;
    return createScenesTool({ folder, folders: () => folders, codec }).call({});
  };

  it('are the others, latest worked on first, without the one being made', async () => {
    const mine = project('mine', 9, 'mine');
    const old = project('old', 1, 'old');
    const recent = project('recent', 5, 'recent');
    const { content } = await see(mine, [mine, old, recent]);
    expect(decoded).toEqual(['recent', 'old']);
    expect(content.map(({ type }) => type)).toEqual(['image', 'text']);
  });

  it('are nine at the most, and no more are opened', async () => {
    const mine = project('mine', 99);
    const others = Array.from({ length: 14 }, (_, at) =>
      project(`s${at}`, at, `s${at}`),
    );
    await see(mine, others);
    expect(decoded).toHaveLength(9);
  });

  it('pass over a picture that cannot be read and a folder that is gone', async () => {
    const mine = project('mine', 9);
    const broken = project('broken', 5, 'broken');
    const { content } = await see(mine, [
      mine,
      broken,
      project('bare', 3),
      path.join(root, 'gone'),
    ]);
    expect(content).toEqual([
      { type: 'text', text: expect.stringMatching(/no other scene/) },
    ]);
  });

  it('are laid out in rows of three, each whole in its place', () => {
    const sheet = sheetOf(
      [flat(16, 9, 1), flat(9, 16, 1), flat(16, 9, 1), flat(16, 9, 1)],
      codec,
    );
    expect(sheet.width).toBe(3 * 320 + 2 * 4);
    expect(sheet.height).toBe(2 * 180 + 4);
    const at = (x: number, y: number) => sheet.data[(y * sheet.width + x) * 4];
    expect(at(0, 0)).toBe(200);
    // A tall picture stands in the middle of its place, black beside it.
    expect(at(324, 90)).toBe(0);
    expect(at(324 + 160, 90)).toBe(200);
    expect(at(0, 184)).toBe(200);
    // Opaque all over, the empty places with it.
    expect(sheet.data[sheet.data.length - 1]).toBe(255);
  });
});
