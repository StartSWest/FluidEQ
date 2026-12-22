/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { act, renderHook } from '@testing-library/react';
import type { ILookStore } from 'common/lookStore';
import { useLookStore } from 'renderer/store/lookStoreState';

/** The Store still answering one account as another signs in. */

type TAnswer =
  { ok: true; store: ILookStore } | { ok: false; reason: 'server' };

const store = (plusMember: boolean) =>
  ({ listing: [], packs: [], newer: [], plusMember }) as unknown as ILookStore;

it('shows the new account its own answer, and never the last one’s failure', async () => {
  const answers: ((answer: TAnswer) => void)[] = [];
  let push: (store: ILookStore | null) => void = () => undefined;
  const getLookStore = jest.fn(
    () =>
      new Promise<TAnswer>((resolve) => {
        answers.push(resolve);
      }),
  );
  Object.defineProperty(window, 'electron', {
    configurable: true,
    value: {
      ipcRenderer: {
        getLookStore,
        getBundledLooks: async () => [],
        onLookStoreChanged: (listener: typeof push) => {
          push = listener;
        },
      },
    },
  });
  const { result } = renderHook(() => useLookStore());
  await act(async () => undefined);
  expect(getLookStore).toHaveBeenCalledTimes(1);

  // Another account signs in: asked for again, though the first is unanswered.
  await act(async () => push(null));
  expect(getLookStore).toHaveBeenCalledTimes(2);

  await act(async () => answers[0]({ ok: false, reason: 'server' }));
  expect(result.current).toMatchObject({ known: false });
  expect(result.current.failure).toBeUndefined();

  await act(async () => answers[1]({ ok: true, store: store(true) }));
  expect(result.current).toMatchObject({ known: true, plusMember: true });
  expect(result.current.failure).toBeUndefined();
});
