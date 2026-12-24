/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * One stage's delay moved, and only that stage plays both ways.
 *
 * A filter switched on or off, its look-ahead moved or the Equaliser's phase
 * changed makes the rack delay the sound by another amount, so its histories
 * cannot simply be handed on: the first sample out would be some other
 * moment of the music. Both hosts used to answer with two whole racks, the
 * one playing and the new one filling from silence beside it, until the new
 * one had filled and could be crossed to. With every filter on that is twice
 * the work for a tenth to a third of a second, 4.7 to 5.9 ms of every 10 ms
 * block on a performance core where one rack is 2.4 (2026-12-23), which is
 * what a slower processor has no room for.
 *
 * Every other stage is the same in both racks, and what it holds is the same
 * music. So the new rack takes all of it, as an edit that keeps the delay
 * does, and only the stage that moved plays twice: as the rack before had it,
 * which is what is heard, and as the new one has it, filling from the same
 * input. Once the new one's own delay and `kSettleSeconds` have passed the
 * sound crosses from one to the other at that stage's output, and everything
 * after it hears one sound the whole time and never starts again.
 *
 * Only for a switch of one stage. Anything that moves two delays, or changes
 * anything else in the same edit, is a new sound rather than a switch: its
 * parts have to change together, and the hosts go on crossing the whole rack.
 */
#include "chain_internal.h"

#include <algorithm>
#include <cmath>

