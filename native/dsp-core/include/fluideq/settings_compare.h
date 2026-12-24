/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A settings struct compared field by field, by the compiler.
 *
 * A stage is crossed on its own only when nothing but that stage's settings
 * moved (`feq_chain_transfer_crossing`), and that is asked of every field of
 * the rack. Written out by hand the list would miss the next field somebody
 * adds; compared as bytes it would read the padding between an `int` and the
 * `double` after it, which is whatever was in memory. A struct stays the plain
 * aggregate it was: a defaulted comparison adds no constructor and no size.
 */
#ifndef FLUIDEQ_SETTINGS_COMPARE_H
#define FLUIDEQ_SETTINGS_COMPARE_H

#ifdef __cplusplus
#define FEQ_COMPARED(Type) bool operator==(const Type&) const = default;
#else
#define FEQ_COMPARED(Type)
#endif

#endif
