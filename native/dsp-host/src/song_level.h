/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * How loud a whole song is as the player plays it, for the Library.
 *
 * `FluidEQ-DSP --song-level` is this and nothing else (`whole_song.h`). The
 * window measures songs itself (`inputNormalizer.ts`), which takes the whole
 * file and all it decodes to in memory, so a file over its limit was never
 * measured: 96 MB is under a minute and a half of 7.1 in 24 bits. These are
 * the same readings, a few kilobytes of the song at a time, by the decoder and
 * the fold that play it.
 */
#ifndef FLUIDEQ_HOST_SONG_LEVEL_H
#define FLUIDEQ_HOST_SONG_LEVEL_H

#include <cstdint>
#include <optional>
#include <string>

namespace feq_host {

/** The Library's facts of a song (`ILibraryNormalizationAnalysis`). */
struct SongLevel {
  double integrated_lufs;
  double true_peak_dbtp;
  double max_short_term_lufs;
  /** What the player takes off the fold; the three above are after it. */
  double fold_trim_db;
  /** Where the music starts and stops, as `programmeEdges.ts` finds it. */
  double lead_in_ms;
  double end_ms;
};

/** Nothing for a file that cannot be read, or has no sound in it. */
std::optional<SongLevel> read_song_level(const char* path);

/** As one JSON object, which is what is written on stdout. */
std::string song_level_json(const SongLevel& level);

/** The process's whole life under `--song-level`. Its exit code. */
int run_song_level(uint32_t parent_pid);

}  // namespace feq_host

#endif /* FLUIDEQ_HOST_SONG_LEVEL_H */
