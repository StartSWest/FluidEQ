/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useGraphOrnaments } from '../store/wornOrnaments';
import Ornament from './Ornament';

/**
 * What the worn theme hangs from the top of the EQ's graph (Ivan,
 * 2026-12-21: the lights "debajo en el gráfico" and not along the title
 * bar): over the spectrum or the scene, and under the scale, the curves and
 * their handles, which are drawn after it.
 */
export default function GraphOrnaments() {
  return useGraphOrnaments().map((ornament) => (
    <Ornament key={ornament.key} ornament={ornament} />
  ));
}
