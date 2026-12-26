/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import '@testing-library/jest-dom';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import type { ILibraryPlan, TLibraryPlanId } from 'common/subscription';
import PlanRows from 'renderer/plus/PlanRows';
import { I18nProvider } from 'renderer/utils/I18nContext';

/** The plans can stand in two places at once: the sheet and the sound panel. */

const PLANS: ILibraryPlan[] = [
  { id: 'monthly', interval: 'month', priceCents: 499, currency: 'USD' },
  { id: 'yearly', interval: 'year', priceCents: 3999, currency: 'USD' },
];

function Place({ name }: { name: string }) {
  const [selected, setSelected] = useState<TLibraryPlanId>(PLANS[1].id);
  return (
    <section>
      <h2 id={name}>{name}</h2>
      <PlanRows
        plans={PLANS}
        selected={selected}
        onSelect={setSelected}
        disabled={false}
        labelledBy={name}
      />
    </section>
  );
}

it('a press on one set of plans leaves the other as it was', async () => {
  render(
    <I18nProvider>
      <Place name="sheet" />
      <Place name="panel" />
    </I18nProvider>,
  );
  const plansOf = (name: string) =>
    within(screen.getByRole('radiogroup', { name })).getAllByRole('radio');
  const [monthly, yearly] = plansOf('panel');
  // The words of a card press its own radio, not the other place's.
  await userEvent.click(monthly.closest('label') ?? monthly);
  expect(monthly).toBeChecked();
  expect(yearly).not.toBeChecked();
  expect(plansOf('sheet')[0]).not.toBeChecked();
  expect(plansOf('sheet')[1]).toBeChecked();
});
