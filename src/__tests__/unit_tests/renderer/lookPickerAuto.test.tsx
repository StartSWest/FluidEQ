/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import '@testing-library/jest-dom';
import { createRef } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { translate } from 'common/i18n';
import GraphAutoCycle from 'renderer/graph/GraphAutoCycle';
import LookPickerBody from 'renderer/graph/LookPickerBody';
import { buildStyleRows } from 'renderer/graph/lookPickerRows';
import {
  readGraphAutoCycle,
  saveGraphAutoCycle,
} from 'renderer/utils/graphAutoCycle';
import { getSelectableLooks } from 'renderer/utils/graphStyle';
import { I18nProvider } from 'renderer/utils/I18nContext';

/**
 * Auto in the look picker's bar (Ivan, 2026-11-28) is the graph's own Auto,
 * not a second setting: pressing it in the picker is what the graph's foot
 * shows, and the other way round. Both are mounted at once here, as in the
 * window, where the foot stays mounted behind an open picker.
 */

const t = (
  key: Parameters<typeof translate>[1],
  vars?: Record<string, string | number>,
) => translate('en', key, vars);

const STYLES = buildStyleRows(getSelectableLooks([], 'signal', [], []), t);

const renderBoth = () =>
  render(
    <I18nProvider>
      <GraphAutoCycle
        selectedLookId={STYLES[0].id}
        isWaveHidden={false}
        isEditing={false}
      />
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
// The graph's foot: a Dropdown, whose trigger is named by the setting.
const foot = () => screen.getByRole('menu', { name });
// The picker's: a button that opens a menu of its own.
const pickerAuto = () =>
  screen.getByRole('button', { name: new RegExp(`^${name}: `) });

beforeEach(() => {
  localStorage.clear();
  act(() => saveGraphAutoCycle(120));
});

it('changes the same Auto the graph shows, from the picker', () => {
  renderBoth();
  expect(pickerAuto()).toHaveAccessibleName(
    `${name}: ${t('graph.autoSwitch.every', { seconds: 120 })}`,
  );
  expect(pickerAuto()).toHaveClass('is-on');

  fireEvent.click(pickerAuto());
  // The menu names what it sets, then offers every interval and Off.
  const menus = screen.getAllByRole('menu', { name });
  // The foot's trigger, and the picker's list now open beside it.
  expect(menus).toHaveLength(2);
  expect(menus[1]).toHaveTextContent(name);
  expect(screen.getAllByRole('menuitemradio')).toHaveLength(6);
  fireEvent.click(
    screen.getByRole('menuitemradio', {
      name: t('graph.autoSwitch.choiceEvery', { seconds: 30 }),
    }),
  );

  expect(readGraphAutoCycle()).toBe(30);
  expect(foot()).toHaveTextContent(
    t('graph.autoSwitch.every', { seconds: 30 }),
  );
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
  expect(foot()).toHaveTextContent(t('graph.autoSwitch.off'));
  expect(pickerAuto()).toHaveAccessibleName(
    `${name}: ${t('graph.autoSwitch.off')}`,
  );
  expect(pickerAuto()).not.toHaveClass('is-on');
});

it('shows a change made at the graph foot, and marks the interval in its menu', () => {
  renderBoth();
  fireEvent.click(foot());
  fireEvent.click(
    screen.getByRole('menuitem', {
      name: t('graph.autoSwitch.every', { seconds: 60 }),
    }),
  );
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
