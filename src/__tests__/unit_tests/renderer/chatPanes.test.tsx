/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Which chats' panes the window shows, as main hears it (`chatPanes.ts`):
 * main lets a chat's Claude Code go the moment no pane shows it and nothing
 * goes on in it (`main/studioChat/chatRest.ts`). A pane that moves is one
 * copy unmounted and another mounted in one commit; main must hear where it
 * ended up, never the instant between, which reads as the pane closed.
 */

import '@testing-library/jest-dom';
import { act, render } from '@testing-library/react';
import {
  ChatPanesReport,
  useChatPane,
} from '../../../renderer/studio/chat/chatPanes';

function Pane({ chat }: { chat: string }) {
  useChatPane(chat);
  return null;
}

/** The pane in one place or another, as the Studio's bench moves it. */
function Window({ at }: { at: 'column' | 'tab' | 'none' }) {
  return (
    <>
      <ChatPanesReport />
      {at === 'column' && (
        <aside>
          <Pane chat="night-drive" />
        </aside>
      )}
      {at === 'tab' && (
        <section>
          <Pane chat="night-drive" />
        </section>
      )}
    </>
  );
}

let told: string[][];

beforeEach(() => {
  told = [];
  Object.defineProperty(window, 'electron', {
    configurable: true,
    value: {
      ipcRenderer: {
        studioChatPanes: async (keys: readonly string[]) => {
          told.push([...keys]);
        },
      },
    },
  });
});

afterEach(() => {
  Reflect.deleteProperty(window, 'electron');
});

describe('the chat panes main is told of', () => {
  it('says nothing before a pane has shown, then each pane as it comes and goes', () => {
    const shown = render(<Window at="none" />);
    // Nothing shown is never said before something has been.
    expect(told).toEqual([]);

    shown.rerender(<Window at="column" />);
    expect(told).toEqual([['night-drive']]);

    shown.rerender(<Window at="none" />);
    expect(told).toEqual([['night-drive'], []]);
    shown.unmount();
  });

  it('counts a pane mounted at the first commit, whichever effect runs first', () => {
    const shown = render(<Window at="column" />);
    expect(told[told.length - 1]).toEqual(['night-drive']);
    expect(told).not.toContainEqual([]);
    shown.unmount();
  });

  it('never says a pane that moved was closed', () => {
    const shown = render(<Window at="column" />);
    told = [];

    act(() => {
      shown.rerender(<Window at="tab" />);
    });
    act(() => {
      shown.rerender(<Window at="column" />);
    });

    // Control beside it: closed for real, it is said.
    expect(told).not.toContainEqual([]);
    shown.rerender(<Window at="none" />);
    expect(told).toEqual([[]]);
    shown.unmount();
  });
});
