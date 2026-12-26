/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Dialogue in the rack: after the restoration and the De-esser, before the
 * Exciter and everything after it.
 *
 * After the restoration because a film's hiss or hum is not part of its
 * voice. Before the Exciter, Bass Forge, the EQs and the Room because the
 * stage hears the film as it was mixed: a voice is found in the centre, and
 * a blast is held against the voice, before anything makes harmonics of
 * either, lifts one more than the other, or folds the speakers round a head.
 * Before the level stages, which then hold a mix whose voice already stands
 * over the rest.
 */
#include "chain_internal.h"

namespace {

/** The room's speaker that is the centre: FL, FR, then FC (`room.h`). */
constexpr int kCentreSpeaker = 2;

}  // namespace

void chain_apply_dialogue_layout(FeqChain* chain) {
  int centre = -1;
  for (uint32_t channel = 0; channel < chain->channels; ++channel) {
    if (chain->room_speakers[channel] == kCentreSpeaker) {
      centre = static_cast<int>(channel);
    }
  }
  feq_dialogue_set_lfe(chain->dialogue, chain->lfe_channel);
  feq_dialogue_set_centre(chain->dialogue, centre);
}

void chain_process_dialogue(FeqChain* chain, float* const* channels,
                            uint32_t frames) {
  feq_dialogue_process(chain->dialogue, channels, frames);
}
