/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useDialogOrnaments } from '../store/wornOrnaments';
import Ornament from './Ornament';

/**
 * What the worn theme hangs on a dialog, drawn beside it and placed by its
 * box: a dialog clips what is in it, and these stand outside it.
 */
export default function DialogOrnaments({ anchor }: { anchor: string }) {
  return useDialogOrnaments().map((ornament) => (
    <Ornament key={ornament.key} ornament={ornament} anchor={anchor} />
  ));
}
