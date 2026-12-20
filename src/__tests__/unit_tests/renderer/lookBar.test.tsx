/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The graph's bar opening into the look picker (Ivan, 2026-12-11: "make this
 * menu to actually animate, expand and show things below it centered"): the
 * picker centred on the bar and on its edge, the bar told how wide to be and
 * on which side, and the picker's grips moving both sides at once.
 */

import { act, render, renderHook } from '@testing-library/react';
import LookPickerWindow from 'renderer/graph/LookPickerWindow';
import useLookBarHost from 'renderer/graph/lookBar';
import { dragFrame, type IResizeStart } from 'renderer/widgets/menuResize';

jest.mock('renderer/utils/I18nContext', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

/** A bar 600 wide in the middle of a 1400 window, 400 to 442 down. */
const makeBar = (stripWidth: number) => {
  const strip = document.createElement('div');
  Object.defineProperty(strip, 'clientWidth', { value: stripWidth });
  const bar = document.createElement('div');
  strip.appendChild(bar);
  document.body.appendChild(strip);
  bar.getBoundingClientRect = () =>
    ({
      left: 400,
      right: 1000,
      width: 600,
      top: 400,
      bottom: 442,
      height: 42,
    }) as DOMRect;
  return bar;
};

beforeEach(() => {
  window.localStorage.clear();
  Object.assign(window, { innerWidth: 1400, innerHeight: 1200 });
});

const openOn = (stripWidth: number) => {
  const { result } = renderHook(() => useLookBarHost());
  const bar = makeBar(stripWidth);
  act(() => result.current.setBar(bar));
  const picker = (isOpen: boolean) => (
    <LookPickerWindow
      anchor={null}
      isOpen={isOpen}
      ariaLabel="Looks"
      host={result.current.galleryMenu}
    >
      <div />
    </LookPickerWindow>
  );
  const view = render(picker(true));
  view.rerender(picker(true));
  return { result, shut: () => view.rerender(picker(false)) };
};

const menu = () =>
  document.querySelector<HTMLElement>('[data-anchored-menu]') ??
  document.createElement('div');

it('stands centred under the bar, over its edge, and unrolls from its width', () => {
  openOn(1200);
  const { style, className } = menu();
  expect([style.left, style.width, style.top]).toEqual([
    '260px',
    '880px',
    '441px',
  ]);
  expect(style.getPropertyValue('--look-bar-shut')).toBe('600px');
  expect(className).toContain('look-bar-menu--flush');
});

it('widens the bar to the picker, and lets it go as the picker shuts', () => {
  const { result, shut } = openOn(1200);
  expect(result.current.isOpen).toBe(true);
  expect(result.current.barClass).toBe(' is-open is-open--down');
  expect(result.current.barStyle).toEqual({ '--look-bar-width': '880px' });
  shut();
  expect(result.current.isOpen).toBe(false);
  expect(result.current.barClass).toBe('');
});

it('keeps the picker’s own corners where the bar cannot grow as wide', () => {
  openOn(700);
  expect(menu().className).not.toContain('look-bar-menu--flush');
});

it('holds the bar wide for Edit look beside the gallery, on its other side', () => {
  const { result, shut } = openOn(1200);
  act(() =>
    result.current.lookBar.editor.onPlace({
      side: 'up',
      left: 260,
      width: 880,
    }),
  );
  expect(result.current.barClass).toBe(' is-open is-open--down is-open--up');
  // Out of a bar already wide, it only unrolls upwards.
  expect(result.current.lookBar.editor.style).toMatchObject({
    '--look-bar-shut': '100%',
  });
  shut();
  expect(result.current.barClass).toBe(' is-open is-open--up');
  expect(result.current.barStyle).toEqual({ '--look-bar-width': '880px' });
  act(() => result.current.lookBar.editor.onPlace(undefined));
  expect(result.current.isOpen).toBe(false);
});

describe('a grip of a centred picker', () => {
  const limits = {
    minWidth: 700,
    maxWidth: 1440,
    minHeight: 400,
    maxHeight: 1000,
  };
  const frame = { width: 880, nudge: 0, side: 'down' as const, height: 600 };
  const start: IResizeStart = {
    rect: { left: 260, right: 1140, top: 441, bottom: 1041 },
    side: 'down',
    band: { top: 401, bottom: 441 },
    anchorRight: 1000,
    room: { top: 8, bottom: 1192 },
    viewWidth: 1400,
    isCentred: true,
  };

  it('moves both sides alike', () => {
    const wider = dragFrame(frame, 'right', start, 40, 0, limits);
    expect(wider).toMatchObject({ width: 960, nudge: 0 });
    expect(dragFrame(frame, 'left', start, -40, 0, limits)).toEqual(wider);
    expect(dragFrame(frame, 'left', start, 40, 0, limits).width).toBe(800);
  });

  it('stays between its smallest size and the app window', () => {
    expect(dragFrame(frame, 'right', start, 900, 0, limits).width).toBe(1384);
    expect(dragFrame(frame, 'right', start, -900, 0, limits).width).toBe(700);
  });
});