namespace {

constexpr double kPi = 3.14159265358979323846;

/**
 * The hosts' own two times (`Graph::start_crossing`, `ChainExchange`): what a
 * stage started from silence needs for the transient of the music arriving to
 * die out of its filters, and how long two versions of it overlap.
 */
constexpr double kSettleSeconds = 0.04;
constexpr double kFadeSeconds = 0.03;

uint32_t frames_of(double seconds, double rate) {
  return std::max<uint32_t>(1u, static_cast<uint32_t>(std::lround(seconds * rate)));
}

/** The stage on one rack, exactly as that rack plays it on its own. */
void play(FeqChain* chain, ChainStage stage, float* const* channels,
          uint32_t frames) {
  switch (stage) {
    case ChainStage::kRestoration:
      feq_denoise_process(chain->denoise, channels, frames);
      // The restoration works on the front pair and delays it by its modules;
      // the channels beyond the pair are held back by the same amount here, so
      // the exciter and everything after it see all of them in step.
      chain_process_denoise_align(chain, channels, frames);
      return;
    case ChainStage::kDeesser:
      chain_process_deesser(chain, channels, frames);
      return;
    case ChainStage::kDialogue:
      chain_process_dialogue(chain, channels, frames);
      return;
    case ChainStage::kEq:
      chain_process_eq(chain, channels, frames);
      return;
    case ChainStage::kBassPunch:
      chain_process_bass_punch(chain, channels, frames);
      return;
    case ChainStage::kRoom:
      feq_room_process(chain->room, channels, frames);
      return;
    case ChainStage::kMaximizer:
      chain_process_maximizer(chain, channels, frames);
      return;
    case ChainStage::kNone:
      return;
  }
}

/** The one stage whose delay differs, or none: no stage, two, or one that
 * holds a level and so belongs to the whole rack's crossing. */
ChainStage stage_that_moved(const FeqChain* prepared, const FeqChain* previous) {
  FeqChainLatencyParts now{};
  FeqChainLatencyParts then{};
  feq_chain_latency_parts(prepared, &now);
  feq_chain_latency_parts(previous, &then);
  // The Normalizer's and the Master's look-aheads come and go with the level
  // they hold. A level let go of is the whole rack's to do
  // (`feq_chain_retire_leveling`), before anything of the new one is heard.
  if (now.leveler != then.leveler || now.headroom != then.headroom) {
    return ChainStage::kNone;
  }
  const struct {
    ChainStage stage;
    bool moved;
  } each[] = {
      {ChainStage::kRestoration, now.restoration != then.restoration},
      {ChainStage::kDeesser, now.deesser != then.deesser},
      {ChainStage::kDialogue, now.dialogue != then.dialogue},
      {ChainStage::kEq, now.eq != then.eq},
      {ChainStage::kBassPunch, now.bass_punch != then.bass_punch},
      {ChainStage::kRoom, now.room != then.room},
      {ChainStage::kMaximizer, now.maximizer != then.maximizer},
  };
  ChainStage found = ChainStage::kNone;
  for (const auto& one : each) {
    if (!one.moved) {
      continue;
    }
    if (found != ChainStage::kNone) {
      return ChainStage::kNone;
    }
    found = one.stage;
  }
  return found;
}

/** Whether the two racks are set alike in everything but that stage. */
bool only_that_stage_changed(ChainStage stage, const FeqChainSettings& now,
                             const FeqChainSettings& then) {
  FeqChainSettings asked = then;
  switch (stage) {
    case ChainStage::kRestoration:
      asked.denoise = now.denoise;
      break;
    case ChainStage::kDeesser:
      asked.deesser = now.deesser;
      break;
    case ChainStage::kDialogue:
      asked.dialogue = now.dialogue;
      break;
    case ChainStage::kEq:
      asked.eq = now.eq;
      break;
    case ChainStage::kBassPunch:
      asked.bass_punch = now.bass_punch;
      break;
    case ChainStage::kRoom:
      asked.room = now.room;
      break;
    case ChainStage::kMaximizer:
      asked.maximizer = now.maximizer;
      break;
    case ChainStage::kNone:
      return false;
  }
  return asked == now;
}

/** Whether a stage next to the one that moved would not stay as it is. */
bool a_neighbour_follows(ChainStage stage, const FeqChain* prepared,
                         const FeqChain* previous) {
  const FeqChainSettings& now = prepared->settings;
  if (stage == ChainStage::kRestoration) {
    // A mic's gate hears the voice the cleaner's delay ahead of the block it
    // turns down, so it is part of the switch.
    return now.voice.enabled != 0;
  }
  if (now.denoise.enabled != 0 &&
      feq_denoise_can_transfer_state(prepared->denoise, previous->denoise) == 0) {
    // A restoration that would start again in the middle of the music.
    return true;
  }
  return stage != ChainStage::kDialogue &&
         feq_dialogue_carries(prepared->dialogue, previous->dialogue) == 0;
}

/** Whether Dimension steps aside for this rack's Room (`feq_room_position_protected`). */
bool dimension_steps_aside(const FeqChain* chain) {
  return feq_chain_room_active(chain) != 0 &&
         chain->settings.room.preserve_position != 0;
}

/** A level on its way down after its stage was switched off. */
bool letting_a_level_go(const FeqChain* chain) {
  return chain->release_source_gain || chain->release_master_gain ||
         chain->retiring_source_level || chain->retiring_master_level;
}

uint32_t stage_delay(const FeqChain* chain, ChainStage stage) {
  FeqChainLatencyParts parts{};
  feq_chain_latency_parts(chain, &parts);
  switch (stage) {
    case ChainStage::kRestoration:
      return parts.restoration;
    case ChainStage::kDeesser:
      return parts.deesser;
    case ChainStage::kDialogue:
      return parts.dialogue;
    case ChainStage::kEq:
      return parts.eq;
    case ChainStage::kBassPunch:
      return parts.bass_punch;
    case ChainStage::kRoom:
      return parts.room;
    case ChainStage::kMaximizer:
      return parts.maximizer;
    case ChainStage::kNone:
      break;
  }
  return 0;
}

}  // namespace

void chain_crossing_allocate(FeqChain* chain) {
  for (uint32_t channel = 0; channel < chain->channels; ++channel) {
    chain->crossing.before[channel].assign(chain->max_frames, 0.0f);
    chain->crossing.planes[channel] = chain->crossing.before[channel].data();
  }
}

