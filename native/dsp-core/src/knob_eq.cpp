/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

#include "fluideq/knob_eq.h"

#include <algorithm>
#include <cmath>
#include <new>

#include "fluideq/biquad.h"

namespace {

constexpr double kPi = 3.14159265358979323846;
constexpr double kLn2 = 0.69314718055994530942;
/** A shelf's Q: the one the matched design is built for (`biquad.h`). */
constexpr double kShelfQ = 0.70710678118654752440;
/**
 * A range's filters, each in a place of its own so a filter that is still
 * there after a change finds its own history: the bass shelf and bell, the
 * mid bell, the treble shelf and bell.
 */
constexpr int kFilters = 5;
/** Under this a filter's gain is none, and the filter is left out whole. */
constexpr double kNoGainDb = 1e-9;
/** What the bend leaves standing at 0 Hz is taken off above this. */
constexpr double kDcHz = 8.0;
/**
 * Closer together than this, two samples are one point on the curve: the
 * slope between them is the curve's own there, and dividing by the step
 * would be dividing rounding by rounding.
 */
constexpr double kSameStep = 1e-5;

struct Sweep {
  double low;
  double high;
};

/** How far each range's frequency goes, Hz: `KNOB_EQ_SWEEPS` in the app. */
constexpr Sweep kSweeps[FEQ_KNOB_EQ_RANGES] = {
    {30.0, 300.0}, {200.0, 6000.0}, {2000.0, 20000.0}};

/** Inside its range, and the low end for a value that is not a number. */
double clamp(double value, double low, double high) {
  if (!(value >= low)) {
    return low;
  }
  return std::min(value, high);
}

/** How a sound texture bends what it is given. */
enum class Bend {
  /** tanh off its centre: not the same both ways, so even harmonics. */
  kTriode,
  /** tanh about its centre: odd harmonics, arriving gently. */
  kTape,
  /** Straight, then a cubic knee into a ceiling: odd harmonics with edge. */
  kKnee
};

struct Voice {
  /** The band that is bent: above this, */
  double foot_hz;
  /** and under this. */
  double top_hz;
  /** How hard the band is pushed into the curve; 1 is full scale at 1. */
  double drive;
  /** How far off its centre a triode stands. */
  double bias;
  Bend bend;
};

/**
 * The five, in the order of `FeqKnobEqVoice`. Chosen for what each is meant
 * to be heard as, not measured against any unit: at Texture's full turn a
 * -12 dBFS tone carries its strongest harmonic some 30 dB under it. They are
 * the maintainer's to listen to and change.
 */
constexpr Voice kVoices[FEQ_KNOB_EQ_VOICES] = {
    {40.0, 9000.0, 1.4, 0.35, Bend::kTriode},
    {30.0, 12000.0, 1.8, 0.0, Bend::kTape},
    {20.0, 250.0, 2.5, 0.15, Bend::kTriode},
    {150.0, 8000.0, 1.6, 0.0, Bend::kKnee},
    {2500.0, 7000.0, 2.0, 0.5, Bend::kTriode},
};

/** ln(cosh(x)), which cosh itself overflows on long before the result does. */
double ln_cosh(double x) {
  const double size = std::fabs(x);
  return size - kLn2 + std::log1p(std::exp(-2.0 * size));
}

/** Everything a set of settings comes to, worked out once on the control thread. */
struct Set {
  /** Whether it changes the sound at all: on, and not neutral. */
  bool runs = false;
  bool on[kFilters] = {};
  FeqBiquadCoefficients filter[kFilters] = {};
  /** How much of the bend's difference is added; 0 leaves Texture out. */
  double mix = 0.0;
  Bend bend = Bend::kTape;
  double drive = 1.0;
  double bias = 0.0;
  double tanh_bias = 0.0;
  /** The triode's integral at rest, taken off so that it starts from none. */
  double ln_cosh_bias = 0.0;
  /**
   * One over the curve's slope at rest, so that every curve passes a small
   * sound unchanged: what is added is then the bend's harmonics and none of
   * the band itself.
   */
  double unslope = 1.0;
  /** One-pole steps for the band's top and foot, and the DC blocker's pole. */
  double top_step = 1.0;
  double foot_step = 0.0;
  double dc_pole = 0.0;
};

/** One channel's memory through a set. */
struct Path {
  FeqBiquadState filter[kFilters] = {};
  double top = 0.0;
  double foot = 0.0;
  /** The band's last sample, pushed, and the curve's integral there. */
  double pushed = 0.0;
  double area = 0.0;
  double band = 0.0;
  double dc_in = 0.0;
  double dc_out = 0.0;
};

double bent(const Set& set, double pushed) {
  switch (set.bend) {
    case Bend::kTriode:
      return (std::tanh(pushed + set.bias) - set.tanh_bias) * set.unslope;
    case Bend::kTape:
      return std::tanh(pushed);
    case Bend::kKnee: {
      const double size = std::fabs(pushed);
      if (size >= 1.0) {
        return pushed > 0.0 ? 2.0 / 3.0 : -2.0 / 3.0;
      }
      return pushed - pushed * pushed * pushed / 3.0;
    }
  }
  return pushed;
}

/**
 * The integral of `bent`, from rest: none at rest for every curve, so a
 * channel's memory that was never played, or was reset, is already where
 * each of them starts. A triode's that began anywhere else was a click on
 * the first sample of every song.
 */
double area_under(const Set& set, double pushed) {
  switch (set.bend) {
    case Bend::kTriode:
      return (ln_cosh(pushed + set.bias) - set.ln_cosh_bias -
              pushed * set.tanh_bias) *
             set.unslope;
    case Bend::kTape:
      return ln_cosh(pushed);
    case Bend::kKnee: {
      const double size = std::fabs(pushed);
      if (size >= 1.0) {
        return 2.0 / 3.0 * size - 0.25;
      }
      const double square = pushed * pushed;
      return square / 2.0 - square * square / 12.0;
    }
  }
  return 0.0;
}

double one_pole_step(double hz, double sample_rate) {
  return 1.0 - std::exp(-2.0 * kPi * std::min(hz, 0.45 * sample_rate) /
                        sample_rate);
}

void add_filter(Set& set, int slot, FeqFilterType type, double hz,
                double gain_db, double quality, double sample_rate) {
  if (std::fabs(gain_db) < kNoGainDb) {
    return;
  }
  set.on[slot] = true;
  set.filter[slot] = feq_biquad_coefficients_matched(
      type, std::min(hz, 0.45 * sample_rate), gain_db, quality, sample_rate);
}

FeqKnobEqSettings clamped(const FeqKnobEqSettings& settings) {
  FeqKnobEqSettings next = settings;
  next.enabled = settings.enabled != 0 ? 1 : 0;
  for (int range = 0; range < FEQ_KNOB_EQ_RANGES; ++range) {
    FeqKnobEqBand& band = next.bands[range];
    band.gain_db =
        clamp(band.gain_db, -FEQ_KNOB_EQ_MAX_GAIN_DB, FEQ_KNOB_EQ_MAX_GAIN_DB);
    band.frequency_hz =
        clamp(band.frequency_hz, kSweeps[range].low, kSweeps[range].high);
    band.focus = clamp(band.focus, 0.0, 1.0);
  }
  next.texture = clamp(next.texture, 0.0, 1.0);
  next.voice = std::min(std::max(next.voice, 0), FEQ_KNOB_EQ_VOICES - 1);
  return next;
}

Set set_of(const FeqKnobEqSettings& settings, double sample_rate) {
  Set set{};
  if (settings.enabled == 0) {
    return set;
  }
  const FeqKnobEqBand& bass = settings.bands[0];
  const FeqKnobEqBand& mid = settings.bands[1];
  const FeqKnobEqBand& treble = settings.bands[2];
  // At each end the gain is shared out between the shelf and the bell, so
  // the two together are the gain asked for at the frequency whatever the
  // focus, and the focus only says where the rest of the range follows.
  add_filter(set, 0, FEQ_FILTER_LSC, bass.frequency_hz,
             bass.gain_db * (1.0 - bass.focus), kShelfQ, sample_rate);
  add_filter(set, 1, FEQ_FILTER_PK, bass.frequency_hz,
             bass.gain_db * bass.focus, 0.7 + 0.9 * bass.focus, sample_rate);
  // A decade of width: Q 0.4, most of the middle, to Q 4, one instrument.
  add_filter(set, 2, FEQ_FILTER_PK, mid.frequency_hz, mid.gain_db,
             0.4 * std::pow(10.0, mid.focus), sample_rate);
  add_filter(set, 3, FEQ_FILTER_HSC, treble.frequency_hz,
             treble.gain_db * (1.0 - treble.focus), kShelfQ, sample_rate);
  add_filter(set, 4, FEQ_FILTER_PK, treble.frequency_hz,
             treble.gain_db * treble.focus, 0.7 + 0.9 * treble.focus,
             sample_rate);

  const Voice& voice = kVoices[settings.voice];
  set.mix = settings.texture;
  set.bend = voice.bend;
  set.drive = voice.drive;
  set.bias = voice.bias;
  set.tanh_bias = std::tanh(voice.bias);
  set.ln_cosh_bias = ln_cosh(voice.bias);
  set.unslope = 1.0 / (1.0 - set.tanh_bias * set.tanh_bias);
  set.top_step = one_pole_step(voice.top_hz, sample_rate);
  set.foot_step = one_pole_step(voice.foot_hz, sample_rate);
  set.dc_pole = 1.0 - one_pole_step(kDcHz, sample_rate);

  bool filters = false;
  for (bool on : set.on) {
    filters = filters || on;
  }
  set.runs = filters || set.mix > 0.0;
  return set;
}

bool same(const FeqKnobEqSettings& a, const FeqKnobEqSettings& b) {
  if (a.enabled != b.enabled || a.texture != b.texture || a.voice != b.voice) {
    return false;
  }
  for (int range = 0; range < FEQ_KNOB_EQ_RANGES; ++range) {
    if (a.bands[range].gain_db != b.bands[range].gain_db ||
        a.bands[range].frequency_hz != b.bands[range].frequency_hz ||
        a.bands[range].focus != b.bands[range].focus) {
      return false;
    }
  }
  return true;
}

/**
 * A channel's memory, handed to a set it was not made by. Where the band
 * last stood is the sound's and is kept; how far that pushes the curve, and
 * the curve's integral there, are the set's own. Left as the old set's, the
 * first sample's mean would be the difference of two curves' integrals over
 * one step. With the five voices there are, each pushing by a different
 * amount, that step is never small and the sample lands under the fade's
 * first frame, so `knob_eq_test` cannot tell the two apart; two voices
 * pushing alike would make it a click.
 */
void seat(const Set& set, Path& path) {
  path.pushed = path.band * set.drive;
  path.area = area_under(set, path.pushed);
}

/** One sample through a set, on a channel's own memory. */
double run(const Set& set, Path& path, double input, bool textured) {
  if (!set.runs) {
    return input;
  }
  double sound = input;
  for (int slot = 0; slot < kFilters; ++slot) {
    if (!set.on[slot]) {
      continue;
    }
    const FeqBiquadCoefficients& c = set.filter[slot];
    FeqBiquadState& s = path.filter[slot];
    const double out =
        c.b0 * sound + c.b1 * s.x1 + c.b2 * s.x2 - c.a1 * s.y1 - c.a2 * s.y2;
    s.x2 = s.x1;
    s.x1 = sound;
    s.y2 = s.y1;
    s.y1 = out;
    sound = out;
  }
  if (set.mix <= 0.0 || !textured) {
    return sound;
  }
  path.top += set.top_step * (sound - path.top);
  path.foot += set.foot_step * (path.top - path.foot);
  const double band = path.top - path.foot;
  const double pushed = band * set.drive;
  const double area = area_under(set, pushed);
  const double step = pushed - path.pushed;
  // The curve's mean between the last sample and this one, which is what a
  // sampled curve should have been all along: the corners a plain curve
  // puts between two samples are what fold back as aliasing.
  const double mean = std::fabs(step) > kSameStep
                          ? (area - path.area) / step
                          : bent(set, 0.5 * (pushed + path.pushed));
  // Against the band's own mean over the same stretch, so what is left is
  // only what the bend made: the harmonics, and nothing of the band.
  const double added = mean / set.drive - 0.5 * (band + path.band);
  path.pushed = pushed;
  path.area = area;
  path.band = band;
  // A curve that is not the same both ways leaves a standing offset.
  const double level = added - path.dc_in + set.dc_pole * path.dc_out;
  path.dc_in = added;
  path.dc_out = level;
  return sound + set.mix * level;
}

}  // namespace

