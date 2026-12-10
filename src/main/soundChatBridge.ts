/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { ipcRenderer, type IpcRendererEvent } from 'electron';
import type {
  ISoundProgress,
  TSoundAnswer,
  TSoundAsk,
  TSoundKept,
} from '../common/soundChat/soundChat';
import type { IStudioAgentDoor } from '../common/studioAgent';

/**
 * The window's side of the sound chat (`soundChat/soundChat.ts`). The chat
 * itself - its messages, its queue, its cards - goes through the Studio
 * chat's own bridge; here is only what is the sound's: which chat the
 * window is on, the work main asks of the window for a tool, and the draft.
 */
const soundChatBridge = {
  /** The sound chat's pane came in front, or left: main's chat follows. */
  soundChatFront: (on: boolean): Promise<void> =>
    ipcRenderer.invoke('sound-chat-front', on),
  soundChatAnswer: (id: number, answer: TSoundAnswer): Promise<void> =>
    ipcRenderer.invoke('sound-chat-answer', { id, answer }),
  /** The measurement running, cancelled by the member. */
  soundChatCancel: (): Promise<void> => ipcRenderer.invoke('sound-chat-cancel'),
  /** What a draft or a Bring back left playing, as the chat keeps it. */
  soundChatKept: (): Promise<TSoundKept | undefined> =>
    ipcRenderer.invoke('sound-chat-kept'),
  soundChatPlaying: (kept: TSoundKept | undefined): Promise<void> =>
    ipcRenderer.invoke('sound-chat-playing', kept ?? null),
  /** The door for the member's own AI (`soundAgentDoor.ts`). */
  getSoundAgentDoor: (): Promise<IStudioAgentDoor> =>
    ipcRenderer.invoke('sound-agent-door'),
  setSoundAgentDoor: (open: boolean): Promise<IStudioAgentDoor> =>
    ipcRenderer.invoke('sound-agent-door-set', open),
  newSoundAgentKey: (): Promise<IStudioAgentDoor> =>
    ipcRenderer.invoke('sound-agent-new-key'),
  onSoundChatAsk: (listener: (ask: TSoundAsk) => void) => {
    const wrapped = (_event: IpcRendererEvent, ask: TSoundAsk) => listener(ask);
    ipcRenderer.on('sound-chat-ask', wrapped);
    return () => {
      ipcRenderer.removeListener('sound-chat-ask', wrapped);
    };
  },
  onSoundChatProgress: (listener: (progress: ISoundProgress) => void) => {
    const wrapped = (_event: IpcRendererEvent, progress: ISoundProgress) =>
      listener(progress);
    ipcRenderer.on('sound-chat-progress', wrapped);
    return () => {
      ipcRenderer.removeListener('sound-chat-progress', wrapped);
    };
  },
};

export default soundChatBridge;
