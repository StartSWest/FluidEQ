import { act, renderHook } from '@testing-library/react';
import type { IScenePack } from '../../../common/scenePacks';
import type { IAccountState } from '../../../main/account/session';
import { resetAccountStore } from '../../../renderer/account/accountStore';
import { requestAccountPanel } from '../../../renderer/account/accountPanel';
import type { ISceneFrame } from '../../../renderer/graph/sceneGl';
import {
  renderCapturedStill,
  renderSceneStill,
} from '../../../renderer/graph/sceneStill';
import { markGalleryStale } from '../../../renderer/plus/galleryStore';
import type { IStudioView } from '../../../renderer/studio/studioStore';
import useStudioPublish, {
  MAX_SHOTS,
} from '../../../renderer/studio/useStudioPublish';

jest.mock('../../../renderer/graph/sceneStill', () => ({
  renderSceneStill: jest.fn(),
  renderCapturedStill: jest.fn(),
  blobAsDataUrl: async () => 'data:image/webp;base64,AQ==',
}));
jest.mock('../../../renderer/plus/galleryStore', () => ({
  markGalleryStale: jest.fn(),
}));
jest.mock('../../../renderer/account/accountPanel', () => ({
  requestAccountPanel: jest.fn(),
}));

const deferred = <T,>() => {
  let resolve: (value: T) => void = () => {
    throw new Error('not initialized');
  };
  const promise = new Promise<T>((_resolve) => {
    resolve = _resolve;
  });
  return { promise, resolve };
};
const blob = (value = 1) =>
  ({ arrayBuffer: async () => new Uint8Array([value]).buffer }) as Blob;
const pack: IScenePack = {
  schema: 1,
  id: 'neon-city',
  version: 1,
  contract: 1,
  names: { en: 'Neon City' },
  fallbackStyle: 'skyline',
  swatch: ['#050a1a', '#00e5cf'],
  source: 'vec4 sceneColour(vec2 uv) { return vec4(1.0); }',
  params: [],
};
const frame: ISceneFrame = {
  timeSeconds: 1,
  level: 0.5,
  beat: 0,
  bands: [0, 0, 0],
  musicAccent: [0, 0],
  musicRun: [0, 0],
  accent: [1, 1, 1],
  fade: 1,
  spectrum: new Uint8Array(4),
  waveform: new Uint8Array(4),
  params: {},
};
const view = (): IStudioView => ({
  loaded: true,
  serial: 1,
  pack,
  state: {
    mayAddProject: true,
    activeId: 'city',
    projectsRoot: '',
    projects: [],
  },
});
const bridge = {
  onAccountState: jest.fn(),
  myPublishedScenes: jest.fn(),
  studioTermsAgreed: jest.fn(),
  publishStudioScene: jest.fn(),
};
let accountChanged: (state: IAccountState) => void;

beforeEach(() => {
  resetAccountStore();
  jest.resetAllMocks();
  jest.mocked(renderSceneStill).mockResolvedValue(blob());
  jest.mocked(renderCapturedStill).mockResolvedValue(blob(2));
  bridge.myPublishedScenes.mockResolvedValue({ ok: true, scenes: [] });
  bridge.studioTermsAgreed.mockResolvedValue(999);
  bridge.publishStudioScene.mockResolvedValue({ ok: true });
  bridge.onAccountState.mockImplementation(
    (listener: typeof accountChanged) => {
      accountChanged = listener;
      return () => {};
    },
  );
  Object.defineProperty(window, 'electron', {
    configurable: true,
    value: { ipcRenderer: bridge },
  });
});

afterEach(resetAccountStore);

const published = jest.fn();

const setup = () =>
  renderHook(
    (current: IStudioView) =>
      useStudioPublish(current, true, 'Neon City', published),
    { initialProps: view() },
  );

