/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * One of the listener's presets in Community, which is the forum's Presets
 * board (Ivan, 2026-11-30): Show in Community posts it under their GitHub
 * sign-in, or opens the Forum on the new topic when they are signed out;
 * taken out, the post is closed and the preset remembers it; shown again
 * with the same sound, that post is reopened, likes and all; a preset from
 * somebody else's post is never posted as the listener's.
 */

import {
  CompressionStream as NodeCompressionStream,
  DecompressionStream as NodeDecompressionStream,
} from 'node:stream/web';
import {
  TextDecoder as NodeTextDecoder,
  TextEncoder as NodeTextEncoder,
} from 'node:util';
import { DSP_PRESETS } from 'common/dsp/presets';
import type { IPresetForumPost } from 'common/userPresetsFile';
import { encodePresetShareCode } from 'common/presetShare/presetShareCode';
import { presetSound } from 'common/userPresetsFile';
import type { IDspCatalogEntry } from 'renderer/dsp/dspPresetCatalog';
import {
  showInCommunity,
  takeOutOfCommunity,
  updateInCommunity,
} from 'renderer/eq/people/communityListing';

const mockRemember = jest.fn<Promise<undefined>, [string, unknown]>(() =>
  Promise.resolve(undefined),
);
const mockStartTopic = jest.fn();

jest.mock('renderer/dsp/userDspPresets', () => ({
  rememberForumPost: (id: string, post: unknown) => mockRemember(id, post),
}));
jest.mock('renderer/forum/presetTopic', () => ({
  ...jest.requireActual('renderer/forum/presetTopic'),
  startPresetTopic: (...args: unknown[]) => mockStartTopic(...args),
}));

Object.assign(globalThis, {
  CompressionStream: NodeCompressionStream,
  DecompressionStream: NodeDecompressionStream,
  TextEncoder: NodeTextEncoder,
  TextDecoder: NodeTextDecoder,
});

const t = ((key: string) => key) as never;
const chain = DSP_PRESETS.filter((one) => one.curve)[0];
const preset = (forumPost?: IPresetForumPost): IDspCatalogEntry => ({
  id: 'user-chain:abc123',
  name: 'Night Drive',
  settings: chain.settings,
  ...(chain.curve ? { curve: chain.curve } : {}),
  group: 'saved',
  ...(forumPost ? { forumPost } : {}),
});

const bridge = {
  forumState: jest.fn(),
  forumCreateTopic: jest.fn(),
  forumSetPresetClosed: jest.fn(),
  forumSetPresetCode: jest.fn(),
};

let sound = '';
beforeAll(async () => {
  sound = presetSound(
    await encodePresetShareCode('Night Drive', chain.settings, chain.curve),
  );
});

beforeEach(() => {
  jest.clearAllMocks();
  bridge.forumState.mockResolvedValue({
    status: 'signed-in',
    viewer: { login: 'night-owl', avatarUrl: '', url: '' },
  });
  bridge.forumCreateTopic.mockResolvedValue({ ok: true, value: 77 });
  bridge.forumSetPresetClosed.mockImplementation((_post, closed: boolean) =>
    Promise.resolve({ ok: true, value: { closed } }),
  );
  bridge.forumSetPresetCode.mockResolvedValue({ ok: true, value: undefined });
  (window as unknown as { electron: unknown }).electron = {
    ipcRenderer: bridge,
  };
});

