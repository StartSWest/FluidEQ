/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Sharing a preset as a link and to the community ships in 2.6 (Ivan,
 * 2026-11-29: "prepare this to release it with 2.6"; it waited for 2.7 from
 * 11-23): the tile's menu offers Post on the forum, Show in Community (from
 * 11-30), Copy share link and Export beside every other entry, and the quick
 * action beside the star opens Share.
 */

jest.mock('../../../renderer/eq/presetCard/PresetCardCurve', () => () => null);
jest.mock('../../../renderer/utils/I18nContext', () => ({
  useTranslation: () => ({
    locale: 'en',
    t: (key: string, vars?: Record<string, string | number>) =>
      vars ? `${key}:${Object.values(vars).join(',')}` : key,
  }),
}));

/* eslint-disable import/first -- the mocks must be installed first */
import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';
import type { IDspCatalogEntry } from '../../../renderer/dsp/dspPresetCatalog';
import OwnPresetTile from '../../../renderer/eq/ownPresets/OwnPresetTile';
import type { IPresetCurveDesign } from '../../../renderer/eq/presetCard/presetCardDrawing';
import type { TCopyLinkResult } from '../../../renderer/eq/ownPresets/share/presetShareActions';
/* eslint-enable import/first */

const open = (copyLink: () => Promise<TCopyLinkResult>) => {
  const on = {
    onShare: jest.fn(),
    onCopyLink: jest.fn(copyLink),
    onExport: jest.fn(),
  };
  render(
    <OwnPresetTile
      preset={
        { id: 'mine', name: 'Night drive' } as unknown as IDspCatalogEntry
      }
      curveDesign={{} as IPresetCurveDesign}
      hint="Your preset"
      isPlaying={false}
      isDisabled={false}
      isRenaming={false}
      isFavourite={false}
      starLabel="Star"
      onToggleStar={jest.fn()}
      onApply={jest.fn()}
      onPoint={jest.fn()}
      onEdit={jest.fn()}
      onRenameStart={jest.fn()}
      onRenameEnd={jest.fn()}
      onDuplicate={jest.fn()}
      onAskDelete={jest.fn()}
      onShare={on.onShare}
      onCopyLink={on.onCopyLink}
      onExport={on.onExport}
    />,
  );
  return on;
};

const openMenu = () =>
  fireEvent.click(
    screen.getByRole('button', { name: 'eq.own.more:Night drive' }),
  );

it('offers both links and the export in the tile’s menu', () => {
  open(() => Promise.resolve('copied'));
  openMenu();
  const offered = screen
    .getAllByRole('menuitem')
    .map((item) => item.textContent);
  expect(offered).toEqual(
    expect.arrayContaining([
      'eq.own.edit',
      'myCurves.rename',
      'myCurves.duplicate',
      'presetShare.menu.community',
      'presetCommunity.list',
      'presetShare.menu.copyLink',
      'presetShare.menu.export',
      'myCurves.delete',
    ]),
  );
});

it('opens Share from the quick action beside the star', () => {
  const on = open(() => Promise.resolve('copied'));
  fireEvent.click(
    screen.getByRole('button', { name: 'presetShare.share:Night drive' }),
  );
  expect(on.onShare).toHaveBeenCalledTimes(1);
  expect(on.onExport).not.toHaveBeenCalled();
});

it('says what Copy share link came to, in the hint’s place', async () => {
  const on = open(() => Promise.resolve('rate-limited'));
  openMenu();
  await act(async () => {
    fireEvent.click(
      screen.getByRole('menuitem', { name: 'presetShare.menu.copyLink' }),
    );
  });
  expect(on.onCopyLink).toHaveBeenCalledTimes(1);
  expect(
    screen.getByText('presetShare.linkFailed.rateLimited'),
  ).toBeInTheDocument();
});
