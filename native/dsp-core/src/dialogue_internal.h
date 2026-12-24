/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Dialogue's insides, shared by the stage (`dialogue.cpp`: the sound, a
 * sample at a time, and its voice model) and its decisions
 * (`dialogue_decide.cpp`: once a millisecond, where the voice is and how far
 * the rest steps back). The filters and curves are the Game filter's
 * (`game_parts.h`), which already hears a voice in a centre.
 */
#ifndef FLUIDEQ_DIALOGUE_INTERNAL_H
#define FLUIDEQ_DIALOGUE_INTERNAL_H

#include <atomic>
#include <cstdint>
#include <vector>

#include "fluideq/biquad.h"
#include "fluideq/denoise.h"
#include "fluideq/dialogue.h"
#include "game_parts.h"

namespace feq_dialogue_detail {

using feq_footsteps_detail::AllPassHistory;
using feq_footsteps_detail::Biquad;
using feq_footsteps_detail::BiquadHistory;

/** Decisions a second, whatever the rate. */
constexpr double kControlHz = 1000.0;
constexpr double kFloorDb = -120.0;

/** Everything made once from the rate. */
struct Design {
  uint32_t decision_samples = 48;
  /** The voice band the parts are split at: 250 Hz and 4 kHz. */
  double split_low_c = 0.0;
  double split_high_c = 0.0;
  /** Where a voice is listened for: 250 Hz - 3.5 kHz, and over 5 kHz. */
  Biquad listen_high_pass;
  Biquad listen_low_pass;
  Biquad over_voice;
  /** BS.1770's K-weighting, for every level the guard compares. */
  FeqBiquadCoefficients k_shelf{};
  FeqBiquadCoefficients k_high_pass{};
  // Per sample.
  double a_power_attack = 0.0;
  double a_power_release = 0.0;
  double a_level = 0.0;
  double a_programme = 0.0;
  // Per decision.
  double a_fast = 0.0;
  double a_slow = 0.0;
  double a_depth = 0.0;
  double a_tilt = 0.0;
  double a_centre = 0.0;
  double a_share = 0.0;
  double a_voice_attack = 0.0;
  double a_voice_release = 0.0;
  uint32_t hold_decisions = 0;
  double a_anchor = 0.0;
  double a_gain_attack = 0.0;
  double a_gain_release = 0.0;
  double a_place = 0.0;
  uint32_t unused_decisions = 0;
  uint32_t forget_decisions = 0;
  double a_forget = 0.0;
  double a_recall = 0.0;
};

/** A K-weighting pair's histories for one signal. */
struct KHistory {
  double s1 = 0.0, s2 = 0.0, h1 = 0.0, h2 = 0.0;
};

/** The voice detector's readings, on the centre and what it stands over. */
struct Listener {
  BiquadHistory centre_hp, centre_lp;
  BiquadHistory other_hp[2], other_lp[2];
  BiquadHistory over_history;
  BiquadHistory whole_hp, whole_lp;
  double centre_power = 0.0;
  double other_power = 0.0;
  double over_power = 0.0;
  /** The centre as it came, in the same band: what the model's voice is a
   * share of. */
  double whole_power = 0.0;
  double fast_db = kFloorDb;
  double slow_db = kFloorDb;
  double depth_db = 0.0;
  double tilt_db = 0.0;
  double centre_db = 0.0;
  double share_db = -60.0;
  /** 0 to 1, held through the gaps between words. */
  double voice = 0.0;
  uint32_t hold_left = 0;
};

/** The K-weighted levels the guard compares, mean square. */
struct Levels {
  KHistory voice_k;
  KHistory rest_k[FEQ_DIALOGUE_MAX_CHANNELS];
  double voice = 0.0;
  double rest = 0.0;
  double programme = 0.0;
};

struct Gains {
  /** Where each part's gain is going, dB, never positive. */
  double rest_db = 0.0;
  double voice_db = 0.0;
  double rest = 1.0;
  double rest_step = 0.0;
  double voice = 1.0;
  double voice_step = 0.0;
};

/** The voice band split out of the centre. */
struct Split {
  AllPassHistory low;
  AllPassHistory high;
};

/**
 * Which channels the voice is in, on an output with a centre speaker: 1, the
 * centre channel's; 0, between the two fronts, as in stereo. A stereo film
 * on a 5.1 output leaves the centre silent, and read as surround it had no
 * voice to find: everything was held against a guess, some 6 dB down.
 */
struct Place {
  double centre = 1.0;
  double centre_step = 0.0;
  double centre_power = 0.0;
  double fronts_power = 0.0;
  /** Decisions left before a silent centre is taken as unused. */
  uint32_t unused_left = 0;
  bool unused = false;
  /** What the voice model was last fed, glided to across a block. */
  double fed = 1.0;
};

struct State {
  Listener listener;
  Place place;
  Levels levels;
  Gains gains;
  Split split;
  /** The voice's learnt level, K-weighted dB; meaningful once `learnt`. */
  double anchor_db = kFloorDb;
  bool learnt = false;
  /** How far that level still counts: 1 in a film, 0 once no voice has been
   * heard for so long that what plays is no film. */
  double known = 1.0;
  /** Decisions since a voice last spoke, while something plays. */
  uint32_t since_voice = 0;
  uint32_t until_decision = 0;
  /** What the report takes. */
  float report_voice = 0.0f;
  float report_rest_db = 0.0f;
  float report_voice_db = 0.0f;
};

}  // namespace feq_dialogue_detail

