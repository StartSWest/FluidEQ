/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Impulsive damage: vinyl ticks, crackle, digital dropouts, a bad splice.
 *
 * A click is a few samples the music around them does not predict. An
 * all-pole model of the music (`denoise_click_ar.cpp`) turns the signal into
 * its excitation, what each sample adds that its past does not predict, and
 * the detector is that excitation filtered back through the model reversed:
 * the matched filter for an impulse buried in the music (Vaseghi & Rayner,
 * 1990). It gathers everything a click spread over the `order` samples after
 * it back onto the click, so a smooth click that a single residual barely
 * sees — the band-limited kind an MP3 or a stylus leaves — stands out as
 * clearly as a one-sample tick.
 *
 * Measured on a clean pop master with drums, the same master with 300 clicks
 * put in at known places 6 to 30 dB under the local peak, and the reference
 * song (a 128 kbps MP3 of a crackly record, 329 clicks an independent AR
 * detector hears), at the default sensitivity:
 *
 *  - The second difference and straight line this replaced turned the song's
 *    329 into 1,239 and put 412 into the clean master: the second difference
 *    flags every bright transient, and a line drawn across 16 samples of
 *    music deletes the music there, a click of its own.
 *  - Now the song keeps 183 (110 at the top of the dial), the clean master
 *    goes from 15 to 14 with everything changed 55 dB under the music, and
 *    of the put-in clicks 6-14 dB under the peak 15 in 94 are still heard.
 *  - The smaller of the forward and backward residuals, tried on the way,
 *    found 4 band-limited clicks in 10 at the isolation that left the clean
 *    master alone; the matched filter finds 9 in 10 of the audible ones at a
 *    tenth of the false candidates.
 *
 * The hard part is not finding clicks, it is not finding drums. A snare or a
 * hi-hat is also unpredicted, and so is the first sample of a plucked note.
 * Two tests, both on the music around a run rather than the run itself:
 *
 *  - ISOLATION. How unpredictable the 2 ms either side of the run are. A
 *    click stands far above its neighbourhood; a drum's run sits inside a
 *    tail of noise as unpredictable as itself. The run must clear the
 *    sensitivity's threshold against the busier of the two sides.
 *  - PERSISTENCE. Whether the signal is louder after the run than before. A
 *    click leaves the music where it found it; an onset does not.
 *
 * What passes is rebuilt by least-squares interpolation under the model: the
 * run's cores, where the detector stands within 12 dB of its peak (the
 * matched filter's spread either side of a click is the model's, not the
 * click's), each a couple of samples wider so the click's skirt goes with
 * it. Clicks closer than the model's order are one run and are rebuilt
 * together, as one core where they are that close, the music further apart
 * kept as it is (`denoise_click_rebuild.cpp`).
 */

#include <algorithm>
#include <cmath>

#include "denoise_internal.h"

