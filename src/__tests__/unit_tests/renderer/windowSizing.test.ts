import {
  followWindowSizing,
  isWindowStretched,
  type IWindowSizing,
} from '../../../renderer/shell/windowSizing';
import { areLayoutsHeld } from '../../../renderer/utils/layoutHold';

/** The window at a size, as the page hears it. */
const sizeTo = (width: number, height: number) => {
  Object.assign(window, { innerWidth: width, innerHeight: height });
  window.dispatchEvent(new Event('resize'));
};

describe('the window while a hand sizes it', () => {
  const root = document.createElement('div');
  let sizing: IWindowSizing;

  beforeEach(() => {
    root.removeAttribute('style');
    Object.assign(window, { innerWidth: 1000, innerHeight: 800 });
    sizing = followWindowSizing(root);
  });
  afterEach(() => sizing.stop());

  it('keeps the layout it has and scales it, then lays out once let go', () => {
    sizing.setSizing(true);
    sizeTo(1050, 800);
    expect(root.style.width).toBe('1000px');
    expect(root.style.transform).toBe('scale(1.05, 1)');
    expect(areLayoutsHeld()).toBe(true);
    expect(isWindowStretched()).toBe(true);

    sizing.setSizing(false);
    expect(root.style.width).toBe('');
    expect(root.style.transform).toBe('');
    expect(areLayoutsHeld()).toBe(false);
    expect(isWindowStretched()).toBe(false);
  });

  it('lays out on the way when it has gone far, and goes on from there', () => {
    sizing.setSizing(true);
    sizeTo(1060, 800);
    expect(isWindowStretched()).toBe(true);
    sizeTo(1100, 800);
    expect(isWindowStretched()).toBe(false);
    sizeTo(1111, 800);
    expect(root.style.width).toBe('1100px');
    expect(root.style.transform).toBe('scale(1.01, 1)');
  });

  it('leaves every other change of size alone', () => {
    sizeTo(1040, 820);
    expect(root.getAttribute('style')).toBeNull();
    expect(areLayoutsHeld()).toBe(false);
    // And the next drag begins from the size it was left at.
    sizing.setSizing(true);
    sizeTo(1066, 820);
    expect(root.style.width).toBe('1040px');
  });

  it('lets go when the page stops listening in the middle of a drag', () => {
    sizing.setSizing(true);
    sizeTo(1020, 800);
    sizing.stop();
    expect(areLayoutsHeld()).toBe(false);
    expect(root.style.transform).toBe('');
  });
});