struct FeqDialogue {
  double rate = 48000.0;
  uint32_t channels = 2;
  uint32_t max_frames = 0;
  feq_dialogue_detail::Design design;
  feq_dialogue_detail::State state;

  // The dials, written by the control thread, read once a block.
  std::atomic<int> enabled{0};
  std::atomic<int> isolate{0};
  std::atomic<double> clarity{0.0};
  std::atomic<double> guard{0.0};
  std::atomic<int> want_ai{0};
  /** Game mode, as it was when the model was loaded. CONTROL thread. */
  bool low_latency = false;
  std::atomic<int> lfe{-1};
  std::atomic<int> centre{-1};

  /**
   * The voice model: the restoration's voice cleaner, made for this stage
   * alone and run on the centre (one channel). `ai` is fixed before the
   * stage is published (the latency it adds cannot change under a playing
   * stream); with it the sound is held back by `latency` frames.
   */
  FeqDenoise* model = nullptr;
  bool ai = false;
  uint32_t latency = 0;
  /** Each channel's delay line while the model runs, and its write head. */
  std::vector<std::vector<float>> delay;
  uint32_t delay_at = 0;
  /** The centre through the model, one block. */
  std::vector<float> voice_block;
  std::vector<float> scratch[FEQ_DIALOGUE_MAX_CHANNELS];
};

namespace feq_dialogue_detail {

void design_for(Design& design, double rate);

/** One sample of the centre and its fellows, before anything is decided. */
void listen(const Design& design, Listener& listener, double centre,
            double other_a, double other_b, bool surround);

/** One sample of the centre and the two fronts, for `find_place`. */
void follow_place(const Design& design, Place& place, double centre,
                  double left, double right);

/** Where the voice is over the next decision (`Place`). */
void find_place(const Design& design, Place& place, double samples);

/** With the model: the centre as it came, which its voice is a share of. */
void listen_whole(const Design& design, Listener& listener, double centre);

/**
 * Where the gains go over the next decision, from the levels and the
 * listener. `ai`: the voice is the model's, and the centre is not tested.
 * `in_centre`: how far the voice is the centre channel's (`Place`).
 */
void decide(const Design& design, State& state, double clarity, double guard,
            bool ai, double in_centre, double samples);

/** One K-weighted sample through a pair's history. */
double k_weight(const Design& design, KHistory& history, double x);

}  // namespace feq_dialogue_detail

#endif  // FLUIDEQ_DIALOGUE_INTERNAL_H