namespace {

/**
 * What a sample must reach, in running medians of the detector, to start or
 * extend a run. Low on purpose: it only nominates; isolation decides.
 */
constexpr double kCandidate = 5.0;

/**
 * Isolation: how far a run's peak must stand over the mean of its busier
 * neighbour (each sample clipped at the candidate level), by sensitivity,
 * geometric between the two ends.
 *
 * Measured over two minutes of a clean pop master with drums. What clears it
 * there is not a click, and is rebuilt anyway; the rebuild is what decided
 * how far down the dial may go. At 8.5 the master took 268 rebuilds, changed
 * 42 dB under the music, no attack moved and no click added that an
 * independent detector hears; at 6, 1,543 rebuilds, 38 dB under, attacks
 * 0.01 dB down; at 4.5 it is 33 dB and at 3.5 the rebuilds start to be heard
 * as clicks of their own (15 → 27). Six is the end of the dial. On the
 * reference song, 8.5 left 118 of its 329 audible clicks heard and 6 left
 * 110: past there, what is left is not isolated enough to be a click.
 */
constexpr double kIsolationAtLowSensitivity = 20.0;
constexpr double kIsolationAtHighSensitivity = 6.0;

/** Nothing is a click in digital silence; this stops divide-by-nothing. */
constexpr double kMinimumScale = 1e-7;

/**
 * The median tracker's step per sample at 48 kHz, as a proportion; scaled
 * with the rate so it follows the music at the same speed in time.
 */
constexpr double kMedianStepAt48k = 0.005;

/**
 * How much louder the 2 ms after a run may be than the 2 ms before it and
 * the run still be a click: 6 dB. A note or a drum starting is far more.
 */
constexpr double kOnsetEnergyRatio = 4.0;

uint32_t run_limit(const FeqDenoise* denoise) {
  const double requested = denoise->settings.click.max_repair_samples;
  return static_cast<uint32_t>(std::max(
      8.0, std::min(static_cast<double>(kDenoiseClickMaxRun),
                    std::floor(requested + 0.5))));
}

uint32_t capacity_for(uint32_t lookahead, uint32_t window) {
  // Behind the read head: the fit's frames, and a run's before-window and
  // model context. Ahead of it: the lookahead.
  const uint32_t behind = std::max(
      kDenoiseClickModelFrames,
      window + kDenoiseClickOrder + kDenoiseClickMargin + kDenoiseClickOrder);
  uint32_t capacity = 64;
  while (capacity < lookahead + behind + 8) {
    capacity *= 2;
  }
  return capacity;
}

void clear_channel(DenoiseClickChannel& channel, double sample_rate) {
  std::fill(channel.ring.begin(), channel.ring.end(), 0.0f);
  std::fill(channel.excitation.begin(), channel.excitation.end(), 0.0f);
  std::fill(channel.level.begin(), channel.level.end(), 0.0f);
  channel.count = 0;
  channel.model.fill(0.0);
  channel.model[0] = 1.0;
  channel.rebuild_model = channel.model;
  channel.model_gain = 1.0;
  channel.model_ready = false;
  channel.since_fit = 0;
  // Seeded below any real material: the tracker is multiplicative, so zero
  // is a fixed point it can never climb out of.
  channel.median = kMinimumScale;
  // A detector with no model and no scale must not detect: the first fit,
  // then 40 ms for the median to climb onto the material.
  channel.warmup = kDenoiseClickModelFrames + channel.lookahead +
                   static_cast<uint32_t>(sample_rate * 0.04);
  channel.open = false;
  channel.open_too_long = false;
  channel.pending_head = 0;
  channel.pending_size = 0;
}

/**
 * The detector at `n`, which needs the ring up to `n + order`: the excitation
 * of that newest sample is computed and kept, and the excitation from `n` on
 * is filtered by the model reversed. Normalised by the model's own gain, so
 * on music the model fits it reads as the excitation does.
 *
 * The excitation kept for earlier samples was computed under the model of its
 * moment; across a refit the two models differ by a few per cent of a
 * residual, far below any threshold here.
 */
double detection_at(DenoiseClickChannel& channel, uint64_t n) {
  const auto& a = channel.model;
  const uint64_t newest = n + kDenoiseClickOrder;
  double excitation = static_cast<double>(channel.ring[newest & channel.mask]);
  for (uint32_t k = 1; k <= kDenoiseClickOrder; k += 1) {
    excitation +=
        a[k] * static_cast<double>(channel.ring[(newest - k) & channel.mask]);
  }
  channel.excitation[newest & channel.mask] = static_cast<float>(excitation);
  double matched = 0.0;
  for (uint32_t k = 0; k <= kDenoiseClickOrder; k += 1) {
    matched += a[k] * static_cast<double>(
                          channel.excitation[(n + k) & channel.mask]);
  }
  return std::fabs(matched) * channel.model_gain;
}

/** See the file's header: isolation, then persistence. */
bool is_damage(const DenoiseClickChannel& channel,
               const DenoiseClickRun& run,
               double isolation,
               double clip) {
  const uint64_t guard = kDenoiseClickMargin + kDenoiseClickOrder;
  const uint64_t before_end = run.start - guard;
  const uint64_t after_start = run.end + guard + 1;
  double level_before = 0.0;
  double level_after = 0.0;
  double energy_before = 0.0;
  double energy_after = 0.0;
  for (uint32_t i = 0; i < channel.window; i += 1) {
    const uint64_t b = before_end - channel.window + i;
    const uint64_t f = after_start + i;
    // Clipped at the candidate level, so a neighbouring click — crackle
    // comes in clusters — cannot make a whole neighbourhood look like a drum.
    level_before += std::min(clip, static_cast<double>(channel.level[b & channel.mask]));
    level_after += std::min(clip, static_cast<double>(channel.level[f & channel.mask]));
    const double xb = channel.ring[b & channel.mask];
    const double xf = channel.ring[f & channel.mask];
    energy_before += xb * xb;
    energy_after += xf * xf;
  }
  const double neighbourhood =
      std::max(level_before, level_after) / static_cast<double>(channel.window);
  if (static_cast<double>(run.peak) <= isolation * neighbourhood) {
    return false;
  }
  return energy_after <= kOnsetEnergyRatio * energy_before + 1e-12;
}

void push_run(DenoiseClickChannel& channel, const DenoiseClickRun& run) {
  if (channel.pending_size == kDenoiseClickPending) {
    // Thirty-two runs inside one lookahead is not damage a repair can help;
    // the newest is left as it arrived rather than overwrite one being judged.
    return;
  }
  channel.pending[(channel.pending_head + channel.pending_size) %
                  kDenoiseClickPending] = run;
  channel.pending_size += 1;
}

}  // namespace

void denoise_click_configure(FeqDenoise* denoise) {
  denoise->click.resize(denoise->channels);
  const uint32_t window = denoise_click_window_for(denoise->sample_rate);
  const uint32_t lookahead = denoise_click_lookahead_for(denoise->sample_rate);
  const uint32_t capacity = capacity_for(lookahead, window);
  denoise_click_workspace_prepare(denoise->click_work, kDenoiseClickMaxSpan);
  for (auto& channel : denoise->click) {
    if (channel.lookahead != lookahead || channel.ring.size() != capacity ||
        channel.window != window) {
      channel.ring.assign(capacity, 0.0f);
      channel.excitation.assign(capacity, 0.0f);
      channel.level.assign(capacity, 0.0f);
      channel.mask = capacity - 1;
      channel.lookahead = lookahead;
      channel.window = window;
      clear_channel(channel, denoise->sample_rate);
    }
  }
  denoise_click_apply_dial(denoise);
}

