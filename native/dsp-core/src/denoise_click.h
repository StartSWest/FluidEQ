/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The click repairer's state, and the autoregressive model it detects and
 * repairs with.
 *
 * A click is a few samples the music around them does not predict. The model
 * that says what the music predicts is an all-pole fit of the last
 * `kDenoiseClickModelFrames` samples, refreshed as the music moves; the
 * repair is the least-squares interpolation of the damaged span under that
 * same model (Janssen, Veldhuis & Vries, 1986), which continues the waveform
 * through the gap instead of drawing a straight line across it.
 */
#ifndef FLUIDEQ_DENOISE_CLICK_H
#define FLUIDEQ_DENOISE_CLICK_H

#include <array>
#include <cstdint>
#include <vector>

/** The longest run the "Longest repair" dial can ask for, in samples. */
constexpr uint32_t kDenoiseClickMaxRun = 128;

/**
 * The model's order. Twenty-four poles follow a dozen partials, which is
 * enough that ordinary music leaves a residual near its noise floor while a
 * click, which no partial explains, stands 20-40 dB over it.
 */
constexpr uint32_t kDenoiseClickOrder = 24;

/** How many emitted samples the model is fitted on, and how often. */
constexpr uint32_t kDenoiseClickModelFrames = 1024;
constexpr uint32_t kDenoiseClickModelRefresh = 512;

/**
 * Samples added either side of a detected run before it is rebuilt: the
 * skirt of a band-limited click sits under the threshold and would otherwise
 * be left standing beside a smooth repair.
 */
constexpr uint32_t kDenoiseClickMargin = 2;

/**
 * The longest run the detector reports: the longest repair the dial can ask
 * for, plus the detector's spread of `order` either side of it. Fixed, so
 * the dial changes what is repaired and never the repairer's delay.
 */
constexpr uint32_t kDenoiseClickLongestRun =
    kDenoiseClickMaxRun + 2 * kDenoiseClickOrder;

/** The widest span one repair covers: the longest run and its margins. */
constexpr uint32_t kDenoiseClickMaxSpan =
    kDenoiseClickLongestRun + 2 * kDenoiseClickMargin;

/**
 * Quiet samples a run may contain and still be one run: the model's order.
 * Two clicks closer than that share the residual rows a rebuild is solved
 * over, so each one rebuilt alone was solved against the other still there,
 * and a burst of crackle came out worse than it went in; one run, they are
 * rebuilt together.
 */
constexpr uint32_t kDenoiseClickMergeGap = kDenoiseClickOrder;

/** Runs waiting for the samples after them to arrive. */
constexpr uint32_t kDenoiseClickPending = 32;

/**
 * The span either side of a run that says whether it is isolated, in time.
 *
 * Two milliseconds: long enough to hold a hi-hat's or a snare's unpredictable
 * tail, which is what tells a drum from a click, and short enough that the
 * repairer's delay stays a few milliseconds.
 */
constexpr double kDenoiseClickWindowSeconds = 0.002;

/** That span in samples at `sample_rate`, never under 48. */
uint32_t denoise_click_window_for(double sample_rate);

/**
 * How far the read head trails the write head: what the repairer delays.
 *
 * The detector needs `order` samples after a position; the longest run is
 * judged only once the window after it has arrived; and the whole span must
 * still be ahead of the read head when it is rebuilt.
 */
uint32_t denoise_click_lookahead_for(double sample_rate);

/** a[0..order] of A(z) = 1 + sum a[k] z^-k; a[0] is 1. */
using DenoiseClickModel = std::array<double, kDenoiseClickOrder + 1>;

struct DenoiseClickRun {
  uint64_t start = 0;
  uint64_t end = 0;
  float peak = 0.0f;
};

/**
 * One channel's detector, in absolute sample positions.
 *
 * `ring` holds the input, and repairs are written into it; what leaves the
 * read head is final. `excitation` is the model's forward residual: what each
 * sample adds that its past does not predict. `level` is the detector per
 * position, that residual filtered back through the model reversed and
 * normalised (`denoise_click.cpp` says why).
 */
struct DenoiseClickChannel {
  std::vector<float> ring;
  std::vector<float> excitation;
  std::vector<float> level;
  uint32_t mask = 0;
  uint32_t lookahead = 0;
  uint32_t window = 0;
  uint32_t max_run = 0;
  uint64_t count = 0;
  /**
   * The detector's model and the rebuild's, fitted together
   * (`denoise_click_ar.cpp` says why they differ). a[0] is 1; zero elsewhere
   * until a first fit.
   */
  DenoiseClickModel model{};
  DenoiseClickModel rebuild_model{};
  /** 1 / sqrt(sum of a[k] squared), so the detector reads in the residual's units. */
  double model_gain = 1.0;
  bool model_ready = false;
  uint32_t since_fit = 0;
  /**
   * The scale the threshold is set on: a running median of `level`.
   *
   * Stepped up or down by a proportion per sample, which converges on the
   * median and is moved one step by a click.
   */
  double median = 0.0;
  uint32_t warmup = 0;
  bool open = false;
  bool open_too_long = false;
  DenoiseClickRun current{};
  std::array<DenoiseClickRun, kDenoiseClickPending> pending{};
  uint32_t pending_head = 0;
  uint32_t pending_size = 0;
};

/** Scratch for the fit and the interpolation, shared by the channels. */
struct DenoiseClickWorkspace {
  std::vector<double> fit_window;
  std::vector<double> fit_frame;
  /** The banded Cholesky factor, `span x (order + 1)`. */
  std::vector<double> factor;
  std::vector<double> known;
  std::vector<double> unknown;
  /** Which samples of a span are rebuilt, and their offsets in it. */
  std::vector<uint8_t> flags;
  std::vector<uint32_t> offsets;
  /** The span as it arrived, put back when its repair is refused. */
  std::vector<float> saved;
};

/** Sizes the workspace for runs of up to `max_span` samples. */
void denoise_click_workspace_prepare(DenoiseClickWorkspace& work,
                                     uint32_t max_span);

/**
 * Fit both models on the `kDenoiseClickModelFrames` samples ending before
 * `end`. Leaves them alone and returns false on silence or an unstable
 * recursion.
 */
bool denoise_click_fit(const DenoiseClickChannel& channel,
                       uint64_t end,
                       DenoiseClickWorkspace& work,
                       DenoiseClickModel& detect,
                       DenoiseClickModel& rebuild);

/**
 * Rebuild the samples of the `span` from `start` whose `unknown` flag is set,
 * together: the values that make the rebuild model's residual over the span
 * and the `order` samples after it smallest. The samples between them are
 * kept and constrain the rebuild, which is what lets a burst of crackle be
 * mended as one. Returns how many samples were rebuilt.
 */
uint32_t denoise_click_interpolate(DenoiseClickChannel& channel,
                                   uint64_t start,
                                   uint32_t span,
                                   const uint8_t* unknown,
                                   DenoiseClickWorkspace& work);

/**
 * Rebuild a run judged to be damage (`denoise_click_rebuild.cpp`). Leaves it
 * as it came and returns false when nothing in it reaches the core level or
 * no solve comes out as music could be. `candidate` is the detector's
 * nominating level at the moment.
 */
bool denoise_click_repair(DenoiseClickChannel& channel,
                          const DenoiseClickRun& run,
                          double candidate,
                          DenoiseClickWorkspace& work);

#endif /* FLUIDEQ_DENOISE_CLICK_H */
