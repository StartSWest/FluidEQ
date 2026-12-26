import { pageFit } from '../../../renderer/device/deviceFit';

/**
 * A page's device is shown whole in the room its page has, whatever the
 * window's size: Ivan, 2026-12-23, "make sure they fit no scroll ... on any
 * zoom". The room is what the page shows less its own insets
 * (`DeviceBoard.tsx`), so a device as wide as this answers never scrolls.
 */
const plan = { width: 1000, height: 780, places: {} };

const heightOf = (width: number) => (width * plan.height) / plan.width;

describe('a page device in its room', () => {
  it('fills the width where the room is high enough', () => {
    expect(pageFit.width({ width: 900, height: 900 }, plan)).toBe(900);
  });

  it('is held by the height where the room is low', () => {
    const width = pageFit.width({ width: 948, height: 694 }, plan);

    expect(heightOf(width)).toBeLessThanOrEqual(694);
    expect(heightOf(width)).toBeGreaterThan(690);
  });

  it('stays whole in a room lower than seven tenths of its drawing', () => {
    // The case a least size of 0.72 scrolled: 400 high asks for 512 wide.
    const width = pageFit.width({ width: 1200, height: 400 }, plan);

    expect(width).toBe(512);
    expect(heightOf(width)).toBeLessThanOrEqual(400);
  });
});
