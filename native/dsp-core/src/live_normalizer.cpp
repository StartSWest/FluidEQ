/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026> <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/
#include "fluideq/live_normalizer.h"
#include "fluideq/loudness_meter.h"
#include "fluideq/post_filter_normalizer.h"
#include "leveling_memory_internal.h"
#include "normalizer_gain.h"
#include <algorithm>
#include <array>
#include <cmath>
#include <memory>
#include <vector>

struct FeqLiveNormalizer {
  double rate;
  uint32_t channels;
  // What the peak guard's ring is sized for, and what it holds the sound back
  // by now: the same, except in game mode with the Normalizer off.
  uint32_t look_ahead;
  uint32_t latency;
  uint64_t samples = 0;  // since the loudness window was last emptied
  uint64_t silent_samples = 0;
  bool gap_cleared = false;
  int mode = -1;
  FeqLevelingState song{};
  double previous_input_peak = 0;
  uint32_t release_left = 0;
  double song_peak = 0;  // linear twin of `song.song_peak_db`
  double settle_clock = 0;
  // The song's level and peak at the last two whole seconds of music, newest
  // first; `song.settled_*` is the one before those.
  std::array<std::array<double, 2>, 2> recent{{{-120, -120}, {-120, -120}}};
  FeqLevelingMemory* memory = nullptr;
  // Whether this leveler's state is the programme's own, rather than one that
  // should first adopt what the memory holds.
  bool live = false;
  bool gap_pending = false;
  FeqLoudnessMeter* loudness = nullptr;
  FeqLoudnessMeter* output_loudness = nullptr;
  FeqPostFilterNormalizer safety{};
  std::vector<FeqTruePeak> detectors;
  std::vector<FeqTruePeak> input_detectors;
  std::vector<std::vector<float>> delay;
  std::vector<float*> planes;
  std::vector<float> reductions;
  ~FeqLiveNormalizer() {
    feq_loudness_meter_destroy(loudness);
    feq_loudness_meter_destroy(output_loudness);
  }
};