it.each(['preparing', 'ready', 'publishing'])(
  'invalidates the %s draft when another account signs in',
  async (phase) => {
    const picture = deferred<Blob | undefined>();
    const publication = deferred<{ ok: true }>();
    if (phase === 'preparing') {
      jest.mocked(renderSceneStill).mockReturnValueOnce(picture.promise);
    }
    bridge.publishStudioScene.mockReturnValueOnce(publication.promise);
    const { result } = setup();
    act(() => {
      accountChanged({
        status: 'signed-in',
        identity: { id: 'first', email: 'first@example.com' },
      });
    });
    await act(async () => {
      result.current.begin();
    });
    if (phase === 'publishing') {
      act(() => {
        result.current.publish('space');
      });
    }
    act(() => {
      accountChanged({
        status: 'signed-in',
        identity: { id: 'second', email: 'second@example.com' },
      });
    });
    await act(async () => {
      picture.resolve(blob());
      publication.resolve({ ok: true });
    });
    expect(result.current.draft).toBeUndefined();
    expect(result.current.notice).toBeUndefined();
    expect(result.current.preparing).toBe(false);
    expect(result.current.publishing).toBe(false);
    expect(markGalleryStale).toHaveBeenCalledTimes(
      phase === 'publishing' ? 1 : 0,
    );
    expect(bridge.publishStudioScene).toHaveBeenCalledTimes(
      phase === 'publishing' ? 1 : 0,
    );
  },
);

it('refreshes the gallery after a successful publication even if Studio was unmounted', async () => {
  const pending = deferred<{ ok: true }>();
  bridge.publishStudioScene.mockReturnValueOnce(pending.promise);
  const { result, unmount } = setup();
  await act(async () => {
    result.current.begin();
  });
  act(() => {
    result.current.publish('space');
  });
  unmount();
  await act(async () => {
    pending.resolve({ ok: true });
  });
  expect(markGalleryStale).toHaveBeenCalledTimes(1);
});

it('opens the account panel on an old server’s entitlement refusal without reporting success', async () => {
  bridge.publishStudioScene.mockResolvedValueOnce({
    ok: false,
    reason: 'not-entitled',
  });
  const { result } = setup();
  await act(async () => {
    result.current.begin();
  });
  await act(async () => {
    result.current.publish('space');
  });
  expect(requestAccountPanel).toHaveBeenCalledWith('home');
  expect(result.current.draft).toBeUndefined();
  expect(result.current.publishing).toBe(false);
  expect(markGalleryStale).not.toHaveBeenCalled();
});

/**
 * 2.5 asks for no name in the publish dialog itself, so a member with none
 * is refused by the server; the sentence says where they are set, the
 * account panel opens on that form, and the covers wait for the next press.
 */
it('opens the name form on a refusal for want of a name, and keeps the covers', async () => {
  bridge.publishStudioScene.mockResolvedValueOnce({
    ok: false,
    reason: 'identity-required',
  });
  const { result } = setup();
  await act(async () => {
    result.current.begin();
  });
  const covers = result.current.draft?.shots.map((shot) => shot.id);
  expect(covers?.length).toBeGreaterThan(0);
  await act(async () => {
    result.current.publish('space');
  });
  expect(requestAccountPanel).toHaveBeenCalledWith('name');
  expect(result.current.notice).toEqual({
    ok: false,
    key: 'studio.publish.identityRequired',
  });
  expect(result.current.draft).toBeUndefined();
  expect(markGalleryStale).not.toHaveBeenCalled();
  await act(async () => {
    result.current.begin();
  });
  // The same covers, not a fresh one drawn again.
  expect(result.current.draft?.shots.map((shot) => shot.id)).toEqual(covers);
});

it('opens no panel on a refusal a name would not answer', async () => {
  bridge.publishStudioScene.mockResolvedValueOnce({
    ok: false,
    reason: 'rate-limited',
  });
  const { result } = setup();
  await act(async () => {
    result.current.begin();
  });
  await act(async () => {
    result.current.publish('space');
  });
  expect(requestAccountPanel).not.toHaveBeenCalled();
  expect(result.current.notice).toEqual({
    ok: false,
    key: 'studio.publish.rateLimited',
  });
});

it('recovers from a missing initial picture and a failed capture without losing its usable cover', async () => {
  jest.mocked(renderSceneStill).mockResolvedValueOnce(undefined);
  const { result } = setup();
  await act(async () => {
    result.current.begin();
  });
  expect(result.current.notice?.key).toBe('studio.publish.noPicture');
  expect(result.current.preparing).toBe(false);
  await act(async () => {
    result.current.begin();
  });
  const chosen = result.current.draft?.chosen;
  jest
    .mocked(renderCapturedStill)
    .mockRejectedValueOnce(new Error('context lost'));
  await act(async () => {
    result.current.capture([frame]);
  });
  expect(result.current.draft?.shots).toHaveLength(1);
  expect(result.current.draft?.chosen).toBe(chosen);
  expect(result.current.draft?.missed).toBe(true);
  await act(async () => {
    result.current.publish('space');
  });
  expect(result.current.notice?.ok).toBe(true);
});

