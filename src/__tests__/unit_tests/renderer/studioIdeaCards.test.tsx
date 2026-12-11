/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Ideas and the question in the chat: every press is the member's own
 * message, and a question answered is answered.
 */

import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import type { IStudioChat, IStudioChatStep } from '../../../common/studioChat';
import type { IStudioIdeaCard } from '../../../common/studioIdeas';
import StudioChatThread from '../../../renderer/studio/chat/StudioChatThread';

jest.mock('../../../renderer/utils/I18nContext', () => ({
  useTranslation: () => ({
    locale: 'en',
    t: (key: string, words?: Record<string, string>) =>
      words ? `${key} ${Object.values(words).join(' ')}` : key,
  }),
}));
// The drawing is WebGL's, which this environment has none of.
const painted: { name: string; playing: boolean }[] = [];
jest.mock(
  '../../../renderer/studio/ideas/IdeaPicture',
  () =>
    function Picture({
      card,
      playing,
    }: {
      card: IStudioIdeaCard;
      playing: boolean;
    }) {
      painted.push({ name: card.name, playing });
      return null;
    },
);

beforeAll(() => {
  global.ResizeObserver = jest.fn(() => ({
    observe: jest.fn(),
    unobserve: jest.fn(),
    disconnect: jest.fn(),
  })) as unknown as typeof ResizeObserver;
});
beforeEach(() => {
  painted.length = 0;
});

const ideas: IStudioIdeaCard[] = ['leds', 'tubes', 'scope', 'wave'].map(
  (word) => ({
    name: `The ${word}`,
    line: 'What they would see.',
    sound: `The ${word} is the sound`,
    colours: ['#0e3b43', '#f4d58d'],
    source: 'vec4 sceneColour(vec2 uv) { return vec4(uv, 0.0, 1.0); }',
  }),
);
const question = {
  question: 'What should it feel like?',
  answers: [{ label: 'Elegant', hint: 'slow' }, { label: 'Punchy' }],
};

const show = (step: Partial<IStudioChatStep>, then?: string) => {
  const chat: IStudioChat = {
    projectId: 'p',
    busy: false,
    entries: [
      { kind: 'me', id: 'm1', text: '[fluideq-analyzers: leds]\nmake one' },
      {
        kind: 'claude',
        id: 'c1',
        text: '',
        state: 'done',
        steps: [{ id: 's1', kind: 'ideas', state: 'done', ...step }],
      },
      ...(then ? [{ kind: 'me' as const, id: 'm2', text: then }] : []),
    ],
  };
  const onSay = jest.fn();
  render(
    <StudioChatThread
      chat={chat}
      onIdea={jest.fn()}
      onSay={onSay}
      onCarryOn={jest.fn()}
      onRetry={jest.fn()}
      onRestore={jest.fn()}
    />,
  );
  return onSay;
};
const press = (name: string | RegExp, at = 0) =>
  fireEvent.click(screen.getAllByRole('button', { name })[at]);

describe('ideas in a reply', () => {
  it('are each made, and more like it asked for, in the member’s words', () => {
    const onSay = show({ ideas });
    press('studioChat.ideas.make', 1);
    press('studioChat.ideas.more', 3);
    expect(onSay.mock.calls.flat()).toEqual([
      'studioChat.ideas.say.make B The tubes',
      'studioChat.ideas.say.more D The wave',
    ]);
  });

  it('are made by pressing their picture too', () => {
    const onSay = show({ ideas });
    press('studioChat.ideas.say.make C The scope');
    expect(onSay).toHaveBeenCalledWith('studioChat.ideas.say.make C The scope');
  });

  it('are mixed two at a time, the last two pressed', () => {
    const onSay = show({ ideas });
    press('studioChat.ideas.mix');
    press('The leds');
    expect(screen.queryByText(/mixGo/)).toBeNull();
    press('The tubes');
    press('The wave');
    press(/mixGo/);
    expect(onSay.mock.calls).toEqual([
      ['studioChat.ideas.say.mix B “The tubes” D “The wave”'],
    ]);
  });

  it('may be turned down for four others', () => {
    const onSay = show({ ideas });
    press('studioChat.ideas.four');
    expect(onSay).toHaveBeenCalledWith('studioChat.ideas.say.four');
  });

  it('say what the sound is in each', () => {
    show({ ideas });
    expect(screen.getByText('The scope is the sound')).toBeInTheDocument();
  });

  it('wait until the call that showed them has ended well', () => {
    show({ ideas, state: 'failed' });
    expect(screen.queryByText('The leds')).toBeNull();
  });

  it('play one at a time, the one pointed at', () => {
    show({ ideas });
    expect(painted.some(({ playing }) => playing)).toBe(false);
    const tiles = screen.getAllByRole('listitem');
    const at = (word: string) =>
      tiles.find((tile) => tile.textContent?.includes(`The ${word}`));
    fireEvent.pointerEnter(at('tubes') as Element);
    fireEvent.pointerEnter(at('wave') as Element);
    painted.length = 0;
    fireEvent.pointerLeave(at('tubes') as Element);
    const last = new Map(painted.map(({ name, playing }) => [name, playing]));
    expect([...last].filter(([, playing]) => playing)).toHaveLength(
      last.get('The wave') === undefined ? 0 : 1,
    );
  });
});

describe('the question', () => {
  it('is answered by a press, or with ideas first', () => {
    const onSay = show({ kind: 'question', question });
    press(/Punchy/);
    press('studioChat.ideas.firstButton');
    expect(onSay.mock.calls.flat()).toEqual([
      'Punchy',
      'studioChat.ideas.say.first',
    ]);
  });

  it('once answered takes no other answer, and shows the one it got', () => {
    show({ kind: 'question', question }, 'Punchy');
    expect(screen.getByRole('button', { name: 'Punchy' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Punchy' })).toHaveClass(
      'is-chosen',
    );
    expect(screen.getByRole('button', { name: /Elegant/ })).not.toHaveClass(
      'is-chosen',
    );
  });
});

it('shows a message’s picked skill as a tag, never as the line it goes as', () => {
  show({ kind: 'other' });
  expect(screen.getByText('studioChat.skill.leds')).toBeInTheDocument();
  expect(screen.getByText('make one')).toBeInTheDocument();
  expect(screen.queryByText(/fluideq-analyzers/)).toBeNull();
});
