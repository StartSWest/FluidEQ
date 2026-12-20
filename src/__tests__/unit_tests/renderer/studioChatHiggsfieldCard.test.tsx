/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The card a Higgsfield generation keeps in its reply (Ivan, 2026-11-29:
 * "it shows right there the pic when it is done"): working while Higgsfield
 * makes it, the picture the moment it is back, and why when it is not.
 */

import '@testing-library/jest-dom';
import { fireEvent, render, screen, cleanup } from '@testing-library/react';
import type {
  IStudioChatStep,
  TStudioChatEntry,
} from '../../../common/studioChat';
import StudioChatReply from '../../../renderer/studio/chat/StudioChatReply';
import { resetStudioChatStore } from '../../../renderer/studio/chat/studioChatStore';

beforeEach(() => resetStudioChatStore());
afterEach(cleanup);

jest.mock('../../../renderer/utils/I18nContext', () => ({
  useTranslation: () => ({
    locale: 'en',
    t: (key: string, vars?: Record<string, string>) =>
      vars?.said ? `${key}:${vars.said}` : key,
  }),
}));

const JOB = '9d3026d0-8318-4d3c-8435-be3bfb48e616';
const PNG = 'data:image/png;base64,iVBORw0K';

type TReply = Extract<TStudioChatEntry, { kind: 'claude' }>;

const show = (
  steps: IStudioChatStep[],
  state: TReply['state'] = 'working',
  onOpenPicture = jest.fn(),
) =>
  render(
    <StudioChatReply
      reply={{ kind: 'claude', id: 'reply', text: '', steps, state }}
      playing={false}
      onRestore={() => Promise.resolve({ ok: true })}
      onOpenPicture={onOpenPicture}
    />,
  );

const generate = (made: IStudioChatStep['made'], picture?: string) => ({
  id: 'generate',
  kind: 'make' as const,
  state: 'done' as const,
  made,
  ...(picture ? { picture } : {}),
});
const wait = (id: string, state: IStudioChatStep['state'] = 'done') => ({
  id,
  kind: 'make' as const,
  state,
});

it('while Higgsfield works, the card says so and the line reads as running', () => {
  show([
    generate({ job: JOB, state: 'working' }),
    wait('w1'),
    wait('w2', 'running'),
  ]);
  const card = screen.getByRole('status', { name: 'studioChat.made.working' });
  expect(card).toHaveClass('studio-chat__made', 'is-working');
  // The generation's line is still at work while its job is.
  expect(card.closest('li')).toHaveTextContent('studioChat.step.makeNow');
  expect(card.closest('li')).toHaveClass('is-running');
  // A plain wait shows no loader of its own: the card is the one.
  expect(document.querySelectorAll('.studio-chat__made')).toHaveLength(1);
  expect(document.querySelector('.studio-chat__seen.is-drawing')).toBeNull();
});

it('a running Higgsfield call with no job yet shows no empty card', () => {
  show([wait('balance', 'running')]);
  expect(document.querySelector('.studio-chat__made')).toBeNull();
  expect(document.querySelector('.studio-chat__seen.is-drawing')).toBeNull();
});

it('while main brings the picture in, the card says that', () => {
  show([generate({ job: JOB, state: 'fetching' })]);
  expect(
    screen.getByRole('status', { name: 'studioChat.made.fetching' }),
  ).toBeInTheDocument();
});

it('the picture shows on the card once it is back, and opens larger', () => {
  const onOpenPicture = jest.fn();
  show(
    [generate({ job: JOB, state: 'done' }, PNG), wait('w1')],
    'done',
    onOpenPicture,
  );
  const picture = screen.getByRole('img');
  expect(picture).toHaveAttribute('src', PNG);
  expect(document.querySelector('.studio-chat__made')).toBeNull();
  fireEvent.click(
    screen.getByRole('button', { name: 'studioChat.seenLarger' }),
  );
  expect(onOpenPicture).toHaveBeenCalledWith('reply/generate');
});

it('a failed generation says so on its card, with Higgsfield’s words', () => {
  show(
    [
      generate({
        job: JOB,
        state: 'failed',
        reason: 'refused',
        said: 'Flagged.',
      }),
    ],
    'done',
  );
  const card = screen.getByRole('alert');
  expect(card).toHaveClass('studio-chat__made', 'is-failed');
  expect(card).toHaveTextContent('studioChat.made.refused');
  expect(card).toHaveTextContent('Flagged.');
  // Its line says it was asked for, never that it was made.
  expect(card.closest('li')).toHaveClass('is-failed');
  expect(card.closest('li')).toHaveTextContent('studioChat.step.makeAsked');
  expect(screen.queryByText('studioChat.step.make')).toBeNull();
});

it('a picture that could not be brought in says so', () => {
  show([generate({ job: JOB, state: 'failed', reason: 'unreadable' })], 'done');
  const card = screen.getByRole('alert');
  expect(card).toHaveTextContent('studioChat.made.unreadable');
  // It was made: the line says so, and the card says the rest.
  expect(card.closest('li')).toHaveTextContent('studioChat.step.make');
});

it('a job the reply ended before says it was not finished, not that it is working', () => {
  show([generate({ job: JOB, state: 'working' })], 'done');
  const card = screen.getByRole('note');
  expect(card).toHaveClass('studio-chat__made', 'is-unfinished');
  expect(card).toHaveTextContent('studioChat.made.unfinished');
  expect(screen.queryByText('studioChat.step.makeNow')).toBeNull();
  expect(card.closest('li')).toHaveTextContent('studioChat.step.makeAsked');
});
