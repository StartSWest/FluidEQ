/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { ipcRenderer, type IpcRendererEvent } from 'electron';
import type {
  ISoundProgress,
  TSoundAnswer,
  TSoundAsk,
  TSoundKept,
} from '../common/soundChat/soundChat';
import type {
  ISmartCheckAsk,
  ISmartProgress,
  TSmartChecked,
  TSmartMeasured,
  TSmartReference,
} from '../common/smartPreset/smartRun';
import type { IStudioAgentDoor } from '../common/studioAgent';
import type { ISoundOutputTurn } from '../common/soundChat/soundChatKeys';
import type { ISoundSongSet } from '../common/soundChat/soundSongSet';

/**
 * The window's side of the sound chat (`soundChat/soundChat.ts`). The chat
 * itself - its messages, its queue, its cards - goes through the Studio
 * chat's own bridge; here is only what is the sound's: which chat the
 * window is on, the work main asks of the window for a tool, and the draft.
 */
const soundChatBridge = {
  /**
   * The sound chat's pane came in front on a tuning, by its key
   * (`soundChatKeys.ts`), or left: main's chat follows.
   */
  soundChatFront: (on: string | false): Promise<void> =>
    ipcRenderer.invoke('sound-chat-front', on),
  soundChatAnswer: (id: number, answer: TSoundAnswer): Promise<void> =>
    ipcRenderer.invoke('sound-chat-answer', { id, answer }),
  /** A tuning's measurement, or its wait for the output, cancelled by the member. */
  soundChatCancel: (key?: string): Promise<void> =>
    ipcRenderer.invoke('sound-chat-cancel', key),
  /**
   * A set of songs to tune - a folder, a playlist, a selection - kept under
   * the id its pin carries (`soundSongSet.ts`); none for one that is not.
   */
  soundSetPut: (set: ISoundSongSet): Promise<string | undefined> =>
    ipcRenderer.invoke('sound-set-put', set),
  soundSetRead: (id: string): Promise<ISoundSongSet | undefined> =>
    ipcRenderer.invoke('sound-set-read', id),
  /**
   * The request for the member's own AI, as that AI may have it: a song from
   * another player by its note, never its id (`soundSongNotes.ts`).
   */
  soundRequestForAi: (request: string): Promise<string | undefined> =>
    ipcRenderer.invoke('sound-request-for-ai', request),
  /** Who has the output and who waits for it (`outputLock.ts`). */
  soundOutputTurn: (): Promise<ISoundOutputTurn> =>
    ipcRenderer.invoke('sound-output-lock-read'),
  onSoundOutputTurn: (listener: (turn: ISoundOutputTurn) => void) => {
    const wrapped = (_event: IpcRendererEvent, turn: ISoundOutputTurn) =>
      listener(turn);
    ipcRenderer.on('sound-output-lock', wrapped);
    return () => {
      ipcRenderer.removeListener('sound-output-lock', wrapped);
    };
  },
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
  /**
   * What the member's own AI has done through the door, whole; read as
   * `readSoundAgentActivity` reads it, since a bridge is no guarantee.
   */
  getSoundAgentActivity: (): Promise<unknown> =>
    ipcRenderer.invoke('sound-agent-activity'),
  /** Where FluidEQ stands in each AI assistant on the computer. */
  getSoundAgentProviders: (): Promise<unknown> =>
    ipcRenderer.invoke('sound-agent-providers'),
  /** The member's Retry on one of them. */
  retrySoundAgentProvider: (id: string): Promise<void> =>
    ipcRenderer.invoke('sound-agent-provider-retry', id),
  /** The member's Update on one whose entry was changed by hand. */
  updateSoundAgentProvider: (id: string): Promise<void> =>
    ipcRenderer.invoke('sound-agent-provider-update', id),
  /** The member's Open on one: it starts on a new conversation. */
  openSoundAgentProvider: (id: string): Promise<boolean> =>
    ipcRenderer.invoke('sound-agent-provider-open', id),
  onSoundAgentProviders: (listener: (states: unknown) => void) => {
    const wrapped = (_event: IpcRendererEvent, states: unknown) =>
      listener(states);
    ipcRenderer.on('sound-agent-providers-change', wrapped);
    return () => {
      ipcRenderer.removeListener('sound-agent-providers-change', wrapped);
    };
  },
  /** Each change to it, as it happens. */
  onSoundAgentActivity: (listener: (change: unknown) => void) => {
    const wrapped = (_event: IpcRendererEvent, change: unknown) =>
      listener(change);
    ipcRenderer.on('sound-agent-activity-change', wrapped);
    return () => {
      ipcRenderer.removeListener('sound-agent-activity-change', wrapped);
    };
  },
  /** Smart EQ: a song or an album measured, with no chat (`smartMeasure.ts`). */
  smartEqMeasure: (reference: TSmartReference): Promise<TSmartMeasured> =>
    ipcRenderer.invoke('smart-eq-measure', reference),
  /** A preset checked on a song or two against the sound from before. */
  smartEqCheck: (ask: ISmartCheckAsk): Promise<TSmartChecked> =>
    ipcRenderer.invoke('smart-eq-check', ask),
  smartEqCancel: (): Promise<void> => ipcRenderer.invoke('smart-eq-cancel'),
  /** A run is over: its measuring player may go. */
  smartEqEnd: (): Promise<void> => ipcRenderer.invoke('smart-eq-end'),
  onSmartEqProgress: (listener: (progress: ISmartProgress) => void) => {
    const wrapped = (_event: IpcRendererEvent, progress: ISmartProgress) =>
      listener(progress);
    ipcRenderer.on('smart-eq-progress', wrapped);
    return () => {
      ipcRenderer.removeListener('smart-eq-progress', wrapped);
    };
  },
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
