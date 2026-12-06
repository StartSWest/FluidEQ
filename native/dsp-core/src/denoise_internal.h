/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The four modules' state, shared between the files that implement them.
 *
 * Split across `denoise_spectral.cpp`, `denoise_hum.cpp`, `denoise_click.cpp`
 * and `denoise_voice.cpp` because they are four unrelated algorithms and one
 * file holding all of them would be past the point where it can be read.
 */
#ifndef FLUIDEQ_DENOISE_INTERNAL_H
#define FLUIDEQ_DENOISE_INTERNAL_H

#include <atomic>
#include <cmath>
#include <cstdint>
#include <string>
#include <vector>

#include "fluideq/biquad.h"
#include "fluideq/denoise.h"
#include "denoise_click.h"
#include "denoise_floor.h"
#include "denoise_live_hum.h"

/**
 * The analysis window, in milliseconds rather than in bins.
 *
 * Held at a fixed DURATION at every sample rate, so the transform size moves
 * with the rate rather than the time resolution moving. Pinning the bin count
 * instead would make the stage sound different at 44.1 and 96 kHz for no
 * reason anyone could name.
 *
 * 2048 at 48 kHz, so 42.7 ms and 23.4 Hz bins.
 *
 * It was half this. The argument for 21 ms was that a longer window smears
 * transients while a noise floor is smooth enough that bin spacing is not the
 * binding constraint. The first half is true; the second is only true above a
 * few hundred hertz. At 46.9 Hz bins there are four of them below 200 Hz, so
 * every gain decision down there was taken across a quarter of the bass
 * register at once and the floor could not be told apart from the note. That
 * is what was reported as no resolution. Restoration work is done at 40-90 ms
 * for this reason.
 */
constexpr double kDenoiseWindowMs = 42.7;

/**
 * Seven-eighths overlap. Hann squared at hop N/M sums to M x 3/8.
 *
 * Raised from four as the window doubled, and it had to be. At hop N/4 a
 * doubled window also halves the rate at which any gain is allowed to change,
 * and a gain that moves every 10.7 ms instead of every 5.3 ms is audibly
 * slower to let go of a transient — the doubling would have bought frequency
 * resolution by spending time resolution, which is a trade nobody asked for.
 * Eight keeps the hop at 256 samples, exactly where it was. The cost is one
 * transform twice as often, which for two channels is under a percent of a
 * core.
 */
constexpr uint32_t kDenoiseOverlap = 8;

/** The neural module's frame, fixed by the model at 48 kHz. */
constexpr uint32_t kDenoiseVoiceFrame = 480;

/**
 * How many finished frames the audio thread stays behind the worker.
 *
 * Four frames is 40 ms. Fewer and an ordinary scheduling hiccup on a loaded
 * machine turns into an underrun; more is latency nobody asked for.
 */
constexpr uint32_t kDenoiseVoiceLatencyFrames = 4;

/** Floor shared with `NOISE_PROFILE_SILENCE_DB`. */
constexpr double kDenoiseSilenceDb = -120.0;

/** Below this a power is treated as silence rather than as a number. */
constexpr double kDenoisePowerEpsilon = 1e-30;

inline double denoise_db_to_power(double db) {
  return std::pow(10.0, db / 10.0);
}

inline double denoise_power_to_db(double power) {
  return power > kDenoisePowerEpsilon ? 10.0 * std::log10(power)
                                      : kDenoiseSilenceDb;
}


/**
 * One channel's short-time transform state.
 *
 * `input` and `output` are the overlap-add rings; `previous_gain` and
 * `previous_magnitude` carry the decision-directed estimator across frames,
 * which is the whole reason this sounds like restoration rather than like a
 * gate opening and closing.
 */
