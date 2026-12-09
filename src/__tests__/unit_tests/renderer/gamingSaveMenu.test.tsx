/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A game's Save as profile menu in the Gaming Lab (Ivan, 2026-12-08): one
 * Edit, never "Edit a copy of" beside "Edit" over the same name; Rename opens
 * on the name it changes and renames what the picker shows when that is one
 * of Yours; and Share opens its list inside the menu, with the way back.
 */
import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { translate } from '../../../common/i18n';
import type { IYoursGamingProfile } from '../../../common/gaming';
import { GamingGameStatus } from '../../../renderer/games/GamingGameHead';
import GamingSaveMenu from '../../../renderer/games/GamingSaveMenu';

const t = (
  key: Parameters<typeof translate>[1],
  vars?: Record<string, string | number>,
) => translate('en', key, vars);

jest.mock('../../../renderer/utils/I18nContext', () => ({
  useTranslation: () => ({ locale: 'en', t }),
}));
jest.mock('../../../renderer/games/useGameSound', () => ({
  useGameProfiles: () => [],
}));
const runLink = jest.fn();
jest.mock('../../../renderer/games/people/useGamingShare', () => ({
  __esModule: true,
  default: () => ({
    items: [
      {
        key: 'link',
        icon: 'link',
        label: 'Copy link',
        run: runLink,
      },
    ],
    said: 'Link copied',
    isDone: true,
    isWorking: false,
  }),
}));

const ranked: IYoursGamingProfile = {
  id: 'p1',
  name: 'Ranked nights',
  from: 'Heroes of the Storm',
  savedAt: 0,
};

type TProps = ComponentProps<typeof GamingSaveMenu>;

const renderMenu = (props: Partial<TProps> = {}) => {
  const all: TProps = {
    gameName: 'Heroes of the Storm',
    profileName: 'Ranked nights',
    isYours: true,
    isBusy: false,
    onSaveNew: jest.fn(),
    onUpdate: jest.fn(),
    onEdit: jest.fn(),
    onReset: jest.fn(),
    rename: {
      target: 'profile',
      current: 'Ranked nights',
      onRename: jest.fn(),
    },
    share: { profile: ranked, isTuned: false },
    onDelete: jest.fn(),
    ...props,
  };
  render(
    <GamingSaveMenu
      gameName={all.gameName}
      profileName={all.profileName}
      isYours={all.isYours}
      isBusy={all.isBusy}
      onSaveNew={all.onSaveNew}
      onUpdate={all.onUpdate}
      onEdit={all.onEdit}
      onReset={all.onReset}
      rename={all.rename}
      share={all.share}
      onDelete={all.onDelete}
    />,
  );
  fireEvent.click(screen.getByRole('button', { name: /Save as profile/ }));
  return all;
};

const labels = () =>
  screen
    .getAllByRole('menuitem')
    .map((item) => item.querySelector('.gaming-save__label')?.textContent);