namespace {
constexpr double kUnknown = -120;
// The peak protection's platform (`limiter.h`), at the Maximizer's speeds and
// for the Maximizer's reason. A record mastered over the ceiling is over it on
// every beat, and without a platform the protection dipped on each one and
// let go over the next, in front of every stage of the rack. Measured
// 2026-09-22 on five loud masters through every chain, as the 0.5-10 Hz
// movement of the mid's 300 Hz - 5 kHz level: 0.30 dB to 0.22 on average,
// at the same loudness.
constexpr double kPeakPlatformAttackMs = 500;
constexpr double kPeakPlatformReleaseMs = 1500;
// The short-term window. No decision is made from a window still filling.
constexpr double kWindowSeconds = 3;
// Digital silence this long ends a programme that has no song identity. A
// named song is paused, not over, however long the silence.
constexpr double kGapSeconds = 3;
// Music heard before an unknown song's level is trusted for raising the gain.
// Twenty seconds covers most intros; the loudest passage can still come later,
// which is why lowering never waits for this.
constexpr double kSettleSeconds = 20;
// An unnamed programme this long may be a broadcast. Identified songs keep
// their reference even through long quiet movements, like Library playback.
constexpr double kLongProgrammeSeconds = 480;
constexpr double kReleaseSeconds = 600;
constexpr double kForegroundRange = 10;
constexpr double kQuietPassage = 6;
constexpr double kLearningGateLufs = -70;  // same absolute gate as Library
constexpr double kDeadband = 0.75;
constexpr double kDownDbPerSecond = 1.0;
constexpr double kUpDbPerSecond = 0.2;
constexpr double kGlideDbPerSecond = 2.0;
// True Peak lowers the song the moment a peak over the ceiling is heard, and
// close enough to the ceiling that a new peak never waits: the gain is the
// song's own room under it, not an aim with a tolerance. Fast, because the
// peak that asked for it is already playing; a level change at 10 dB/s is a
// move of the volume, never a waveform change, and it happens once per new
// loudest peak rather than on every beat.
constexpr double kPeakDownDbPerSecond = 10.0;
constexpr double kPeakDeadband = 0.1;
// Loudness comes down at that same rate wherever the gain has not yet been
// decided from the song: a programme it has no level for, and a remembered
// level still being reached. Both used to wait — no decision until the 3 s
// window had filled, then 1 dB/s (2 dB/s for a remembered song) — so a loud
// song after a quiet stretch played at the gain left from before, unity on a
// fresh start: a master 9.9 LU over the target stood up to 9.4 LU over it for
// 10 s, and after a boosted quiet song up to 14.7 LU over for 21-23 s (Ivan,
// 2026-11-08: "the music suddenly higher and then it normalized"). The slow rates stay for an established song's later passages,
// where a quick move would ride the phrasing.
constexpr double kOpeningDownDbPerSecond = kPeakDownDbPerSecond;

double db(double value) { return value > 1e-6 ? 20 * std::log10(value) : kUnknown; }
double bounded(double value, double fallback, double low, double high) {
  return std::isfinite(value) ? std::clamp(value, low, high) : fallback;
}
bool heard(double level) { return level > -100; }

void restart_settled(FeqLiveNormalizer& state) {
  const std::array<double, 2> now = {state.song.song_level, state.song.song_peak_db};
  state.recent = {now, now};
  state.song.settled_level = now[0];
  state.song.settled_peak_db = now[1];
  state.settle_clock = 0;
}

void empty_window(FeqLiveNormalizer& state) {
  state.samples = 0;
  feq_loudness_meter_reset(state.loudness);
  feq_loudness_meter_reset(state.output_loudness);
}

/* Keep the applied gain continuous, but learn each new programme independently. */
void begin_segment(FeqLiveNormalizer& state, uint64_t song_id, double level, double peak_db) {
  auto& song = state.song;
  song.song_id = song_id;
  song.known = heard(level);
  song.song_level = song.known ? std::clamp(level, -70.0, 0.0) : kUnknown;
  song.song_peak_db = song.known && heard(peak_db) ? std::min(peak_db, 12.0) : kUnknown;
  state.song_peak = heard(song.song_peak_db) ? std::pow(10.0, song.song_peak_db / 20) : 0;
  restart_settled(state);
  song.foreground_seconds = 0;
  // Keeping the previous song's established flag held a 4 dB quieter new
  // song 4 LU below target indefinitely. Only a verse within the SAME song
  // inherits its established target; a new song gets its own after learning.
  song.established = false;
  song.glide = false;
  song.retarget_pending = false;
  // A programme it knows nothing about never inherits a boost. The gain stays
  // continuous otherwise (an inherited cut is only quiet until the song is
  // trusted), but a quiet song's +11 dB carried into the next one played a
  // loud master 11 dB over the gain it needed before anything was measured.
  if (!song.known) song.target_db = std::min(song.target_db, 0.0);
}

double desired_gain(const FeqLevelingState& song, const FeqNormalizerSettings& settings,
                    double& requested, double& peak_room) {
  if (settings.mode == 1) {
    // True Peak: one gain that sets the song's loudest true peak on the
    // ceiling, never above unity — what the Library's analysed gain does
    // (`input_gain` in chain_source.cpp), learned here as the song plays. It
    // used to be a limiter held at the ceiling for the whole song, which on a
    // loud master squashed every beat in front of every stage of the rack
    // (2026-11-01: 96% of a rock master and 99.7% of an EDM one touched).
    peak_room = bounded(settings.ceiling_db, -1, -12, -0.1) - song.song_peak_db;
    requested = peak_room;
    return std::clamp(peak_room, -48.0, 0.0);
  }
  requested = bounded(settings.target_lufs, -14, -24, -5) - song.song_level;
  peak_room = feq_normalizer::peak_room(
      bounded(settings.ceiling_db, -1, -12, -0.1), song.song_peak_db);
  // Preserve observed crest factor instead of boosting into continuous
  // limiting to force a LUFS target. A target is an aim, not a guarantee.
  return feq_normalizer::loudness_gain(requested, peak_room);
}

void follow_controls(FeqLiveNormalizer& state, const FeqNormalizerSettings& settings) {
  if (!state.live) return;
  auto& song = state.song;
  const double target = bounded(settings.target_lufs, -14, -24, -5);
  const double ceiling = bounded(settings.ceiling_db, -1, -12, -0.1);
  // Holding a quieter verse must not hold a deliberate dial edit. Keep the
  // controls with the learned gain so this also works after a new graph adopts it.
  if (heard(song.control_target_lufs) &&
      (target != song.control_target_lufs || ceiling != song.control_ceiling_db)) {
    song.retarget_pending = true;
  }
  song.control_target_lufs = target;
  song.control_ceiling_db = ceiling;
  // True Peak's gain needs only the peak; Loudness waits for the level.
  if (song.retarget_pending &&
      heard(settings.mode == 1 ? song.song_peak_db : song.song_level)) {
    double requested = 0, peak_room = 0;
    song.target_db = desired_gain(song, settings, requested, peak_room);
    song.established = true;
    song.glide = true;
    song.retarget_pending = false;
  }
}

void apply_cue(FeqLiveNormalizer& state, const feq_leveling::Cue& cue,
               const FeqNormalizerSettings& settings) {
  auto& song = state.song;
  song.cue_seen = cue.sequence;
  if (cue.song_id == 0) {
    // The player stopped saying what it plays. The song is not over until
    // silence says so; a title that flickers out and back is the same song.
    song.named = false;
    return;
  }
  const bool same = cue.song_id == song.song_id && song.song_id != 0;
  song.named = true;
  if (same) {
    if (heard(cue.level_lufs) && cue.level_lufs > song.song_level) {
      song.song_level = cue.level_lufs;
      song.known = true;
    }
    return;
  }
  begin_segment(state, cue.song_id, cue.level_lufs, cue.peak_db);
  // The interpolation history belongs to the old recording too. Its last
  // samples otherwise became the quiet new song's permanent peak and could
  // cap its gain several dB below the shared limit despite ample headroom.
  for (auto& detector : state.input_detectors) feq_true_peak_init(&detector, 4);
  // The window still holds the last song's closing seconds. Measured into the
  // new one, a loud ending became a quiet song's loudest passage.
  empty_window(state);
  if (!song.known) return;
  double requested = 0, peak_room = 0;
  song.target_db = desired_gain(song, settings, requested, peak_room);
  song.established = true;
  song.glide = true;
}

void silent_frames(FeqLiveNormalizer& state, uint32_t frames) {
  if (state.gap_cleared) return;
  state.silent_samples += frames;
  if (static_cast<double>(state.silent_samples) < state.rate * kGapSeconds) return;
  state.gap_cleared = true;
  empty_window(state);
  if (!state.song.named) {
    begin_segment(state, 0, kUnknown, kUnknown);
    // Three seconds of digital silence are the one moment a gain can move
    // unheard, and a host that flags silence sends no frames to ramp over.
    state.song.gain_db = std::min(state.song.gain_db, 0.0);
    // Flagged silence carries no samples through the interpolation filters.
    // Their previous recording's tail must not become the next source peak.
    for (auto& detector : state.input_detectors) feq_true_peak_init(&detector, 4);
  }
  if (state.memory != nullptr) {
    // Another stream on this output may have gone on playing and learning
    // meanwhile; what it published is the programme now, not this copy.
    state.live = false;
    state.gap_pending = true;
  }
}

/*
 * What the song measured two to three seconds of music ago, which is what the
 * app is told the song measured. Windows names a new track about a second
 * after its audio starts, and until then that audio counts towards the old
 * song's level: a loud opening would otherwise be remembered as the quiet
 * song before it, and that song levelled too low for good.
 */
void advance_settled(FeqLiveNormalizer& state, double seconds) {
  state.settle_clock += seconds;
  if (state.settle_clock < 1) return;
  state.settle_clock -= 1;
  state.song.settled_level = state.recent[1][0];
  state.song.settled_peak_db = state.recent[1][1];
  state.recent[1] = state.recent[0];
  state.recent[0] = {state.song.song_level, state.song.song_peak_db};
}

void adopt(FeqLiveNormalizer& state) {
  if (state.live) return;
  if (state.memory != nullptr) {
    FeqLevelingState learned;
    const auto read = feq_leveling::read_learned(*state.memory, learned);
    if (read == feq_leveling::Read::busy) return;  // The next block asks again.
    if (read == feq_leveling::Read::ready && learned.peak_mode == (state.mode == 1)) {
      state.song = learned;
      state.song_peak = heard(learned.song_peak_db) ? std::pow(10.0, learned.song_peak_db / 20) : 0;
      // What was settled stays settled; the newer seconds start again from
      // the level as it now stands.
      const double settled_level = learned.settled_level, settled_peak = learned.settled_peak_db;
      restart_settled(state);
      state.song.settled_level = settled_level;
      state.song.settled_peak_db = settled_peak;
    }
  }
  state.live = true;
  if (state.gap_pending && !state.song.named) {
    begin_segment(state, 0, kUnknown, kUnknown);
    for (auto& detector : state.input_detectors) feq_true_peak_init(&detector, 4);
  }
  state.gap_pending = false;
}

void follow_cue(FeqLiveNormalizer& state, const FeqNormalizerSettings& settings) {
  if (state.memory == nullptr || !state.live) return;
  const uint64_t sequence = state.memory->cue_sequence.load(std::memory_order_acquire);
  if (sequence == state.song.cue_seen) return;
  feq_leveling::Cue cue{};
  if (feq_leveling::read_cue(*state.memory, cue)) apply_cue(state, cue, settings);
}

int level(FeqLiveNormalizer& state, const FeqLoudnessReading& measured, double peak,
          uint32_t frames, const FeqNormalizerSettings& settings) {
  auto& song = state.song;
  if (peak < 1e-5) {
    silent_frames(state, frames);
    return 3;
  }
  state.silent_samples = 0;
  state.gap_cleared = false;
  state.song_peak = std::max(state.song_peak, peak);
  song.song_peak_db = db(state.song_peak);
  const double seconds = static_cast<double>(frames) / state.rate;
  advance_settled(state, seconds);
  if (settings.mode == 1) {
    // A peak is known the sample it arrives; only loudness needs a window.
    double requested = 0, peak_room = 0;
    const double desired = desired_gain(song, settings, requested, peak_room);
    if (desired < song.target_db - kPeakDeadband) song.target_db = desired;
  }
  if (settings.mode == 2 && !song.established && !song.known &&
      measured.momentary_lufs > kLearningGateLufs) {
    // A song it has no level for is judged from its first 400 ms (the
    // momentary window, the shortest the meter fills), not after the 3 s
    // window: down only, and the song's own level is left alone, so a first
    // loud hit lowers the gain at once while what the song settles at is
    // still learned from the 3 s window. The momentary reads a little
    // over the short-term on most music, so this can start a dB or two low;
    // the established decision below lifts it once the song is trusted.
    FeqLevelingState opening = song;
    opening.song_level = std::max(song.song_level, measured.momentary_lufs);
    double requested = 0, peak_room = 0;
    const double desired = desired_gain(opening, settings, requested, peak_room);
    if (desired < song.target_db - kDeadband) song.target_db = desired;
  }
  const bool settled = song.known || song.foreground_seconds >= kSettleSeconds;
  if (static_cast<double>(state.samples) < state.rate * kWindowSeconds ||
      measured.momentary_lufs <= kLearningGateLufs ||
      measured.short_term_lufs <= kLearningGateLufs) {
    return settled ? 3 : 2;
  }
  const double short_term = measured.short_term_lufs;
  song.song_level = std::max(song.song_level, short_term);
  const bool foreground = short_term >= song.song_level - kForegroundRange;
  if (foreground) song.foreground_seconds += seconds;
  const bool long_programme = !song.named &&
      song.foreground_seconds >= kLongProgrammeSeconds;
  if (long_programme && foreground && short_term < song.song_level) {
    song.song_level += (short_term - song.song_level) * (-std::expm1(-seconds / kReleaseSeconds));
  }
  double requested = 0, peak_room = 0;
  const double desired = desired_gain(song, settings, requested, peak_room);
  if (desired < song.target_db - kDeadband ||
      (peak_room < requested && desired < song.target_db - kPeakDeadband)) {
    // Lowering never waits: a passage louder than the gain allows is heard now.
    song.target_db = desired;
  } else if (!song.established) {
    // A new programme gets one independent decision in either direction.
    // The short opening remains protected; once trusted, use the same smooth
    // glide as a remembered song, rather than spending another minute climbing
    // out of the preceding loud master's attenuation.
    if (song.foreground_seconds >= kSettleSeconds) {
      if (std::abs(desired - song.target_db) > kDeadband) song.target_db = desired;
      song.established = true;
      song.glide = true;
    }
  } else if (long_programme) {
    if (desired > song.target_db + kDeadband) song.target_db = desired;
  }
  const double quiet = song.song_level - kQuietPassage;
  if (short_term < quiet || measured.momentary_lufs < quiet) return 3;
  if (!settled) return 2;
  if (peak_room < requested - kDeadband && song.target_db >= peak_room - kDeadband) return 5;
  if ((requested > 12 + kDeadband || requested < -48 - kDeadband) &&
      std::abs(song.target_db - desired) <= kDeadband) return 5;
  return desired > song.target_db + kDeadband ? 3 : 4;
}
}

