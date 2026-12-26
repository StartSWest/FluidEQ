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

#include <memory>

#include "fluideq/player.h"
#include "source_layout.h"

/** What is already known of the next file opened, by whoever has it opened. */
struct FeqFileToOpen {
  /** How far under its own level its fold is played (`fold_level.h`), in dB. */
  double fold_trim_db = 0.0;
  /**
   * Where to hand the levels of its channels (`channel_levels.h`), for a file
   * that is folded. Any other hands nothing: it has the two that are heard.
   */
  std::shared_ptr<ChannelLevels>* channels = nullptr;
};

/**
 * The decoder table the player is given.
 *
 * `open` returns null for anything it cannot read, which the player reports as
 * a failed load rather than as silence. It asks `next`, where there is one,
 * each time it opens a file; it is read on the thread that opens.
 */
FeqDecoderOps feq_decoder_ops(const FeqFileToOpen* next = nullptr);

/** The channels of a file `feq_decoder_ops` opened, as the file has them. */
SourceLayout feq_decoder_layout(void* handle);

#endif /* FLUIDEQ_ANY_DECODER_H */
