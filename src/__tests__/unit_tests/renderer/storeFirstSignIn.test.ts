/**
 * @jest-environment jsdom
 *
 * The Store opens on Featured at every sign-in (Ivan, 2026-12-14: "after
 * login" it kept opening on Scenes). A session restored at start-up is no
 * sign-in: it reopens where it was left, but for the one time a member
 * updating to the 2.7 Store lands on its front. Somebody working in the
 * Studio or on the lighting is never moved off it.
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
let signIns: number;
let changed: () => void;

/**
 * The account changing under the open window, as the account store sees it:
 * an identity after none is a sign-in, counted as `publish` counts it.
 */
const become = (next: IAccountState) => {
  if (!state.identity && next.identity) {
    signIns += 1;
  }
  state = next;
  act(() => changed());
};

/** The first answer at start-up: a restored session, which is no sign-in. */
const restore = (next: IAccountState) => {
  state = next;
  act(() => changed());
};

beforeEach(() => {
  state = SIGNED_OUT;
  signIns = 0;
  changed = () => {};
  jest.spyOn(accounts, 'getAccountSnapshot').mockImplementation(() => state);
  jest.spyOn(accounts, 'getAccountSignIns').mockImplementation(() => signIns);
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

describe('signing in', () => {
  it('opens the Store on Featured at every sign-in', () => {
    const view = place();
    expect(view.result.current.place).toBe('visualizers');

    become(signedIn('first'));
    expect(view.result.current.place).toBe('featured');

    act(() => openPlusPlace('visualizers'));
    become(SIGNED_OUT);
    // Signing out moves nothing: the signed-out welcome is where it was.
    expect(view.result.current.place).toBe('visualizers');
    become(signedIn('first'));
    expect(view.result.current.place).toBe('featured');

    act(() => openPlusPlace('knobs'));
    become(SIGNED_OUT);
    become(signedIn('second'));
    expect(view.result.current.place).toBe('featured');
  });

  it('opens Featured when the sign-in happened with the Store off screen', () => {
    const view = place();
    become(signedIn('first'));
    act(() => openPlusPlace('visualizers'));
    view.unmount();

    // Out and back in as the same account while nothing listened: the
    // account is the same, the count is not.
    state = SIGNED_OUT;
    state = signedIn('first');
    signIns += 1;
    const again = place();
    expect(again.result.current.place).toBe('featured');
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
});

describe('a session restored at start-up', () => {
  it('lands on Featured once, for the member updating to the 2.7 Store', () => {
    const view = place();
    restore(signedIn('first'));
    expect(view.result.current.place).toBe('featured');
    expect(window.localStorage.getItem(SHOWN)).toBe('true');
  });

  // The control: with the front already shown, a restore is no sign-in and
  // the Store reopens where it was left.
  it('reopens where it was left once the front was shown', () => {
    window.localStorage.setItem(SHOWN, 'true');
    const view = place();
    act(() => openPlusPlace('knobs'));
    restore(signedIn('first'));
    expect(view.result.current.place).toBe('knobs');
  });

  it('never opens Featured for somebody signing out', () => {
    const view = place();
    become(signedIn('first'));
    act(() => openPlusPlace('visualizers'));
    window.localStorage.removeItem(SHOWN);
    become(SIGNED_OUT);
    expect(view.result.current.place).toBe('visualizers');
  });
});
