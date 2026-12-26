/*
<AQUA: System-wide parametric audio equalizer interface>
Copyright (C) <2023>  <AQUA Dev Team>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
GNU General Public License for more details.

You should have received a copy of the GNU General Public License
along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/

import '@testing-library/jest-dom';
import { act, screen } from '@testing-library/react';
import { setup } from '../utils/userEventUtils';
import Dropdown from '../../renderer/widgets/Dropdown';
import { labelledFilterOptions } from '../../renderer/icons/FilterTypeIcon';
import FILTER_TYPE_NAME_KEYS from '../../renderer/utils/filterTypeNames';
import { FilterTypeEnum } from '../../common/constants';
import { translate, Translate } from '../../common/i18n';

// The Filter list the Bands page shows, in English.
const english: Translate = (key, vars) => translate('en', key, vars);
const FILTER_OPTIONS = labelledFilterOptions(english);
const nameOf = (type: FilterTypeEnum) => english(FILTER_TYPE_NAME_KEYS[type]);

// Each shape's glyph is an image labelled with the shape's name, so the name
// alone finds the glyph as well as the row that holds it: a row is looked
// for as a row, and the closed trigger's value by its glyph.
const itemNamed = (label: string) =>
  screen.getByRole('menuitem', { name: label });
const glyphNamed = (label: string) => screen.getByRole('img', { name: label });

describe('Dropdown', () => {
  const name = 'dropdown';
  const handleChange = jest.fn();

  beforeEach(() => {
    handleChange.mockClear();
  });

  it('should render the dropdown and click on an item', async () => {
    const filterType = FilterTypeEnum.PK;
    const { user } = setup(
      <Dropdown
        name={name}
        value={filterType}
        options={FILTER_OPTIONS}
        isDisabled={false}
        handleChange={handleChange}
      />,
    );

    const value = glyphNamed(nameOf(filterType));
    expect(value).toBeInTheDocument();
    const dropdown = screen.getByLabelText(name);
    await user.click(dropdown);
    expect(screen.getByLabelText(`${name}-items`)).toBeInTheDocument();

    const newFilterType = FilterTypeEnum.LSC;
    const newValue = itemNamed(nameOf(newFilterType));
    expect(newValue).toBeInTheDocument();
    await user.click(newValue);
    expect(handleChange).toHaveBeenCalledWith(newFilterType);
  });

  it('should render the dropdown and select an item using keys', async () => {
    const filterType = FilterTypeEnum.LSC;
    const { user } = setup(
      <Dropdown
        name={name}
        value={filterType}
        options={FILTER_OPTIONS}
        isDisabled={false}
        handleChange={handleChange}
      />,
    );

    const dropdown = screen.getByLabelText(name);
    await user.click(dropdown);
    const item = itemNamed(nameOf(filterType));
    expect(item).toHaveFocus();

    await user.keyboard('{ArrowDown}{Enter}');
    expect(handleChange).toHaveBeenCalledWith(FilterTypeEnum.HSC);
  });

  it('should render the dropdown and select an item using tab', async () => {
    const filterType = FilterTypeEnum.LSC;
    const { user } = setup(
      <Dropdown
        name={name}
        value={filterType}
        options={FILTER_OPTIONS}
        isDisabled={false}
        handleChange={handleChange}
      />,
    );

    const dropdown = screen.getByLabelText(name);
    await user.click(dropdown);
    const item = itemNamed(nameOf(filterType));
    expect(item).toHaveFocus();

    await user.keyboard('{Tab}{Enter}');
    expect(handleChange).toHaveBeenCalledWith(FilterTypeEnum.HSC);
  });

  it('should prevent using arrow keys to leave the dropdown menu', async () => {
    const { user } = setup(
      <div>
        <button type="button">Above</button>
        <Dropdown
          name={name}
          value={FILTER_OPTIONS[0].value}
          options={FILTER_OPTIONS}
          isDisabled={false}
          handleChange={handleChange}
        />
        <button type="button">Below</button>
      </div>,
    );
    // Open the dropdown menu
    const dropdown = screen.getByLabelText(name);
    await user.click(dropdown);
    const firstItem = itemNamed(FILTER_OPTIONS[0].label);
    expect(firstItem).toHaveFocus();

    // Use tab to navigate above the dropdown menu
    await user.keyboard('{Shift>}{ArrowUp}{ArrowUp}{/Shift}'); // Hold Shift down when pressing Tab
    expect(firstItem).toHaveFocus();

    // Use tab to navigate below the dropdown menu
    const tabInstructions = Array(FILTER_OPTIONS.length)
      .fill('{ArrowDown}')
      .join('');
    await user.keyboard(tabInstructions);
    const lastItem = itemNamed(FILTER_OPTIONS[FILTER_OPTIONS.length - 1].label);
    expect(lastItem).toHaveFocus();
  });

  // jsdom gives the focus to what a browser refuses it to, so the refusal is
  // looked for: nothing hidden may be asked to take it.
  it.each([false, true])(
    'asks for the focus only once it can be taken (search: %s)',
    async (isFilterable) => {
      const { user } = setup(
        <Dropdown
          name={name}
          value={FilterTypeEnum.LSC}
          options={FILTER_OPTIONS}
          isDisabled={false}
          isFilterable={isFilterable}
          handleChange={handleChange}
        />,
      );
      const asked: string[] = [];
      const focus = jest
        .spyOn(HTMLElement.prototype, 'focus')
        .mockImplementation(function focusOf(this: HTMLElement) {
          if (this.closest('.dropdown-menu-layer')) {
            asked.push(window.getComputedStyle(this).visibility);
          }
        });
      await user.click(screen.getByLabelText(name));
      focus.mockRestore();
      expect(asked).toEqual(['visible']);
    },
  );

  // Focus brings a row into view, so a row that took it on being pointed at
  // moved the list under a pointer that was only passing.
  it('leaves the focus where it was when a row is pointed at', async () => {
    const { user } = setup(
      <Dropdown
        name={name}
        value={FilterTypeEnum.LSC}
        options={FILTER_OPTIONS}
        isDisabled={false}
        handleChange={handleChange}
      />,
    );
    await user.click(screen.getByLabelText(name));
    const chosen = itemNamed(nameOf(FilterTypeEnum.LSC));
    expect(chosen).toHaveFocus();

    await user.hover(itemNamed(nameOf(FilterTypeEnum.HSC)));
    expect(chosen).toHaveFocus();
  });

  it('keeps the caret in the search while the rows are pointed at', async () => {
    const { user } = setup(
      <Dropdown
        name={name}
        value={FilterTypeEnum.LSC}
        options={FILTER_OPTIONS}
        isDisabled={false}
        isFilterable
        handleChange={handleChange}
      />,
    );
    await user.click(screen.getByLabelText(name));
    const search = screen.getByRole('textbox');
    expect(search).toHaveFocus();

    await user.hover(itemNamed(nameOf(FilterTypeEnum.HSC)));
    expect(search).toHaveFocus();
  });

  it('should allow using tab to leave the dropdown menu', async () => {
    const { user } = setup(
      <div>
        <button type="button">Above</button>
        <Dropdown
          name={name}
          value={FILTER_OPTIONS[0].value}
          options={FILTER_OPTIONS}
          isDisabled={false}
          handleChange={handleChange}
        />
        <button type="button">Below</button>
      </div>,
    );
    // Open the dropdown menu
    const dropdown = screen.getByLabelText(name);
    await user.click(dropdown);
    let menuItem = itemNamed(FILTER_OPTIONS[0].label);
    expect(menuItem).toHaveFocus();
    // Use tab to navigate above the dropdown menu
    await user.keyboard('{Shift>}{Tab}{Tab}{/Shift}'); // Hold Shift down when pressing Tab
    expect(screen.getByText('Above')).toHaveFocus();
    expect(menuItem).not.toBeInTheDocument();

    // Open the dropdown menu
    await user.click(dropdown);
    menuItem = itemNamed(FILTER_OPTIONS[0].label);
    expect(menuItem).toHaveFocus();
    // Use tab to navigate below the dropdown menu
    const tabInstructions = Array(FILTER_OPTIONS.length).fill('{Tab}').join('');
    await user.keyboard(tabInstructions);
    expect(screen.getByText('Below')).toHaveFocus();
    expect(menuItem).not.toBeInTheDocument();
  });

  it('should disable the dropdown', async () => {
    const filterType = FilterTypeEnum.LSC;
    const { user } = setup(
      <Dropdown
        name={name}
        value={filterType}
        options={FILTER_OPTIONS}
        isDisabled
        handleChange={handleChange}
      />,
    );

    const value = glyphNamed(nameOf(filterType));
    expect(value).toBeInTheDocument();
    const dropdown = screen.getByLabelText(name);
    await user.click(dropdown);
    expect(
      screen.queryByRole('menuitem', { name: nameOf(filterType) }),
    ).not.toBeInTheDocument();
  });

  it('should close the dropdown when clicking outside', async () => {
    const filterType = FilterTypeEnum.PK;
    const { user } = setup(
      <div>
        <Dropdown
          name={name}
          value={filterType}
          options={FILTER_OPTIONS}
          isDisabled={false}
          handleChange={handleChange}
        />
        <div>Outside</div>
      </div>,
    );

    const dropdown = screen.getByLabelText(name);
    await user.click(dropdown);
    const item = itemNamed(nameOf(filterType));
    expect(item).toHaveFocus();

    await user.click(screen.getByText('Outside'));
    expect(item).not.toBeInTheDocument();
  });

  it('should close the dropdown when focus moves outside', async () => {
    const filterType = FilterTypeEnum.PK;
    const { user } = setup(
      <div>
        <Dropdown
          name={name}
          value={filterType}
          options={FILTER_OPTIONS}
          isDisabled={false}
          handleChange={handleChange}
        />
        <button type="button">Outside</button>
      </div>,
    );

    const dropdown = screen.getByLabelText(name);
    await user.click(dropdown);
    const item = itemNamed(nameOf(filterType));
    expect(item).toHaveFocus();

    // Need this because the focus triggers a state update and so we need to wait
    act(() => {
      screen.getByText('Outside').focus();
    });
    expect(item).not.toBeInTheDocument();
  });

  it('should show user set placeholder text when value matches no existing option', async () => {
    setup(
      <div>
        <Dropdown
          name={name}
          value=""
          options={FILTER_OPTIONS}
          isDisabled={false}
          handleChange={handleChange}
          noSelectionPlaceholder="NO SELECTION"
        />
        <button type="button">Outside</button>
      </div>,
    );

    const dropdown = screen.getByLabelText(name);
    expect(dropdown.textContent).toBe('NO SELECTION');
  });

  it('should show user set placeholder text when there are no options', async () => {
    const filterType = FilterTypeEnum.PK;
    setup(
      <div>
        <Dropdown
          name={name}
          value={filterType}
          options={[]}
          isDisabled={false}
          handleChange={handleChange}
          emptyOptionsPlaceholder="NO OPTIONS"
        />
        <button type="button">Outside</button>
      </div>,
    );

    const dropdown = screen.getByLabelText(name);
    expect(dropdown.textContent).toBe('NO OPTIONS');
  });

  it('should find options by any word, regardless of order or case', async () => {
    const options = [
      {
        value: 'Razer Kraken V3 Pro',
        label: 'Razer Kraken V3 Pro',
        display: <div>Razer Kraken V3 Pro</div>,
      },
      {
        value: 'Razer BlackShark V2 Pro',
        label: 'Razer BlackShark V2 Pro',
        display: <div>Razer BlackShark V2 Pro</div>,
      },
    ];
    const { user } = setup(
      <Dropdown
        name={name}
        value=""
        options={options}
        isDisabled={false}
        isFilterable
        handleChange={handleChange}
      />,
    );

    await user.click(screen.getByLabelText(name));
    const search = screen.getByLabelText('Filter options');
    expect(search).toHaveFocus();
    await user.type(search, 'pro KRAKEN');

    expect(screen.getByLabelText('Razer Kraken V3 Pro')).toBeInTheDocument();
    expect(
      screen.queryByLabelText('Razer BlackShark V2 Pro'),
    ).not.toBeInTheDocument();
  });

  it('should find partial model names without the brand prefix', async () => {
    const options = [
      {
        value: 'Razer Kraken Ultimate',
        label: 'Razer Kraken Ultimate',
        display: <div>Razer Kraken Ultimate</div>,
      },
    ];
    const { user } = setup(
      <Dropdown
        name={name}
        value=""
        options={options}
        isDisabled={false}
        isFilterable
        handleChange={handleChange}
      />,
    );

    await user.click(screen.getByLabelText(name));
    await user.type(screen.getByLabelText('Filter options'), 'krak');

    expect(screen.getByLabelText('Razer Kraken Ultimate')).toBeInTheDocument();
  });

  it('offers recent searches and records the query used for a selection', async () => {
    const options = [
      {
        value: 'Sennheiser HD 600',
        label: 'Sennheiser HD 600',
        display: <div>Sennheiser HD 600</div>,
      },
      {
        value: 'Razer Kraken Ultimate',
        label: 'Razer Kraken Ultimate',
        display: <div>Razer Kraken Ultimate</div>,
      },
    ];
    const commitSearch = jest.fn();
    const clearHistory = jest.fn();
    const { user } = setup(
      <Dropdown
        name={name}
        value=""
        options={options}
        isDisabled={false}
        isFilterable
        searchHistory={['HD 600', 'Kraken']}
        onSearchCommit={commitSearch}
        onClearSearchHistory={clearHistory}
        handleChange={handleChange}
      />,
    );

    await user.click(screen.getByLabelText(name));
    expect(screen.getByText('Recent searches')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'HD 600' }));
    expect(screen.getByLabelText('Sennheiser HD 600')).toBeInTheDocument();
    expect(
      screen.queryByLabelText('Razer Kraken Ultimate'),
    ).not.toBeInTheDocument();

    await user.click(screen.getByLabelText('Sennheiser HD 600'));
    expect(commitSearch).toHaveBeenCalledWith('HD 600');
    expect(handleChange).toHaveBeenCalledWith('Sennheiser HD 600');
  });

  it('can clear recent searches from the filter menu', async () => {
    const clearHistory = jest.fn();
    const { user } = setup(
      <Dropdown
        name={name}
        value=""
        options={FILTER_OPTIONS}
        isDisabled={false}
        isFilterable
        searchHistory={['headphones']}
        onClearSearchHistory={clearHistory}
        handleChange={handleChange}
      />,
    );

    await user.click(screen.getByLabelText(name));
    await user.click(
      screen.getByRole('button', { name: 'Clear recent searches' }),
    );
    expect(clearHistory).toHaveBeenCalledTimes(1);
  });

  it('puts a leading glyph in the closed trigger only, and a class beside dropdown', async () => {
    const { user } = setup(
      <Dropdown
        name={name}
        value={FilterTypeEnum.PK}
        options={FILTER_OPTIONS}
        isDisabled={false}
        handleChange={handleChange}
        className="playlist-pick is-on"
        leading={<svg data-testid="leading-glyph" />}
      />,
    );
    const trigger = screen.getByLabelText(name);
    expect(trigger.firstElementChild).toBe(screen.getByTestId('leading-glyph'));
    expect(trigger.parentElement).toHaveClass(
      'dropdown',
      'playlist-pick',
      'is-on',
    );
    await user.click(trigger);
    // The open list names the choices; the glyph names the control, once.
    expect(screen.getAllByTestId('leading-glyph')).toHaveLength(1);
  });
});
