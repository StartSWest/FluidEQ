/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Dialogue's sound, a sample at a time (`dialogue.h` for what it does,
 * `dialogue_decide.cpp` for its decisions).
 *
 * Every layout comes down to one rule: the voice part P (the mid's voice
 * band in stereo, the whole centre channel in surround, or the voice the
 * model found in that centre) and, on each channel,
 * the channel less what of P it carries:
 *
 *   stereo:    L' = gv P + gr (L - P),    R' = gv P + gr (R - P)
 *   surround:  C' = gv P + gr (C - P),    every other channel gr x
 *   mono:      x' = gv P + gr (x - P)
 *
 * On an output with a centre speaker both of the first two run, each for its
 * share: `Place` says how far the voice is the centre channel's, 0 when that
 * channel is silent and the film is stereo in the fronts, and glides between.
 *
 * so at gv = gr = 1 each channel is itself, whatever P is: the stage moves
 * the balance between the voice and the rest and adds nothing. P is the
 * mid's voice band in stereo because the mid is where a film's voice is,
 * and L - P is then the side plus the mid outside that band, exactly. While
 * both gains rest at unity the stage does not touch a sample.
 */
#include <algorithm>
#include <cmath>
#include <new>

#include "dialogue_internal.h"

using namespace feq_dialogue_detail;
using feq_footsteps_detail::split_low;

namespace {

bool idle(const Gains& g) {
  return g.rest_db == 0.0 && g.voice_db == 0.0 && g.rest == 1.0 &&
         g.voice == 1.0 && g.rest_step == 0.0 && g.voice_step == 0.0;
}

/** The ai switch as it will play: wanted, and the model running. */
void settle_ai(FeqDialogue* d) {
  FeqDenoiseReport report{};
  bool loaded = false;
  if (d->model != nullptr) {
    feq_denoise_report(d->model, &report);
    loaded = report.voice_model_loaded != 0;
  }
  d->ai = d->want_ai.load(std::memory_order_relaxed) != 0 && loaded;
  d->latency = d->ai ? feq_denoise_latency_frames(d->model) : 0;
  if (d->ai) {
    for (auto& line : d->delay) line.assign(d->latency + d->max_frames, 0.0f);
    d->delay_at = 0;
  }
}

void clear_state(FeqDialogue* d, bool forget) {
  const double anchor = d->state.anchor_db;
  const bool learnt = d->state.learnt;
  const double known = d->state.known;
  const uint32_t since_voice = d->state.since_voice;
  d->state = State{};
  if (!forget) {
    d->state.anchor_db = anchor;
    d->state.learnt = learnt;
    d->state.known = known;
    d->state.since_voice = since_voice;
  }
  for (auto& line : d->delay) std::fill(line.begin(), line.end(), 0.0f);
  d->delay_at = 0;
}

}  // namespace

