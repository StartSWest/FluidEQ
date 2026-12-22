/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Dialogue's decisions, once a millisecond (`dialogue.h` for the stage).
 *
 * **Where a voice is.** Without the model, the Game filter's four tests
 * (`game_dialogue.cpp`) but one: a voice is the centre's (its band 4 to
 * 12 dB over the side, or -3 to 6 dB over the fronts), moves at the rate of
 * syllables, and holds its energy under 5 kHz. The Game filter's fourth,
 * "nothing around it is loud", is exactly the moment a film needs: a line
 * under a blast. With the model the voice is the model's, which already
 * left the score and the blasts out: it is a voice where it moves at the
 * rate of syllables and is a fair share of the centre (`kShare*`: the model
 * passes a voice at nearly its level and takes music 15 to 30 dB down).
 *
 * **The voice's level** (the anchor) is learnt only while a voice speaks,
 * over eight seconds, K-weighted, and never under the programme by more
 * than 24 dB. Before the first voice it stands 8 dB under the programme and
 * the guard takes at most 6 dB, so a film that opens on its score is not
 * flattened by a guess. It goes back to that guess, over half a minute, once
 * two minutes of sound have had no voice in them: a quiet film's level held
 * the music played after it 15 dB down for as long as it played.
 *
 * **What is asked.** The rest held to the anchor plus the headroom; without
 * the model the centre's voice band too, 5 dB further (a centred blast);
 * and while a voice speaks the rest a further Clarity times 6 dB, or 12 with
 * the model. Down in 2 ms, back over 400 ms; never more than 15 dB.
 */
#include <algorithm>
#include <cmath>

#include "dialogue_internal.h"
#include "fluideq/loudness.h"

