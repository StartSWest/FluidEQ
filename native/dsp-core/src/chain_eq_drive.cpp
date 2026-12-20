/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

#include "chain_internal.h"

#include <algorithm>

/**
 * The Equaliser's Saturation in the chain: the stage's drive and every
 * band's own (`drive.h`), after the bands, in the round trip the Fuzz had.
 *
 * All of them are added to ONE sound, the EQ's output, in parallel: a band
 * driven beside the stage is not driven by it, and the stage does not drive
 * what a band made. Each adds only what its curve did to its own region, so
 * what no drive touches passes through the round trip alone, which the rack
 * already counts (`chain_eq_latency_frames`).
 *
 * A band's drive takes its region from the EQ's output rather than its
 * input, so a band's own boost pushes its drive harder, as a console's EQ
 * driven into its line stage does.
 */

bool chain_eq_drive_running(const FeqChain* chain) {
  const FeqChainEqSettings& eq = chain->settings.eq;
  if (eq.fuzz_amount > 0.0) {
    return true;
  }
  const uint32_t count = std::min<uint32_t>(eq.band_count,
                                            FEQ_CHAIN_MAX_EQ_BANDS);
  for (uint32_t index = 0; index < count; ++index) {
    if (eq.bands[index].enabled != 0 && eq.bands[index].drive > 0.0) {
      return true;
    }
  }
  return false;
}

void chain_eq_build_drive(const FeqChain* chain,
                          FeqChain::ChainCoefficients& built) {
  const FeqChainEqSettings& eq = chain->settings.eq;
  // At the rate the drive runs at: inside the round trip, not the stream's.
  const double rate =
      chain->sample_rate * static_cast<double>(chain_eq_colour_factor(chain));
  feq_drive_set_stage(&built.drive_stage, eq.fuzz_amount, rate);
  const uint32_t count = std::min<uint32_t>(eq.band_count,
                                            FEQ_CHAIN_MAX_EQ_BANDS);
  for (uint32_t index = 0; index < FEQ_CHAIN_MAX_EQ_BANDS; ++index) {
    const bool live = index < count && eq.bands[index].enabled != 0;
    if (!live) {
      // Off, but with the rate's glide: a band switched off or removed
      // fades its drive out rather than stopping it on a sample.
      feq_drive_set_band(&built.drive_bands[index], 0.0, FEQ_FILTER_PK,
                         1000.0, 1.0, rate);
      built.drive_ears[index] = 0;
      continue;
    }
    const FeqChainEqBand& band = eq.bands[index];
    feq_drive_set_band(&built.drive_bands[index], band.drive, band.type,
                       band.frequency, band.quality, rate);
    built.drive_ears[index] = chain_band_ear(chain, band);
  }
}

void chain_eq_drive(FeqChain* chain, float* target, uint32_t frames,
                    uint32_t slot_index, uint32_t channel) {
  if (!chain->slots[slot_index].drive) {
    return;
  }
  ChainDriveBus& bus = *chain->slots[slot_index].drive;
  const FeqChain::ChainCoefficients& set = *chain->active;
  const uint32_t factor = chain_eq_colour_factor(chain);
  float* oversampled = chain->drive_oversampled.data();
  feq_oversample_up(&bus.oversampler, target, oversampled, frames, factor,
                    chain->drive_middle.data());

  if (bus.generation != set.eq_generation) {
    // A new set: every path goes on from where its region stood, on the
    // new set's curve (`feq_drive_seat`).
    feq_drive_seat(&set.drive_stage, &bus.stage);
    for (uint32_t index = 0; index < FEQ_CHAIN_MAX_EQ_BANDS; ++index) {
      feq_drive_seat(&set.drive_bands[index], &bus.bands[index]);
    }
    bus.generation = set.eq_generation;
  }

  // The bands heard on this channel that add anything, once a block.
  uint32_t heard[FEQ_CHAIN_MAX_EQ_BANDS];
  uint32_t heard_count = 0;
  for (uint32_t index = 0; index < FEQ_CHAIN_MAX_EQ_BANDS; ++index) {
    if (chain_ear_on_channel(set.drive_ears[index], channel) &&
        feq_drive_audible(&set.drive_bands[index], &bus.bands[index]) != 0) {
      heard[heard_count] = index;
      heard_count += 1;
    }
  }
  const bool stage = feq_drive_audible(&set.drive_stage, &bus.stage) != 0;

  const uint32_t total = frames * factor;
  for (uint32_t at = 0; at < total; ++at) {
    const double input = static_cast<double>(oversampled[at]);
    double output = input;
    if (stage) {
      output += feq_drive_added(&set.drive_stage, &bus.stage, input);
    }
    for (uint32_t one = 0; one < heard_count; ++one) {
      const uint32_t index = heard[one];
      output += feq_drive_added(&set.drive_bands[index], &bus.bands[index],
                                input);
    }
    oversampled[at] = static_cast<float>(output);
  }

  feq_oversample_down(&bus.oversampler, oversampled, target, frames, factor,
                      chain->drive_middle.data());
}
