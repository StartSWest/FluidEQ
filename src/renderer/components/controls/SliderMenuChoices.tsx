/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { ReactNode } from 'react';
import { useLookStore } from '../../store/lookStoreState';
import { packChoice } from '../../utils/controlPack';
import { useTranslation } from '../../utils/I18nContext';
import { useSliderHandle } from '../../utils/sliderHandle';
import {
  SLIDER_PANES,
  setSliderPane,
  useSliderPane,
} from '../../utils/sliderPane';
import {
  SLIDER_SIZES,
  setSliderSize,
  useSliderSize,
} from '../../utils/sliderSize';
import {
  SLIDER_PANE_NAMES,
  SLIDER_SIZE_LETTERS,
  SLIDER_SIZE_NAMES,
} from './controlNames';

/**
 * One row of keys, one of them on, in the menu's own segmented style; each
 * a menu item, so the menu's arrow keys walk them with the rest.
 */
function MenuChoice<T extends string>({
  name,
  icon,
  options,
  chosen,
  label,
  hint,
  onChoose,
}: {
  name: string;
  icon: ReactNode;
  options: readonly T[];
  chosen: T;
  label: (option: T) => string;
  hint: (option: T) => string;
  onChoose: (option: T) => void;
}) {
  return (
    <div className="graph-view-menu__slider graph-view-menu__slider--switch">
      {icon}
      <span>{name}</span>
      <span
        className="segmented graph-view-menu__choice"
        role="group"
        aria-label={name}
      >
        {options.map((option) => (
          <button
            key={option}
            type="button"
            role="menuitemradio"
            aria-checked={option === chosen}
            className={`segmented__option${option === chosen ? ' is-selected' : ''}`}
            aria-label={hint(option)}
            title={hint(option)}
            onClick={() => onChoose(option)}
          >
            {label(option)}
          </button>
        ))}
      </span>
    </div>
  );
}

/**
 * The sliders' own settings, under the menu's Sliders row, now that the row
 * opens the Store and not the Controls picker (Ivan, 2026-12-14: "it should
 * send to the store not there"): their size (2026-12-13: "add size for the
 * sliders somewhere"), and, while the handle worn brings a pane, whether the
 * sliders stand in it or in the app's own ("user can choose if to use its
 * texture or the app one"). Nothing to choose, no row: a key that does
 * nothing is not drawn.
 */
const SliderMenuChoices = () => {
  const { t } = useTranslation();
  const size = useSliderSize();
  const pane = useSliderPane();
  const handle = useSliderHandle();
  const { packs } = useLookStore();
  const bringsPane = packs.some(
    (pack) => pack.controls?.slider?.pane && packChoice(pack.id) === handle,
  );
  return (
    <div className="actions-menu__sliders">
      <MenuChoice
        name={t('controls.size')}
        icon={
          <svg
            className="graph-view-menu__icon"
            viewBox="0 0 16 16"
            aria-hidden
          >
            <path d="M3 13V3M13 13V3M3 8h10M5.5 5.5 3 8l2.5 2.5M10.5 5.5 13 8l-2.5 2.5" />
          </svg>
        }
        options={SLIDER_SIZES}
        chosen={size}
        label={(option) => SLIDER_SIZE_LETTERS[option]}
        hint={(option) => t(SLIDER_SIZE_NAMES[option])}
        onChoose={setSliderSize}
      />
      {bringsPane && (
        <MenuChoice
          name={t('controls.pane')}
          icon={
            <svg
              className="graph-view-menu__icon"
              viewBox="0 0 16 16"
              aria-hidden
            >
              <rect x="2.5" y="2.5" width="11" height="11" rx="2" />
              <path d="M2.5 7.5 7.5 2.5M2.5 12.5l10-10M7.5 13.5l6-6" />
            </svg>
          }
          options={SLIDER_PANES}
          chosen={pane}
          label={(option) => t(SLIDER_PANE_NAMES[option])}
          hint={(option) => t(SLIDER_PANE_NAMES[option])}
          onChoose={setSliderPane}
        />
      )}
    </div>
  );
};

export default SliderMenuChoices;