struct FeqKnobEq {
  double sample_rate = 48000.0;
  uint32_t channels = 0;
  int lfe = -1;
  FeqKnobEqSettings settings{};
  /** What plays, and each channel's memory through it. */
  Set current{};
  Path paths[FEQ_KNOB_EQ_MAX_CHANNELS] = {};
  /** What played before the last change, while the two cross. */
  Set outgoing{};
  Path outgoing_paths[FEQ_KNOB_EQ_MAX_CHANNELS] = {};
  uint32_t fade_frames = 0;
  uint32_t fade_left = 0;
  /**
   * Whether it has played yet. A stage that has not takes its settings as
   * they are: there is no sound before them to fade from.
   */
  bool played = false;
};

void feq_knob_eq_settings_defaults(FeqKnobEqSettings* settings) {
  if (settings == nullptr) {
    return;
  }
  *settings = FeqKnobEqSettings{};
  settings->bands[0] = {0.0, 80.0, 0.2};
  settings->bands[1] = {0.0, 1000.0, 0.5};
  settings->bands[2] = {0.0, 9000.0, 0.2};
  settings->texture = 0.0;
  settings->voice = FEQ_KNOB_EQ_VALVE;
}

FeqKnobEq* feq_knob_eq_create(double sample_rate, uint32_t channels) {
  auto* state = new (std::nothrow) FeqKnobEq();
  if (state == nullptr) {
    return nullptr;
  }
  state->sample_rate = sample_rate > 0.0 ? sample_rate : 48000.0;
  state->channels = std::min<uint32_t>(channels, FEQ_KNOB_EQ_MAX_CHANNELS);
  state->fade_frames = std::max<uint32_t>(
      1, static_cast<uint32_t>(std::lround(state->sample_rate *
                                           FEQ_KNOB_EQ_FADE_MS / 1000.0)));
  feq_knob_eq_settings_defaults(&state->settings);
  state->current = set_of(state->settings, state->sample_rate);
  return state;
}

