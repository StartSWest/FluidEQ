/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * A Tune with AI conversation follows its record: its pins are read back
 * from its first message, shown once, and the pane asked for a record comes
 * back to that record's conversation or starts one.
 */
import type { IStudioChat } from 'common/studioChat';
import {
  albumPinId,
  chatStartsWithPin,
  withPins,
  type ISoundPin,
} from 'common/soundChat/soundPins';
import pinsOfMessage, {
  shownSoundMessage,
} from 'common/soundChat/soundPinsRead';
import resumeOrStartSoundChat, {
  startAskedSoundChat,
} from 'renderer/soundChat/soundChatResume';
import { readSoundChat, setSoundPins } from 'renderer/soundChat/soundChatStore';
import {
  newStudioChat,
  openPastStudioChat,
  sendToStudioChat,
} from 'renderer/studio/chat/studioChatStore';

jest.mock('renderer/studio/chat/studioChatStore', () => ({
  newStudioChat: jest.fn(async () => undefined),
  openPastStudioChat: jest.fn(async () => undefined),
  sendToStudioChat: jest.fn(async () => undefined),
}));

const album: ISoundPin = {
  kind: 'album',
  name: 'I LOVED YESTERDAY - YUI',
  id: albumPinId('i loved yesterday\u001fyui'),
};
const other: ISoundPin = { kind: 'album', name: 'Aja - Steely Dan', id: 'x61' };
const song: ISoundPin = { kind: 'library', name: 'Peg - Steely Dan', id: 't1' };
const output: ISoundPin = { kind: 'output', name: 'The output' };

const chatOf = (texts: string[], busy = false): IStudioChat =>
  ({
    projectId: 'sound',
    busy,
    queued: [],
    entries: texts.map((text, at) => ({ kind: 'me', id: `m${at}`, text })),
  }) as unknown as IStudioChat;

const past = jest.fn(async (): Promise<{ id: string; title: string }[]> => []);

beforeEach(() => {
  jest.clearAllMocks();
  past.mockResolvedValue([]);
  (window as unknown as { electron: unknown }).electron = {
    ipcRenderer: { studioChatPast: past },
  };
});

describe('the pins of a message, read back', () => {
  it('gives back what the message was sent with, ids and all', () => {
    const text = withPins([album, song, output], 'make it warmer');
    expect(pinsOfMessage(text)).toEqual([
      album,
      song,
      { kind: 'output', name: '' },
    ]);
  });

  it('reads none from a message that only mentions an address', () => {
    expect(pinsOfMessage('write to me @home "soon"')).toEqual([]);
  });
});

describe('a message as the thread shows it', () => {
  const first = withPins([album], 'tune this album');
  const second = withPins([album], 'a little less bass');

  it('shows the pins where they are set, without their ids', () => {
    expect(shownSoundMessage(first, undefined)).toBe(
      '@album "I LOVED YESTERDAY - YUI"\n\ntune this album',
    );
  });

  it('does not repeat them over the next message, and shows a change', () => {
    expect(shownSoundMessage(second, first)).toBe('a little less bass');
    const changed = withPins([other], 'now this one');
    expect(shownSoundMessage(changed, second)).toBe(
      '@album "Aja - Steely Dan"\n\nnow this one',
    );
  });
});

describe('a chat is about the record its first message pinned', () => {
  const text = withPins([album], 'tune this album');
  it('by its first message, and by a kept title cut short', () => {
    expect(chatStartsWithPin(text, album)).toBe(true);
    expect(chatStartsWithPin('@album "I LOVED YESTER…', album)).toBe(true);
    // The controls: another record, and a title too short to tell.
    expect(chatStartsWithPin(text, other)).toBe(false);
    expect(chatStartsWithPin('@album "…', album)).toBe(false);
  });
});

describe('the pane asked for a record', () => {
  const mine = withPins([album], 'tune this album');
  const theirs = withPins([other], 'tune this album');

  it("stays on the open chat when it is that record's", async () => {
    expect(await resumeOrStartSoundChat(album, chatOf([mine]))).toBe('kept');
    expect(newStudioChat).not.toHaveBeenCalled();
    expect(openPastStudioChat).not.toHaveBeenCalled();
    expect(past).not.toHaveBeenCalled();
  });

  it("comes back to that record's earlier chat, the newest of them", async () => {
    past.mockResolvedValue([
      { id: 'p-other', title: '@album "Aja - Steely Dan" id:x61' },
      { id: 'p-new', title: '@album "I LOVED YESTERDAY - YUI" id:x69…' },
      { id: 'p-old', title: '@album "I LOVED YESTERDAY - YUI" id:x69…' },
    ]);
    // Come back to, so nothing is sent by itself: it goes on as it was.
    expect(await resumeOrStartSoundChat(album, chatOf([theirs]))).toBe('kept');
    expect(openPastStudioChat).toHaveBeenCalledWith('p-new');
    expect(newStudioChat).not.toHaveBeenCalled();
  });

  it('starts a new chat over one about another record', async () => {
    // New: the one answer the pane sends its first message on.
    expect(await resumeOrStartSoundChat(album, chatOf([theirs]))).toBe('new');
    expect(newStudioChat).toHaveBeenCalledTimes(1);
  });

  it('uses an empty chat as it is, and leaves one that is replying', async () => {
    expect(await resumeOrStartSoundChat(album, chatOf([]))).toBe('new');
    // Said apart from a conversation come back to, which is asked to tune
    // again: nothing is sent into a reply that is running.
    expect(await resumeOrStartSoundChat(album, chatOf([theirs], true))).toBe(
      'busy',
    );
    expect(await resumeOrStartSoundChat(album, chatOf([mine], true))).toBe(
      'busy',
    );
    expect(newStudioChat).not.toHaveBeenCalled();
    expect(openPastStudioChat).not.toHaveBeenCalled();
  });
});

describe('the assistant set to work on the record asked for', () => {
  const words = { opening: 'tune it', again: 'tune it again' };

  it('is told of that record, whatever the box was left with', async () => {
    // What the pane does as it comes up on a chat about another album: that
    // chat's pins go back on the box. Read off the box, the new chat was
    // about the other album, and so was what Keep kept.
    setSoundPins([other]);
    await startAskedSoundChat(
      { pin: album, again: true },
      chatOf([withPins([other], 'tune this album')]),
      words,
    );
    expect(sendToStudioChat).toHaveBeenCalledWith(withPins([album], 'tune it'));
    expect(readSoundChat().pins).toEqual([album]);
  });

  it('is asked again in a conversation that record already had', async () => {
    setSoundPins([other]);
    await startAskedSoundChat(
      { pin: album, again: true },
      chatOf([withPins([album], 'tune this album')]),
      words,
    );
    expect(sendToStudioChat).toHaveBeenCalledWith(
      withPins([album], 'tune it again'),
    );
  });

  it('is told nothing while a reply is running', async () => {
    setSoundPins([other]);
    await startAskedSoundChat(
      { pin: album, again: true },
      chatOf([withPins([other], 'tune this album')], true),
      words,
    );
    expect(sendToStudioChat).not.toHaveBeenCalled();
    expect(readSoundChat().pins).toEqual([other]);
  });
});
