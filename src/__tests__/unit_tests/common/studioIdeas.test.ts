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
  name: 'Rack lights',
  line: 'Columns of LEDs behind glass.',
  form: 'leds',
  material: 'light',
  colours: ['#1bf08a', '#FFB31A'],
  ground: '#0d0e10',
  paint: 'up',
};

describe('an idea', () => {
  it('reads as it was written, its colours in one spelling', () => {
    expect(readIdeaCard(idea)).toEqual({
      ...idea,
      colours: ['#1bf08a', '#ffb31a'],
    });
  });

  it('runs its colours across when it does not say', () => {
    const { paint: _, ...unsaid } = idea;
    expect(readIdeaCard(unsaid)?.paint).toBe('across');
    expect(readIdeaCard({ ...idea, paint: 'sideways' })?.paint).toBe('across');
  });

  it.each([
    ['no name', { name: ' ' }],
    ['no line', { line: 7 }],
    ['a form FluidEQ cannot draw', { form: 'dragon' }],
    ['a material it does not know', { material: 'toString' }],
    ['one colour', { colours: ['#ffffff'] }],
    ['a colour that is a program', { colours: ['#fff', 'url(x)'] }],
    ['a ground that is no colour', { ground: 'red;background:url(x)' }],
  ])('is nothing with %s', (_, broken) => {
    expect(readIdeaCard({ ...idea, ...broken })).toBeUndefined();
  });

  it('keeps its words to one line of a fair length', () => {
    const read = readIdeaCard({ ...idea, line: `a\n${'b '.repeat(400)}` });
    expect(read?.line).not.toContain('\n');
    expect(read?.line.length).toBeLessThanOrEqual(160);
  });

  it('is one of two to four, or there is nothing to choose', () => {
    expect(readIdeaCards([idea, { ...idea, form: 'nope' }])).toBeUndefined();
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
