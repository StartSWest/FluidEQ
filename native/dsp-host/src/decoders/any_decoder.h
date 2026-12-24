/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Every format this build can read, behind one table.
 *
 * The three decoders below it each know their own formats; this is the order
 * they are asked in, and what the player and the song's wave are given.
 */
#ifndef FLUIDEQ_ANY_DECODER_H
#define FLUIDEQ_ANY_DECODER_H

#include "fluideq/player.h"
#include "source_layout.h"

/**
 * The decoder table the player is given.
 *
 * `open` returns null for anything it cannot read, which the player reports as
 * a failed load rather than as silence.
 */
FeqDecoderOps feq_decoder_ops(void);

/** The channels of a file `feq_decoder_ops` opened, as the file has them. */
SourceLayout feq_decoder_layout(void* handle);

#endif /* FLUIDEQ_ANY_DECODER_H */
