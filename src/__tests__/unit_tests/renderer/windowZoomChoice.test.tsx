/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The Zoom row of the main menu's Look column (Ivan, 2026-12-16): four named
 * sizes, the one main says the window is at chosen, and a press asking main
 * for another, never zooming the page itself.
 */

import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';
import en from 'common/i18n/en';
import WindowZoomChoice from 'renderer/graph/WindowZoomChoice';

let mockPush: ((state: unknown) => void) | undefined;
const mockSetWindowZoom = jest.fn((step: number) => Promise.resolve(step > 0));

beforeAll(() => {
  Object.defineProperty(window, 'electron', {
    configurable: true,
    value: {
      ipcRenderer: {
        on: (channel: string, listener: (...args: unknown[]) => void) => {
          if (channel === 'window-state-changed') {
            mockPush = (state) => listener(state);
          }
          return () => {
            mockPush = undefined;
          };
        },
        getWindowState: () => Promise.resolve({ zoomStep: 125 }),
        setWindowZoom: (step: number) => mockSetWindowZoom(step),
      },
    },
  });
});

/** The row drawn, and main's first answer to it in. */
const renderRow = async () => {
  render(<WindowZoomChoice />);
  await act(async () => {
    await Promise.resolve();
  });
};

const sizes = () => screen.getAllByRole('radio');
const chosen = () =>
  sizes().filter((one) => one.getAttribute('aria-checked') === 'true');

describe('the Zoom row', () => {
  it('names the four sizes and marks the one the window is at', async () => {
    render(<WindowZoomChoice />);
    expect(sizes().map((one) => one.textContent)).toEqual([
      '75%',
      '100%',
      '125%',
      '150%',
    ]);
    // What main answered when the row first asked.
    await act(async () => {
      await Promise.resolve();
    });
    expect(chosen().map((one) => one.textContent)).toEqual(['125%']);
    expect(
      screen.getByRole('radiogroup', { name: en['graph.windowLook.zoom'] }),
    ).toBeInTheDocument();
  });

  it('follows the keys: a zoom main reports is the size marked', async () => {
    await renderRow();
    act(() => mockPush?.({ zoomStep: 75 }));
    expect(chosen().map((one) => one.textContent)).toEqual(['75%']);
    // A size that is not one of the four is not taken.
    act(() => mockPush?.({ zoomStep: 110 }));
    expect(chosen().map((one) => one.textContent)).toEqual(['75%']);
  });

  it('asks main for a size and marks it only once main says so', async () => {
    await renderRow();
    act(() => mockPush?.({ zoomStep: 100 }));
    mockSetWindowZoom.mockClear();
    fireEvent.click(screen.getByRole('radio', { name: '150%' }));
    expect(mockSetWindowZoom).toHaveBeenCalledWith(150);
    expect(chosen().map((one) => one.textContent)).toEqual(['100%']);
    act(() => mockPush?.({ zoomStep: 150 }));
    expect(chosen().map((one) => one.textContent)).toEqual(['150%']);
  });
});
