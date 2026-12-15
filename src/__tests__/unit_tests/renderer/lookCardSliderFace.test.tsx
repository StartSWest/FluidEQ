/**
 * @jest-environment jsdom
 *
 * A slider's card in the Store: its handles up close (Ivan, 2026-12-14,
 * slider cards option B), one picture edge to edge, of this window's side,
 * where the channel strip and its two scales stood.
 */

import '@testing-library/jest-dom';
import { act, cleanup, render } from '@testing-library/react';
import type { ILookListing, ILookPreviewRef } from 'common/lookStore';
import LookCardFace from 'renderer/store/LookCardFace';
import { setLightWindow } from 'renderer/utils/windowSide';

const preview = (
  sha12: string,
  side: ILookPreviewRef['side'],
): ILookPreviewRef => ({ sha12, width: 640, height: 400, side });

const slider: ILookListing = {
  id: 'handle-alu',
  kind: 'slider',
  version: 1,
  price: 3,
  names: { en: 'Alu handle' },
  previews: [preview('aaaaaaaaaaaa', 'dark'), preview('bbbbbbbbbbbb', 'light')],
  parts: ['slider'],
  owned: false,
  onSale: true,
};

const lookStorePreview = jest.fn(
  async (pack: string, sha12: string) =>
    `data:image/webp;base64,${pack}-${sha12}`,
);

beforeAll(() => {
  Object.defineProperty(window, 'electron', {
    configurable: true,
    value: { ipcRenderer: { lookStorePreview } },
  });
});

afterEach(() => {
  cleanup();
  act(() => setLightWindow(false));
});

const shown = async () => {
  await act(async () => undefined);
  const face = document.querySelector('.look-face--slider');
  return {
    pictures: face?.querySelectorAll('.look-picture').length,
    strip: face?.querySelector('.look-face__strip, .look-face__scale'),
    src: face?.querySelector('img')?.getAttribute('src'),
  };
};

describe("a slider's card", () => {
  it("shows one picture edge to edge, the dark window's on a dark window", async () => {
    render(<LookCardFace look={slider} />);
    expect(await shown()).toEqual({
      pictures: 1,
      strip: null,
      src: 'data:image/webp;base64,handle-alu-aaaaaaaaaaaa',
    });
  });

  it("shows the light window's picture on a light window", async () => {
    act(() => setLightWindow(true));
    render(<LookCardFace look={slider} />);
    expect((await shown()).src).toBe(
      'data:image/webp;base64,handle-alu-bbbbbbbbbbbb',
    );
  });
});
