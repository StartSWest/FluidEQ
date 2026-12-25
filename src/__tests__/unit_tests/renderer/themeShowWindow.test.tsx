import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import ThemeShowWindow, {
  THEME_SHOW_WINDOW_KEY,
} from '../../../renderer/themeShow/ThemeShowWindow';

// What is in it has a test of its own (`themeShowPanel.test.tsx`).
jest.mock('../../../renderer/themeShow/ThemeShowPanel', () => ({
  __esModule: true,
  default: () => <p>the panel</p>,
}));

/** The show's key, where the title bar has it. */
const anchor = document.createElement('button');
const at = { x: 900, y: 20, left: 900, top: 20, right: 944, bottom: 50 };
anchor.getBoundingClientRect = () => ({
  ...at,
  width: 44,
  height: 30,
  toJSON: () => at,
});

const open = () => {
  document.body.append(anchor);
  render(<ThemeShowWindow anchor={anchor} isOpen />);
  return screen.getByRole('dialog', { name: 'Theme show' });
};

describe('the theme show’s panel', () => {
  afterEach(() => localStorage.clear());

  it('opens at the size it always had, with a grip on each edge that moves', () => {
    const panel = open();
    expect(panel).toHaveStyle({ width: '376px' });
    // The edge beside the key has none to be seen (`_menuGrips.scss`).
    ['left', 'right', 'bottom'].forEach((edge) =>
      expect(
        screen.getByRole('separator', { name: `Window ${edge} edge` }),
      ).toBeInTheDocument(),
    );
  });

  it('opens again as large as its reader left it', () => {
    localStorage.setItem(
      THEME_SHOW_WINDOW_KEY,
      JSON.stringify({ width: 520, side: 'down', height: 600 }),
    );
    expect(open()).toHaveStyle({ width: '520px' });
  });
});
