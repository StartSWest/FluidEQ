/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import '@testing-library/jest-dom';
import { createRef } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { translate } from 'common/i18n';
import LookPickerBody from 'renderer/graph/LookPickerBody';
import { buildStyleRows } from 'renderer/graph/lookPickerRows';
import {
  readGraphAutoCycle,
  saveGraphAutoCycle,
} from 'renderer/utils/graphAutoCycle';
import { getSelectableLooks } from 'renderer/utils/graphStyle';
import { I18nProvider } from 'renderer/utils/I18nContext';

/**
 * Auto in the look picker's bar (Ivan, 2026-11-28) is the only place Auto is
 * set: the bar under the graph had a copy, taken away the same day ("quita
 * auto de la barra, ya está dentro"). It reads and writes the one stored
 * setting the graph's cycle runs from (`graphAutoCycle.ts`), so a change made
 * anywhere — a settings reset, another window — is what it shows.
 */

const t = (
  key: Parameters<typeof translate>[1],
  vars?: Record<string, string | number>,
) => translate('en', key, vars);

const STYLES = buildStyleRows(getSelectableLooks([], 'signal', [], []), t);

const renderPicker = () =>
  render(
    <I18nProvider>
      <LookPickerBody
        value={STYLES[0].id}
        styleRows={STYLES}
        plusRows={[]}
        query=""
        place="everything"
        from="all"
        view="grid"
        onQuery={jest.fn()}
        onPlace={jest.fn()}
        onFrom={jest.fn()}
        onSort={jest.fn()}
        onView={jest.fn()}
        onChoose={jest.fn()}
        searchRef={createRef<HTMLInputElement>()}
      />
    </I18nProvider>,
  );

const name = t('graph.autoSwitch.label');
// The picker's: a button that opens a menu of its own.
const pickerAuto = () =>
  screen.getByRole('button', { name: new RegExp(`^${name}: `) });

beforeEach(() => {
  localStorage.clear();
  act(() => saveGraphAutoCycle(120));
});

it('sets the Auto the graph runs from, from the picker', () => {
  renderPicker();
  expect(pickerAuto()).toHaveAccessibleName(
    `${name}: ${t('graph.autoSwitch.every', { seconds: 120 })}`,
  );
  expect(pickerAuto()).toHaveClass('is-on');

  fireEvent.click(pickerAuto());
  // The menu names what it sets, then offers every interval and Off.
  expect(screen.getByRole('menu', { name })).toHaveTextContent(name);
  expect(screen.getAllByRole('menuitemradio')).toHaveLength(6);
  fireEvent.click(
    screen.getByRole('menuitemradio', {
      name: t('graph.autoSwitch.choiceEvery', { seconds: 30 }),
    }),
  );

  expect(readGraphAutoCycle()).toBe(30);
  expect(pickerAuto()).toHaveAccessibleName(
    `${name}: ${t('graph.autoSwitch.every', { seconds: 30 })}`,
  );

  fireEvent.click(pickerAuto());
  fireEvent.click(
    screen.getByRole('menuitemradio', {
      name: t('graph.autoSwitch.choiceOff'),
    }),
  );
  expect(readGraphAutoCycle()).toBe(0);
  expect(pickerAuto()).toHaveAccessibleName(
    `${name}: ${t('graph.autoSwitch.off')}`,
  );
  expect(pickerAuto()).not.toHaveClass('is-on');
});

it('shows a change made to the stored setting, and marks the interval in its menu', () => {
  renderPicker();
  act(() => saveGraphAutoCycle(60));
  expect(pickerAuto()).toHaveAccessibleName(
    `${name}: ${t('graph.autoSwitch.every', { seconds: 60 })}`,
  );

  fireEvent.click(pickerAuto());
  expect(
    screen.getByRole('menuitemradio', {
      name: t('graph.autoSwitch.choiceEvery', { seconds: 60 }),
    }),
  ).toHaveAttribute('aria-checked', 'true');
  expect(
    screen.getByRole('menuitemradio', {
      name: t('graph.autoSwitch.choiceOff'),
    }),
  ).toHaveAttribute('aria-checked', 'false');
});