it('publishes the selected bytes once and refreshes the gallery only after success', async () => {
  const pending = deferred<{ ok: true }>();
  bridge.publishStudioScene.mockReturnValue(pending.promise);
  const { result } = setup();
  await act(async () => {
    result.current.begin();
  });
  act(() => {
    result.current.publish('space');
    result.current.publish('space');
  });
  expect(bridge.publishStudioScene).toHaveBeenCalledTimes(1);
  expect(bridge.publishStudioScene).toHaveBeenCalledWith(
    expect.any(Number),
    'space',
    new Uint8Array([1]),
  );
  expect(markGalleryStale).not.toHaveBeenCalled();
  await act(async () => {
    pending.resolve({ ok: true });
  });
  expect(markGalleryStale).toHaveBeenCalledTimes(1);
  expect(result.current.draft).toBeUndefined();
  expect(result.current.notice?.key).toBe('studio.publish.done');
});

// A failure is never without the server's word (a tester's 3.0, 2026-12-20:
// no error and no confirmation): one the app has no sentence for says the
// general one and what the server answered.
it('says what the server answered when the app has no sentence for it', async () => {
  bridge.publishStudioScene.mockResolvedValue({
    ok: false,
    reason: 'server',
    said: '500 files_failed',
  });
  const { result } = setup();
  await act(async () => {
    result.current.begin();
  });
  await act(async () => {
    result.current.publish('space');
  });
  expect(result.current.notice).toMatchObject({
    ok: false,
    key: 'studio.publish.failedSaid',
    vars: { said: '500 files_failed' },
  });
  expect(result.current.notice?.vars?.sentence).toBeTruthy();
});

// The line keeps what the last press did (design A of the publish-failure
// mockup): on its way, then turned back with the server's words, until the
// next send succeeds.
it('tells the line a send is on its way, then that it did not arrive, until one does', async () => {
  const first = deferred<{ ok: false; reason: 'server'; said: string }>();
  bridge.publishStudioScene.mockReturnValueOnce(first.promise);
  const { result } = setup();
  await act(async () => {
    result.current.begin();
  });
  act(() => {
    result.current.publish('space');
  });
  expect(result.current.attempt).toEqual({ kind: 'sending', version: 1 });
  await act(async () => {
    first.resolve({ ok: false, reason: 'server', said: '500 files_failed' });
  });
  expect(result.current.attempt).toMatchObject({
    kind: 'failed',
    version: 1,
  });
  expect(
    result.current.attempt?.kind === 'failed' && result.current.attempt.reason,
  ).toContain('500 files_failed');

  // CONTROL: a send that arrives leaves the line to the server's word.
  bridge.publishStudioScene.mockResolvedValueOnce({
    ok: true,
    review: 'pending',
  });
  await act(async () => {
    result.current.begin();
  });
  await act(async () => {
    result.current.publish('space');
  });
  expect(result.current.attempt).toBeUndefined();
});

it('control: a refusal the app has a sentence for says that sentence', async () => {
  bridge.publishStudioScene.mockResolvedValue({ ok: false, reason: 'offline' });
  const { result } = setup();
  await act(async () => {
    result.current.begin();
  });
  await act(async () => {
    result.current.publish('space');
  });
  expect(result.current.notice).toMatchObject({
    ok: false,
    key: 'studio.publish.offline',
  });
});

it('publishes under both categories the member chose', async () => {
  bridge.publishStudioScene.mockResolvedValue({ ok: true });
  const { result } = setup();
  await act(async () => {
    result.current.begin();
  });
  await act(async () => {
    result.current.publish('cities', 'water');
  });
  expect(bridge.publishStudioScene).toHaveBeenCalledWith(
    expect.any(Number),
    'cities',
    new Uint8Array([1]),
    'water',
  );
});

it.each(['project', 'invalid build'])(
  'discards preparation after a change of %s',
  async (change) => {
    const pending = deferred<Blob | undefined>();
    jest.mocked(renderSceneStill).mockReturnValueOnce(pending.promise);
    const { result, rerender } = setup();
    act(() => {
      result.current.begin();
    });
    const next = view();
    if (change === 'project') {
      next.state.activeId = 'sea';
    }
    if (change === 'invalid build') {
      next.problems = [{ code: 'missing-file', file: 'source' }];
    }
    rerender(next);
    await act(async () => {
      pending.resolve(blob());
    });
    expect(result.current.draft).toBeUndefined();
    expect(result.current.preparing).toBe(false);
    expect(bridge.publishStudioScene).not.toHaveBeenCalled();
  },
);