struct DenoiseSpectralChannel {
  std::vector<float> input;
  std::vector<float> output;
  uint32_t fill = 0;
  std::vector<double> real;
  std::vector<double> imaginary;
  std::vector<double> previous_gain;
  std::vector<double> previous_magnitude;
  /** The gain that reached the audio on the latest frame, per bin. */
  std::vector<double> applied_gain;
  /**
   * A priori SNR before it is smoothed across neighbouring bins.
   *
   * Held per frame rather than per bin because the smoothing needs the
   * neighbours' UNsmoothed values; writing back in place would feed each bin's
   * result into the next one's input and turn a three-tap kernel into a
   * one-pole filter running up the spectrum.
   */
  std::vector<double> priori;
  /**
   * The a posteriori SNR, and the log of the noise power the frame settled on.
   *
   * Carried from the first pass to the second because both are needed there
   * and neither survives recomputation: the log-spectral gain is a function of
   * BOTH SNRs, and the whitened reduction limit needs each bin's noise against
   * the frame's geometric mean of them. Logarithmic because that mean is a
   * mean of logs and the limit is a ratio raised to a fractional power, both
   * of which are cheaper on that side.
   */
  std::vector<double> posterior;
  std::vector<double> log_noise;
  /** The live floor; `denoise_floor.h`. */
  DenoiseFloorTracker floor;
  /**
   * Frames analysed since a reset, up to the overlap.
   *
   * A reset leaves the analysis window full of zeros and each frame brings
   * one hop of signal, so the first seven frames are mostly silence that is
   * not the signal's. The tracker seeded itself on the first of them and
   * kept a floor 30 dB under the hiss for the whole look-back.
   */
  uint32_t analysed = 0;
};

struct DenoiseHumChannel {
  /** One biquad per notched partial, in cascade. */
  std::vector<FeqBiquadState> states;
};

struct FeqDenoise {
  double sample_rate = 48000.0;
  uint32_t channels = 2;
  uint32_t max_frames = 0;

  FeqDenoiseSettings settings{};

  /** Structural, so they are read once at configure rather than per block. */
  uint32_t window = 0;
  uint32_t hop = 0;
  std::vector<double> window_shape;
  /**
   * The sum of the window's squares, which the profile contract needs.
   *
   * A stored floor has to mean the same thing whatever transform size reads
   * it: the scan runs at the file's rate and the engine at the device's, and
   * those are routinely different. So the profile is a DENSITY — power per
   * hertz — and converting it back to an expected bin power needs both this
   * and the bin width. Storing a per-bin magnitude instead would make a
   * profile measured at 44.1 kHz subtract the wrong amount at 48.
   */
  double window_energy = 0.0;

  std::vector<DenoiseSpectralChannel> spectral;
  std::vector<DenoiseHumChannel> hum;
  std::vector<DenoiseClickChannel> click;
  /** The click repairer's fit and interpolation scratch; see its header. */
  DenoiseClickWorkspace click_work;

  /** The notch coefficients, shared by both channels. */
  std::vector<FeqBiquadCoefficients> hum_coefficients;
  LiveHum live_hum;

  /**
   * The measured profile, and whether one has ever arrived.
   *
   * `profile_ready` is not the same question as "is Scanned selected": a track
   * can select Scanned with no profile behind it, in which case the spectral
   * path stays transparent until an explicit scan arrives.
   */
  FeqNoiseProfile profile{};
  bool profile_ready = false;

  /**
   * The profile per bin, and the highest `floor_shape` lets it stand there
   * (no limit is infinity), both as bin powers. Kept apart because a gap
   * heard live can lift the limit (`denoise_floor_limit_power`), which is
   * decided frame by frame. Powers, converted once a configure: converted
   * every frame they were two thousand powers of ten a frame per channel.
   */
  std::vector<double> profile_bins_power;
  std::vector<double> profile_cap_power;
  bool profile_bins_valid = false;
  /** The shape every floor is held to, for this window and rate. */
  DenoiseFloorShape floor_shape;

