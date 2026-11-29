/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import CurvesPicker from '../components/CurvesPicker';
import EqModeSelect from '../components/EqModeSelect';
import AutoEqButton from '../eq/autoEq/AutoEqButton';
import EqToolGroup from '../eq/EqToolGroup';
import { useTranslation } from '../utils/I18nContext';
import type { TPlayerPage } from './PlayerMarkMenu';

/**
 * The bottom row's right half, the same under the faders and under the dials
 * (Ivan, 2026-11-28: "en tone muestra lo mismo ... las curvas y eq mode y
 * auto eq same icons to the right"): past the rule, VIEW — the curves over
 * the room that is left and the EQ mode — and Auto EQ at the right end, with
 * Smart correction inside its panel. Each face puts its own tools before it.
 *
 * Every one opens over the amp, anchored to itself (Ivan, 2026-11-27: "it
 * tries to show on side pane not good for amp"): the EQ mode is the menu,
 * never the page's pinnable one, whose pinned card stands in the full app's
 * sound panel; and the Curves menu's way to a headphone correction takes the
 * amp back to the full app's page for it rather than opening that page
 * unseen behind the amp.
 */
const PlayerViewTools = ({
  onOpenPage,
}: {
  onOpenPage: (page: TPlayerPage) => void;
}) => {
  const { t } = useTranslation();
  return (
    <>
      <span className="eq-layer-tabs__rule" aria-hidden="true" />
      <EqToolGroup caption={t('eq.tools.view')}>
        <CurvesPicker onAddCorrection={() => onOpenPage('presets')} />
        <EqModeSelect />
      </EqToolGroup>
      <AutoEqButton />
    </>
  );
};

export default PlayerViewTools;