describe('the Save as profile menu', () => {
  it('offers one Edit over one of Yours, and renames the profile itself', () => {
    const props = renderMenu();
    const shown = labels();
    expect(shown).toContain(t('gaming.edit.own', { profile: 'Ranked nights' }));
    expect(shown).not.toContain(
      t('gaming.edit.copy', { profile: 'Ranked nights' }),
    );
    expect(shown.filter((label) => label?.startsWith('Edit'))).toHaveLength(1);
    expect(shown).not.toContain(t('gaming.save.rename'));

    fireEvent.click(
      screen.getByRole('menuitem', {
        name: new RegExp(
          `^${t('gaming.save.renameProfile', { profile: 'Ranked nights' })}`,
        ),
      }),
    );
    // The field opens on the name being changed, selected to type over.
    const field = screen.getByRole<HTMLInputElement>('textbox');
    expect(field).toHaveValue('Ranked nights');
    expect(field.selectionStart).toBe(0);
    expect(field.selectionEnd).toBe('Ranked nights'.length);
    expect(
      screen.getByText(t('gaming.profiles.renameTitle')),
    ).toBeInTheDocument();

    fireEvent.change(field, { target: { value: 'Ranked HotS' } });
    fireEvent.click(screen.getByRole('button', { name: t('dsp.eqSave.save') }));
    expect(props.rename.onRename).toHaveBeenCalledWith('Ranked HotS');
  });

  it('saves nothing when the name was kept', () => {
    const props = renderMenu();
    fireEvent.click(
      screen.getByRole('menuitem', { name: /^Rename Ranked nights/ }),
    );
    fireEvent.click(screen.getByRole('button', { name: t('dsp.eqSave.save') }));
    expect(props.rename.onRename).not.toHaveBeenCalled();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('edits a ready-made profile as a copy and names this game’s copy, with no Share', () => {
    const props = renderMenu({
      profileName: 'Competitive',
      isYours: false,
      share: undefined,
      rename: { target: 'copy', current: 'Competitive', onRename: jest.fn() },
    });
    const shown = labels();
    expect(shown).toContain(t('gaming.edit.copy', { profile: 'Competitive' }));
    expect(shown).not.toContain(
      t('gaming.edit.own', { profile: 'Competitive' }),
    );
    expect(shown).not.toContain(
      t('gaming.save.share', { profile: 'Competitive' }),
    );

    fireEvent.click(
      screen.getByRole('menuitem', { name: t('gaming.save.rename') }),
    );
    expect(screen.getByRole('textbox')).toHaveValue('Competitive');
    expect(
      screen.getByText(t('gaming.renameDialog.title')),
    ).toBeInTheDocument();
    fireEvent.change(screen.getByRole('textbox'), {
      target: { value: 'Ranked' },
    });
    fireEvent.click(screen.getByRole('button', { name: t('dsp.eqSave.save') }));
    expect(props.rename.onRename).toHaveBeenCalledWith('Ranked');
  });

  it('opens Share inside the menu, keeps the keyboard there, and comes back', () => {
    renderMenu({ share: { profile: ranked, isTuned: true } });
    fireEvent.click(
      screen.getByRole('menuitem', { name: /^Share Ranked nights/ }),
    );
    const back = screen.getByRole('button', { name: t('gaming.save.back') });
    expect(back).toHaveFocus();
    expect(labels()).toEqual(['Copy link']);
    // Tuned away from the profile: said that the saved profile is what goes.
    expect(
      screen.getByText(
        t('gaming.save.shareTuned', { profile: 'Ranked nights' }),
      ),
    ).toBeInTheDocument();

    // A press keeps the menu open, so what it came to is read at its foot.
    fireEvent.click(screen.getByRole('menuitem', { name: 'Copy link' }));
    expect(runLink).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('status')).toHaveTextContent('Link copied');

    fireEvent.click(back);
    expect(labels()).toContain(t('gaming.save.new'));
    expect(screen.getAllByRole('menuitem')[0]).toHaveFocus();
  });

  it('opens at its own list again after being left on Share', () => {
    renderMenu();
    fireEvent.click(
      screen.getByRole('menuitem', { name: /^Share Ranked nights/ }),
    );
    const trigger = screen.getByRole('button', { name: /Save as profile/ });
    fireEvent.click(trigger);
    fireEvent.click(trigger);
    expect(labels()).toContain(t('gaming.save.new'));
  });
});

describe('the line under a game’s head', () => {
  it('names the copy before anything is tuned', () => {
    render(
      <GamingGameStatus
        tuned={[]}
        profileName="Competitive"
        copyName="Ranked"
      />,
    );
    expect(
      screen.getByText(t('gaming.status.sameNamed', { copy: 'Ranked' })),
    ).toBeInTheDocument();
  });

  it('says only "same as the profile" for a copy with no name', () => {
    render(<GamingGameStatus tuned={[]} profileName="Competitive" />);
    expect(screen.getByText(t('gaming.status.same'))).toBeInTheDocument();
  });
});