// A new build of the same project while the window was still being prepared
// closed it and said nothing: Publish pressed, nothing sent, nothing said (a
// tester's 3.0, 2026-12-20). It is prepared again, on the new build, and the
// cover drawn of the old one is let go.
it('prepares the window again on a new build that lands while it opens', async () => {
  const pending = deferred<Blob | undefined>();
  jest.mocked(renderSceneStill).mockReturnValueOnce(pending.promise);
  const { result, rerender } = setup();
  act(() => {
    result.current.begin();
  });
  const rebuilt = { ...pack, source: `${pack.source}\n` };
  await act(async () => {
    rerender({ ...view(), pack: rebuilt, serial: 2 });
  });
  expect(renderSceneStill).toHaveBeenLastCalledWith(rebuilt);
  await act(async () => {
    pending.resolve(blob());
  });
  expect(result.current.draft).toBeDefined();
  expect(result.current.preparing).toBe(false);
  expect(bridge.publishStudioScene).not.toHaveBeenCalled();
});

// The dialog asks the scene's chat for its line, and the chat's reply ending
// builds the project again: each such build closed the dialog the member was
// working in (Ivan, 2026-11-23: "after the chat ended, it closed the publish
// window").
it('keeps the open dialog, covers and all, through its own project’s rebuild', async () => {
  const { result, rerender } = setup();
  await act(async () => {
    result.current.begin();
  });
  await act(async () => {
    result.current.capture([frame]);
  });
  const shots = result.current.draft?.shots;
  expect(shots?.length).toBeGreaterThan(0);
  rerender({ ...view(), serial: 2, pack: { ...pack, version: 2 } });
  rerender({ ...view(), serial: 3, pack: { ...pack, version: 2 } });
  expect(result.current.draft?.shots).toEqual(shots);
});

it.each(['project', 'invalid build'])(
  'closes the open dialog after a change of %s',
  async (change) => {
    const { result, rerender } = setup();
    await act(async () => {
      result.current.begin();
    });
    expect(result.current.draft).toBeDefined();
    const next = view();
    if (change === 'project') {
      next.state.activeId = 'sea';
    } else {
      next.problems = [{ code: 'missing-file', file: 'source' }];
    }
    rerender(next);
    expect(result.current.draft).toBeUndefined();
  },
);

it('does not reopen a cancelled preparation or overwrite its replacement', async () => {
  const pending = deferred<Blob | undefined>();
  jest.mocked(renderSceneStill).mockReturnValueOnce(pending.promise);
  const { result } = setup();
  act(() => {
    result.current.begin();
    result.current.cancel();
  });
  await act(async () => {
    result.current.begin();
  });
  const replacement = result.current.draft;
  await act(async () => {
    pending.resolve(blob(9));
  });
  expect(result.current.draft).toBe(replacement);
  expect(replacement?.shots[0]?.picture?.bytes).toEqual(new Uint8Array([1]));
});

it.each(['offline', 'rejection'])(
  'keeps covers for retry after %s and clears the error on retry',
  async (failure) => {
    if (failure === 'offline') {
      bridge.publishStudioScene.mockResolvedValueOnce({
        ok: false,
        reason: 'offline',
      });
    } else {
      bridge.publishStudioScene.mockRejectedValueOnce(new Error('IPC failed'));
    }
    const { result } = setup();
    await act(async () => {
      result.current.begin();
    });
    await act(async () => {
      result.current.capture([frame]);
    });
    const covers = result.current.draft?.shots;
    await act(async () => {
      result.current.publish('space');
    });
    expect(result.current.publishing).toBe(false);
    expect(result.current.notice?.ok).toBe(false);
    expect(result.current.draft).toBeUndefined();
    expect(markGalleryStale).not.toHaveBeenCalled();
    await act(async () => {
      result.current.begin();
    });
    expect(result.current.draft?.shots).toEqual(covers);
    expect(result.current.notice).toBeUndefined();
    await act(async () => {
      result.current.publish('space');
    });
    expect(bridge.publishStudioScene).toHaveBeenLastCalledWith(
      expect.any(Number),
      'space',
      new Uint8Array([2]),
    );
    expect(result.current.notice?.ok).toBe(true);
  },
);

