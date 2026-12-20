/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  NO_STUDIO_CHAT_MODELS,
  type IStudioChat,
  type IStudioChatLimitsNews,
  type IStudioChatModels,
  type TStudioChatAvailability,
  type TStudioChatEntry,
  type TStudioChatRestore,
} from '../../common/studioChat';
import type { TAgentProject } from '../studioAgent/agentProject';
import { restoreReplyVersion } from './chatVersions';
import type createChatWindow from './chatWindow';
import { claudeCodeAvailability, signInToClaudeCode } from './claudeCode';

interface IChatHandlersDeps {
  handle: ReturnType<typeof createChatWindow>['handle'];
  agentProject(): TAgentProject;
  /** A version was brought back in a project's chat: its files are that version's. */
  restored?(projectId: string): void;
  isBusy(projectId: string): boolean;
  activeChat(): IStudioChat | undefined;
  /** The member's model and effort for the open chat (`chatShown.ts`). */
  setPicks(raw: unknown): void;
  send(raw: unknown): Promise<void>;
  compact(raw: unknown): Promise<void>;
  /** What fills the open chat's context window, asked of its Claude Code. */
  readContext(raw: unknown): Promise<void>;
  /** The update note asked of the chat, for the publish dialog. */
  askForNote(raw: unknown): Promise<boolean>;
  /** The failed reply at the end of the chat, answered again in its place. */
  retry(raw: unknown): Promise<void>;
  /** A queued message taken back. */
  unqueue(projectId: string, id: string): void;
  /** What Claude is doing in the project, stopped (`chatTurns.ts`). */
  stop(projectId: string): void;
  /** What waits, read by Claude now (`chatTurns.ts`). */
  sendNow(raw: unknown): Promise<void>;
  entriesOf(projectId: string): readonly TStudioChatEntry[];
  versionsOf(projectId: string): string;
  /** The plan's usage for the account the window shows (`planUsage.ts`). */
  limits(raw: unknown): IStudioChatLimitsNews;
  /** The models Claude Code offers (`claudeModels.ts`). */
  models(): Promise<IStudioChatModels>;
  /**
   * The member signed in from the Studio, maybe as somebody else: the model
   * list is asked again and the running chats follow the account.
   */
  signedIn(): void;
}

/** What the window asks of the chat, each answered for the open project only. */
const registerChatHandlers = ({
  handle,
  agentProject,
  restored,
  isBusy,
  activeChat,
  setPicks,
  send,
  compact,
  readContext,
  askForNote,
  retry,
  unqueue,
  stop,
  sendNow,
  entriesOf,
  versionsOf,
  limits,
  models,
  signedIn,
}: IChatHandlersDeps) => {
  const missing: Promise<TStudioChatAvailability> = Promise.resolve({
    state: 'missing',
  });
  handle('studio-chat-availability', missing, () => claudeCodeAvailability());
  handle('studio-chat-sign-in', missing, () =>
    signInToClaudeCode().then(() => {
      signedIn();
      return claudeCodeAvailability();
    }),
  );
  handle('studio-chat-load', undefined, activeChat);
  handle('studio-chat-picks', undefined, setPicks);
  handle('studio-chat-models', Promise.resolve(NO_STUDIO_CHAT_MODELS), models);
  handle('studio-chat-send', undefined, send);
  handle('studio-chat-compact', undefined, compact);
  handle('studio-chat-context-read', undefined, readContext);
  handle('studio-chat-ask-note', Promise.resolve(false), askForNote);
  handle('studio-chat-retry', undefined, retry);
  handle<IStudioChatLimitsNews>(
    'studio-chat-limits',
    { checking: false },
    limits,
  );
  handle('studio-chat-unqueue', undefined, (id) => {
    const project = agentProject();
    if (project.ok && typeof id === 'string') {
      unqueue(project.id, id);
    }
  });
  handle('studio-chat-send-now', undefined, sendNow);
  handle('studio-chat-stop', undefined, () => {
    const project = agentProject();
    if (project.ok) {
      stop(project.id);
    }
  });
  handle<TStudioChatRestore>(
    'studio-chat-restore',
    { ok: false, reason: 'no-project' },
    (entryId) => {
      const project = agentProject();
      if (!project.ok) {
        return { ok: false, reason: 'no-project' };
      }
      if (isBusy(project.id)) {
        return { ok: false, reason: 'busy' };
      }
      const back = restoreReplyVersion(
        entriesOf(project.id),
        versionsOf(project.id),
        project.folder,
        entryId,
      );
      if (back.ok) {
        restored?.(project.id);
      }
      return back;
    },
  );
};

export default registerChatHandlers;
