/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * MP3, FLAC and Ogg Vorbis, through vendored single-header decoders.
 *
 * Kept apart from the PCM decoder because they answer different questions.
 * WAV and AIFF are container formats — a header, a chunk list and the samples
 * — and are written out by hand here rather than pulling in a dependency for
 * something that short. These are codecs, and writing an MP3 decoder by hand
 * is not a weekend.
 */
#ifndef FLUIDEQ_COMPRESSED_DECODER_H
#define FLUIDEQ_COMPRESSED_DECODER_H

#include "fluideq/player.h"
#include "source_layout.h"

/** Null `open` for anything none of the three libraries can read. */
FeqDecoderOps feq_compressed_decoder_ops(void);

/** The channels of a file these ops opened, in its format's own order. */
SourceLayout feq_compressed_layout(void* handle);

/** Has `levels` keep each channel of it, for as long as it is open. */
void feq_compressed_watch_channels(void* handle, ChannelLevels* levels);

#endif /* FLUIDEQ_COMPRESSED_DECODER_H */