// A publication rebuilds its own project before it answers: main writes the
// version it goes out under into pack.json, then records it as published.
// Those used to cancel it, and the success never showed (2026-11-08).
it('says a publication went through when its own project was rebuilt while it ran', async () => {
  const pending = deferred<{ ok: true }>();
  bridge.publishStudioScene.mockReturnValueOnce(pending.promise);
  const { result, rerender } = setup();
  await act(async () => {
    result.current.begin();
  });
  act(() => {
    result.current.publish('space');
  });
  rerender({ ...view(), serial: 2, pack: { ...pack, version: 2 } });
  expect(result.current.publishing).toBe(true);
  await act(async () => {
    pending.resolve({ ok: true });
  });
  expect(result.current.publishing).toBe(false);
  expect(result.current.draft).toBeUndefined();
  expect(result.current.notice).toEqual({
    ok: true,
    key: 'studio.publish.done',
    vars: { name: 'Neon City' },
  });
  // The published record arriving after the answer leaves it on screen.
  rerender({ ...view(), serial: 3, pack: { ...pack, version: 2 } });
  expect(result.current.notice?.key).toBe('studio.publish.done');
  expect(markGalleryStale).toHaveBeenCalledTimes(1);
});

it('keeps a publication’s answer off another project opened while it ran', async () => {
  const pending = deferred<{ ok: true }>();
  bridge.publishStudioScene.mockReturnValueOnce(pending.promise);
  const { result, rerender } = setup();
  await act(async () => {
    result.current.begin();
  });
  act(() => {
    result.current.publish('space');
  });
  const other = view();
  other.state.activeId = 'sea';
  rerender(other);
  expect(result.current.publishing).toBe(false);
  await act(async () => {
    result.current.begin();
  });
  const replacement = result.current.draft;
  await act(async () => {
    pending.resolve({ ok: true });
  });
  expect(result.current.draft).toBe(replacement);
  expect(result.current.notice).toBeUndefined();
  expect(markGalleryStale).toHaveBeenCalledTimes(1);
});

it('does not let an older capture replace a newer or manually selected cover', async () => {
  const first = deferred<Blob | undefined>();
  const second = deferred<Blob | undefined>();
  jest
    .mocked(renderCapturedStill)
    .mockReturnValueOnce(first.promise)
    .mockReturnValueOnce(second.promise);
  const { result } = setup();
  await act(async () => {
    result.current.begin();
  });
  const original = result.current.draft?.chosen ?? 0;
  act(() => {
    result.current.capture([frame]);
    result.current.capture([frame]);
  });
  await act(async () => {
    second.resolve(blob(3));
  });
  const latest = result.current.draft?.chosen;
  await act(async () => {
    first.resolve(blob(2));
  });
  expect(result.current.draft?.chosen).toBe(latest);
  const third = deferred<Blob | undefined>();
  jest.mocked(renderCapturedStill).mockReturnValueOnce(third.promise);
  act(() => {
    result.current.capture([frame]);
    result.current.choose(original);
  });
  await act(async () => {
    third.resolve(blob(4));
  });
  expect(result.current.draft?.chosen).toBe(original);
});

it('bounds pending captures and keeps the cover fixed while publishing', async () => {
  const pending = deferred<Blob | undefined>();
  const publication = deferred<{ ok: false; reason: 'offline' }>();
  jest.mocked(renderCapturedStill).mockReturnValue(pending.promise);
  bridge.publishStudioScene.mockReturnValue(publication.promise);
  const { result } = setup();
  await act(async () => {
    result.current.begin();
  });
  const chosen = result.current.draft?.chosen;
  act(() => {
    Array.from({ length: 10 }).forEach(() => result.current.capture([frame]));
  });
  expect(result.current.draft?.shots).toHaveLength(MAX_SHOTS);
  act(() => {
    result.current.publish('space');
  });
  await act(async () => {
    pending.resolve(blob(2));
  });
  expect(result.current.draft?.chosen).toBe(chosen);
  expect(result.current.draft?.shots).toHaveLength(MAX_SHOTS);
  await act(async () => {
    publication.resolve({ ok: false, reason: 'offline' });
  });
});
