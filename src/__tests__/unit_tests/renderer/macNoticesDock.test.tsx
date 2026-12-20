import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { NoticeDock, NoticeDockProvider } from 'renderer/components/NoticeDock';
import MacAudioPermissionNotice from 'renderer/components/MacAudioPermissionNotice';
import LiveCaptureFailedNotice from 'renderer/shell/LiveCaptureFailedNotice';
import { I18nProvider } from 'renderer/utils/I18nContext';

jest.mock('renderer/audio/useMacAudioPermission', () => ({
  useMacAudioPermission: () => 'denied',
}));
jest.mock('renderer/utils/windowCapabilities', () => ({
  __esModule: true,
  default: () =>
    jest
      .requireActual<typeof import('common/platformCapabilities')>(
        'common/platformCapabilities',
      )
      .capabilitiesFor('darwin'),
}));

// Main gave every notice one stack in the corner and took the fixed spots
// out of the stylesheets, so one that places itself has no place at all.
describe('a Mac’s own notices', () => {
  const show = (notice: ReactNode) =>
    render(
      <I18nProvider>
        <NoticeDockProvider>
          {notice}
          <NoticeDock />
        </NoticeDockProvider>
      </I18nProvider>,
    );

  it('stands in the stack when macOS will not let the engine hear', () => {
    show(<MacAudioPermissionNotice isHidden={false} />);
    expect(
      screen
        .getByRole('dialog')
        .closest('.notice-dock__stack > .notice-dock__slot'),
    ).toBeInTheDocument();
  });

  it('stands in the stack when macOS will not let the graph hear', () => {
    show(
      <LiveCaptureFailedNotice
        onHide={() => undefined}
        onRetry={() => undefined}
      />,
    );
    expect(
      screen
        .getByRole('status')
        .closest('.notice-dock__stack > .notice-dock__slot'),
    ).toBeInTheDocument();
  });
});