extern "C" {

void feq_dialogue_settings_defaults(FeqDialogueSettings* settings) {
  if (settings == nullptr) return;
  settings->enabled = 0;
  settings->isolate = 0;
  settings->clarity = 0.6;
  settings->guard = 0.8;
  settings->ai = 0;
}

FeqDialogue* feq_dialogue_create(double sample_rate, uint32_t channels,
                                 uint32_t maximum_block_frames) {
  if (!(sample_rate > 0.0) || channels == 0 ||
      channels > FEQ_DIALOGUE_MAX_CHANNELS || maximum_block_frames == 0) {
    return nullptr;
  }
  auto* d = new (std::nothrow) FeqDialogue();
  if (d == nullptr) return nullptr;
  d->rate = sample_rate;
  d->channels = channels;
  d->max_frames = maximum_block_frames;
  design_for(d->design, sample_rate);
  d->delay.resize(channels);
  d->voice_block.assign(maximum_block_frames, 0.0f);
  return d;
}

void feq_dialogue_destroy(FeqDialogue* d) {
  if (d == nullptr) return;
  feq_denoise_destroy(d->model);
  delete d;
}

void feq_dialogue_configure(FeqDialogue* d, const FeqDialogueSettings* s) {
  if (d == nullptr || s == nullptr) return;
  d->clarity.store(std::clamp(s->clarity, 0.0, 1.0), std::memory_order_relaxed);
  d->guard.store(std::clamp(s->guard, 0.0, 1.0), std::memory_order_relaxed);
  d->isolate.store(s->isolate != 0 ? 1 : 0, std::memory_order_relaxed);
  d->want_ai.store(s->ai != 0 ? 1 : 0, std::memory_order_relaxed);
  d->enabled.store(s->enabled != 0 ? 1 : 0, std::memory_order_release);
  // The model's switch is read only when the model is loaded, before the
  // stage is published: its delay cannot change under a playing stream. A
  // rack that turns the model on or off is a new rack, crossed to.
}

void feq_dialogue_set_low_latency(FeqDialogue* d, int low_latency) {
  if (d == nullptr) return;
  d->low_latency = low_latency != 0;
}

void feq_dialogue_set_lfe(FeqDialogue* d, int lfe) {
  if (d == nullptr) return;
  d->lfe.store(lfe >= 0 && static_cast<uint32_t>(lfe) < d->channels ? lfe : -1,
               std::memory_order_relaxed);
}

void feq_dialogue_set_centre(FeqDialogue* d, int centre) {
  if (d == nullptr) return;
  d->centre.store(
      centre >= 2 && static_cast<uint32_t>(centre) < d->channels ? centre : -1,
      std::memory_order_relaxed);
}

int feq_dialogue_load_voice_model(FeqDialogue* d, const char* model_path,
                                  const char* runtime_path) {
  if (d == nullptr) return 0;
  if (model_path == nullptr || runtime_path == nullptr) {
    feq_denoise_destroy(d->model);
    d->model = nullptr;
    settle_ai(d);
    return 0;
  }
  if (d->model == nullptr) {
    d->model = feq_denoise_create(d->rate, 1, d->max_frames);
    if (d->model == nullptr) return 0;
    FeqDenoiseSettings voice{};
    feq_denoise_settings_defaults(&voice);
    voice.enabled = 1;
    voice.isolate = 0;
    voice.hiss.enabled = 0;
    voice.hum.enabled = 0;
    voice.click.enabled = 0;
    voice.voice.enabled = 1;
    voice.voice.amount = 1.0;
    feq_denoise_configure(d->model, &voice);
  }
  // Before the model is loaded: its margin is chosen there.
  feq_denoise_set_low_latency(d->model, d->low_latency ? 1 : 0);
  const int loaded =
      feq_denoise_load_voice_model(d->model, model_path, runtime_path);
  settle_ai(d);
  return loaded != 0 && d->ai ? 1 : 0;
}

uint32_t feq_dialogue_latency_frames(const FeqDialogue* d) {
  return d != nullptr ? d->latency : 0;
}

void feq_dialogue_wake(FeqDialogue* d) {
  if (d != nullptr && d->ai) feq_denoise_wake_workers(d->model);
}

void feq_dialogue_process(FeqDialogue* d, float* const* channels,
                          uint32_t frames) {
  if (d == nullptr || channels == nullptr || frames == 0 ||
      frames > d->max_frames) {
    return;
  }
  State& state = d->state;
  const bool on = d->enabled.load(std::memory_order_acquire) != 0;
  if (!on && !d->ai && idle(state.gains)) return;
  const double clarity = on ? d->clarity.load(std::memory_order_relaxed) : 0.0;
  // Off, nothing is asked: every gain walks back to unity.
  const double guard = on ? d->guard.load(std::memory_order_relaxed) : -1.0;
  const bool isolate = on && d->isolate.load(std::memory_order_relaxed) != 0;
  const int lfe = d->lfe.load(std::memory_order_relaxed);
  const int centre = d->centre.load(std::memory_order_relaxed);
  const uint32_t n = d->channels;
  const bool surround = centre >= 2;
  const bool paired = n >= 2;
  Place& place = state.place;

  // With the model: the centre through it, and every channel held back by
  // the model's latency, so P and the channels it is taken from line up.
  if (d->ai) {
    float* voice = d->voice_block.data();
    const double from = place.fed;
    const double by = (place.centre - from) / static_cast<double>(frames);
    for (uint32_t i = 0; i < frames; ++i) {
      const double w = surround ? from + by * (i + 1) : 0.0;
      const double mid =
          paired ? 0.5 * (static_cast<double>(channels[0][i]) + channels[1][i])
                 : channels[0][i];
      voice[i] = static_cast<float>(
          surround ? w * channels[centre][i] + (1.0 - w) * mid : mid);
    }
    place.fed = place.centre;
    float* const one[1] = {voice};
    feq_denoise_process(d->model, one, frames);
    const uint32_t ring = d->latency + d->max_frames;
    for (uint32_t c = 0; c < n; ++c) {
      float* line = d->delay[c].data();
      float* x = channels[c];
      for (uint32_t i = 0; i < frames; ++i) {
        const uint32_t write = (d->delay_at + i) % ring;
        line[write] = x[i];
        x[i] = line[(write + ring - d->latency) % ring];
      }
    }
    d->delay_at = (d->delay_at + frames) % ring;
  }

  const Design& design = d->design;
  Levels& levels = state.levels;
  for (uint32_t i = 0; i < frames; ++i) {
    // How far the voice is the centre channel's: always none without one.
    double w = 0.0;
    if (surround) {
      follow_place(design, place, channels[centre][i], channels[0][i],
                   channels[1][i]);
      place.centre += place.centre_step;
      w = place.centre;
    }
    const double mid =
        paired ? 0.5 * (static_cast<double>(channels[0][i]) + channels[1][i])
               : channels[0][i];
    const double whole = w == 0.0 ? mid : w * channels[centre][i] + (1.0 - w) * mid;
    // The voice as the centre channel carries it, and as each front does.
    double in_centre = 0.0;
    double in_fronts = 0.0;
    double part = 0.0;
    if (d->ai) {
      part = d->voice_block[i];
      listen(design, state.listener, part, 0.0, 0.0, false);
      listen_whole(design, state.listener, whole);
      in_centre = w * part;
      in_fronts = (1.0 - w) * part;
    } else {
      if (w > 0.0) {
        // The centre channel is the film's dialogue channel: all of it is
        // the voice's, its fundamental and its sibilance included. Split, a
        // blast in the fronts took the voice's own low and top down with it
        // (2.5 dB of the line, `dialogue_test.cpp`).
        in_centre = w * channels[centre][i];
      }
      if (w < 1.0) {
        const double low = split_low(design.split_low_c, state.split.low, mid);
        in_fronts = (1.0 - w) *
                    split_low(design.split_high_c, state.split.high, mid - low);
      }
      part = in_centre + in_fronts;
      const double side =
          paired ? 0.5 * (static_cast<double>(channels[0][i]) - channels[1][i])
                 : 0.0;
      if (w == 0.0) {
        listen(design, state.listener, whole, side, 0.0, false);
      } else {
        listen(design, state.listener, whole,
               w * channels[0][i] + (1.0 - w) * side, w * channels[1][i], true);
      }
    }
    // What of the voice a channel carries.
    const auto carried = [&](uint32_t c) {
      return surround && static_cast<int>(c) == centre ? in_centre
             : c < 2                                   ? in_fronts
                                                       : 0.0;
    };

    // The levels the guard compares: the voice part where it is heard, and
    // the rest of every channel, K-weighted, as a pair of ears hears them.
    const double kv = k_weight(design, levels.voice_k, part);
    double rest_power = 0.0;
    for (uint32_t c = 0; c < n; ++c) {
      if (static_cast<int>(c) == lfe) continue;
      const double r = channels[c][i] - carried(c);
      const double kr = k_weight(design, levels.rest_k[c], r);
      rest_power += kr * kr;
    }
    const double ears = paired ? 0.5 : 1.0;
    const double voice_power = kv * kv * (1.0 - 0.5 * w);
    levels.voice += design.a_level * (voice_power - levels.voice);
    levels.rest += design.a_level * (rest_power * ears - levels.rest);
    levels.programme += design.a_programme *
                        (voice_power + rest_power * ears - levels.programme);

    if (state.until_decision == 0) {
      const auto samples = static_cast<double>(design.decision_samples);
      if (surround) find_place(design, place, samples);
      decide(design, state, clarity, guard, d->ai, w, samples);
      state.until_decision = design.decision_samples;
    }
    --state.until_decision;

    Gains& g = state.gains;
    if (!isolate && idle(g)) continue;
    g.rest += g.rest_step;
    g.voice += g.voice_step;
    const double gv = g.voice;
    const double gr = isolate ? 0.0 : g.rest;
    for (uint32_t c = 0; c < n; ++c) {
      const double x = channels[c][i];
      const double p = carried(c);
      channels[c][i] = static_cast<float>(gv * p + gr * (x - p));
    }
  }
}

int feq_dialogue_carries(const FeqDialogue* prepared,
                         const FeqDialogue* previous) {
  if (prepared == nullptr || previous == nullptr) return prepared == previous;
  if (prepared->rate != previous->rate ||
      prepared->channels != previous->channels || prepared->ai != previous->ai ||
      prepared->latency != previous->latency) {
    return 0;
  }
  return !prepared->ai ||
         feq_denoise_can_transfer_state(prepared->model, previous->model) != 0;
}

void feq_dialogue_transfer(FeqDialogue* prepared, FeqDialogue* previous) {
  if (prepared == nullptr || previous == nullptr ||
      prepared->rate != previous->rate ||
      prepared->channels != previous->channels) {
    return;
  }
  prepared->state = previous->state;
  if (prepared->ai && previous->ai && prepared->latency == previous->latency &&
      feq_denoise_transfer_state(prepared->model, previous->model) != 0) {
    prepared->delay.swap(previous->delay);
    prepared->delay_at = previous->delay_at;
  } else if (prepared->ai != previous->ai) {
    // A different delay is a different stage: its decisions carry over, its
    // histories through the model cannot.
    prepared->state.listener = Listener{};
  }
}

void feq_dialogue_reset(FeqDialogue* d, int forget) {
  if (d == nullptr) return;
  clear_state(d, forget != 0);
  if (d->model != nullptr) feq_denoise_reset(d->model);
}

void feq_dialogue_restart(FeqDialogue* d) {
  if (d != nullptr) clear_state(d, true);
}

void feq_dialogue_block_report(FeqDialogue* d, FeqDialogueReport* out) {
  if (d == nullptr || out == nullptr) return;
  State& s = d->state;
  out->voice = s.report_voice;
  out->anchor_db =
      s.learnt ? static_cast<float>(s.anchor_db) : static_cast<float>(kFloorDb);
  out->rest_db = s.report_rest_db;
  out->voice_part_db = s.report_voice_db;
  out->ai_active = d->ai ? 1 : 0;
  s.report_voice = 0.0f;
  s.report_rest_db = 0.0f;
  s.report_voice_db = 0.0f;
}

}  // extern "C"