describe('Show in Community', () => {
  it('posts the preset on the Presets board and keeps the post with it', async () => {
    await expect(showInCommunity(preset(), t)).resolves.toBe('listed');
    expect(bridge.forumCreateTopic).toHaveBeenCalledTimes(1);
    const [draft] = bridge.forumCreateTopic.mock.calls[0];
    expect(draft.board).toBe('presets');
    expect(draft.title).toBe('Night Drive');
    expect(draft.body).toMatch(/```fluideq-preset\nFQP1\./);
    expect(mockRemember).toHaveBeenCalledWith('user-chain:abc123', {
      post: 77,
      own: true,
      sound,
    });
  });

  it('signed out of GitHub, opens the Forum on the new topic and posts nothing', async () => {
    bridge.forumState.mockResolvedValue({ status: 'signed-out' });
    await expect(showInCommunity(preset(), t)).resolves.toBe('compose');
    expect(bridge.forumCreateTopic).not.toHaveBeenCalled();
    expect(mockStartTopic).toHaveBeenCalledTimes(1);
    expect(mockStartTopic.mock.calls[0][0]).toMatchObject({
      name: 'Night Drive',
      presetId: 'user-chain:abc123',
    });
  });

  it('reopens the same post when the sound is the one it was taken out with', async () => {
    const out = { post: 41, own: true, sound, out: true };
    await expect(showInCommunity(preset(out), t)).resolves.toBe('listed');
    expect(bridge.forumSetPresetClosed).toHaveBeenCalledWith(41, false);
    expect(bridge.forumCreateTopic).not.toHaveBeenCalled();
    expect(mockRemember).toHaveBeenCalledWith('user-chain:abc123', {
      post: 41,
      own: true,
      sound,
    });
  });

  it('POSITIVE CONTROL: a changed sound makes a new post instead', async () => {
    const out = { post: 41, own: true, sound: '00000000', out: true };
    await expect(showInCommunity(preset(out), t)).resolves.toBe('listed');
    expect(bridge.forumSetPresetClosed).not.toHaveBeenCalled();
    expect(bridge.forumCreateTopic).toHaveBeenCalledTimes(1);
  });

  it('makes a new post when the old one is gone from the forum', async () => {
    bridge.forumSetPresetClosed.mockResolvedValue({
      ok: false,
      failure: 'not_found',
    });
    const out = { post: 41, own: true, sound, out: true };
    await expect(showInCommunity(preset(out), t)).resolves.toBe('listed');
    expect(bridge.forumCreateTopic).toHaveBeenCalledTimes(1);
  });

  it('never posts a preset that came from somebody else’s post', async () => {
    await expect(
      showInCommunity(preset({ post: 9, own: false }), t),
    ).resolves.toBe('not-yours');
    expect(bridge.forumCreateTopic).not.toHaveBeenCalled();
    expect(bridge.forumState).not.toHaveBeenCalled();
  });

  it('says what GitHub refused', async () => {
    bridge.forumCreateTopic.mockResolvedValue({
      ok: false,
      failure: 'rate_limited',
    });
    await expect(showInCommunity(preset(), t)).resolves.toBe('rate-limited');
    expect(mockRemember).not.toHaveBeenCalled();
  });
});

describe('Take out of Community', () => {
  it('closes the post and remembers it was taken out', async () => {
    const kept = { post: 41, own: true, sound };
    await expect(takeOutOfCommunity(preset(kept))).resolves.toBe('unlisted');
    expect(bridge.forumSetPresetClosed).toHaveBeenCalledWith(41, true);
    expect(mockRemember).toHaveBeenCalledWith('user-chain:abc123', {
      ...kept,
      out: true,
    });
  });

  it('forgets a post already gone from the forum', async () => {
    bridge.forumSetPresetClosed.mockResolvedValue({
      ok: false,
      failure: 'not_found',
    });
    await expect(
      takeOutOfCommunity(preset({ post: 41, own: true, sound })),
    ).resolves.toBe('unlisted');
    expect(mockRemember).toHaveBeenCalledWith('user-chain:abc123', undefined);
  });

  it('keeps the post when GitHub cannot be asked, and says so', async () => {
    bridge.forumSetPresetClosed.mockResolvedValue({
      ok: false,
      failure: 'signed_out',
    });
    await expect(
      takeOutOfCommunity(preset({ post: 41, own: true, sound })),
    ).resolves.toBe('signed-out');
    expect(mockRemember).not.toHaveBeenCalled();
  });
});

describe('Update in Community', () => {
  it('writes the sound now into the post and remembers it', async () => {
    const kept = { post: 41, own: true, sound: '00000000' };
    await expect(updateInCommunity(preset(kept))).resolves.toBe('updated');
    expect(bridge.forumSetPresetCode).toHaveBeenCalledWith(
      41,
      expect.stringMatching(/^FQP1\./),
    );
    expect(mockRemember).toHaveBeenCalledWith('user-chain:abc123', {
      ...kept,
      sound,
    });
  });
});
