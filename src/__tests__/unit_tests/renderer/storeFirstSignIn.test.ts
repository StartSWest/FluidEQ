/**
 * @jest-environment jsdom
 *
 * The Store opens on Featured at a member's first sign-in (Ivan, 2026-12-14,
 * with the Featured he was promised), once: after that it reopens where it
 * was left, and somebody working in the Studio or on the lighting is never
 * moved off it.
 */

import { act, renderHook } from '@testing-library/react';
import type { IAccountState } from 'main/account/session';
import * as accounts from 'renderer/account/accountStore';
import {
  openPlusPlace,
  resetPlusNavigation,
  usePlusNavigation,
} from 'renderer/plus/plusNavigation';

const SHOWN = 'fluideq.storeFrontShown';

const signedIn = (id: string): IAccountState => ({
  status: 'signed-in',
  identity: { id, email: `${id}@example.com` },
});
const SIGNED_OUT: IAccountState = { status: 'signed-out' };

let state: IAccountState;
let changed: () => void;

/** The account changing under the open window, as main announces it. */
const become = (next: IAccountState) => {
  state = next;
  act(() => changed());
};

beforeEach(() => {
  state = SIGNED_OUT;
  changed = () => {};
  jest.spyOn(accounts, 'getAccountSnapshot').mockImplementation(() => state);
  jest.spyOn(accounts, 'subscribeAccount').mockImplementation((listener) => {
    changed = listener;
    return () => {};
  });
  resetPlusNavigation();
});
afterEach(() => {
  resetPlusNavigation();
  jest.restoreAllMocks();
});

const place = () => renderHook(() => usePlusNavigation());

describe('the first sign-in', () => {
  it('opens the Store on Featured, once', () => {
    const view = place();
    expect(view.result.current.place).toBe('visualizers');
    expect(window.localStorage.getItem(SHOWN)).toBeNull();

    become(signedIn('first'));
    expect(view.result.current.place).toBe('featured');
    expect(window.localStorage.getItem(SHOWN)).toBe('true');

    // Shown once: the member's own choice holds from then on, through
    // signing out and in again, and through another account.
    act(() => openPlusPlace('knobs'));
    become(SIGNED_OUT);
    expect(view.result.current.place).toBe('knobs');
    become(signedIn('second'));
    expect(view.result.current.place).toBe('knobs');
  });

  it('leaves somebody working in the Studio where they are, and waits', () => {
    const view = place();
    act(() => openPlusPlace('studio'));
    become(signedIn('first'));
    expect(view.result.current.place).toBe('studio');
    // Not spent on a sign-in that did not show it.
    expect(window.localStorage.getItem(SHOWN)).toBeNull();

    act(() => openPlusPlace('visualizers'));
    become(SIGNED_OUT);
    become(signedIn('first'));
    expect(view.result.current.place).toBe('featured');
  });

  // The control: signing out is no sign-in, whatever the flag says.
  it('never opens Featured for somebody signing out', () => {
    const view = place();
    become(signedIn('first'));
    act(() => openPlusPlace('visualizers'));
    window.localStorage.removeItem(SHOWN);
    become(SIGNED_OUT);
    expect(view.result.current.place).toBe('visualizers');
  });
});
