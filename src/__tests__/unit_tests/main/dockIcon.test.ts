/** @jest-environment node */
import { join } from 'path';
import { dockBitmap, showDockIcon } from 'main/dockIcon';

const mockSetIcon = jest.fn();

jest.mock('electron', () => ({
  app: {
    isPackaged: true,
    dock: { setIcon: (image: unknown) => mockSetIcon(image) },
  },
  nativeImage: {
    createFromBitmap: (
      _pixels: Buffer,
      { width, height }: { width: number; height: number },
    ) => ({ drawn: [width, height] }),
    createFromPath: (path: string) => ({ path }),
  },
}));

/** One drawing whose every pixel is (r, g, b, a). */
const solid = (size: number, rgba: [number, number, number, number]) => {
  const pixels = new Uint8Array(size * size * 4);
  for (let at = 0; at < pixels.length; at += 4) {
    pixels.set(rgba, at);
  }
  return { size, rgba: pixels };
};

describe('the Dock icon', () => {
  it('lays the drawing in the middle of a clear surround', () => {
    const { side, pixels } = dockBitmap(solid(16, [255, 128, 0, 128]));
    expect(side).toBe(18);
    const at = (column: number, row: number) => [
      ...pixels.subarray((row * side + column) * 4).subarray(0, 4),
    ];
    // BGRA, premultiplied.
    expect(at(1, 1)).toEqual([0, 64, 128, 128]);
    expect(at(16, 16)).toEqual([0, 64, 128, 128]);
    expect(at(0, 0)).toEqual([0, 0, 0, 0]);
    expect(at(17, 17)).toEqual([0, 0, 0, 0]);
  });

  it('leaves the icon alone until it is tinted, and puts it back after', () => {
    showDockIcon({ kind: 'stock' });
    expect(mockSetIcon).not.toHaveBeenCalled();

    showDockIcon({
      kind: 'drawn',
      images: [solid(16, [1, 2, 3, 255]), solid(256, [1, 2, 3, 255])],
    });
    expect(mockSetIcon).toHaveBeenLastCalledWith({ drawn: [292, 292] });

    Object.defineProperty(process, 'resourcesPath', { value: '/res' });
    showDockIcon({ kind: 'stock' });
    expect(mockSetIcon).toHaveBeenLastCalledWith({
      path: join('/res', 'assets', 'mac', 'app-icon.png'),
    });
  });
});