  /**
   * How much of the reduction each bin is allowed to receive, 0 to 1.
   *
   * This exists because the floor estimator is wrong at low frequencies, in
   * BOTH modes, and for one reason: every method here decides what the noise
   * is by finding the quietest thing a band ever does. Adaptive takes the
   * minimum over eighteen seconds; the scan takes a low percentile over the
   * whole file. Both assume a band goes quiet sometimes.
   *
   * Bass does not. A held note runs longer than the look-back, a kick pattern
   * repeats without a gap, and the quietest thing the 60 Hz band ever does is
   * still the bass — so the estimator calls the bass the noise floor and the
   * stage subtracts it. Reported as the reduction eating bass, which is
   * exactly what it was doing.
   *
   * It cannot be fixed inside the estimator at these frequencies. A transform
   * with linear bin spacing gives the whole bottom octave two bins, so there
   * is no spectral neighbourhood to compare a bass partial against and no way
   * to tell a sustained note from stationary rumble per bin. Up top, where
   * hiss actually lives, there are hundreds of bins per octave and gaps in
   * every band constantly, and the method works.
   *
   * So the module is held to the range where its own assumption holds. That is
   * a statement about hiss, not a fudge: mains buzz has the hum comb and
   * impulsive damage has the click repairer, and neither of those is this.
   */
  std::vector<double> hiss_weight;

  /**
   * The live floor per profile band, written by the audio thread for the panel.
   *
   * A plain array rather than a published pair, and a torn read is acceptable
   * here in a way it is not for the EQ's coefficients: the worst case is one
   * band of a meter drawn from the previous frame, which is a pixel, against
   * the alternative of a second buffer and a swap for a picture that repaints
   * sixty times a second anyway.
   */
  std::vector<double> live_floor_db;

  /**
   * The real gain the hiss stage applied, sampled onto the profile bands.
   *
   * Kept separate from `live_floor_db`: the yellow floor is a measurement,
   * while this is the result of that measurement meeting the signal and every
   * control. Adding the two in the renderer draws the residual floor that is
   * actually leaving the stage, so a dial cannot move without the picture
   * moving with it.
   *
   * The audio thread writes and the panel thread reads, with the same
   * acceptable one-band torn-read trade-off as `live_floor_db` above.
   */
  std::vector<double> live_hiss_reduction_db;

  /** Isolate's scratch: what the stage removed, kept to be emitted instead. */
  std::vector<std::vector<float>> residual;

  /**
   * The dry signal, delayed by exactly what the wet path costs.
   *
   * Isolate is `dry - wet`, and that is only the residual when the two are
   * aligned in time. They were not. The spectral module delays by a window
   * less a hop and the click repairer by its whole lookahead, so the
   * subtraction was the input minus a time-shifted copy of itself — which is a
   * comb filter, with a notch every 1/D Hz. At the sixteen-odd milliseconds
   * this stage actually adds, a comb filter is a slapback, and it was reported
   * as sounding like a chamber effect. It was one.
   *
   * A ring rather than one more copy of the block: the delay is longer than a
   * block and spans several of them.
   */
  std::vector<std::vector<float>> dry_delay;
  uint32_t dry_cursor = 0;

  /**
   * The neural module's runtime, session, worker and rings.
   *
   * Opaque here because its members are the ONNX Runtime C API and a platform
   * library handle, and nothing else in the core should have to see either.
   * Null until a model is loaded, which is the ordinary state.
   */
  std::atomic<void*> voice{nullptr};
  /**
   * The callback announces while it is using the published runtime.
   *
   * Model loading happens on the control thread. A plain pointer let that
   * thread delete the old ONNX session while the callback was still inside
   * it. The loader now publishes a complete replacement atomically and waits
   * for this count to return to zero before retiring the old one.
   */
  std::atomic<uint32_t> voice_readers{0};
  /**
   * How many finished hops the next model load keeps in hand: four, or in
   * low lag as few as one device block allows (`feq_denoise_set_low_latency`).
   * Read once per load, on the control thread, like the model path.
   */
  uint32_t voice_headroom_hops = kDenoiseVoiceLatencyFrames;
  /** Rebuild a clean runtime on a source reset without mutating the live one. */
  std::string voice_model_path;
  std::string voice_runtime_path;

