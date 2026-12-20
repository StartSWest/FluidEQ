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
import type { TIdeaTrial } from '../../../common/studioIdeaTrial';
import createIdeaTools from '../../../main/studioChat/ideaTools';
import createIdeasShown, {
  type IIdeasShown,
  type IShownIdea,
} from '../../../main/studioChat/ideasShown';
import createScenesTool, { sheetOf } from '../../../main/studioChat/scenesTool';
import { drawSparks, SCENE_SPARKS } from '../../../main/studioChat/sceneSparks';
import { stepOf } from '../../../main/studioChat/chatStream';
import { readEntry } from '../../../main/studioChat/chatTranscript';
import type { ISheetCodec } from '../../../main/studioChat/sheetFiles';
import type { IPixels } from '../../../main/studioChat/sheetRig';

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

/** The ideas shown so far, kept in memory. */
const memory = (start: IShownIdea[] = []): IIdeasShown => {
  const kept = [...start];
  return {
    list: () => [...kept],
    add: (ideas, at) =>
      kept.push(
        ...ideas.map(({ name, line, sound }) => ({ name, line, sound, at })),
      ),
  };
};

/** What the window answers for a picture: drawn, unless the test says otherwise. */
let answerFor: (source: string) => TIdeaTrial;
let tried: string[][];
let shown: IIdeasShown;
const DRAWN = (source: string): TIdeaTrial => ({
  ok: true,
  picture: new Uint8Array(Buffer.from(source)),
  drawMs: 1,
});
beforeEach(() => {
  answerFor = DRAWN;
  tried = [];
  shown = memory();
});

const tools = () =>
  createIdeaTools({
    tryInWindow: async (sources) => {
      tried.push(sources);
      return { ok: true, trials: sources.map((source) => answerFor(source)) };
    },
    codec,
    shown,
    now: () => 7,
  });
const tool = (name: string, made = tools()) => {
  const found = made.find((each) => each.name === name);
  if (!found) {
    throw new Error(`No ${name}`);
  }
  return found;
};

const sourceOf = (name: string) =>
  `// ${name}\nvec4 sceneColour(vec2 uv) { return vec4(uv, uLevel, 1.0); }\n`;
const idea = (name: string, more: Record<string, unknown> = {}) => ({
  name,
  line: 'What they would see.',
  sound: 'What the sound is',
  colours: ['#0e3b43', '#f4d58d'],
  source: sourceOf(name),
  ...more,
});
const FOUR = ['Rain', 'Plate', 'Organ', 'Ferro'].map((name) => idea(name));
const words = async (
  name: string,
  args: Record<string, unknown>,
  made = tools(),
) => {
  const { content, isError } = await tool(name, made).call(args);
  return {
    isError: isError === true,
    kinds: content.map(({ type }) => type),
    text: content.map((part) => (part.type === 'text' ? part.text : '')).join(),
  };
};

describe('show_ideas', () => {
  it('tries each picture in the window, shows them, and tells the reply to end there', async () => {
    const answer = await words('show_ideas', { ideas: FOUR });
    expect(answer.isError).toBe(false);
    expect(tried).toEqual([FOUR.map(({ source }) => source)]);
    expect(answer.kinds).toEqual(['image', 'text']);
    expect(answer.text).toMatch(/End your reply now/);
    expect(answer.text).toMatch(/first version/);
    // Remembered, words only, for every chat after this one.
    expect(shown.list()).toEqual(
      FOUR.map(({ name, line, sound }) => ({ name, line, sound, at: 7 })),
    );
  });

  it.each([
    ['three', FOUR.slice(0, 3), /four ideas/],
    [
      'one with no picture',
      [...FOUR.slice(0, 3), idea('Bare', { source: undefined })],
      /its picture as source/,
    ],
    [
      'one name twice',
      [...FOUR.slice(0, 3), idea('rain!', { source: sourceOf('again') })],
      /one name/,
    ],
    [
      'a rainbow',
      [
        ...FOUR.slice(0, 3),
        idea('Prism', { colours: ['#ff0000', '#00ff00', '#0000ff'] }),
      ],
      /"Prism" goes all the way round/,
    ],
    [
      'a picture that breaks the scene rules',
      [
        ...FOUR.slice(0, 3),
        idea('Loop', {
          source:
            '#define x 1\nvec4 sceneColour(vec2 uv) { return vec4(1.0); }',
        }),
      ],
      /D "Loop":\n {2}line 1: /,
    ],
  ])('sends back %s, and tries nothing', async (_, ideas, why) => {
    const answer = await words('show_ideas', { ideas });
    expect(answer.isError).toBe(true);
    expect(answer.text).toMatch(why);
    expect(tried).toEqual([]);
    expect(shown.list()).toEqual([]);
  });

  it('never shows again an idea shown before, in any chat', async () => {
    shown = memory([{ name: 'Rain', line: 'Old.', at: 1 }]);
    const answer = await words('show_ideas', { ideas: FOUR });
    expect(answer.isError).toBe(true);
    expect(answer.text).toMatch(/"Rain" was shown to this member before/);
    expect(tried).toEqual([]);
  });

  it.each([
    [
      'does not compile',
      { ok: false, reason: 'compile', log: "ERROR: 0:2: 'x' : undeclared" },
      /C "Organ" does not compile[^]*undeclared/,
    ],
    ['flashes', { ok: false, reason: 'flashes' }, /C "Organ" flashes/],
    [
      'is too heavy',
      { ok: false, reason: 'too-heavy' },
      /C "Organ" would take this computer far too long/,
    ],
  ] as const)(
    'shows nothing while one %s, and names it',
    async (_, failed, why) => {
      answerFor = (source) =>
        source === sourceOf('Organ') ? (failed as TIdeaTrial) : DRAWN(source);
      const answer = await words('show_ideas', { ideas: FOUR });
      expect(answer.isError).toBe(true);
      expect(answer.text).toMatch(why);
      expect(answer.text).not.toMatch(/"Rain"|"Plate"|"Ferro"/);
      expect(shown.list()).toEqual([]);
    },
  );

  it('tries again only what changed', async () => {
    const made = tools();
    answerFor = (source) =>
      source === sourceOf('Organ')
        ? { ok: false, reason: 'flashes' }
        : DRAWN(source);
    await words('show_ideas', { ideas: FOUR }, made);
    answerFor = DRAWN;
    const fixed = [
      ...FOUR.slice(0, 2),
      idea('Organ', { source: `${sourceOf('Organ')}// calmer\n` }),
      FOUR[3],
    ];
    const answer = await words('show_ideas', { ideas: fixed }, made);
    expect(answer.isError).toBe(false);
    expect(tried[1]).toEqual([fixed[2].source]);
  });

  it('says so when no window can draw them', async () => {
    const made = createIdeaTools({
      tryInWindow: async () => 'no-window',
      codec,
      shown,
    });
    const answer = await words('show_ideas', { ideas: FOUR }, made);
    expect(answer.isError).toBe(true);
    expect(answer.text).toMatch(/open FluidEQ/);
  });
});

