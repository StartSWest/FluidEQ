/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * A listening at the output reports every painted frame, and only the
 * chat's progress line may render with it (Ivan, 2026-12-15: "the render UI
 * is glitching like it moves very fast by re-rendering"). It was a field of
 * the sound chat's store: every reader of that store - the whole DSP page,
 * the Library page, the pane and its cards - rendered 160 times a second
 * while an assistant listened, for a bar that moves one percent at a time.
 */

import '@testing-library/jest-dom';
import { Profiler } from 'react';
import { act, render, screen } from '@testing-library/react';
import { SoundProgressLine } from 'renderer/soundChat/SoundChatParts';
import { useSoundChat } from 'renderer/soundChat/soundChatStore';
import { setSoundProgress } from 'renderer/soundChat/soundProgressStore';

jest.mock('renderer/utils/I18nContext', () => ({
  useTranslation: () => ({ locale: 'en', t: (key: string) => key }),
}));

/** Stands for the DSP page: it reads the store for whether the pane is out. */
let pageRenders = 0;
function PageReadingTheChat() {
  const { open } = useSoundChat();
  pageRenders += 1;
  return <span>{open ? 'out' : 'in'}</span>;
}

let lineCommits = 0;
const countLine = () => {
  lineCommits += 1;
};

/** Ten seconds of listening at 160 frames a second, as `soundLive.ts` reports it. */
const listen = (frames: number, seconds: number) => {
  for (let frame = 0; frame <= frames; frame += 1) {
    act(() =>
      setSoundProgress({
        done: (frame / frames) * seconds,
        total: seconds,
        live: true,
      }),
    );
  }
};

beforeEach(() => {
  act(() => setSoundProgress(undefined));
  pageRenders = 0;
  lineCommits = 0;
});

it('renders nothing but the progress line while the output is listened to', () => {
  render(
    <>
      <PageReadingTheChat />
      <Profiler id="line" onRender={countLine}>
        <SoundProgressLine />
      </Profiler>
    </>,
  );
  const pageBefore = pageRenders;
  const lineBefore = lineCommits;

  listen(1600, 10);

  // Positive control: the line did follow the listening to its end.
  expect(screen.getByRole('status')).toHaveTextContent(
    'soundChat.progress.listening',
  );
  expect(lineCommits - lineBefore).toBeGreaterThan(50);
  // The page reading the chat's store not once.
  expect(pageRenders - pageBefore).toBe(0);
  // And the line once for each percent it shows, never once a frame.
  expect(lineCommits - lineBefore).toBeLessThanOrEqual(101);

  act(() => setSoundProgress(undefined));
  expect(screen.queryByRole('status')).not.toBeInTheDocument();
});

it('says a pause for the music at once, whatever the percent', () => {
  render(<SoundProgressLine />);
  act(() => setSoundProgress({ done: 2, total: 10, live: true }));
  act(() =>
    setSoundProgress({ done: 2, total: 10, live: true, waiting: 'silent' }),
  );
  expect(screen.getByRole('status')).toHaveTextContent(
    'soundChat.progress.waitingSilent',
  );
});