void feq_knob_eq_destroy(FeqKnobEq* state) { delete state; }

void feq_knob_eq_configure(FeqKnobEq* state,
                           const FeqKnobEqSettings* settings) {
  if (state == nullptr || settings == nullptr) {
    return;
  }
  const FeqKnobEqSettings next = clamped(*settings);
  if (same(next, state->settings)) {
    return;
  }
  if (state->played) {
    // A change landing inside a fade keeps fading from the sound before
    // it; only the side coming in is replaced, on the histories it has.
    if (state->fade_left == 0) {
      state->outgoing = state->current;
      std::copy(std::begin(state->paths), std::end(state->paths),
                std::begin(state->outgoing_paths));
      state->fade_left = state->fade_frames;
    }
  }
  state->settings = next;
  state->current = set_of(next, state->sample_rate);
  for (Path& path : state->paths) {
    seat(state->current, path);
  }
}

void feq_knob_eq_set_lfe(FeqKnobEq* state, int channel) {
  if (state != nullptr) {
    state->lfe = channel;
  }
}

void feq_knob_eq_reset(FeqKnobEq* state) {
  if (state == nullptr) {
    return;
  }
  std::fill(std::begin(state->paths), std::end(state->paths), Path{});
  std::fill(std::begin(state->outgoing_paths),
            std::end(state->outgoing_paths), Path{});
  state->fade_left = 0;
}

