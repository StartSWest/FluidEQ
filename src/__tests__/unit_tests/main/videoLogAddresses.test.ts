/** @jest-environment node */
import { EventEmitter } from 'events';
import log from 'electron-log';
import type { WebContents } from 'electron';
import { forwardConsole } from '../../../main/videoSessionBasics';

jest.mock('electron-log', () => ({
  __esModule: true,
  default: { info: jest.fn(), warn: jest.fn(), error: jest.fn() },
}));
jest.mock('electron', () => ({}));

/** What a page in Online Media says goes in the log a bug report carries. */
it('keeps where a page complained, and none of what was asked of it', () => {
  const page = new EventEmitter();
  forwardConsole(page as unknown as WebContents, 'page');
  page.emit('console-message', {
    level: 'error',
    message:
      "Access to 'https://accounts.example.com/cb?code=SECRETCODE&state=x' from origin 'https://www.youtube.com' was blocked: https://www.youtube.com/results?search_query=my+private+search",
    sourceId: 'https://www.youtube.com/watch?v=PRIVATE',
    lineNumber: 7,
  });
  const [said] = jest.mocked(log.info).mock.calls[0] as [string];
  expect(said).toContain("'https://accounts.example.com/cb'");
  expect(said).toContain('was blocked: https://www.youtube.com/results');
  expect(said).toContain('(https://www.youtube.com/watch:7)');
  expect(said).not.toMatch(/SECRETCODE|private|PRIVATE/);
});
