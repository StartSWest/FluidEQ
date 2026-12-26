/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useTranslation } from '../utils/I18nContext';
import type { ISceneReading } from '../utils/sceneReadings';

/** As wide as a digit, which a space is not: it keeps a figure's place. */
const FIGURE_SPACE = '\u2007';

/** `value` in the room of `digits` characters, so the words after it stay. */
const inRoomOf = (value: string, digits: number) =>
  value.padStart(digits, FIGURE_SPACE);

interface IProcessesScenesProps {
  scenes: readonly ISceneReading[];
}

/**
 * The scenes being drawn, which are not processes but are what the graphics
 * process is spending its share on. Always one line at the foot of the list,
 * saying so when none plays: a line that came and went with a scene moved the
 * whole table each time.
 */
export default function ProcessesScenes({ scenes }: IProcessesScenesProps) {
  const { t, locale } = useTranslation();
  const tenths = new Intl.NumberFormat(locale, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
  const said =
    scenes.length === 0
      ? t('app.processes.noScene')
      : scenes
          .map(({ place, name, fps, costMs, drawn, shown }) => {
            const vars = {
              place: t(`app.processes.place.${place}` as const),
              name,
              fps: inRoomOf(String(fps), 3),
              drawn: inRoomOf(drawn, shown.length),
              shown,
            };
            return costMs === undefined
              ? t('app.processes.sceneRate', vars)
              : t('app.processes.scene', {
                  ...vars,
                  ms: inRoomOf(tenths.format(costMs), 5),
                });
          })
          .join(' · ');
  return (
    <span className="processes__footnote processes__scenes" title={said}>
      {said}
    </span>
  );
}