void feq_knob_eq_transfer(FeqKnobEq* into, const FeqKnobEq* from) {
  if (into == nullptr || from == nullptr ||
      into->sample_rate != from->sample_rate ||
      into->channels != from->channels) {
    return;
  }
  into->played = from->played;
  if (from->fade_left > 0) {
    // Still crossing: carry on from the sound before it.
    into->outgoing = from->outgoing;
    std::copy(std::begin(from->outgoing_paths), std::end(from->outgoing_paths),
              std::begin(into->outgoing_paths));
    into->fade_left = from->fade_left;
  } else if (from->played && !same(into->settings, from->settings)) {
    into->outgoing = from->current;
    std::copy(std::begin(from->paths), std::end(from->paths),
              std::begin(into->outgoing_paths));
    into->fade_left = into->fade_frames;
  } else {
    into->fade_left = 0;
  }
  // Every filter that is still there goes on from where it was.
  std::copy(std::begin(from->paths), std::end(from->paths),
            std::begin(into->paths));
  for (Path& path : into->paths) {
    seat(into->current, path);
  }
}

int feq_knob_eq_active(const FeqKnobEq* state) {
  return state != nullptr && (state->current.runs || state->fade_left > 0) ? 1
                                                                           : 0;
}

void feq_knob_eq_process(FeqKnobEq* state, float* const* channels,
                         uint32_t frames) {
  if (state == nullptr || channels == nullptr) {
    return;
  }
  state->played = true;
  if (!state->current.runs && state->fade_left == 0) {
    // Nothing to do and nothing to finish: the input, bit for bit.
    return;
  }
  const uint32_t fading = std::min(frames, state->fade_left);
  const double span = static_cast<double>(state->fade_frames);
  for (uint32_t channel = 0; channel < state->channels; ++channel) {
    float* samples = channels[channel];
    if (samples == nullptr) {
      continue;
    }
    const bool textured = static_cast<int>(channel) != state->lfe;
    Path& path = state->paths[channel];
    Path& before = state->outgoing_paths[channel];
    for (uint32_t frame = 0; frame < fading; ++frame) {
      const double input = samples[frame];
      const double arriving = run(state->current, path, input, textured);
      const double leaving = run(state->outgoing, before, input, textured);
      // Equal gain on a raised cosine: the two are the same sound wherever
      // the settings agree, and a sound crossed with itself must not dip.
      const double done =
          1.0 - static_cast<double>(state->fade_left - frame) / span;
      const double weight = 0.5 - 0.5 * std::cos(kPi * done);
      samples[frame] =
          static_cast<float>(leaving + (arriving - leaving) * weight);
    }
    if (state->current.runs) {
      for (uint32_t frame = fading; frame < frames; ++frame) {
        samples[frame] = static_cast<float>(
            run(state->current, path, samples[frame], textured));
      }
    }
  }
  state->fade_left -= fading;
}
