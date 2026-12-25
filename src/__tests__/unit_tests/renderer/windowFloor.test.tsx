import { render } from '@testing-library/react';
import useWindowFloor, {
  readWindowFloor,
} from '../../../renderer/utils/windowFloor';

const root = document.createElement('div');
root.id = 'root';

describe('the colour the window stands on', () => {
  beforeEach(() => {
    document.body.append(root);
    root.removeAttribute('style');
  });
  afterEach(() => {
    root.remove();
    delete document.documentElement.dataset.themeSheet;
  });

  it('is the ground the shell is painted with', () => {
    root.style.backgroundColor = 'rgb(16, 32, 48)';
    expect(readWindowFloor()).toBe('#102030');
  });

  it('is the sheet’s where a theme leaves the shell clear, and never black', () => {
    root.style.backgroundColor = 'rgba(0, 0, 0, 0)';
    root.style.setProperty('--surface-base', '#e9edf5');
    expect(readWindowFloor()).toBe('#e9edf5');
  });

  it('is not said while it cannot be read', () => {
    root.style.backgroundColor = 'rgba(0, 0, 0, 0)';
    expect(readWindowFloor()).toBeUndefined();
  });

  it('is said again when a theme lays its sheet', async () => {
    const setWindowFloor = jest.fn(() => Promise.resolve());
    const { electron } = window;
    Object.assign(window, { electron: { ipcRenderer: { setWindowFloor } } });
    const Shell = () => {
      useWindowFloor();
      return null;
    };
    root.style.backgroundColor = 'rgb(16, 32, 48)';
    const { unmount } = render(<Shell />);
    expect(setWindowFloor).toHaveBeenLastCalledWith('#102030');

    root.style.backgroundColor = 'rgba(0, 0, 0, 0)';
    root.style.setProperty('--surface-base', '#e9edf5');
    const painted = new Promise<void>((resolve) => {
      setWindowFloor.mockImplementationOnce(() => {
        resolve();
        return Promise.resolve();
      });
    });
    document.documentElement.dataset.themeSheet = 'porcelain';
    await painted;
    expect(setWindowFloor).toHaveBeenLastCalledWith('#e9edf5');
    unmount();
    Object.assign(window, { electron });
  });
});