void denoise_click_apply_dial(FeqDenoise* denoise) {
  const uint32_t max_run = run_limit(denoise);
  for (auto& channel : denoise->click) {
    channel.max_run = max_run;
  }
}

void denoise_click_reset(FeqDenoise* denoise) {
  for (auto& channel : denoise->click) {
    clear_channel(channel, denoise->sample_rate);
  }
}

uint32_t denoise_click_latency(const FeqDenoise* denoise) {
  return denoise->click.empty() ? 0 : denoise->click[0].lookahead;
}

uint32_t denoise_click_process(FeqDenoise* denoise,
                               float* const* channels,
                               uint32_t frames) {
  if (denoise->settings.click.enabled == 0) {
    return 0;
  }

  const double sensitivity =
      std::min(1.0, std::max(0.0, denoise->settings.click.sensitivity));
  const double isolation =
      kIsolationAtLowSensitivity *
      std::pow(kIsolationAtHighSensitivity / kIsolationAtLowSensitivity,
               sensitivity);
  const double step = kMedianStepAt48k * 48000.0 / denoise->sample_rate;
  constexpr uint64_t order = kDenoiseClickOrder;
  const uint64_t guard = kDenoiseClickMargin + kDenoiseClickOrder;

  uint32_t repaired = 0;

  for (uint32_t c = 0; c < denoise->channels; c += 1) {
    DenoiseClickChannel& channel = denoise->click[c];
    if (channel.ring.empty()) {
      continue;
    }
    float* buffer = channels[c];
    const uint64_t lookahead = channel.lookahead;
    // A run is the damage plus the detector's spread either side of it.
    constexpr uint64_t longest_run = kDenoiseClickLongestRun;

    for (uint32_t i = 0; i < frames; i += 1) {
      const uint64_t write = channel.count;
      channel.ring[write & channel.mask] = buffer[i];
      channel.count = write + 1;

      // The model follows the music, fitted on what has already been
      // repaired and emitted, so a click is never part of its own model.
      channel.since_fit += 1;
      if (channel.since_fit >= kDenoiseClickModelRefresh &&
          channel.count >= lookahead + kDenoiseClickModelFrames) {
        channel.since_fit = 0;
        if (denoise_click_fit(channel, channel.count - lookahead,
                              denoise->click_work, channel.model,
                              channel.rebuild_model)) {
          double energy = 0.0;
          for (const double a : channel.model) {
            energy += a * a;
          }
          channel.model_gain = 1.0 / std::sqrt(energy);
          channel.model_ready = true;
        }
      }

      // Judged `order` samples behind the write head, so the detector has
      // the samples after the position that it needs.
      if (write >= 2 * order) {
        const uint64_t n = write - order;
        const double level = detection_at(channel, n);
        channel.level[n & channel.mask] = static_cast<float>(level);
        const double scale = std::max(kMinimumScale, channel.median);
        channel.median = std::max(
            kMinimumScale,
            level > channel.median ? channel.median * (1.0 + step)
                                   : channel.median * (1.0 - step));

        if (channel.warmup > 0 || !channel.model_ready) {
          channel.warmup -= channel.warmup > 0 ? 1 : 0;
        } else {
          const bool over = level > kCandidate * scale;
          if (over) {
            if (channel.open &&
                n - channel.current.end <= kDenoiseClickMergeGap + 1) {
              channel.current.end = n;
              channel.current.peak =
                  std::max(channel.current.peak, static_cast<float>(level));
            } else {
              channel.open = true;
              channel.open_too_long = false;
              channel.current = DenoiseClickRun{n, n, static_cast<float>(level)};
            }
            if (channel.current.end - channel.current.start + 1 > longest_run) {
              channel.open_too_long = true;
            }
          } else if (channel.open &&
                     n - channel.current.end > kDenoiseClickMergeGap) {
            // Longer than any repair is not a click: left as it came.
            if (!channel.open_too_long) {
              push_run(channel, channel.current);
            }
            channel.open = false;
          }
        }

        // Judge every run whose after-window has now been measured.
        while (channel.pending_size > 0) {
          const DenoiseClickRun& run = channel.pending[channel.pending_head];
          if (n < run.end + guard + channel.window) {
            break;
          }
          const double candidate =
              kCandidate * std::max(kMinimumScale, channel.median);
          if (is_damage(channel, run, isolation, candidate) &&
              denoise_click_repair(channel, run, candidate, denoise->click_work)) {
            repaired += 1;
          }
          channel.pending_head =
              (channel.pending_head + 1) % kDenoiseClickPending;
          channel.pending_size -= 1;
        }
      }

      // The read head: a whole lookahead behind, so every repair that could
      // reach this sample has been made. Before the ring has filled it reads
      // slots never written, which are silence.
      buffer[i] = channel.ring[(write - lookahead) & channel.mask];
    }
  }

  return repaired;
}