describe('the starting points drawn for a scene', () => {
  it('are different things, chosen by chance', () => {
    const turns = [5, 5, 0];
    const drawn = drawSparks(3, () => turns.shift() ?? 0);
    expect(drawn).toEqual([SCENE_SPARKS[5], SCENE_SPARKS[6], SCENE_SPARKS[0]]);
    expect(new Set(drawSparks(3)).size).toBe(3);
  });

  it('are enough that two scenes seldom start from one', () => {
    expect(new Set(SCENE_SPARKS).size).toBe(SCENE_SPARKS.length);
    expect(SCENE_SPARKS.length).toBeGreaterThanOrEqual(60);
  });
});

describe('the ideas shown', () => {
  let root: string;
  beforeEach(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'ideas-'));
  });
  afterEach(() => {
    fs.rmSync(root, { recursive: true, force: true });
  });

  it('are kept across chats, the newest sixty, words only', () => {
    const kept = createIdeasShown(root);
    expect(kept.list()).toEqual([]);
    Array.from({ length: 16 }, (_, at) =>
      kept.add(
        FOUR.map((each) => ({ ...each, name: `${each.name} ${at}` })),
        at,
      ),
    );
    const again = createIdeasShown(root).list();
    expect(again).toHaveLength(60);
    expect(again[0].name).toBe('Rain 1');
    expect(again[59]).toEqual({
      name: 'Ferro 15',
      line: 'What they would see.',
      sound: 'What the sound is',
      at: 15,
    });
    expect(
      fs.readFileSync(path.join(root, 'studio-ideas-shown.json'), 'utf8'),
    ).not.toContain('sceneColour');
  });

  it('are none where the file cannot be read', () => {
    fs.writeFileSync(path.join(root, 'studio-ideas-shown.json'), '{nope');
    expect(createIdeasShown(root).list()).toEqual([]);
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
    const ideasStep = {
      id: 's',
      kind: 'ideas',
      state: 'done',
      ideas: stepOf('1', 'mcp__fluideq__show_ideas', { ideas: FOUR }).ideas,
    };
    expect(saved(ideasStep)).toMatchObject({ steps: [ideasStep] });
    const question = {
      id: 'q',
      kind: 'question',
      state: 'done',
      question: asked,
    };
    expect(saved(question)).toMatchObject({ steps: [question] });
    expect(
      JSON.stringify(
        saved({
          ...ideasStep,
          ideas: [
            idea('dragon', { colours: [] }),
            idea('kraken', { colours: [] }),
          ],
        }),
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
    return createScenesTool({
      folder,
      folders: () => folders,
      codec,
      shown,
      sparks: () => ['a plucked string', 'smoke', 'a lava lamp'],
    }).call({});
  };
  const SPARKS = {
    type: 'text',
    text: expect.stringContaining(
      'drawn at random for this scene or these ideas, so that they are not what a model always makes: a plucked string; smoke; a lava lamp.',
    ),
  };

  it('are the others, latest worked on first, without the one being made', async () => {
    const mine = project('mine', 9, 'mine');
    const old = project('old', 1, 'old');
    const recent = project('recent', 5, 'recent');
    const { content } = await see(mine, [mine, old, recent]);
    expect(decoded).toEqual(['recent', 'old']);
    expect(content.map(({ type }) => type)).toEqual(['image', 'text', 'text']);
    expect(content[2]).toEqual(SPARKS);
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
      SPARKS,
    ]);
  });

  it('come with every idea shown to the member before', async () => {
    shown = memory([
      {
        name: 'Rain',
        line: 'Rings on a pond.',
        sound: 'The beat is rain',
        at: 1,
      },
    ]);
    const mine = project('mine', 9);
    const { content } = await see(mine, [mine]);
    expect(content).toEqual([
      { type: 'text', text: expect.stringMatching(/no other scene/) },
      {
        type: 'text',
        text: expect.stringContaining(
          '- "Rain" (The beat is rain): Rings on a pond.',
        ),
      },
      SPARKS,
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

  it('are two by two for four ideas', () => {
    const sheet = sheetOf(
      [flat(16, 9, 1), flat(16, 9, 1), flat(16, 9, 1), flat(16, 9, 1)],
      codec,
      2,
    );
    expect(sheet.width).toBe(2 * 320 + 4);
    expect(sheet.height).toBe(2 * 180 + 4);
  });
});
