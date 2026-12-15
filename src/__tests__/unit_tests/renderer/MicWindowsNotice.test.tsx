/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The Mic tab's notice when an app records another mic than the one on the
 * tab (Ivan, 2026-12-15: his effects were heard in the tab and missing from
 * WhatsApp, whose calls mic had no engine).
 */

import { fireEvent, render, screen } from '@testing-library/react';
import type { IFluidEngineMicrophone } from '../../../common/audioEngine';
import MicWindowsNotice from '../../../renderer/mic/MicWindowsNotice';

const KRAKEN = '{68C4C60D-B79B-4787-99F5-4C5A20173247}';
const CHAT = '{525704FC-ACD0-4329-854F-807514ED518B}';
const LAPTOP = '{2DCC2082-0413-4F5B-AC1A-3718A64BE917}';

const mic = (
  guid: string,
  name: string,
  attached: boolean,
): IFluidEngineMicrophone =>
  ({ guid, name, attached }) as IFluidEngineMicrophone;

const MICS = [
  mic(KRAKEN, 'Kraken V4 Pro USB', true),
  mic(CHAT, '2- Kraken V4 Pro - Chat', false),
  mic(LAPTOP, 'Microphone Array', true),
];

describe('MicWindowsNotice', () => {
  it('names the calls mic, says it has no FluidEQ, and offers it for calls', () => {
    const onUse = jest.fn();
    render(
      <MicWindowsNotice
        mic={MICS[0]}
        place="apps"
        windows={{ apps: KRAKEN, calls: CHAT }}
        microphones={MICS}
        setting="idle"
        onUse={onUse}
      />,
    );
    expect(
      screen.getByText(
        'Calls (WhatsApp, Discord, Teams) use 2- Kraken V4 Pro - Chat, which has no FluidEQ',
      ),
    ).not.toBeNull();
    fireEvent.click(
      screen.getByRole('button', { name: 'Use this one for calls too' }),
    );
    expect(onUse).toHaveBeenCalledWith(KRAKEN);
  });

  it('names the apps’ mic when no app records this one', () => {
    const onUse = jest.fn();
    render(
      <MicWindowsNotice
        mic={MICS[2]}
        place="none"
        windows={{ apps: KRAKEN, calls: CHAT }}
        microphones={MICS}
        setting="idle"
        onUse={onUse}
      />,
    );
    expect(
      screen.getByText('Apps record another mic: Kraken V4 Pro USB'),
    ).not.toBeNull();
    fireEvent.click(
      screen.getByRole('button', { name: 'Use this mic in Windows' }),
    );
    expect(onUse).toHaveBeenCalledWith(LAPTOP);
  });

  it('says Windows refused, and holds the button while it works', () => {
    const { rerender } = render(
      <MicWindowsNotice
        mic={MICS[2]}
        place="none"
        windows={{ apps: KRAKEN }}
        microphones={MICS}
        setting="failed"
        onUse={jest.fn()}
      />,
    );
    expect(screen.getByText(/Windows did not take the change/)).not.toBeNull();
    rerender(
      <MicWindowsNotice
        mic={MICS[2]}
        place="none"
        windows={{ apps: KRAKEN }}
        microphones={MICS}
        setting="working"
        onUse={jest.fn()}
      />,
    );
    expect(
      (screen.getByRole('button', { name: 'Changing…' }) as HTMLButtonElement)
        .disabled,
    ).toBe(true);
  });

  it('says "another mic" without a name the helper does not know', () => {
    render(
      <MicWindowsNotice
        mic={MICS[0]}
        place="apps"
        windows={{
          apps: KRAKEN,
          calls: '{00000000-0000-0000-0000-000000000000}',
        }}
        microphones={MICS}
        setting="idle"
        onUse={jest.fn()}
      />,
    );
    expect(
      screen.getByText('Calls (WhatsApp, Discord, Teams) use another mic'),
    ).not.toBeNull();
  });

  it('shows nothing where every app records this mic, or Windows is unread', () => {
    const { container, rerender } = render(
      <MicWindowsNotice
        mic={MICS[0]}
        place="both"
        windows={{ apps: KRAKEN, calls: KRAKEN }}
        microphones={MICS}
        setting="idle"
        onUse={jest.fn()}
      />,
    );
    expect(container.innerHTML).toBe('');
    rerender(
      <MicWindowsNotice
        mic={MICS[0]}
        place="unknown"
        windows={undefined}
        microphones={MICS}
        setting="idle"
        onUse={jest.fn()}
      />,
    );
    expect(container.innerHTML).toBe('');
  });
});
