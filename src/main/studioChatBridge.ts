import { ipcRenderer, type IpcRendererEvent } from 'electron';
import type {
  IStudioChat,
  IStudioChatCompact,
  IStudioChatLimitsAsk,
  IStudioChatLimitsNews,
  IStudioChatModels,
  IStudioChatMessage,
  IStudioChatPackAsk,
  IStudioChatPicked,
  IStudioChatVideoAsk,
  IStudioChatPast,
  IStudioChatQueued,
  TStudioChatAnswer,
  TStudioChatAsk,
  TStudioChatAvailability,
  TStudioChatEntry,
  TStudioChatPackAnswer,
  TStudioChatRestore,
  TStudioChatVideoAnswer,
} from '../common/studioChat';
import type { IStudioChatContext } from '../common/studioChatContext';
import type {
  IStudioIdeaTrialAsk,
  TStudioIdeaTrialAnswer,
} from '../common/studioIdeaTrial';
import type { THiggsfieldAccount } from '../common/studioMakers';
import type {
  IStudioChatDraft,
  IStudioChatDraftChange,
} from './studioChat/chatDraft';

/**
 * The window's side of the Studio's chat (`studioChat/studioChat.ts`). It
 * works on the open project only: main decides which that is, and no path,
 * no process and nothing of the member's Claude account reaches the page.
 */
