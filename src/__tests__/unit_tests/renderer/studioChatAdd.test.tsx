/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The + in the scene chat's box: a skill picked stands in the box as a tag
 * and goes with the message, and ideas are asked for with whatever the
 * member had already written.
 */

import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';
import type { IStudioProject } from '../../../main/ipc/studioProjectTypes';
import StudioChat from '../../../renderer/studio/chat/StudioChat';
import { resetChatDrafts } from '../../../renderer/studio/chat/chatDraftStore';
import { resetStudioChatStore } from '../../../renderer/studio/chat/studioChatStore';

jest.mock('../../../renderer/utils/I18nContext', () => ({
  useTranslation: () => ({ locale: 'en', t: (key: string) => key }),
}));
jest.mock('../../../renderer/studio/StudioStartHere', () => () => null);
jest.mock('../../../renderer/studio/chat/StudioChatThread', () => () => null);

const project: IStudioProject = {
  id: '11111111-2222-4333-8444-555555555555',
  folderName: 'a',
  path: 'C:\\Scenes\\a',
};

let send: jest.Mock;
let kept: string;

const open = async () => {
  render(<StudioChat project={project} />);
  return screen.findByRole<HTMLTextAreaElement>('textbox', {
    name: 'studioChat.label',
  });
};
const press = async (name: string) => {
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name }));
  });
};
const pick = async (skill: string) => {
  await press('studioChat.add');
  await press('studioChat.skills');
  await press(skill);
};
const sent = () => send.mock.calls.map(([message]) => message.text);

beforeEach(() => {
  resetStudioChatStore();
  resetChatDrafts();
  kept = '';
  send = jest.fn(async () => undefined);
  Object.defineProperty(window, 'electron', {
    configurable: true,
    value: {
      ipcRenderer: {
        studioChatAvailability: jest.fn(async () => ({ state: 'ready' })),
        studioChatCodex: jest.fn(async () => undefined),
        studioChatLoad: jest.fn(async () => ({
          projectId: project.id,
          entries: [],
          busy: false,
        })),
        studioChatSend: send,
        studioChatDraft: jest.fn(async () => undefined),
        studioChatDraftChange: jest.fn(async (change: { text?: string }) => {
          kept = change.text ?? kept;
        }),
      },
    },
  });
});

it('puts a picked skill over the words, and sends it with them', async () => {
  const box = await open();
  fireEvent.change(box, { target: { value: 'Make the bass red' } });
  await pick('studioChat.skill.leds');
  // The words are the member's still: the tag stands over them.
  expect(box).toHaveValue('Make the bass red');
  expect(screen.getByText('studioChat.skill.leds')).toBeInTheDocument();
  await press('studioChat.send');
  expect(sent()).toEqual(['[fluideq-analyzers: leds]\nMake the bass red']);
  expect(screen.queryByText('studioChat.skill.leds')).toBeNull();
});

it('keeps the pick with the words that are typed after it', async () => {
  const box = await open();
  await pick('studioChat.skill.glass');
  fireEvent.change(box, { target: { value: 'colder' } });
  expect(box).toHaveValue('colder');
  expect(kept).toBe('[fluideq-materials: glass]\ncolder');
});

it('takes a pick off by its cross, and by picking it again', async () => {
  await open();
  await pick('studioChat.skill.glass');
  await press('studioChat.skill.remove');
  expect(kept).toBe('');
  await pick('studioChat.skill.glass');
  expect(kept).toBe('[fluideq-materials: glass]\n');
  await pick('studioChat.skill.glass');
  expect(kept).toBe('');
});

it('takes three at the most', async () => {
  await open();
  await pick('studioChat.skill.glass');
  await pick('studioChat.skill.leds');
  await pick('studioChat.skill.beat');
  await press('studioChat.add');
  await press('studioChat.skills');
  expect(
    screen.getByRole('button', { name: 'studioChat.skill.metal' }),
  ).toBeDisabled();
  expect(
    screen.getByRole('button', { name: 'studioChat.skill.leds' }),
  ).toBeEnabled();
});

it('opens on its first list every time', async () => {
  await open();
  await pick('studioChat.skill.glass');
  await press('studioChat.add');
  expect(
    screen.getByRole('button', { name: 'studioChat.ideas.start' }),
  ).toBeInTheDocument();
});

it('asks for ideas with what is in the box, and empties it', async () => {
  const box = await open();
  fireEvent.change(box, { target: { value: 'something with rain' } });
  await press('studioChat.add');
  await press('studioChat.ideas.start');
  expect(sent()).toEqual(['something with rain\n\nstudioChat.ideas.say.first']);
  expect(box).toHaveValue('');
  await press('studioChat.add');
  await press('studioChat.ideas.start');
  expect(sent()[1]).toBe('studioChat.ideas.say.first');
});
