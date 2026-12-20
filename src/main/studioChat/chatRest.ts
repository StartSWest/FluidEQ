/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

interface IChatRestDeps {
  /** The chats with a Claude Code running, by key (`chatSessions.ts`). */
  running(): Iterable<string>;
  /**
   * Whether anything goes on in a chat: a reply being written (a tool or a
   * question card included), a line handed to its Claude Code and not yet
   * read, or its Claude Code being opened for a message.
   */
  isBusy(projectId: string): boolean;
  /** Whether the window shows a chat's pane now (`studioChat.ts`). */
  isShown(projectId: string): boolean;
  /** Whether a Claude Code is being opened for any chat now. */
  isOpening(): boolean;
  /** A chat's Claude Code ended. */
  end(projectId: string): void;
  /** No chat runs and none is being opened: what holds them may go. */
  rest(): void;
  logger?: { info(message: string): void };
}

/**
 * A chat's Claude Code kept only while it is used (Ivan, 2026-12-20: "we
 * need to release claude agent when not being used ... make sure nothing is
 * working"). One was kept from its first message until FluidEQ quit, each
 * holding its own memory, and the Studio's and every tuning's added up
 * with no pane open to use them.
 *
 * A chat whose pane is closed and in which nothing goes on ends its Claude
 * Code at once; one still working ends at its reply's end, unless its pane
 * came back meanwhile. Nothing is lost: the conversation is Claude Code's
 * own on disk, what the member queued and the chat itself are FluidEQ's,
 * and the next message starts a Claude Code on the same conversation, as
 * after a restart. Decided on the two events that make it true, never on a
 * clock: the pane going, and the chat's reply ending.
 */
const createChatRest = ({
  running,
  isBusy,
  isShown,
  isOpening,
  end,
  rest,
  logger,
}: IChatRestDeps) => {
  const idle = (projectId: string) => !isShown(projectId) && !isBusy(projectId);

  /** With nothing left running, what held the chats goes too. */
  const restIfEmpty = () => {
    if ([...running()].length === 0 && !isOpening()) {
      rest();
    }
  };

  return {
    /** A chat's reply ended, or its pane went: it ends if nothing needs it. */
    settle: (projectId: string) => {
      if (![...running()].includes(projectId) || !idle(projectId)) {
        return;
      }
      end(projectId);
      logger?.info(
        `The chat ${projectId} let its Claude Code go: its pane is closed and nothing goes on in it.`,
      );
      restIfEmpty();
    },

    /** The panes the window shows changed: every chat they left is settled. */
    settleAll: () => {
      const gone = [...running()].filter(idle);
      gone.forEach(end);
      if (gone.length > 0) {
        logger?.info(
          `${gone.length} chats let their Claude Code go: their pane is closed and nothing goes on in them.`,
        );
      }
      restIfEmpty();
    },
  };
};

export type TChatRest = ReturnType<typeof createChatRest>;

export default createChatRest;
