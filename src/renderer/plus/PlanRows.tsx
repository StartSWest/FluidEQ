/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useId } from 'react';
import type { ILibraryPlan, TLibraryPlanId } from 'common/subscription';
import Glyph from '../community/Glyph';
import { useTranslation } from '../utils/I18nContext';
import { planName, planNote, planPriceText, planSaving } from './plusWords';

interface IPlanRowsProps {
  plans: readonly ILibraryPlan[];
  selected: TLibraryPlanId | undefined;
  onSelect: (plan: TLibraryPlanId) => void;
  disabled: boolean;
  labelledBy: string;
}

/**
 * The plans on sale, side by side as cards (Ivan, 2026-12-16, "B
 * escaparate"): the name and the year's saving, the price large, what it
 * comes to, and a tick on the one chosen. Still a radio group, one press each:
 * its own group and names, since the sheet and the sound panel can hold one
 * each, and a press on the one belonged to the other.
 */
export default function PlanRows({
  plans,
  selected,
  onSelect,
  disabled,
  labelledBy,
}: IPlanRowsProps) {
  const { t, locale } = useTranslation();
  const group = useId();
  return (
    <div className="plus-plans" role="radiogroup" aria-labelledby={labelledBy}>
      {plans.map((plan) => {
        const id = `${group}-${plan.id}`;
        const saving = planSaving(t, plans, plan);
        const chosen = selected === plan.id;
        return (
          <label
            key={plan.id}
            className={`plus-plan${chosen ? ' is-chosen' : ''}`}
            htmlFor={id}
          >
            <input
              id={id}
              className="plus-plan__input"
              type="radio"
              name={group}
              value={plan.id}
              checked={chosen}
              disabled={disabled}
              onChange={() => onSelect(plan.id)}
            />
            <span className="plus-plan__top">
              <span className="plus-plan__name">{planName(t, plan.id)}</span>
              {saving && <span className="plus-plan__save">{saving}</span>}
            </span>
            <span className="plus-plan__price">
              {planPriceText(t, plan, locale)}
            </span>
            <span className="plus-plan__note">{planNote(t, plan, locale)}</span>
            <span className="plus-plan__tick" aria-hidden="true">
              <Glyph name="check" />
            </span>
          </label>
        );
      })}
    </div>
  );
}
