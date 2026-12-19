/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The Output card's word on Windows' spatial sound: the effect many headsets
 * ship as their own, which is in no effect list and so never under the
 * own-effects switch.
 *
 * What it says and what it is: the format by Windows' own name, that it is on
 * for this output, that only Windows can turn it off, and the way to the page
 * that has it. A light and a button, never a switch — Windows lets a format be
 * set by its own app and by nobody else, and a switch that cannot switch is
 * what this card was sent back for once already. How it looks beside the
 * switch above it is the harness's to judge, not this file's.
 */

import '@testing-library/jest-dom';
import { fireEvent, render, screen, within } from '@testing-library/react';
import type { IAudioDevice } from 'common/constants';
import en from 'common/i18n/en';
import OutputSpatialSound from 'renderer/components/OutputSpatialSound';
import { WINDOWS_SOUND_SETTINGS_URL } from 'renderer/utils/soundSettings';

const ATMOS_ID = '{1459AC38-3875-49BF-BB59-0FE80F4D395D}';

const headset = (extra: Partial<IAudioDevice> = {}): IAudioDevice => ({
  id: 'headset',
  name: 'Gaming Headset',
  guid: '{6C0D3E8E-7C57-4C1A-9E32-5F2B7A4C11D0}',
  isDefault: true,
  isActive: true,
  ...extra,
});

const ATMOS = headset({
  spatialSound: ATMOS_ID,
  spatialSoundName: 'DolbyAtmosForHeadphones',
});

const block = () =>
  screen.queryByRole('region', { name: en['output.spatial.title'] });

afterEach(() => {
  jest.restoreAllMocks();
});

describe("the Output card's word on Windows' spatial sound", () => {
  it("names the format that is on, in Windows' own words", () => {
    render(<OutputSpatialSound device={ATMOS} />);
    const shown = block();
    expect(shown).toBeInTheDocument();
    const inside = within(shown as HTMLElement);
    expect(inside.getByText('Dolby Atmos for Headphones')).toBeInTheDocument();
    expect(
      inside.getByText('Windows spatial sound, on for this output'),
    ).toBeInTheDocument();
    // Whose it is to turn off, and where.
    expect(
      inside.getByText(
        'It plays alongside FluidEQ, and only Windows can turn it off: in Sound settings, on this output’s page.',
      ),
    ).toBeInTheDocument();
  });

  it('names any format, a later one from its identifier alone', () => {
    const { rerender } = render(
      <OutputSpatialSound
        device={headset({
          spatialSound: '{0A1B2C3D-4E5F-4A6B-8C7D-9E0F1A2B3C4D}',
          spatialSoundName: 'DTSHeadphoneX',
        })}
      />,
    );
    expect(screen.getByText('DTS Headphone:X')).toBeInTheDocument();
    rerender(
      <OutputSpatialSound
        device={headset({
          spatialSound: '{0A1B2C3D-4E5F-4A6B-8C7D-9E0F1A2B3C4D}',
          spatialSoundName: 'SomeMakerSurroundForHeadphones',
        })}
      />,
    );
    expect(
      screen.getByText('Some Maker Surround for Headphones'),
    ).toBeInTheDocument();
    expect(screen.queryByText('DTS Headphone:X')).not.toBeInTheDocument();
  });

  it('gives a format Windows has no name for the general one', () => {
    render(
      <OutputSpatialSound
        device={headset({
          spatialSound: '{0A1B2C3D-4E5F-4A6B-8C7D-9E0F1A2B3C4D}',
          spatialSoundName: null,
        })}
      />,
    );
    const shown = block();
    expect(shown).toBeInTheDocument();
    expect(
      within(shown as HTMLElement).getByText('Spatial sound'),
    ).toBeInTheDocument();
    expect(
      within(shown as HTMLElement).getByText(
        'Windows spatial sound, on for this output',
      ),
    ).toBeInTheDocument();
  });

  it('says nothing while it is off, unread, or there is no output', () => {
    const { container, rerender } = render(
      <OutputSpatialSound device={undefined} />,
    );
    expect(container).toBeEmptyDOMElement();
    // An output list from before the reading existed.
    rerender(<OutputSpatialSound device={headset()} />);
    expect(container).toBeEmptyDOMElement();
    // Windows did not answer for this output.
    rerender(
      <OutputSpatialSound
        device={headset({
          spatialSound: null,
          spatialSoundName: 'DolbyAtmosForHeadphones',
        })}
      />,
    );
    expect(container).toBeEmptyDOMElement();
    // Windows answered: off.
    rerender(
      <OutputSpatialSound
        device={headset({
          spatialSound: '',
          spatialSoundName: 'DolbyAtmosForHeadphones',
        })}
      />,
    );
    expect(container).toBeEmptyDOMElement();
    // Control: the same output once a format is on.
    rerender(<OutputSpatialSound device={ATMOS} />);
    expect(block()).toBeInTheDocument();
  });

  it("opens Windows' Sound page, and is a button, never a switch", () => {
    const windowOpen = jest.spyOn(window, 'open').mockReturnValue(null);
    render(<OutputSpatialSound device={ATMOS} />);
    // Nothing here turns the format: Windows refuses anyone but its owner.
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    expect(screen.queryByRole('switch')).not.toBeInTheDocument();
    expect(screen.getAllByRole('button')).toHaveLength(1);

    const open = screen.getByRole('button', { name: 'Open sound settings' });
    expect(open).toHaveAttribute('aria-disabled', 'false');
    expect(windowOpen).not.toHaveBeenCalled();
    fireEvent.click(open);
    expect(windowOpen).toHaveBeenCalledTimes(1);
    expect(windowOpen).toHaveBeenCalledWith(WINDOWS_SOUND_SETTINGS_URL);
    // The one non-web address the window's external gate lets through.
    expect(WINDOWS_SOUND_SETTINGS_URL).toBe('ms-settings:sound');
  });
});