namespace feq_dialogue_detail {
namespace {

using feq_footsteps_detail::butterworth_high_pass;
using feq_footsteps_detail::butterworth_low_pass;
using feq_footsteps_detail::glide_gain;
using feq_footsteps_detail::pole_of;
using feq_footsteps_detail::run_biquad;
using feq_footsteps_detail::smooth_step;
using feq_footsteps_detail::split_coefficient;

constexpr double kSplitLowHz = 250.0;
constexpr double kSplitHighHz = 4000.0;
constexpr double kListenLowHz = 250.0;
constexpr double kListenHighHz = 3500.0;
constexpr double kOverVoiceHz = 5000.0;

constexpr double kPowerAttackMs = 5.0;
constexpr double kPowerReleaseMs = 30.0;
/** The guard's levels: a blast is read inside its first 20 ms. */
constexpr double kLevelMs = 20.0;
constexpr double kProgrammeMs = 3000.0;
constexpr double kFastMs = 15.0;
constexpr double kSlowMs = 300.0;
constexpr double kDepthMs = 400.0;
constexpr double kTiltMs = 150.0;
constexpr double kCentreMs = 150.0;
constexpr double kShareMs = 150.0;
constexpr double kVoiceAttackMs = 40.0;
constexpr double kVoiceReleaseMs = 500.0;
constexpr double kHoldMs = 400.0;
constexpr double kAnchorMs = 8000.0;
/** Longer than a film goes without a word, near enough always. */
constexpr double kForgetAfterMs = 120000.0;
constexpr double kForgetMs = 10000.0;
constexpr double kRecallMs = 300.0;
constexpr double kGainAttackMs = 2.0;
constexpr double kGainReleaseMs = 400.0;

constexpr double kStereoCentreFromDb = 4.0;
constexpr double kStereoCentreToDb = 12.0;
constexpr double kSurroundCentreFromDb = -3.0;
constexpr double kSurroundCentreToDb = 6.0;
constexpr double kCentreCapDb = 30.0;
/** A centre this far under the fronts, or this quiet, carries nothing. */
constexpr double kUnusedUnderDb = 50.0;
constexpr double kUnusedDb = -90.0;
/** The fronts must be playing for a silent centre to mean anything. */
constexpr double kPlayingDb = -70.0;
/** How long a film's centre may be silent and still be its voice's. */
constexpr double kUnusedMs = 5000.0;
constexpr double kPlaceMs = 20.0;
constexpr double kDepthFromDb = 2.5;
constexpr double kDepthToDb = 5.0;
constexpr double kTiltFromDb = 3.0;
constexpr double kTiltToDb = 10.0;
constexpr double kLevelFromDb = -62.0;
constexpr double kLevelToDb = -52.0;
constexpr double kUnderProgrammeFromDb = 36.0;
constexpr double kUnderProgrammeToDb = 30.0;
constexpr double kShareFromDb = -14.0;
constexpr double kShareToDb = -6.0;

/** Over this, a voice is speaking and its level is learnt. */
constexpr double kSpeakingVoice = 0.6;
constexpr double kAnchorUnderProgrammeDb = 24.0;
constexpr double kGuessUnderProgrammeDb = 8.0;
constexpr double kGuessMaxCutDb = 6.0;
constexpr double kSettledDb = 0.01;

double db_of(double power) { return 10.0 * std::log10(power + 1e-24); }

void follow(double& power, double value, const Design& design) {
  power += (value > power ? design.a_power_attack : design.a_power_release) *
           (value - power);
}

/** A gain's dB walked toward what is asked, settling exactly at zero. */
void walk(double& db, double want, const Design& design) {
  db += (want < db ? design.a_gain_attack : design.a_gain_release) * (want - db);
  if (want == 0.0 && db > -kSettledDb) db = 0.0;
}

}  // namespace

void design_for(Design& design, double rate) {
  design.decision_samples =
      std::max<uint32_t>(1, static_cast<uint32_t>(std::lround(rate / kControlHz)));
  const double control = rate / static_cast<double>(design.decision_samples);
  design.split_low_c = split_coefficient(rate, kSplitLowHz);
  design.split_high_c = split_coefficient(rate, kSplitHighHz);
  design.listen_high_pass = butterworth_high_pass(rate, kListenLowHz);
  design.listen_low_pass = butterworth_low_pass(rate, kListenHighHz);
  design.over_voice = butterworth_high_pass(rate, kOverVoiceHz);
  design.k_shelf = feq_k_weighting_shelf(rate);
  design.k_high_pass = feq_k_weighting_highpass(rate);
  design.a_power_attack = pole_of(rate, kPowerAttackMs);
  design.a_power_release = pole_of(rate, kPowerReleaseMs);
  design.a_level = pole_of(rate, kLevelMs);
  design.a_programme = pole_of(rate, kProgrammeMs);
  design.a_fast = pole_of(control, kFastMs);
  design.a_slow = pole_of(control, kSlowMs);
  design.a_depth = pole_of(control, kDepthMs);
  design.a_tilt = pole_of(control, kTiltMs);
  design.a_centre = pole_of(control, kCentreMs);
  design.a_share = pole_of(control, kShareMs);
  design.a_voice_attack = pole_of(control, kVoiceAttackMs);
  design.a_voice_release = pole_of(control, kVoiceReleaseMs);
  design.hold_decisions =
      static_cast<uint32_t>(std::lround(kHoldMs * 0.001 * control));
  design.a_anchor = pole_of(control, kAnchorMs);
  design.forget_decisions =
      static_cast<uint32_t>(std::lround(kForgetAfterMs * 0.001 * control));
  design.a_forget = pole_of(control, kForgetMs);
  design.a_recall = pole_of(control, kRecallMs);
  design.a_gain_attack = pole_of(control, kGainAttackMs);
  design.a_gain_release = pole_of(control, kGainReleaseMs);
  design.a_place = pole_of(control, kPlaceMs);
  design.unused_decisions =
      static_cast<uint32_t>(std::lround(kUnusedMs * 0.001 * control));
}

void follow_place(const Design& design, Place& place, double centre,
                  double left, double right) {
  follow(place.centre_power, centre * centre, design);
  follow(place.fronts_power, std::max(left * left, right * right), design);
}

void find_place(const Design& design, Place& place, double samples) {
  const double centre_db = db_of(place.centre_power);
  const double fronts_db = db_of(place.fronts_power);
  if (centre_db > kUnusedDb && centre_db > fronts_db - kUnusedUnderDb) {
    place.unused = false;
    place.unused_left = design.unused_decisions;
  } else if (fronts_db > kPlayingDb) {
    // A film keeps its centre through a scene without words. A stream that
    // has never used it has nothing to wait for: the count starts at zero.
    if (place.unused_left > 0) {
      --place.unused_left;
    } else {
      place.unused = true;
    }
  }
  const double want = place.unused ? 0.0 : 1.0;
  if (std::fabs(want - place.centre) < 1e-4) {
    // There: exactly, so a film in a centre channel is read as it always was.
    place.centre = want;
    place.centre_step = 0.0;
    return;
  }
  place.centre_step = design.a_place * (want - place.centre) / samples;
}

double k_weight(const Design& design, KHistory& h, double x) {
  const FeqBiquadCoefficients& s = design.k_shelf;
  const double y = s.b0 * x + h.s1;
  h.s1 = s.b1 * x - s.a1 * y + h.s2;
  h.s2 = s.b2 * x - s.a2 * y;
  const FeqBiquadCoefficients& p = design.k_high_pass;
  const double z = p.b0 * y + h.h1;
  h.h1 = p.b1 * y - p.a1 * z + h.h2;
  h.h2 = p.b2 * y - p.a2 * z;
  return z;
}

void listen(const Design& design, Listener& l, double centre, double other_a,
            double other_b, bool surround) {
  const double band = run_biquad(
      design.listen_low_pass, l.centre_lp,
      run_biquad(design.listen_high_pass, l.centre_hp, centre));
  follow(l.centre_power, band * band, design);
  const double over = run_biquad(design.over_voice, l.over_history, centre);
  follow(l.over_power, over * over, design);
  const double a = run_biquad(design.listen_low_pass, l.other_lp[0],
                              run_biquad(design.listen_high_pass,
                                         l.other_hp[0], other_a));
  double other = a * a;
  if (surround) {
    const double b = run_biquad(design.listen_low_pass, l.other_lp[1],
                                run_biquad(design.listen_high_pass,
                                           l.other_hp[1], other_b));
    other = std::max(other, b * b);
  }
  follow(l.other_power, other, design);
}

void listen_whole(const Design& design, Listener& l, double centre) {
  const double band = run_biquad(
      design.listen_low_pass, l.whole_lp,
      run_biquad(design.listen_high_pass, l.whole_hp, centre));
  follow(l.whole_power, band * band, design);
}

void decide(const Design& design, State& state, double clarity, double guard,
            bool ai, double in_centre, double samples) {
  Listener& l = state.listener;
  const double voice_db = db_of(l.centre_power);
  l.fast_db += design.a_fast * (voice_db - l.fast_db);
  l.slow_db += design.a_slow * (voice_db - l.slow_db);
  l.depth_db += design.a_depth * (std::fabs(l.fast_db - l.slow_db) - l.depth_db);
  l.tilt_db += design.a_tilt * ((voice_db - db_of(l.over_power)) - l.tilt_db);
  l.centre_db += design.a_centre *
                 (std::min(voice_db - db_of(l.other_power), kCentreCapDb) -
                  l.centre_db);
  l.share_db += design.a_share *
                (std::max(-60.0, voice_db - db_of(l.whole_power)) - l.share_db);

  const double programme_db = db_of(state.levels.programme);
  const double heard =
      smooth_step(kLevelFromDb, kLevelToDb, l.slow_db) *
      smooth_step(programme_db - kUnderProgrammeFromDb,
                  programme_db - kUnderProgrammeToDb, l.slow_db);
  const double moving = smooth_step(kDepthFromDb, kDepthToDb, l.depth_db);
  // In a centre channel a voice stands alone, with the music in the fronts
  // close under it; between two fronts it has to stand well over the side.
  const double centred =
      in_centre *
          smooth_step(kSurroundCentreFromDb, kSurroundCentreToDb, l.centre_db) +
      (1.0 - in_centre) *
          smooth_step(kStereoCentreFromDb, kStereoCentreToDb, l.centre_db);
  const double raw =
      ai ? moving * heard * smooth_step(kShareFromDb, kShareToDb, l.share_db)
         : moving * heard * smooth_step(kTiltFromDb, kTiltToDb, l.tilt_db) *
               centred;
  if (raw >= l.voice) {
    l.voice += design.a_voice_attack * (raw - l.voice);
    l.hold_left = design.hold_decisions;
  } else if (l.hold_left > 0) {
    --l.hold_left;
  } else {
    l.voice += design.a_voice_release * (raw - l.voice);
  }

  const double part_db = db_of(state.levels.voice);
  const double rest_db = db_of(state.levels.rest);
  if (l.voice > kSpeakingVoice && part_db > kLevelFromDb) {
    if (!state.learnt) {
      state.anchor_db = part_db;
      state.learnt = true;
    } else {
      state.anchor_db += design.a_anchor * (part_db - state.anchor_db);
    }
    state.since_voice = 0;
    if (state.known < 1.0) {
      state.known += design.a_recall * (1.0 - state.known);
      if (state.known > 0.999) state.known = 1.0;
    }
  } else if (state.learnt && programme_db > kPlayingDb) {
    if (state.since_voice < design.forget_decisions) {
      ++state.since_voice;
    } else {
      state.known -= design.a_forget * state.known;
    }
  }
  const double guess = programme_db - kGuessUnderProgrammeDb;
  double anchor = guess;
  double most = kGuessMaxCutDb;
  if (state.learnt) {
    const double voice_level =
        std::max(state.anchor_db, programme_db - kAnchorUnderProgrammeDb);
    // Exactly the level while it counts whole: a film is held as it was.
    anchor = state.known >= 1.0 ? voice_level
                                : guess + state.known * (voice_level - guess);
    most = state.known >= 1.0
               ? FEQ_DIALOGUE_MAX_CUT_DB
               : kGuessMaxCutDb + state.known * (FEQ_DIALOGUE_MAX_CUT_DB -
                                                 kGuessMaxCutDb);
  }
  const double headroom = FEQ_DIALOGUE_HEADROOM_MAX_DB * (1.0 - guard);
  double want_rest = std::min(0.0, anchor + headroom - rest_db);
  // With the model the centre's part is the voice alone: held, it would be
  // the voice under every blast the model let a little of through.
  double want_voice =
      ai ? 0.0
         : std::min(0.0, anchor + headroom + FEQ_DIALOGUE_VOICE_HEADROOM_DB -
                             part_db);
  const double room =
      clarity * (ai ? FEQ_DIALOGUE_AI_ROOM_MAX_DB : FEQ_DIALOGUE_ROOM_MAX_DB) *
      l.voice;
  want_rest = std::max(std::max(want_rest, -most) - room,
                       -FEQ_DIALOGUE_MAX_CUT_DB);
  want_voice = std::max(want_voice, -most);
  if (want_rest > -kSettledDb) want_rest = 0.0;
  if (want_voice > -kSettledDb) want_voice = 0.0;

  Gains& g = state.gains;
  walk(g.rest_db, want_rest, design);
  walk(g.voice_db, want_voice, design);
  glide_gain(g.rest, g.rest_step, g.rest_db, samples);
  glide_gain(g.voice, g.voice_step, g.voice_db, samples);

  state.report_voice = std::max(state.report_voice, static_cast<float>(l.voice));
  state.report_rest_db =
      std::min(state.report_rest_db, static_cast<float>(g.rest_db));
  state.report_voice_db =
      std::min(state.report_voice_db, static_cast<float>(g.voice_db));
}

}  // namespace feq_dialogue_detail
