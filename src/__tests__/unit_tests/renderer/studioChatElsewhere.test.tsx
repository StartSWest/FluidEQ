/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A chat shared with FluidWallpapers (`main/studioShare/sharedChats.ts`),
 * in the chat column: while FluidWallpapers answers in it, a line says so
 * and that what is sent waits; when FluidWallpapers writes the chat or lets
 * it go, main says so (`studio-chat-shared`) and the chat is read again,
 * which takes the line away.
 */

import '@testing-library/jest-dom';
import { act, render, screen, waitFor } from '@testing-library/react';
import type { IStudioChat } from '../../../common/studioChat';
import type { IStudioProject } from '../../../main/ipc/memberScenes';
import { resetGalleryActions } from '../../../renderer/plus/galleryActions';
import { resetPlusNavigation } from '../../../renderer/plus/plusNavigation';
import StudioBench from '../../../renderer/studio/StudioBench';
import {
  resetStudioStore,
  type IStudioView,
} from '../../../renderer/studio/studioStore';
import { resetStudioChatStore } from '../../../renderer/studio/chat/studioChatStore';
import { memberPack } from '../../utils/memberSceneFixtures';
import studioChatBridge from '../../utils/studioChatBridge';

jest.mock('../../../renderer/audio/LiveAudioContext', () => ({
  useLiveAudioCapture: jest.fn(),
  useLiveAudioControl: () => ({ claim: () => undefined, capture: undefined }),
}));

jest.mock('../../../renderer/studio/StudioStageSound', () => ({
  __esModule: true,
  default: () => <canvas data-testid="studio-stage" />,
}));

// The Window colours card measures the build in a worker jsdom lacks.
jest.mock('../../../renderer/graph/sceneSky', () => ({
  ...jest.requireActual('../../../renderer/graph/sceneSky'),
  measureStudioSky: () => Promise.resolve(undefined),
}));

jest.mock('../../../renderer/utils/I18nContext', () => ({
  useTranslation: () => ({
    locale: 'en',
    t: (key: string) => key,
  }),
}));

const MINE: IStudioProject = {
  id: '11111111-1111-4111-8111-111111111111',
  folderName: 'Aurora',
  path: 'D:\\Studio\\Aurora',
  names: { en: 'Aurora' },
};

const view: IStudioView = {
  loaded: true,
  serial: 1,
  pack: memberPack(),
  state: {
    mayAddProject: true,
    projectsRoot: 'D:\\Studio',
    projects: [MINE],
    activeId: MINE.id,
  },
};

let chat: IStudioChat;
let shared: ((change: { projectId: string }) => void) | undefined;
let load: jest.Mock;

beforeEach(() => {
  jest.clearAllMocks();
  resetGalleryActions();
  resetPlusNavigation();
  resetStudioStore();
  resetStudioChatStore();
  chat = { projectId: MINE.id, entries: [], busy: false };
  shared = undefined;
  load = jest.fn(async () => chat);
  Object.defineProperty(window, 'electron', {
    configurable: true,
    value: {
      ipcRenderer: {
        ...studioChatBridge(MINE.id),
        studioChatLoad: load,
        onStudioChatShared: jest.fn(
          (listener: (change: { projectId: string }) => void) => {
            shared = listener;
            return () => {
              shared = undefined;
            };
          },
        ),
        onStudioChanged: jest.fn(() => () => undefined),
        readStudioNotes: jest.fn(async () => ({ description: '', prompt: '' })),
        saveStudioNotes: jest.fn(async () => true),
      },
    },
  });
});

/** The line saying FluidWallpapers is answering, if it shows. */
const line = () => screen.queryByText('studioChat.elsewhere.title');

describe('a chat FluidWallpapers is answering in', () => {
  it('says so, and that what is sent waits; the message box stays', async () => {
    chat = { ...chat, elsewhere: 'fluidwallpapers' };
    render(<StudioBench view={view} onShowGraph={jest.fn()} />);

    expect(
      await screen.findByText('studioChat.elsewhere.title'),
    ).toBeInTheDocument();
    expect(screen.getByText('studioChat.elsewhere.body')).toBeInTheDocument();
    expect(
      screen.getByText('studioChat.elsewhere.title').closest('[role="status"]'),
    ).not.toBeNull();
    expect(
      screen.getByRole('textbox', { name: 'studioChat.label' }),
    ).toBeInTheDocument();
  });

  it('reads the chat again when FluidWallpapers lets it go, and the line leaves', async () => {
    chat = { ...chat, elsewhere: 'fluidwallpapers' };
    render(<StudioBench view={view} onShowGraph={jest.fn()} />);
    await screen.findByText('studioChat.elsewhere.title');
    const loads = load.mock.calls.length;

    chat = {
      projectId: MINE.id,
      busy: false,
      entries: [
        { kind: 'me', id: 'me-from-wallpapers', text: 'Slower' },
        {
          kind: 'claude',
          id: 'reply-from-wallpapers',
          text: 'Slower now.',
          steps: [],
          state: 'done',
        },
      ],
    };
    await act(async () => {
      shared?.({ projectId: MINE.id });
    });

    await waitFor(() => expect(line()).not.toBeInTheDocument());
    expect(load.mock.calls.length).toBeGreaterThan(loads);
    expect(await screen.findByText('Slower now.')).toBeInTheDocument();
  });

  it("leaves another project's news alone", async () => {
    chat = { ...chat, elsewhere: 'fluidwallpapers' };
    render(<StudioBench view={view} onShowGraph={jest.fn()} />);
    await screen.findByText('studioChat.elsewhere.title');
    const loads = load.mock.calls.length;

    await act(async () => {
      shared?.({ projectId: 'another-project' });
    });

    expect(load.mock.calls.length).toBe(loads);
    expect(screen.getByText('studioChat.elsewhere.title')).toBeInTheDocument();
  });

  it('the control: a chat nobody else answers in shows no line', async () => {
    render(<StudioBench view={view} onShowGraph={jest.fn()} />);
    await screen.findByRole('textbox', { name: 'studioChat.label' });

    expect(
      screen.queryByText('studioChat.elsewhere.title'),
    ).not.toBeInTheDocument();
  });
});
