/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * What the Studio's chat puts in front of a member before it builds. All of
 * it comes from a model, or from a chat's file somebody may have edited, so
 * what does not read is never drawn.
 */

import {
  isRainbow,
  MAX_IDEA_SOURCE,
  readIdeaCard,
  readIdeaCards,
  readStudioQuestion,
} from '../../../common/studioIdeas';
import {
  MAX_SKILL_PICKS,
  readSkillPicks,
  STUDIO_SKILL_GROUPS,
  STUDIO_SKILL_PICKS,
  withSkillPicks,
} from '../../../common/studioSkillPicks';

const idea = {
  name: 'Rain of beats',
  line: 'Every beat drops a ring on a night pond.',
  sound: 'The beat is rain',
  colours: ['#0A1020', '#CDD8F2'],
  source: 'vec4 sceneColour(vec2 uv) { return vec4(uv, uBeat, 1.0); }',
};

describe('an idea', () => {
  it('reads as it was written, its colours in one spelling', () => {
    expect(readIdeaCard(idea)).toEqual({
      ...idea,
      colours: ['#0a1020', '#cdd8f2'],
    });
  });

  it('saved before ideas were written, is its words and colours alone', () => {
    // As the chat kept one on 2026-12-10: a form FluidEQ drew, no picture.
    const before = {
      name: 'Rack lights',
      line: 'Columns of LEDs behind glass.',
      form: 'leds',
      material: 'light',
      colours: ['#1bf08a', '#ffb31a'],
      ground: '#0d0e10',
      paint: 'up',
    };
    expect(readIdeaCard(before)).toEqual({
      name: 'Rack lights',
      line: 'Columns of LEDs behind glass.',
      colours: ['#1bf08a', '#ffb31a'],
    });
  });

  it('keeps its words but not a picture too large or empty to be one', () => {
    const large = readIdeaCard({
      ...idea,
      source: 'x'.repeat(MAX_IDEA_SOURCE + 1),
    });
    expect(large).toMatchObject({ name: idea.name });
    expect(large).not.toHaveProperty('source');
    expect(readIdeaCard({ ...idea, source: '  ' })).not.toHaveProperty(
      'source',
    );
    expect(
      readIdeaCard({ ...idea, source: 'x'.repeat(MAX_IDEA_SOURCE) })?.source,
    ).toHaveLength(MAX_IDEA_SOURCE);
  });

  it.each([
    ['no name', { name: ' ' }],
    ['no line', { line: 7 }],
    ['one colour', { colours: ['#ffffff'] }],
    ['a colour that is a program', { colours: ['#fff', 'url(x)'] }],
  ])('is nothing with %s', (_, broken) => {
    expect(readIdeaCard({ ...idea, ...broken })).toBeUndefined();
  });

  it('keeps its words to one line of a fair length', () => {
    const read = readIdeaCard({
      ...idea,
      line: `a\n${'b '.repeat(400)}`,
      sound: `c\n${'d '.repeat(100)}`,
    });
    expect(read?.line).not.toContain('\n');
    expect(read?.line.length).toBeLessThanOrEqual(160);
    expect(read?.sound?.length).toBeLessThanOrEqual(60);
  });

  it('is one of two to four, or there is nothing to choose', () => {
    expect(readIdeaCards([idea, { ...idea, colours: [] }])).toBeUndefined();
    expect(readIdeaCards('ideas')).toBeUndefined();
    expect(readIdeaCards([idea, idea, idea, idea, idea])).toHaveLength(4);
  });
});

describe('a rainbow', () => {
  it('is what goes all the way round the wheel', () => {
    expect(isRainbow(['#ff0000', '#ffff00', '#00ff00', '#0000ff'])).toBe(true);
    expect(isRainbow(['#ff3030', '#ffd21f', '#2fd66b', '#6b4cff'])).toBe(true);
    expect(isRainbow(['#ff0000', '#00ff00', '#0000ff'])).toBe(true);
  });

  it('is not a mood, nor a colour and the one that answers it', () => {
    expect(isRainbow(['#3a0d12', '#b3261e', '#ff9b54'])).toBe(false);
    expect(isRainbow(['#0e3b43', '#2a9d8f', '#f4d58d'])).toBe(false);
    expect(isRainbow(['#0b2545', '#e4572e'])).toBe(false);
    // Green, amber, red: an LED meter's own.
    expect(isRainbow(['#1bf08a', '#ffb31a', '#ff2d20'])).toBe(false);
    expect(isRainbow(['#111111', '#888888', '#ffffff', '#222222'])).toBe(false);
  });
});

describe('a question', () => {
  it('has two to four answers, or is none', () => {
    const question = 'What should it feel like?';
    expect(
      readStudioQuestion({
        question,
        answers: [{ label: 'Elegant', hint: 'slow' }, { label: 'Punchy' }, 5],
      }),
    ).toEqual({
      question,
      answers: [{ label: 'Elegant', hint: 'slow' }, { label: 'Punchy' }],
    });
    expect(
      readStudioQuestion({ question, answers: [{ label: 'Yes' }] }),
    ).toBeUndefined();
    expect(readStudioQuestion({ answers: [] })).toBeUndefined();
  });
});

describe('a skill picked for a message', () => {
  it('goes at its top and comes back off it, in the order picked', () => {
    const sent = withSkillPicks(['leds', 'glass'], 'Make the bass red');
    expect(sent).toBe(
      '[fluideq-analyzers: leds]\n[fluideq-materials: glass]\nMake the bass red',
    );
    expect(readSkillPicks(sent)).toEqual({
      picks: ['leds', 'glass'],
      words: 'Make the bass red',
    });
  });

  it('needs no words with it', () => {
    expect(readSkillPicks(withSkillPicks(['glow'], '').trim())).toEqual({
      picks: ['glow'],
      words: '',
    });
  });

  it('is never read out of what a member wrote themselves', () => {
    [
      '[leds] please',
      '[fluideq-analyzers: dragons]\nhello',
      // A real pick under another skill's name is not a line FluidEQ wrote.
      '[fluideq-materials: leds]\nhello',
      'look at [fluideq-analyzers: leds]',
      '[fluideq-analyzers: leds] and more on its line',
    ].forEach((text) =>
      expect(readSkillPicks(text)).toEqual({ picks: [], words: text }),
    );
  });

  it('is in one group of the menu, and only one', () => {
    const shown = STUDIO_SKILL_GROUPS.flatMap(({ picks }) => picks);
    expect([...shown].sort()).toEqual([...STUDIO_SKILL_PICKS].sort());
    expect(MAX_SKILL_PICKS).toBeLessThan(STUDIO_SKILL_PICKS.length);
  });
});
