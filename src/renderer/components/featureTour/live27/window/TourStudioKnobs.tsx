/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { Setting } from '../../../../studio/StudioSettings';
import { useTranslation } from '../../../../utils/I18nContext';

const nothing = () => undefined;

const KNOBS = [
  ['look.glow', 0.62],
  ['studio.animation.speed', 0.4],
  ['studio.settings.sensitivity', 0.55],
  ['studio.settings.threshold', 0.1],
] as const;

/** Tune, the Studio's sliders over the scene: a few of them, on made-up
 * values. */
export default function TourStudioKnobs() {
  const { t } = useTranslation();
  return (
    <div className="studio-settings tour-window__knobs">
      {KNOBS.map(([name, at]) => (
        <Setting
          key={name}
          label={t(name)}
          hint=""
          value={t('studio.settings.percent', {
            percent: String(Math.round(at * 100)),
          })}
          position={at}
          disabled={false}
          onPosition={nothing}
        />
      ))}
    </div>
  );
}