  /** Published for the panel; written by the audio thread, read by control. */
  std::atomic<double> reported_reduction_db{0.0};
  std::atomic<double> reported_floor_db{kDenoiseSilenceDb};
  std::atomic<uint32_t> reported_clicks{0};
  std::atomic<uint32_t> reported_voice_underruns{0};
};

/** The window `denoise_spectral_configure` picks at `sample_rate`. */
uint32_t denoise_spectral_window_for(double sample_rate);
/** Rebuild the transform size and window for the current rate. */
void denoise_spectral_configure(FeqDenoise* denoise);
void denoise_spectral_reset(FeqDenoise* denoise);
/** Returns the mean attenuation applied over the block, in dB. */
double denoise_spectral_process(FeqDenoise* denoise,
                                float* const* channels,
                                uint32_t frames);
/**
 * The expected power in one bin of noise with this density, in the profile's
 * units (`denoise_spectral_gain.cpp`).
 */
double denoise_density_power(const FeqDenoise* denoise, double density_db);
/**
 * One frame's gains: each bin's SNR against the floor in use, the gain
 * decided from it, applied to the frame's spectrum in place. `posterior`
 * holds the frame's periodogram on the way in and `log_noise` the floor's
 * bin powers, from whichever source is in use; both leave holding the SNR's
 * terms. Returns the sum of the applied gains in dB.
 */
double denoise_spectral_decide(FeqDenoise* denoise,
                               DenoiseSpectralChannel& channel,
                               double amount);

void denoise_hum_configure(FeqDenoise* denoise);
void denoise_hum_reset(FeqDenoise* denoise);
void denoise_hum_process(FeqDenoise* denoise,
                         float* const* channels,
                         uint32_t frames);

void denoise_click_configure(FeqDenoise* denoise);
void denoise_click_reset(FeqDenoise* denoise);
/**
 * Hand the "Longest repair" dial to channels that came from another
 * restoration: the dial changes what is repaired, never the delay.
 */
void denoise_click_apply_dial(FeqDenoise* denoise);
/** What the click repairer delays by while it is on: its lookahead. */
uint32_t denoise_click_latency(const FeqDenoise* denoise);
/** Returns how many impulses were repaired in this block. */
uint32_t denoise_click_process(FeqDenoise* denoise,
                               float* const* channels,
                               uint32_t frames);

void denoise_voice_configure(FeqDenoise* denoise);
void denoise_voice_reset(FeqDenoise* denoise);
/** Returns how many blocks the worker failed to deliver in time. */
uint32_t denoise_voice_process(FeqDenoise* denoise,
                               float* const* channels,
                               uint32_t frames);
int denoise_voice_load_model(FeqDenoise* denoise,
                             const char* model_path,
                             const char* runtime_path);
void denoise_voice_unload(FeqDenoise* denoise);
uint32_t denoise_voice_latency_frames(const FeqDenoise* denoise);
/** What the neural module delays by at `device_rate`, whenever it runs. */
uint32_t denoise_voice_latency_for(double device_rate, uint32_t headroom_hops);
/** The fewest hops of margin that still cover one device block. */
uint32_t denoise_voice_low_latency_hops(double device_rate, uint32_t max_frames);
/** Rings the worker if a block armed it. After the block, never inside it. */
void denoise_voice_wake(FeqDenoise* denoise);
/**
 * Whether the two cleaners can trade runtimes at a handover: both loaded,
 * the same shared model, channels, block size, rate and delay. Neither or
 * one loaded is not a trade; the restoration's other checks decide that.
 */
bool denoise_voice_can_swap(const FeqDenoise* prepared,
                            const FeqDenoise* previous);
/**
 * The playing cleaner moves to the prepared chain whole — worker, model
 * state, rings, the delayed input and where each sits in its hop — and the
 * prepared chain's fresh one goes back with the chain being retired. Audio
 * thread, at the handover: two pointer exchanges.
 */
void denoise_voice_swap(FeqDenoise* prepared, FeqDenoise* previous);

#endif /* FLUIDEQ_DENOISE_INTERNAL_H */