extern "C" {
FeqLiveNormalizer* feq_live_normalizer_create(double rate, uint32_t channels) {
  if (!std::isfinite(rate) || rate < 8000 || rate > 384000 ||
      channels == 0 || channels > FEQ_LIVE_NORMALIZER_MAX_CHANNELS) return nullptr;
  auto state = std::make_unique<FeqLiveNormalizer>();
  state->rate = rate;
  state->channels = channels;
  state->look_ahead = feq_post_filter_normalizer_look_ahead(rate);
  state->latency = state->look_ahead;
  state->loudness = feq_loudness_meter_create(rate, channels);
  state->output_loudness = feq_loudness_meter_create(rate, channels);
  if (state->loudness == nullptr || state->output_loudness == nullptr) return nullptr;
  state->detectors.resize(channels);
  state->input_detectors.resize(channels);
  state->delay.resize(channels);
  state->planes.resize(channels);
  state->reductions.resize(state->look_ahead + 1);
  for (uint32_t channel = 0; channel < channels; ++channel) {
    state->delay[channel].resize(state->look_ahead + 1);
    state->planes[channel] = state->delay[channel].data();
  }
  feq_live_normalizer_reset(state.get());
  return state.release();
}
void feq_live_normalizer_destroy(FeqLiveNormalizer* state) { delete state; }
void feq_live_normalizer_reset(FeqLiveNormalizer* state) {
  if (state == nullptr) return;
  state->samples = 0;
  state->silent_samples = 0;
  state->gap_cleared = false;
  state->mode = -1;
  state->song = FeqLevelingState{};
  state->previous_input_peak = 0;
  state->release_left = 0;
  state->song_peak = 0;
  restart_settled(*state);
  state->live = false;
  state->gap_pending = false;
  feq_loudness_meter_reset(state->loudness);
  feq_loudness_meter_reset(state->output_loudness);
  for (uint32_t channel = 0; channel < state->channels; ++channel) {
    std::fill(state->delay[channel].begin(), state->delay[channel].end(), 0.0f);
    feq_true_peak_init(&state->input_detectors[channel], 4);
  }
  std::fill(state->reductions.begin(), state->reductions.end(), 0.0f);
  feq_post_filter_normalizer_init(&state->safety, state->detectors.data(),
      state->planes.data(), state->reductions.data(), state->channels,
      state->look_ahead + 1, 4);
  feq_linked_limiter_set_look_ahead(&state->safety.limiter, state->latency);
}
void feq_live_normalizer_set_standby(FeqLiveNormalizer* state, int standby) {
  if (state == nullptr) return;
  state->latency = standby != 0 ? 0 : state->look_ahead;
  feq_linked_limiter_set_look_ahead(&state->safety.limiter, state->latency);
}
void feq_live_normalizer_attach_memory(FeqLiveNormalizer* state, FeqLevelingMemory* memory) {
  if (state == nullptr || state->memory == memory) return;
  state->memory = memory;
  state->live = false;
}
uint32_t feq_live_normalizer_latency(const FeqLiveNormalizer* state) {
  return state == nullptr ? 0 : state->latency;
}
void feq_live_normalizer_silence(FeqLiveNormalizer* state, uint32_t frames) {
  if (state == nullptr) return;
  state->previous_input_peak = 0;
  if (state->release_left != 0) {
    state->release_left = 0;
    state->song.gain_db = 0.0;
  }
  if (state->mode == 2) silent_frames(*state, frames);
}
static FeqLiveNormalizerReading process_piece(FeqLiveNormalizer* state,
    float* const* channels, uint32_t frames, const FeqNormalizerSettings* settings) {
  FeqLiveNormalizerReading reading{-120, -120, 0, -120, 0, -120};
  if (state == nullptr || channels == nullptr || settings == nullptr || frames == 0)
    return reading;
  const bool mode_changed = state->mode != settings->mode;
  if (mode_changed) {
    const bool first = state->mode == -1;
    state->mode = settings->mode;
    empty_window(*state);
    state->silent_samples = 0;
    state->gap_cleared = false;
    if (!first) {
      // Switching modes is the deliberate way to start over: nothing learned
      // survives it, and the current song is announced to it afresh. Keep
      // the old gain until the already available input peak bounds the taper.
      const double gain = state->song.gain_db;
      state->song = FeqLevelingState{};
      state->song.gain_db = gain;
      state->song_peak = 0;
      state->live = true;
      state->gap_pending = false;
    }
  }
  const bool learning = settings->mode == 1 || settings->mode == 2;
  if (mode_changed) {
    state->release_left = learning || state->song.gain_db == 0.0
        ? 0u : feq_normalizer::release_frames(state->rate);
  }
  if (learning) {
    // Adopt only on sound, as before, but take the programme boundary BEFORE
    // the true-peak scan on fresh chains too. Resetting interpolation after
    // that scan discarded the first block's tail and missed peaks crossing
    // into the second block. This cheap scan only decides memory ownership;
    // the interpolated detector below still owns peak telemetry and safety.
    bool sound = false;
    for (uint32_t channel = 0; channel < state->channels && !sound; ++channel)
      for (uint32_t frame = 0; frame < frames && !sound; ++frame)
        sound = std::abs(channels[channel][frame]) >= 1e-5;
    if (sound) adopt(*state);
    follow_cue(*state, *settings);
  }
  double peak = 0;
  for (uint32_t channel = 0; channel < state->channels; ++channel) {
    peak = std::max(peak, feq_true_peak_block(&state->input_detectors[channel],
                                            channels[channel], frames));
  }
  reading.input_true_peak_db = db(peak);
  const bool programme = peak >= 1e-5;
  double target = 0;
  // Both modes learn the song: True Peak its loudest peak, Loudness its level
  // as well. Off learns nothing and only returns to unity.
  reading.level_state = settings->mode == 1 ? 1 : 0;
  // Both meters start at the same programme boundary and use the same 3 s
  // window. A 400 ms fallback made the input and output incomparable at start.
  feq_loudness_meter_process(state->loudness, channels, frames);
  FeqLoudnessReading measured{};
  feq_loudness_meter_read(state->loudness, &measured);
  state->samples += frames;
  reading.input_lufs = measured.short_term_lufs;
  if (learning) {
    const int state_now = level(*state, measured, peak, frames, *settings);
    if (settings->mode == 2) reading.level_state = state_now;
    follow_controls(*state, *settings);
    target = state->song.target_db;
  }
  reading.reference_lufs = state->song.song_level;
  auto& song = state->song;
  if (state->release_left != 0 && song.gain_db > 0.0) {
    const double gain = std::pow(10.0, song.gain_db / 20.0);
    song.gain_db = db(feq_normalizer::release_start(
        gain, 1.0, state->previous_input_peak, peak));
  }
  state->previous_input_peak = learning || state->release_left != 0
      ? feq_normalizer::recent_peak(state->previous_input_peak, peak, frames, state->rate)
      : 0.0;
  // Slow corrections plus a 0.75 LU deadband avoid riding every phrase.
  // Off retires the gain over the same number of samples at any block size.
  const bool lowering = target < song.gain_db;
  const double speed = lowering && settings->mode == 1 ? kPeakDownDbPerSecond
      : lowering && (!song.established || song.glide) ? kOpeningDownDbPerSecond
      : song.glide ? kGlideDbPerSecond
      : lowering ? kDownDbPerSecond
      : kUpDbPerSecond;
  const uint32_t gain_frames = learning ? frames : std::min(frames, state->release_left);
  if (gain_frames != 0 && (learning || song.gain_db != 0.0)) {
    const double step = learning ? speed / state->rate :
        std::abs(song.gain_db) / state->release_left;
    for (uint32_t frame = 0; frame < gain_frames; ++frame) {
      song.gain_db += std::clamp(target - song.gain_db, -step, step);
      const double gain = std::pow(10.0, song.gain_db / 20);
      for (uint32_t channel = 0; channel < state->channels; ++channel)
        channels[channel][frame] = static_cast<float>(channels[channel][frame] * gain);
    }
  }
  if (!learning) {
    state->release_left -= gain_frames;
    if (state->release_left == 0) song.gain_db = 0.0;
  }
  if (song.glide && std::abs(song.gain_db - target) < 1e-9) song.glide = false;
  // Only a block that carried music says anything about the programme. An
  // idle stream on the same output publishing its copy every block would
  // overwrite what the playing one learned.
  song.peak_mode = settings->mode == 1;
  if (state->memory != nullptr && programme && state->live) {
    feq_leveling::publish(*state->memory, song, learning);
  }
  // Peak protection answers the delayed samples, never a UI measurement.
  // The delay is the same in every mode that levels; with the Normalizer off
  // the rack takes it away (`feq_live_normalizer_set_standby`).
  //
  // Only while the gain is a boost. The rack runs in floating point, so a
  // peak over the ceiling distorts nothing between stages, and the end of
  // the chain owns the output's ceiling; what this stage may not do is make
  // a peak louder than the source had it. Held at the ceiling whatever the
  // gain, it limited loud masters on every beat while the gain was turning
  // them DOWN — in True Peak for the whole song, in Loudness until the level
  // landed. Switched off it lets go over its release, never in a step.
  FeqPostFilterNormalizerOptions options{};
  options.enabled = settings->mode == 2 && song.gain_db > 0;
  options.output_ceiling_db = bounded(settings->ceiling_db, -1, -12, -0.1);
  options.sample_rate = state->rate;
  options.release_ms = 250;
  options.platform_attack_ms = kPeakPlatformAttackMs;
  options.platform_release_ms = kPeakPlatformReleaseMs;
  feq_post_filter_normalizer_process(&state->safety, channels, frames, &options);
  const auto safety = feq_post_filter_normalizer_take_telemetry(&state->safety);
  reading.applied_gain_db = song.gain_db + safety.gain_reduction_db;
  feq_loudness_meter_process(state->output_loudness, channels, frames);
  FeqLoudnessReading output{};
  feq_loudness_meter_read(state->output_loudness, &output);
  reading.output_lufs = output.short_term_lufs;
  return reading;
}
FeqLiveNormalizerReading feq_live_normalizer_process(FeqLiveNormalizer* state,
    float* const* channels, uint32_t frames, const FeqNormalizerSettings* settings) {
  if (state == nullptr || channels == nullptr || settings == nullptr || frames == 0)
    return process_piece(state, channels, frames, settings);
  // The meter publishes on a 100 ms grid. Reading it only after a larger
  // callback lost intermediate foreground windows and made normalization
  // depend on buffer size. Ordinary device periods stay on the direct path.
  const auto hop = static_cast<uint32_t>(std::max(1.0, std::floor(state->rate * 0.1 + 0.5)));
  if (frames <= hop) return process_piece(state, channels, frames, settings);
  std::array<float*, FEQ_LIVE_NORMALIZER_MAX_CHANNELS> planes{};
  FeqLiveNormalizerReading result{-120, -120, 0, -120, 0, -120};
  double peak_db = -120;
  for (uint32_t at = 0; at < frames;) {
    const uint32_t count = std::min(hop, frames - at);
    for (uint32_t channel = 0; channel < state->channels; ++channel)
      planes[channel] = channels[channel] + at;
    result = process_piece(state, planes.data(), count, settings);
    peak_db = std::max(peak_db, result.input_true_peak_db);
    at += count;
  }
  result.input_true_peak_db = peak_db;
  return result;
}
}
