/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026> <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useTranslation } from '../utils/I18nContext';
import { setEqPresetQuery, useEqPresetQuery } from './eqLayerTab';

/**
 * The Preset tab's search, in its tools on the tab row: it narrows the grid
 * to the presets whose names hold what is typed, across every group, and
 * asks Community's server for the shared presets it holds by that name.
 */
const EqPresetSearch = () => {
  const { t } = useTranslation();
  const query = useEqPresetQuery();
  return (
    <div className="eq-preset-search">
      <svg
        className="eq-toolbar__icon"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        aria-hidden="true"
      >
        <path d="M11 5a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM20 20l-4.6-4.6" />
      </svg>
      <input
        type="search"
        value={query}
        placeholder={t('eq.preset.search')}
        aria-label={t('eq.preset.search')}
        onChange={(event) => setEqPresetQuery(event.target.value)}
      />
    </div>
  );
};

export default EqPresetSearch;