void chain_play_stage(FeqChain* chain, ChainStage stage, float* const* channels,
                      uint32_t frames) {
  ChainStageCrossing& crossing = chain->crossing;
  if (crossing.from == nullptr || crossing.stage != stage) {
    play(chain, stage, channels, frames);
    return;
  }
  for (uint32_t channel = 0; channel < chain->channels; ++channel) {
    std::copy_n(channels[channel], frames, crossing.planes[channel]);
  }
  play(crossing.from, stage, crossing.planes, frames);
  play(chain, stage, channels, frames);
  if (crossing.with_dimension) {
    chain_process_dimension(crossing.from, crossing.planes, frames);
    chain_process_dimension(chain, channels, frames);
  }
  const uint64_t fade_until = crossing.prime + crossing.fade;
  for (uint32_t channel = 0; channel < chain->channels; ++channel) {
    float* const own = channels[channel];
    const float* const before = crossing.planes[channel];
    for (uint32_t at = 0; at < frames; ++at) {
      const uint64_t position = crossing.elapsed + at;
      if (position < crossing.prime) {
        own[at] = before[at];
        continue;
      }
      if (position >= fade_until) {
        break;  // The rest of the block is the new stage alone.
      }
      const double weight =
          0.5 - 0.5 * std::cos(kPi * static_cast<double>(position - crossing.prime) /
                               static_cast<double>(crossing.fade));
      const double from = static_cast<double>(before[at]);
      own[at] = static_cast<float>(
          from + weight * (static_cast<double>(own[at]) - from));
    }
  }
  crossing.elapsed += frames;
  if (crossing.elapsed >= fade_until) {
    chain_crossing_stop(chain);
  }
}

void chain_play_room_and_dimension(FeqChain* chain, float* const* channels,
                                   uint32_t frames) {
  // Asked first: the crossing may end in this very block.
  const bool as_one = chain->crossing.with_dimension;
  chain_play_stage(chain, ChainStage::kRoom, channels, frames);
  if (!as_one) {
    chain_process_dimension(chain, channels, frames);
  }
}

void chain_crossing_stop(FeqChain* chain) {
  chain->crossing.from = nullptr;
  chain->crossing.stage = ChainStage::kNone;
  chain->crossing.with_dimension = false;
}

extern "C" {

int feq_chain_transfer_crossing(FeqChain* prepared, FeqChain* previous) {
  if (!chain_accepts(prepared, previous) || prepared->settings.enabled == 0 ||
      previous->settings.enabled == 0 || previous->rest_frames > 0 ||
      letting_a_level_go(previous)) {
    return 0;
  }
  const ChainStage stage = stage_that_moved(prepared, previous);
  if (stage == ChainStage::kNone ||
      !only_that_stage_changed(stage, prepared->settings, previous->settings) ||
      a_neighbour_follows(stage, prepared, previous)) {
    return 0;
  }
  const bool with_dimension =
      stage == ChainStage::kRoom && prepared->settings.dimension.enabled != 0 &&
      dimension_steps_aside(prepared) != dimension_steps_aside(previous);
  chain_carry_over(prepared, previous, stage, with_dimension);
  // Only the new rack writes what the window reads from here on.
  previous->meters = nullptr;
  ChainStageCrossing& crossing = prepared->crossing;
  crossing.from = previous;
  crossing.stage = stage;
  crossing.with_dimension = with_dimension;
  crossing.elapsed = 0;
  crossing.prime = static_cast<uint64_t>(stage_delay(prepared, stage)) +
                   frames_of(kSettleSeconds, prepared->sample_rate);
  crossing.fade = frames_of(kFadeSeconds, prepared->sample_rate);
  return 1;
}

int feq_chain_crossing(const FeqChain* chain) {
  return chain != nullptr && chain->crossing.from != nullptr ? 1 : 0;
}

uint32_t feq_chain_crossing_unheard_frames(const FeqChain* chain) {
  if (feq_chain_crossing(chain) == 0 ||
      chain->crossing.elapsed >= chain->crossing.prime) {
    return 0;
  }
  return static_cast<uint32_t>(chain->crossing.prime - chain->crossing.elapsed);
}

void feq_chain_end_crossing(FeqChain* chain) {
  if (chain != nullptr) {
    chain_crossing_stop(chain);
  }
}

}  // extern "C"
