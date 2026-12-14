/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Look-ahead true-peak limiting, ported from `limiter.ts`.
 *
 * The delay is the entire point and not an implementation detail: the gain has
 * to be down BEFORE the peak is heard, and the only way to know a peak is
 * coming is to be listening ahead of what you are emitting.
 */
#ifndef FLUIDEQ_LIMITER_H
#define FLUIDEQ_LIMITER_H

#include <stdint.h>

#include "fluideq/primitives.h"

#ifdef __cplusplus
extern "C" {
#endif

typedef struct FeqLimiter {
  /** The inter-sample detector's own filter history. */
  FeqTruePeak true_peak;
  /** Circular audio delay, `look_ahead + 1` long. Caller-owned. */
  float* delay;
  /** |sample| for each slot of `delay`, indexed the same way. */
  float* magnitude;
  /**
   * Absolute sample positions whose magnitudes are strictly decreasing.
   *
   * The front is the loudest sample in the current window, which is what the
   * gain must answer to. A monotonic deque keeps that O(1) amortised;
   * rescanning the window per sample would be up to 960 comparisons each at
   * the 20 ms maximum look-ahead, inside the audio thread.
   *
   * 64-bit where the reference uses an `Int32Array`. That is a deliberate
   * divergence: the reference truncates after about twelve hours of
   * continuous playback at 48 kHz, and matching a latent overflow to preserve
   * parity on a two-thousand-sample fixture would be preserving the wrong
   * thing.
   */
  int64_t* window;
  uint32_t capacity;
  int64_t head;
  int64_t tail;
  /** Absolute index of the next incoming sample. */
  int64_t position;
  /** Current gain reduction, 0-1. Held across process blocks. */
  double gain;
} FeqLimiter;

typedef struct FeqLimiterOptions {
  /** Linear amplitude, not dB. */
  double ceiling;
  /** Stay at unity below this pathological input level. */
  double activation_threshold;
  /** Per-sample gain recovery, 0-1. Closer to 1 releases more slowly. */
  double release_coefficient;
  /** Faster recovery while the signal still needs some reduction. */
  double limiting_release_coefficient;
  /** Width of the continuous transition into limiting, in dB. */
  double knee_db;
  /** Samples to hold a linked envelope down before release may recover. */
  double release_hold_samples;
  /** Maximum downward movement in dB per second. Zero or less disables it. */
  double attack_slew_db_per_second;
  /**
   * Finish an exponential recovery once its remaining gap is this fraction of
   * the target: from there it goes on in a straight line at the pace it had,
   * never in a jump, which clicked. Left asymptotic, a deep reduction can be
   * stranded for many seconds.
   */
  double release_snap_ratio;
  /** The processing rate, which the linked form needs for its slew. */
  double sample_rate;
  double maximum_gain;
  /**
   * How fast the platform under the linked form's reduction deepens and how
   * fast it rises, as per-sample coefficients (0-1, nearer 1 is slower). Zero
   * leaves the platform out, which every limiter but the rack's Maximizer
   * does. Only the look-ahead form has one; the slewed form ignores both.
   *
   * The platform is a slow follower of the reduction, and the reduction that
   * is applied never releases above it. On dense material it settles at the
   * reduction the music keeps asking for, and the gain holds there instead
   * of swinging back towards unity between every two beats — which is what
   * pumping is. A lone peak moves it only a little: at the Maximizer's
   * speeds, 0.8 dB after one that needed six, gone within two seconds.
   */
  double platform_attack_coefficient;
  double platform_release_coefficient;
  /**
   * Recover in a straight line in dB at this pace, in place of the
   * exponential release and its two coefficients. Zero or less leaves the
   * exponential one, which every limiter but the engine's final one in its
   * Breathe character asks for. Only the look-ahead form reads it.
   *
   * A straight line takes a time that grows with how deep the reduction was
   * — 3 dB is back in a sixth of a second at 19.2 dB/s, 9 dB in half of one —
   * where the exponential one is most of the way back in the same 150 ms
   * whatever the depth. On a kick that takes 9 dB every beat, that is the
   * difference between the music returning at once and swelling back in over
   * the beat.
   */
  double release_db_per_second;
} FeqLimiterOptions;

/**
 * One detector and gain law shared by every output channel.
 *
 * Independent final limiters can turn the left side down without the right and
 * move the stereo image on every peak. The linked form delays channels
 * separately but makes one decision from the loudest reconstructed peak.
 */
typedef struct FeqLinkedLimiter {
  /** One detector per channel; the decision is still shared. */
  FeqTruePeak* true_peak;
  /** `channels` pointers, each `capacity` floats. Caller-owned. */
  float** delay;
  /** Smoothed reduction in dB, delayed in lockstep with the audio. */
  float* gain_reduction_db;
  uint32_t channels;
  uint32_t capacity;
  /**
   * Emitted samples behind the write cursor, never more than `capacity - 1`.
   *
   * Held apart from the ring's size so it can move WHILE audio is running,
   * which is the difference between turning the look-ahead dial and hearing
   * the record stop. It used to be `capacity - 1` implicitly, so the only way
   * to change it was to resize the delay — and resizing means allocating a new
   * ring full of zeros on the command thread while the audio thread is reading
   * the old one. A turn of the dial emitted a hole of silence as long as the
   * look-ahead; a drag emitted a run of them, which is what a crackle is.
   *
   * The ring is now built once at the largest look-ahead the dial offers, and
   * this is the only thing that changes. Moving it splices the read cursor by
   * the difference — a step of a tenth of a millisecond, rather than up to
   * twenty milliseconds of nothing.
   */
  uint32_t look_ahead;
  int64_t position;
  /** Fast detector with instantaneous attack and held exponential release. */
  double detector_gain;
  /** Gain applied to the most recently emitted frame, for telemetry. */
  double gain;
  /** Prevents recovery between closely spaced peaks becoming tremolo. */
  int64_t release_hold_remaining;
  /** Loudest reconstructed input peak seen in the most recent block. */
  double block_peak;
  /**
   * The platform under the reduction, in dB, 0 or below — see
   * `platform_attack_coefficient`. Zero while the options leave it out.
   */
  double platform_db;
} FeqLinkedLimiter;

void feq_linked_limiter_init(FeqLinkedLimiter* state,
                             FeqTruePeak* detectors,
                             float** delay,
                             float* gain_reduction_db,
                             uint32_t channels,
                             uint32_t capacity,
                             uint32_t true_peak_factor);

/** Clear gain control without emptying the continuously running audio delay. */
void feq_linked_limiter_reset_control(FeqLinkedLimiter* state);

/**
 * Move the look-ahead without touching the audio already in the delay.
 *
 * Safe to call from the command thread while the audio thread is processing:
 * it writes one integer that the next sample reads, and every buffer stays
 * where it was. Values above `capacity - 1` are clamped to it, so a caller
 * cannot ask the limiter to read outside its own ring.
 */
void feq_linked_limiter_set_look_ahead(FeqLinkedLimiter* state,
                                       uint32_t look_ahead);

/**
 * Limit every channel in place from one shared decision.
 *
 * Delaying audio while stepping its gain instantly is not look-ahead; it
 * merely chops the waveform earlier. The buffered control signal is
 * back-filled with a linear-in-dB fade that reaches the exact reduction at the
 * peak, and an existing deeper ramp wins so overlapping peaks stay protected.
 */
void feq_linked_limiter_process(FeqLinkedLimiter* state,
                                float* const* channels,
                                uint32_t frames,
                                const FeqLimiterOptions* options);

/**
 * `delay` and `magnitude` hold `look_ahead + 1` floats, `window` the same many
 * int64s. All three are the caller's — the audio thread does not allocate.
 */
void feq_limiter_init(FeqLimiter* state,
                      float* delay,
                      float* magnitude,
                      int64_t* window,
                      uint32_t capacity,
                      uint32_t true_peak_factor);

/**
 * Continuous limiting curve: unity below the knee, exact ceiling above it.
 *
 * The quadratic is the infinite-ratio form of a conventional soft knee, value-
 * and slope-continuous at both edges, so a peak approaching the ceiling does
 * not make the gain law snap from unity to reduction. The upper branch is
 * still an exact ceiling; smoothness must never be bought with overshoot.
 */
double feq_limiter_required_gain(double peak, double ceiling, double knee_db);

/**
 * The inverse of `feq_limiter_required_gain`: the peak the curve answers with
 * `reduction_db` (0 or below). At zero it is the knee's lower edge — the
 * loudest peak the curve leaves alone.
 */
double feq_limiter_peak_for_reduction(double reduction_db,
                                      double ceiling,
                                      double knee_db);

/**
 * Limit `input` into `output`, delayed by the look-ahead. They may alias.
 *
 * Two things this gets wrong written the obvious way, both costing a measured
 * overshoot rather than an error:
 *
 * - The gain must answer to the loudest sample in the whole WINDOW, not the
 *   newest one. Computing it from the incoming sample alone lets release start
 *   the moment the peak is past the input, so by the time that peak reaches
 *   the output the gain has recovered. Measured on an isolated full-scale
 *   spike with 64 samples of look-ahead and a 20 ms release: 0.531 against a
 *   0.5 ceiling.
 * - Release must not run while the required gain is unchanged. With
 *   `required < gain` a steady tone alternates between reducing and releasing
 *   every other sample, because equality falls through to release. Measured:
 *   0.5004 against 0.5. `<=` is the fix, and it is the difference between
 *   holding a gain and dithering around it.
 */
void feq_limiter_process(FeqLimiter* state,
                         const float* input,
                         float* output,
                         uint32_t frames,
                         const FeqLimiterOptions* options);

#ifdef __cplusplus
}
#endif

#endif /* FLUIDEQ_LIMITER_H */