const studioChatBridge = {
  studioChatAvailability: (): Promise<TStudioChatAvailability> =>
    ipcRenderer.invoke('studio-chat-availability'),
  /** Claude Code's own sign-in; settles when it has ended. */
  studioChatSignIn: (): Promise<TStudioChatAvailability> =>
    ipcRenderer.invoke('studio-chat-sign-in'),
  /** The models Claude Code offers, as main last read them from it. */
  studioChatModels: (): Promise<IStudioChatModels> =>
    ipcRenderer.invoke('studio-chat-models'),
  /** The models again, each time Claude Code's list changes. */
  onStudioChatModels: (listener: (models: IStudioChatModels) => void) => {
    const wrapped = (_event: IpcRendererEvent, models: IStudioChatModels) =>
      listener(models);
    ipcRenderer.on('studio-chat-models-changed', wrapped);
    return () => {
      ipcRenderer.removeListener('studio-chat-models-changed', wrapped);
    };
  },
  studioChatLoad: (): Promise<IStudioChat | undefined> =>
    ipcRenderer.invoke('studio-chat-load'),
  /**
   * The chats whose pane the window shows now, by key: main keeps their
   * Claude Code, and lets the others' go once nothing goes on in them.
   */
  studioChatPanes: (keys: readonly string[]): Promise<void> =>
    ipcRenderer.invoke('studio-chat-panes', keys),
  /** The member's model and effort for a project's open chat, kept in it. */
  studioChatPicks: (picked: IStudioChatPicked): Promise<void> =>
    ipcRenderer.invoke('studio-chat-picks', picked),
  studioChatSend: (message: IStudioChatMessage): Promise<void> =>
    ipcRenderer.invoke('studio-chat-send', message),
  /** Claude Code's /compact, on the member's picks. */
  studioChatCompact: (picks: IStudioChatCompact): Promise<void> =>
    ipcRenderer.invoke('studio-chat-compact', picks),
  /**
   * The publish dialog met an update with no note: the scene's chat asked
   * to write it, or, with `translate`, to write the line the member set in
   * every language. True when the ask went.
   */
  studioChatAskNote: (
    picks: IStudioChatCompact & {
      translate?: { line: string; from: string };
      /** A first publication: what the scene is, not what changed. */
      first?: true;
      /** The categories alone: the line is there already. */
      categories?: true;
      /** The member pressed "Write with AI": it may start the first chat. */
      pressed?: true;
    },
  ): Promise<boolean> => ipcRenderer.invoke('studio-chat-ask-note', picks),
  /** The failed reply at the end of the chat, answered again in its place. */
  studioChatRetry: (picks: IStudioChatCompact): Promise<void> =>
    ipcRenderer.invoke('studio-chat-retry', picks),
  studioChatStop: (): Promise<void> => ipcRenderer.invoke('studio-chat-stop'),
  /** What waits in the queue, read by Claude now, on the member's picks. */
  studioChatSendNow: (picks: IStudioChatCompact): Promise<void> =>
    ipcRenderer.invoke('studio-chat-send-now', picks),
  /** A queued message taken back before it went. */
  studioChatUnqueue: (id: string): Promise<void> =>
    ipcRenderer.invoke('studio-chat-unqueue', id),
  onStudioChatQueue: (
    listener: (change: {
      projectId: string;
      queued: IStudioChatQueued[];
    }) => void,
  ) => {
    const wrapped = (
      _event: IpcRendererEvent,
      change: { projectId: string; queued: IStudioChatQueued[] },
    ) => listener(change);
    ipcRenderer.on('studio-chat-queue', wrapped);
    return () => {
      ipcRenderer.removeListener('studio-chat-queue', wrapped);
    };
  },
  /**
   * What fills the open chat's context window, asked of its Claude Code on
   * the member's picks; the answer comes as `onStudioChatContext`, and this
   * settles once it has, or when there is none to come.
   */
  studioChatContext: (picks: IStudioChatCompact): Promise<void> =>
    ipcRenderer.invoke('studio-chat-context-read', picks),
  /** How full a project's context window is, after each message Claude writes. */
  onStudioChatContext: (
    listener: (change: {
      projectId: string;
      context: IStudioChatContext;
    }) => void,
  ) => {
    const wrapped = (
      _event: IpcRendererEvent,
      change: { projectId: string; context: IStudioChatContext },
    ) => listener(change);
    ipcRenderer.on('studio-chat-context', wrapped);
    return () => {
      ipcRenderer.removeListener('studio-chat-context', wrapped);
    };
  },
  /**
   * The plan's usage for the account the window shows: its last reading, if
   * any, and whether a new one is being read (`planUsage.ts`).
   */
  studioChatLimits: (
    ask: IStudioChatLimitsAsk,
  ): Promise<IStudioChatLimitsNews> =>
    ipcRenderer.invoke('studio-chat-limits', ask),
  onStudioChatLimits: (listener: (news: IStudioChatLimitsNews) => void) => {
    const wrapped = (_event: IpcRendererEvent, news: IStudioChatLimitsNews) =>
      listener(news);
    ipcRenderer.on('studio-chat-limits', wrapped);
    return () => {
      ipcRenderer.removeListener('studio-chat-limits', wrapped);
    };
  },
  /** The message a project's box held when it was last left, kept on disk. */
  studioChatDraft: (projectId: string): Promise<IStudioChatDraft | undefined> =>
    ipcRenderer.invoke('studio-chat-draft', projectId),
  /** The box as it now stands, written down at once (`chatDraft.ts`). */
  studioChatDraftChange: (change: IStudioChatDraftChange): Promise<void> =>
    ipcRenderer.invoke('studio-chat-draft-change', change),
  studioChatNew: (): Promise<IStudioChat | undefined> =>
    ipcRenderer.invoke('studio-chat-new'),
  studioChatRestore: (entryId: string): Promise<TStudioChatRestore> =>
    ipcRenderer.invoke('studio-chat-restore', entryId),
  /** The open project's earlier chats, newest first. */
  studioChatPast: (): Promise<IStudioChatPast[]> =>
    ipcRenderer.invoke('studio-chat-past'),
  /** An earlier chat opened in place of the open one, which is kept. */
  studioChatOpenPast: (id: string): Promise<IStudioChat | undefined> =>
    ipcRenderer.invoke('studio-chat-open-past', id),
  studioChatDeletePast: (id: string): Promise<IStudioChatPast[]> =>
    ipcRenderer.invoke('studio-chat-delete-past', id),
  /** The member's answer to a card the chat put up. */
  studioChatAnswer: (id: string, answer: TStudioChatAnswer): Promise<void> =>
    ipcRenderer.invoke('studio-chat-answer', id, answer),
  /** Higgsfield, as the member's own Claude Code has it, checked again. */
  studioChatMakers: (): Promise<THiggsfieldAccount | undefined> =>
    ipcRenderer.invoke('studio-chat-makers'),
  /** Higgsfield as last heard of, kept across runs; nothing is checked. */
  studioChatMakersKnown: (): Promise<THiggsfieldAccount | undefined> =>
    ipcRenderer.invoke('studio-chat-makers-known'),
  /** Higgsfield changed: a chat's own report, or a check that ended. */
  onStudioChatMakers: (listener: (account: THiggsfieldAccount) => void) => {
    const wrapped = (_event: IpcRendererEvent, account: THiggsfieldAccount) =>
      listener(account);
    ipcRenderer.on('studio-chat-makers-changed', wrapped);
    return () => {
      ipcRenderer.removeListener('studio-chat-makers-changed', wrapped);
    };
  },
  /**
   * Adds Higgsfield to the member's Claude Code, and its sign-in; with
   * `another`, signs the present account out first. Settles when all of it
   * has ended.
   */
  studioChatHiggsfieldConnect: (
    another: boolean,
  ): Promise<THiggsfieldAccount | undefined> =>
    ipcRenderer.invoke('studio-chat-higgsfield-connect', another),
  /** The artwork main asked for, as WebP, or why there is none. */
  studioChatPacked: (
    id: number,
    answer: TStudioChatPackAnswer,
  ): Promise<void> => ipcRenderer.invoke('studio-chat-packed', id, answer),
  /** The frames of the video main asked for, or why there are none. */
  studioChatVideoFrames: (
    id: number,
    answer: TStudioChatVideoAnswer,
  ): Promise<void> =>
    ipcRenderer.invoke('studio-chat-video-frames', id, answer),
  onStudioChatAsk: (
    listener: (change: { projectId: string; ask?: TStudioChatAsk }) => void,
  ) => {
    const wrapped = (
      _event: IpcRendererEvent,
      change: { projectId: string; ask?: TStudioChatAsk },
    ) => listener(change);
    ipcRenderer.on('studio-chat-ask', wrapped);
    return () => {
      ipcRenderer.removeListener('studio-chat-ask', wrapped);
    };
  },
  onStudioChatVideo: (listener: (ask: IStudioChatVideoAsk) => void) => {
    const wrapped = (_event: IpcRendererEvent, ask: IStudioChatVideoAsk) =>
      listener(ask);
    ipcRenderer.on('studio-chat-video', wrapped);
    return () => {
      ipcRenderer.removeListener('studio-chat-video', wrapped);
    };
  },
  /** How the chat's ideas fared, built and measured as scenes are. */
  studioChatIdeasTried: (
    id: number,
    answer: TStudioIdeaTrialAnswer,
  ): Promise<void> => ipcRenderer.invoke('studio-chat-ideas-tried', id, answer),
  onStudioChatIdeas: (listener: (ask: IStudioIdeaTrialAsk) => void) => {
    const wrapped = (_event: IpcRendererEvent, ask: IStudioIdeaTrialAsk) =>
      listener(ask);
    ipcRenderer.on('studio-chat-ideas', wrapped);
    return () => {
      ipcRenderer.removeListener('studio-chat-ideas', wrapped);
    };
  },
  onStudioChatPack: (listener: (ask: IStudioChatPackAsk) => void) => {
    const wrapped = (_event: IpcRendererEvent, ask: IStudioChatPackAsk) =>
      listener(ask);
    ipcRenderer.on('studio-chat-pack', wrapped);
    return () => {
      ipcRenderer.removeListener('studio-chat-pack', wrapped);
    };
  },
  onStudioChatEntry: (
    listener: (change: {
      projectId: string;
      entry: TStudioChatEntry;
      busy: boolean;
    }) => void,
  ) => {
    const wrapped = (
      _event: IpcRendererEvent,
      change: { projectId: string; entry: TStudioChatEntry; busy: boolean },
    ) => listener(change);
    ipcRenderer.on('studio-chat-entry', wrapped);
    return () => {
      ipcRenderer.removeListener('studio-chat-entry', wrapped);
    };
  },
  /**
   * FluidWallpapers wrote a chat shared with it, took its turn in it or
   * ended it (`studioShare/sharedChats.ts`): the chat is read again.
   */
  onStudioChatShared: (listener: (change: { projectId: string }) => void) => {
    const wrapped = (_event: IpcRendererEvent, change: { projectId: string }) =>
      listener(change);
    ipcRenderer.on('studio-chat-shared', wrapped);
    return () => {
      ipcRenderer.removeListener('studio-chat-shared', wrapped);
    };
  },
};

export default studioChatBridge;
