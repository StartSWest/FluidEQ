/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The click repairer's rebuild: which samples of a judged run are rebuilt,
 * the solve under the model (`denoise_click_ar.cpp`), and what is done when
 * the solve comes out as no music could be.
 */

#include <algorithm>
#include <cmath>

#include "denoise_click.h"

namespace {

/** The part of a run that is rebuilt: within 12 dB of its peak. */
constexpr double kCoreFraction = 0.25;

/**
 * A rebuilt sample larger than this many times the music either side of the
 * run is a solve gone wrong, not music, and the span is left as it came.
 */
constexpr double kRebuildCeiling = 4.0;

/** How far each core is widened when a rebuild is solved a second time. */
constexpr uint64_t kRetryWiden = kDenoiseClickMargin + kDenoiseClickOrder / 3;

/** The largest sample in the windows either side of the run. */
double neighbour_peak(const DenoiseClickChannel& channel,
                      const DenoiseClickRun& run) {
  const uint64_t guard = kDenoiseClickMargin + kDenoiseClickOrder;
  const uint64_t before_end = run.start - guard;
  const uint64_t after_start = run.end + guard + 1;
  double peak = 0.0;
  for (uint32_t i = 0; i < channel.window; i += 1) {
    const uint64_t b = before_end - channel.window + i;
    const uint64_t f = after_start + i;
    peak = std::max(peak, std::fabs(static_cast<double>(channel.ring[b & channel.mask])));
    peak = std::max(peak, std::fabs(static_cast<double>(channel.ring[f & channel.mask])));
  }
  return peak;
}

/**
 * Flag what is rebuilt in the span from `run.start - margin`: every core of
 * the run (where the detector stands within `kCoreFraction` of the peak and
 * over the candidate level), widened by `widen` within the span. A burst of
 * crackle is several cores in one run, each a click of its own, with the
 * music more than the model's order between them kept. A core longer than
 * the dial allows is left as it came.
 * Returns how many samples were flagged.
 */
uint32_t mark_cores(const DenoiseClickChannel& channel,
                    const DenoiseClickRun& run,
                    double candidate,
                    uint64_t widen,
                    uint32_t span,
                    uint8_t* flags) {
  constexpr uint64_t margin = kDenoiseClickMargin;
  const double cut =
      std::max(candidate, kCoreFraction * static_cast<double>(run.peak));
  std::fill(flags, flags + span, static_cast<uint8_t>(0));
  uint32_t flagged = 0;
  const auto flag = [&](uint64_t first, uint64_t last) {
    if (last - first + 1 > channel.max_run) {
      return;
    }
    const uint64_t from = std::max(first - widen, run.start - margin);
    const uint64_t to = std::min(last + widen, run.end + margin);
    for (uint64_t n = from; n <= to; n += 1) {
      const uint64_t i = n - (run.start - margin);
      flagged += flags[i] == 0 ? 1 : 0;
      flags[i] = 1;
    }
  };
  bool open = false;
  uint64_t first = 0;
  uint64_t last = 0;
  for (uint64_t n = run.start; n <= run.end; n += 1) {
    if (static_cast<double>(channel.level[n & channel.mask]) < cut) {
      continue;
    }
    // Two cores closer than the model's order are one, while together they
    // still fit the dial. The detector dips inside one burst: at 96 kHz a
    // 64-sample burst split at 4 of 17 places into two cores 5 to 11
    // samples apart, the damage between them was solved against as music,
    // and those bursts came out 3-6 dB under what went in (one refused by
    // the ceiling) where the rest came out 36-56 dB under. Between two
    // ticks this close lies the first one's ringing, not music to keep.
    if (open && n - last <= kDenoiseClickOrder + 1 &&
        n - first + 1 <= channel.max_run) {
      last = n;
    } else {
      if (open) {
        flag(first, last);
      }
      open = true;
      first = n;
      last = n;
    }
  }
  if (open) {
    flag(first, last);
  }
  return flagged;
}

}  // namespace

/**
 * Rebuild the run's cores together, unless the solve came out as something
 * no music beside the run could be (see `kRebuildCeiling`).
 *
 * A rebuild used to be kept only if the music through it read as the music
 * beside it, by its residual. That check earned its place while each click
 * of a burst was rebuilt against the others still standing and the rebuild
 * model carried the detector's noise floor: it refused the rebuilds that
 * left a step at their edge. With bursts rebuilt as one and the sharper
 * model, false runs on a clean master at the top of the dial change it 42 dB
 * under the music, move no attack, and add no click the independent detector
 * hears; the check then only refused real repairs — on the reference song it
 * left 159 clicks heard at a loose limit and 255 at the tight one, against
 * 118 without it.
 *
 * A solve that comes out wild is one leaning on damage its cores missed: the
 * detector's edge falls under the core level a few samples into a burst, and
 * at 44.1 kHz one 64-sample burst in 17 lost its first four samples to that,
 * was solved against them and came out 13 times the music. It is solved once
 * more with every core widened by a third of the model's order: that burst
 * then came out 17 dB under what went in, like the other sixteen (18-40).
 * Widened to the whole span the detector heard instead, every burst came out
 * 7-16 dB under: the music either side is worth keeping.
 */
bool denoise_click_repair(DenoiseClickChannel& channel,
                          const DenoiseClickRun& run,
                          double candidate,
                          DenoiseClickWorkspace& work) {
  const uint64_t start = run.start - kDenoiseClickMargin;
  const uint32_t span =
      static_cast<uint32_t>(run.end - run.start + 1 + 2 * kDenoiseClickMargin);
  if (mark_cores(channel, run, candidate, kDenoiseClickMargin, span,
                 work.flags.data()) == 0) {
    return false;
  }
  const double ceiling = kRebuildCeiling * neighbour_peak(channel, run);
  for (uint32_t i = 0; i < span; i += 1) {
    work.saved[i] = channel.ring[(start + i) & channel.mask];
  }
  const auto sane = [&] {
    bool within = true;
    for (uint32_t i = 0; i < span; i += 1) {
      const double value = channel.ring[(start + i) & channel.mask];
      // Written so that a NaN fails it too.
      within = within && std::fabs(value) <= ceiling;
    }
    return within;
  };
  denoise_click_interpolate(channel, start, span, work.flags.data(), work);
  if (sane()) {
    return true;
  }
  mark_cores(channel, run, candidate, kRetryWiden, span, work.flags.data());
  denoise_click_interpolate(channel, start, span, work.flags.data(), work);
  if (sane()) {
    return true;
  }
  for (uint32_t i = 0; i < span; i += 1) {
    channel.ring[(start + i) & channel.mask] = work.saved[i];
  }
  return false;
}
