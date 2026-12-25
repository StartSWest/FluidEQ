/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

#include "chain_internal.h"
#include "normalizer_gain.h"
#include "fluideq/room_recording.h"

#include <algorithm>
#include <cmath>
#include <cstring>

// The live normalizer is created with the chain's channel count and applies
// its one gain to every channel it was given; a chain wider than it takes
// would come up with no leveling at all, silently.
static_assert(FEQ_CHAIN_MAX_CHANNELS <= FEQ_LIVE_NORMALIZER_MAX_CHANNELS,
              "the live normalizer must take a full chain's channels");

namespace {

constexpr uint32_t kMaxOversample = 4;

void resize_slot(ChainEqSlot& slot, uint32_t frames, uint32_t latency) {
  slot.input.assign(frames, 0.0f);
  slot.delayed_input.assign(frames, 0.0f);
  slot.isolate_oversampled.assign(
      static_cast<size_t>(frames) * kMaxOversample, 0.0f);
  slot.bypass_line.assign(static_cast<size_t>(latency) + 1, 0.0f);
  slot.isolate_line.assign(static_cast<size_t>(latency) + 1, 0.0f);
  feq_delay_line_init(&slot.bypass_delay, slot.bypass_line.data(),
                      latency + 1, latency);
  feq_delay_line_init(&slot.isolate_delay, slot.isolate_line.data(),
                      latency + 1, latency);
  feq_biquad_reset(&slot.subsonic);
  feq_oversampler_reset(&slot.eq_oversampler);
  feq_oversampler_reset(&slot.isolate_oversampler);
  feq_oversampler_reset(&slot.isolate_colour_oversampler);
  slot.drive = std::make_unique<ChainDriveBus>();
}

/** The look-ahead the dial is asking for, in samples, inside the ring. */
uint32_t maximizer_look_ahead_samples(const FeqChain* chain) {
  // The Maximizer off: with nothing to limit it holds nothing back. It
  // still runs on the audio as it passes — the preset's curve goes on and
  // comes off around it, and a reduction it was holding lets go over its
  // release — at no delay (`chain_bass_punch_idle` has the rule).
  if (chain->settings.maximizer.enabled == 0) {
    return 0u;
  }
  const double asked = chain->settings.maximizer.look_ahead_ms;
  const double capped =
      asked > kMaximizerMaxLookAheadMs ? kMaximizerMaxLookAheadMs : asked;
  const double samples = std::floor((capped / 1000.0) * chain->sample_rate +
                                    0.5);
  return samples < 1.0 ? 1u : static_cast<uint32_t>(samples);
}

/**
 * Build the Maximizer's limiter once, at the largest look-ahead the dial has.
 *
 * Only ever called while the device is stopped — `rebuild_chain_and_player`
 * negotiates the rate, builds, and only then lets a callback in. Sizing this
 * from the CURRENT look-ahead instead meant every step of that dial resized
 * the ring from the command thread while the audio thread was reading it: the
 * old buffer freed under it, the new one full of zeros. One step emitted a
 * hole of silence as long as the look-ahead, and a drag emitted a run of them.
 */
void allocate_maximizer(FeqChain* chain) {
  const uint32_t largest = static_cast<uint32_t>(std::floor(
      (kMaximizerMaxLookAheadMs / 1000.0) * chain->sample_rate + 0.5));
  const uint32_t capacity = (largest < 1u ? 1u : largest) + 1;
  chain->maximizer_detectors.assign(chain->channels, FeqTruePeak{});
  chain->maximizer_reduction.assign(capacity, 0.0f);
  chain->maximizer_delay_pointers.assign(chain->channels, nullptr);
  for (uint32_t channel = 0; channel < chain->channels; ++channel) {
    chain->maximizer_delay[channel].assign(capacity, 0.0f);
    chain->maximizer_delay_pointers[channel] =
        chain->maximizer_delay[channel].data();
  }
  feq_linked_limiter_init(
      &chain->maximizer, chain->maximizer_detectors.data(),
      chain->maximizer_delay_pointers.data(), chain->maximizer_reduction.data(),
      chain->channels, capacity,
      feq_oversample_factor_for_sample_rate(chain->sample_rate));
  chain->maximizer_look_ahead = maximizer_look_ahead_samples(chain);
  feq_linked_limiter_set_look_ahead(&chain->maximizer,
                                    chain->maximizer_look_ahead);
}

/**
 * Point the limiter at a different distance inside the ring it already has.
 *
 * One integer, and the audio in the delay is left exactly where it is. Moving
 * it splices the read cursor by the difference — a tenth of a millisecond per
 * step of the dial, against the twenty milliseconds of silence a resize used
 * to produce.
 */
void apply_maximizer_look_ahead(FeqChain* chain) {
  if (chain->maximizer.delay == nullptr) {
    return;
  }
  const uint32_t look_ahead = maximizer_look_ahead_samples(chain);
  if (look_ahead != chain->maximizer_look_ahead) {
    chain->maximizer_look_ahead = look_ahead;
    feq_linked_limiter_set_look_ahead(&chain->maximizer, look_ahead);
  }
}

void chain_encode_mid_side_impl(float* const* channels, uint32_t frames) {
  for (uint32_t at = 0; at < frames; ++at) {
    const double left = static_cast<double>(channels[0][at]);
    const double right = static_cast<double>(channels[1][at]);
    channels[0][at] = static_cast<float>((left + right) * 0.5);
    channels[1][at] = static_cast<float>((left - right) * 0.5);
  }
}

void chain_decode_mid_side_impl(float* const* channels, uint32_t frames) {
  for (uint32_t at = 0; at < frames; ++at) {
    const double mid = static_cast<double>(channels[0][at]);
    const double side = static_cast<double>(channels[1][at]);
    channels[0][at] = static_cast<float>(mid + side);
    channels[1][at] = static_cast<float>(mid - side);
  }
}

}  // namespace

void chain_encode_mid_side(float* const* channels, uint32_t frames) {
  chain_encode_mid_side_impl(channels, frames);
}

void chain_decode_mid_side(float* const* channels, uint32_t frames) {
  chain_decode_mid_side_impl(channels, frames);
}

void chain_release_obsolete_gain(FeqChain* chain, bool source_was_leveling,
                                 bool master_was_maximizing) {
  const bool release_source = chain->settings.normalizer.mode == 0 && source_was_leveling;
  const bool release_master = !chain_master_maximizes(chain->settings) && master_was_maximizing;
  if ((release_source && !chain->release_source_gain) ||
      (release_master && !chain->release_master_gain)) {
    chain->level_release_left = feq_normalizer::release_frames(chain->sample_rate);
  }
  chain->release_source_gain = chain->settings.normalizer.mode == 0 &&
      (release_source || chain->release_source_gain);
  chain->release_master_gain = !chain_master_maximizes(chain->settings) &&
      (release_master || chain->release_master_gain);
  if (!chain->release_source_gain && !chain->release_master_gain) {
    chain->level_release_left = 0;
  }
}


extern "C" {

void feq_chain_settings_defaults(FeqChainSettings* settings) {
  if (settings == nullptr) {
    return;
  }
  *settings = FeqChainSettings{};
  settings->enabled = 1;
  settings->surround_all_channels = 1;
  FeqRoomSettings room{};
  feq_room_settings_defaults(&room);
  settings->room.preset = 1;  // Living room, the one the dials describe.
  settings->room.size_m = room.size_m;
  settings->room.walls = room.walls;
  settings->room.distance_m = room.distance_m;
  settings->room.head = 1;
  settings->room.bass_management = room.bass_management;
  settings->room.crossover_hz = room.crossover_hz;
  settings->room.music_upmix = room.music_upmix;
  settings->room.upmix_amount = room.upmix_amount;
  settings->room.renderer_version = room.renderer_version;
  settings->room.early_reflection_db = room.early_reflection_db;
  settings->room.ambience_mix = room.ambience_mix;
  settings->room.ambience_decay_s = room.ambience_decay_s;
  settings->room.ambience_damping_hz = room.ambience_damping_hz;
  settings->room.preserve_position = room.preserve_position;
  settings->room.compare_original = room.compare_original;
  settings->room.source_already_spatial = room.source_already_spatial;
  for (int speaker = 0; speaker < FEQ_ROOM_SPEAKERS; ++speaker) {
    settings->room.angle_deg[speaker] = room.angle_deg[speaker];
    settings->room.level_db[speaker] = room.level_db[speaker];
    settings->room.speaker_distance_m[speaker] = room.speaker_distance_m[speaker];
    settings->room.mute[speaker] = room.mute[speaker];
  }
  settings->room.mute[FEQ_ROOM_SPEAKERS] = room.mute[FEQ_ROOM_SPEAKERS];
  settings->normalizer.ceiling_db = -1;
  settings->normalizer.target_lufs = -14;
  feq_denoise_settings_defaults(&settings->denoise);
  feq_deesser_settings_defaults(&settings->deesser);
  feq_footsteps_settings_defaults(&settings->footsteps);
  feq_compander_settings_defaults(&settings->compander);
  feq_voice_settings_defaults(&settings->voice);
  feq_reverb_settings_defaults(&settings->reverb);
  feq_knob_eq_settings_defaults(&settings->knob_eq);
  feq_dialogue_settings_defaults(&settings->dialogue);
  settings->eq.model_amount = 1.0;
  settings->eq.oversample = 1;
  // The cookbook, which is what every test and fixture was built against;
  // the app says Precise on the wire (`FeqChainEqSettings::matched`).
  settings->eq.matched = 0;
  // Both bass stages off, and every generator at rest under that. A decoder
  // that failed halfway leaves these, so the resting values have to be the
  // bit-exact bypass rather than a pleasant-sounding starting point.
  settings->bass_forge.split_hz = 90.0;
  settings->bass_forge.texture = 0.8;
  settings->bass_punch.split_hz = 110.0;
  settings->bass_punch.bloom_decay_ms = 120.0;
  settings->bass_punch.mix = 1.0;
  settings->maximizer.ceiling_db = -0.1;
  settings->maximizer.look_ahead_ms = 5.0;
  settings->maximizer.release_ms = 150.0;
  settings->master.output_trim_db = 0.0;
  settings->master.loudness_target_lufs = -14.0;
  settings->master.ceiling_db = -1.0;
  settings->master.release_ms = 2000.0;
}

FeqChain* feq_chain_create(double sample_rate,
                           uint32_t channels,
                           uint32_t maximum_block_frames) {
  if (!(sample_rate > 0.0) || channels == 0 ||
      channels > FEQ_CHAIN_MAX_CHANNELS || maximum_block_frames == 0) {
    return nullptr;
  }
  auto* chain = new FeqChain();
  chain->sample_rate = sample_rate;
  chain->channels = channels;
  chain->max_frames = maximum_block_frames;
  chain->loudness_meter = feq_loudness_meter_create(sample_rate, channels);
  // The Master measures the programme with one of its own where nobody has
  // measured the track for it: see `chain_update_live_master`.
  chain->programme_meter = feq_loudness_meter_create(sample_rate, channels);
  feq_chain_settings_defaults(&chain->settings);

  const uint32_t frames = maximum_block_frames;
  const uint32_t latency = feq_linear_phase_latency();
  const size_t wide = static_cast<size_t>(frames) * kMaxOversample;

  // Only the channels this chain has: a slot holds two lines the length of
  // the linear-phase latency, and a stereo chain buying six more of them
  // would be half a megabyte for channels it will never see.
  for (uint32_t channel = 0; channel < channels; ++channel) {
    resize_slot(chain->slots[channel], frames, latency);
  }
  chain->eq_dry.assign(frames, 0.0f);
  chain->eq_wet.assign(frames, 0.0f);
  chain->eq_doubled.assign(wide, 0.0f);
  chain->eq_dry_doubled.assign(wide, 0.0f);
  chain->eq_wet_doubled.assign(wide, 0.0f);
  chain->eq_middle.assign(static_cast<size_t>(frames) * 2, 0.0f);
  chain->drive_oversampled.assign(wide, 0.0f);
  chain->drive_middle.assign(static_cast<size_t>(frames) * 2, 0.0f);
  chain->convolver_scratch.assign(frames, 0.0f);
  for (uint32_t channel = 0; channel < channels; ++channel) {
    chain->linked_dry[channel].assign(frames, 0.0f);
    chain->linked_wet[channel].assign(frames, 0.0f);
    chain->linked_doubled[channel].assign(wide, 0.0f);
    chain->linked_dry_doubled[channel].assign(wide, 0.0f);
    chain->linked_wet_doubled[channel].assign(wide, 0.0f);
    chain->linked_middle[channel].assign(static_cast<size_t>(frames) * 2,
                                         0.0f);
  }
  chain->mono_maker.side.assign(frames, 0.0f);
  chain->mono_maker.side_outgoing.assign(frames, 0.0f);
  chain_mono_maker_reset(chain);
  // One path per channel, and Mid and Side only where there is a pair to
  // encode: each path is twenty-odd blocks of scratch, so the ones a chain
  // cannot reach are left unallocated rather than bought for nothing.
  for (uint32_t path = 0; path < channels; ++path) {
    chain_prepare_exciter_path(chain, path);
  }
  if (channels >= 2) {
    chain_prepare_exciter_path(chain, kExciterMidPath);
    chain_prepare_exciter_path(chain, kExciterMidPath + 1);
  }

  /**
   * The surround channels' alignment with the front pair — see
   * `denoise_align` in `chain_internal.h`. Sized once, here, at the most the
   * restoration can ever delay and at Bass Punch's fixed FIR, because
   * `feq_chain_configure` runs with no lock: a line resized there is freed
   * under the audio thread, the lesson the Maximizer's ring paid for. The
   * restoration's line changes only its read distance when its modules do.
   */
  if (channels > FEQ_CHAIN_CHANNELS) {
    const uint32_t punch = feq_bass_punch_latency_frames(sample_rate);
    const uint32_t restoration = feq_denoise_max_latency_frames(sample_rate);
    for (uint32_t channel = FEQ_CHAIN_CHANNELS; channel < channels; ++channel) {
      chain->punch_align_line[channel].assign(
          static_cast<size_t>(punch) + 1, 0.0f);
      feq_delay_line_init(&chain->punch_align[channel],
                          chain->punch_align_line[channel].data(), punch + 1,
                          punch);
      chain->denoise_align_line[channel].assign(
          static_cast<size_t>(restoration) + 1, 0.0f);
      feq_delay_line_init(&chain->denoise_align[channel],
                          chain->denoise_align_line[channel].data(),
                          restoration + 1, 0);
    }
  }

  /**
   * Two channels of the largest block each, because both stages work on a low
   * band they split off and hand back, and neither may allocate to do it.
   */
  const size_t stereo_block = static_cast<size_t>(frames) * 2;
  chain->bass_forge_low.assign(stereo_block, 0.0f);
  chain->bass_forge_scratch.assign(stereo_block, 0.0f);
  feq_bass_forge_init(&chain->bass_forge, chain->bass_forge_low.data(),
                      chain->bass_forge_scratch.data());

  const uint32_t bloom_capacity = feq_bass_punch_bloom_capacity(sample_rate);
  chain->bass_punch_low.assign(stereo_block, 0.0f);
  chain->bass_punch_bloom_pointers.assign(FEQ_BASS_PUNCH_BLOOM_LINES, nullptr);
  for (uint32_t at = 0; at < FEQ_BASS_PUNCH_BLOOM_LINES; ++at) {
    chain->bass_punch_bloom[at].assign(bloom_capacity, 0.0f);
    chain->bass_punch_bloom_pointers[at] = chain->bass_punch_bloom[at].data();
  }
  feq_bass_punch_init(&chain->bass_punch, chain->bass_punch_low.data(),
                      chain->bass_punch_bloom_pointers.data(), bloom_capacity);

  const uint32_t dimension_capacity =
      feq_dimension_allpass_capacity(sample_rate);
  chain->dimension_allpass_pointers.assign(FEQ_DIMENSION_LINES, nullptr);
  for (uint32_t at = 0; at < FEQ_DIMENSION_LINES; ++at) {
    chain->dimension_allpass[at].assign(dimension_capacity, 0.0f);
    chain->dimension_allpass_pointers[at] = chain->dimension_allpass[at].data();
  }
  feq_dimension_init(&chain->dimension,
                     chain->dimension_allpass_pointers.data(),
                     dimension_capacity);

  allocate_maximizer(chain);

  const uint32_t post_capacity =
      feq_post_filter_normalizer_look_ahead(sample_rate) + 1;
  chain->post_detectors.assign(channels, FeqTruePeak{});
  chain->post_reduction.assign(post_capacity, 0.0f);
  chain->post_delay_pointers.assign(channels, nullptr);
  for (uint32_t channel = 0; channel < channels; ++channel) {
    chain->post_delay[channel].assign(post_capacity, 0.0f);
    chain->post_delay_pointers[channel] = chain->post_delay[channel].data();
  }
  feq_post_filter_normalizer_init(
      &chain->post_normalizer, chain->post_detectors.data(),
      chain->post_delay_pointers.data(), chain->post_reduction.data(), channels,
      post_capacity, feq_oversample_factor_for_sample_rate(sample_rate));

  /**
   * Every filter history, sized for the largest rack the app allows, once.
   *
   * Sixty-four bands across two channels is four kilobytes, and buying it here
   * means these vectors are never resized again. That matters because
   * `chain_refresh_eq` runs on the control thread: a `resize` there is a
   * reallocation under an audio thread that is mid-read, which is a click at
   * best and a use-after-free at worst.
   *
   * Reset rather than value-initialised. A zeroed `FeqBandDynamics` is not the
   * same as an initialised one, and a detector that starts from garbage opens
   * on the first block for no reason.
   */
  const size_t histories =
      static_cast<size_t>(FeqChain::kBandStride) * FEQ_CHAIN_MAX_CHANNELS;
  chain->band_states.resize(histories);
  chain->band_dynamics.resize(histories);
  // Sized with the rack, so publishing activity allocates nothing per block.
  chain->band_amount_scratch.assign(histories, 1.0);
  chain->band_level_scratch.assign(histories, 0.0);
  for (size_t index = 0; index < histories; ++index) {
    feq_biquad_reset(&chain->band_states[index]);
    feq_band_dynamics_init(&chain->band_dynamics[index]);
  }
  // The rack an edit crosses from, sized the same way and for the same
  // reason: a fade starts on the audio thread and may only copy.
  chain_eq_fade_allocate(chain);
  chain_crossing_allocate(chain);
  // `assign` value-initialises, and a zeroed biquad history is a reset one.
  const size_t tone_histories =
      static_cast<size_t>(FeqChain::kToneSlots) * FEQ_CHAIN_MAX_CHANNELS;
  chain->tone_states.assign(tone_histories, FeqBiquadState{});
  chain->tone_inverse_states.assign(tone_histories, FeqBiquadState{});
  for (uint32_t channel = 0; channel < channels; ++channel) {
    chain->change_active[channel].assign(feq_convolver_latency(), 0.0f);
    chain->change_next[channel].assign(feq_convolver_latency(), 0.0f);
    chain->kernel_difference[channel].assign(feq_convolver_latency(), 0.0f);
    chain->share_input[channel].assign(feq_convolver_latency(), 0.0f);
  }
  // Skipped rather than fatal if it cannot allocate. A rack that refuses to
  // make any sound because one processor could not get memory is worse than a
  // rack missing one processor.
  chain->denoise =
      feq_denoise_create(sample_rate, chain->channels, maximum_block_frames);
  // Skipped rather than fatal for the same reason: a rack missing its
  // De-esser still plays.
  chain->deesser = feq_deesser_create(sample_rate, chain->channels);
  // And for the same reason a rack missing Footsteps still plays.
  chain->footsteps = feq_footsteps_create(sample_rate, chain->channels);
  // And a rack missing Dynamics.
  chain->compander = feq_compander_create(sample_rate, chain->channels);
  // And a rack missing Voice.
  chain->voice = feq_voice_create(sample_rate, chain->channels);
  feq_voice_set_max_frames(chain->voice, chain->max_frames);
  // And a rack missing the Reverb.
  chain->reverb = feq_reverb_create(sample_rate, chain->channels);
  // And one missing the knob EQ.
  chain->knob_eq = feq_knob_eq_create(sample_rate, chain->channels);
  // And one missing Dialogue.
  chain->dialogue =
      feq_dialogue_create(sample_rate, chain->channels, chain->max_frames);

  // Both sets, so the first published one is complete and the spare is not a
  // half-built rack waiting to be swapped in.
  chain_refresh_eq(chain);
  chain_refresh_eq(chain);
  // The room, for whatever width this chain has; a mono chain's stays
  // inactive. Created last, so a failure here has a whole chain to free.
  chain->room = feq_room_create(sample_rate, channels, frames);
  if (chain->room == nullptr) {
    feq_chain_destroy(chain);
    return nullptr;
  }
  return chain;
}

void feq_chain_destroy(FeqChain* chain) {
  if (chain == nullptr) {
    return;
  }
  for (auto*& convolver : chain->convolvers) {
    feq_convolver_destroy(convolver);
    convolver = nullptr;
  }
  for (auto*& convolver : chain->convolvers_next) {
    feq_convolver_destroy(convolver);
    convolver = nullptr;
  }
  chain_kernel_destroy(chain->kernel);
  chain_kernel_destroy(chain->kernel_next);
  for (auto* convolver : chain->queued_convolvers) {
    feq_convolver_destroy(convolver);
  }
  chain_kernel_destroy(chain->queued_kernel);
  for (uint32_t retired = 0; retired < chain->retired_count; ++retired) {
    for (auto* convolver : chain->retired_convolvers[retired]) {
      feq_convolver_destroy(convolver);
    }
    chain_kernel_destroy(chain->retired_kernels[retired]);
  }
  // Anything still in transit has no thread left to reach it, and it holds the
  // largest allocation in the chain.
  chain_release_kernel_handoff(chain);
  feq_loudness_meter_destroy(chain->loudness_meter);
  feq_loudness_meter_destroy(chain->programme_meter);
  feq_live_normalizer_destroy(chain->live_normalizer);
  feq_room_destroy(chain->room);
  chain->room = nullptr;
  feq_denoise_destroy(chain->denoise);
  chain->denoise = nullptr;
  feq_deesser_destroy(chain->deesser);
  chain->deesser = nullptr;
  feq_footsteps_destroy(chain->footsteps);
  chain->footsteps = nullptr;
  feq_compander_destroy(chain->compander);
  chain->compander = nullptr;
  feq_voice_destroy(chain->voice);
  chain->voice = nullptr;
  feq_reverb_destroy(chain->reverb);
  chain->reverb = nullptr;
  feq_knob_eq_destroy(chain->knob_eq);
  feq_dialogue_destroy(chain->dialogue);
  chain->dialogue = nullptr;
  chain->knob_eq = nullptr;
  delete chain;
}

void feq_chain_set_noise_profile(FeqChain* chain,
                                 const FeqNoiseProfile* profile) {
  if (chain == nullptr) {
    return;
  }
  feq_denoise_set_profile(chain->denoise, profile);
}

int feq_chain_load_voice_model(FeqChain* chain,
                               const char* model_path,
                               const char* runtime_path) {
  if (chain == nullptr) {
    return 0;
  }
  // Dialogue finds a film's voice with the same model, on the centre alone;
  // only a rack that asks for it builds one. Its answer is its own: a model
  // Dialogue could not run plays Dialogue's own split, never no rack.
  if (chain->settings.enabled != 0 && chain->settings.dialogue.enabled != 0 &&
      chain->settings.dialogue.ai != 0) {
    feq_dialogue_load_voice_model(chain->dialogue, model_path, runtime_path);
  }
  return feq_denoise_load_voice_model(chain->denoise, model_path,
                                      runtime_path);
}

void feq_chain_wake_workers(FeqChain* chain) {
  if (chain != nullptr) {
    feq_denoise_wake_workers(chain->denoise);
    feq_dialogue_wake(chain->dialogue);
    // A model the rack before is still heard through, while it is.
    feq_chain_wake_workers(chain->crossing.from);
  }
}

int feq_chain_is_on(const FeqChain* chain) {
  return chain != nullptr && chain->settings.enabled != 0 ? 1 : 0;
}

int feq_chain_is_voice(const FeqChain* chain) {
  return chain != nullptr && chain->settings.enabled != 0 &&
                 chain->settings.voice.enabled != 0
             ? 1
             : 0;
}

uint32_t feq_chain_voice_late(const FeqChain* chain) {
  return chain == nullptr ? 0 : feq_denoise_voice_late(chain->denoise);
}

uint32_t feq_chain_voice_hops(const FeqChain* chain) {
  return chain == nullptr ? 0 : feq_denoise_voice_hops(chain->denoise);
}

void feq_chain_denoise_report(const FeqChain* chain, FeqDenoiseReport* out) {
  feq_denoise_report(chain == nullptr ? nullptr : chain->denoise, out);
}

void feq_chain_configure(FeqChain* chain, const FeqChainSettings* settings) {
  if (chain == nullptr || settings == nullptr) {
    return;
  }
  const bool source_was_leveling = chain->settings.normalizer.mode != 0;
  const bool master_was_maximizing = chain_master_maximizes(chain->settings);
  chain->settings = *settings;
  // Game mode plays the Equaliser in minimum phase, whatever was chosen, as
  // the engine's own EQ after the rack does (`graph.cpp`): its curve is the
  // same, and the linear one is 181 ms late at 48 kHz.
  if (chain->settings.low_latency != 0) {
    chain->settings.eq.phase = FEQ_PHASE_MINIMUM;
  }
  chain->retiring_source_level = false;
  chain->retiring_master_level = false;
  chain_release_obsolete_gain(chain, source_was_leveling, master_was_maximizing);
  if (chain->settings.eq.band_count > FEQ_CHAIN_MAX_EQ_BANDS) {
    chain->settings.eq.band_count = FEQ_CHAIN_MAX_EQ_BANDS;
  }
  if (chain->settings.eq.oversample != 1 &&
      chain->settings.eq.oversample != 2 &&
      chain->settings.eq.oversample != 4) {
    chain->settings.eq.oversample = 1;
  }
  apply_maximizer_look_ahead(chain);
  feq_linked_limiter_set_look_ahead(&chain->post_normalizer.limiter,
                                    chain_headroom_look_ahead(chain));
  feq_live_normalizer_set_standby(chain->live_normalizer,
                                  chain_leveler_idle(chain) ? 1 : 0);
  feq_denoise_configure(chain->denoise, &chain->settings.denoise);
  // Before the source loads the voice model: the margin is chosen there.
  feq_denoise_set_low_latency(chain->denoise, chain->settings.low_latency);
  // After the restoration, whose modules decide how far behind the front
  // pair now runs — and so how far the other channels must be held back.
  chain_apply_denoise_alignment(chain);
  // After the tone is in `settings`, which the De-esser hears its bands
  // through.
  chain_configure_deesser(chain);
  chain_configure_footsteps(chain);
  feq_compander_configure(chain->compander, &chain->settings.compander);
  feq_voice_configure(chain->voice, &chain->settings.voice);
  feq_reverb_configure(chain->reverb, &chain->settings.reverb);
  feq_knob_eq_configure(chain->knob_eq, &chain->settings.knob_eq);
  feq_dialogue_configure(chain->dialogue, &chain->settings.dialogue);
  // As the restoration's: before the source loads the model.
  feq_dialogue_set_low_latency(chain->dialogue, chain->settings.low_latency);
  // A rack that becomes a mic's after its meters were set.
  if (chain->settings.voice.enabled != 0 && chain->meters != nullptr) {
    feq_meters_prepare_voice(chain->meters);
  }
  {
    FeqRoomSettings room{};
    feq_room_settings_defaults(&room);
    room.enabled = chain->settings.room.enabled;
    room.size_m = chain->settings.room.size_m;
    room.walls = chain->settings.room.walls;
    room.distance_m = chain->settings.room.distance_m;
    room.centre_db = chain->settings.room.centre_db;
    room.sub_db = chain->settings.room.sub_db;
    room.bass_management = chain->settings.room.bass_management;
    room.crossover_hz = chain->settings.room.crossover_hz;
    room.music_upmix = chain->settings.room.music_upmix;
    room.upmix_amount = chain->settings.room.upmix_amount;
    room.renderer_version = chain->settings.room.renderer_version;
    room.early_reflection_db = chain->settings.room.early_reflection_db;
    room.ambience_mix = chain->settings.room.ambience_mix;
    room.ambience_decay_s = chain->settings.room.ambience_decay_s;
    room.ambience_damping_hz = chain->settings.room.ambience_damping_hz;
    room.preserve_position = chain->settings.room.preserve_position;
    room.compare_original = chain->settings.room.compare_original;
    room.source_already_spatial = chain->settings.room.source_already_spatial;
    // The three shipped heads, small to large, and the interaural delay
    // each is scaled to: the fit test will refine these per listener.
    const double scales[3] = {0.94, 1.0, 1.06};
    const int head = chain->settings.room.head;
    room.head_scale = head >= 0 && head < 3 ? scales[head] : 1.0;
    for (int speaker = 0; speaker < FEQ_ROOM_SPEAKERS; ++speaker) {
      room.angle_deg[speaker] = chain->settings.room.angle_deg[speaker];
      room.level_db[speaker] = chain->settings.room.level_db[speaker];
      room.speaker_distance_m[speaker] =
          chain->settings.room.speaker_distance_m[speaker];
      room.mute[speaker] = chain->settings.room.mute[speaker];
    }
    room.mute[FEQ_ROOM_SPEAKERS] = chain->settings.room.mute[FEQ_ROOM_SPEAKERS];
    feq_room_set_low_latency(chain->room, chain->settings.low_latency);
    feq_room_configure(chain->room, &room);
  }
  chain_refresh_eq(chain);
  // After the bands, because it is built from the same settings and the guard
  // inside it decides whether anything is done at all. This is what makes
  // linear phase and Minimum Isolate work on this engine: without it nothing
  // ever calls `feq_chain_set_eq_kernel`, `convolvers[0]` stays null for the
  // life of the chain, and `chain_linear_running` answers 0 to every block
  // while the panel goes on offering the mode.
  chain_refresh_eq_kernel(chain);
}

void feq_chain_retire_leveling(FeqChain* outgoing, const FeqChain* incoming) {
  if (outgoing == nullptr || outgoing == incoming) return;
  const auto& old = outgoing->settings;
  const bool disable_source = old.normalizer.mode != 0 &&
      (incoming == nullptr || incoming->settings.normalizer.mode == 0);
  const bool disable_master = chain_master_maximizes(old) &&
      (incoming == nullptr || !chain_master_maximizes(incoming->settings));
  if (!disable_source && !disable_master) return;

  // The outgoing rack still renders new samples during the crossover. Keep
  // its delay and configured settings, but retire its adaptive gains.
  const double drive = incoming ? chain_maximizer_drive(incoming->settings) : 1.0;
  outgoing->retiring_drive_limit = outgoing->retiring_source_level ||
      outgoing->retiring_master_level
      ? std::min(outgoing->retiring_drive_limit, drive) : drive;
  const bool release_source = disable_source && !outgoing->retiring_source_level;
  const bool release_master = disable_master && !outgoing->retiring_master_level;
  if (release_source || release_master) {
    outgoing->level_release_left = feq_normalizer::release_frames(outgoing->sample_rate);
  }
  outgoing->release_source_gain |= release_source;
  outgoing->release_master_gain |= release_master;
  outgoing->retiring_source_level |= disable_source;
  outgoing->retiring_master_level |= disable_master;
}

void feq_chain_set_lfe_channel(FeqChain* chain, int channel) {
  if (chain == nullptr) {
    return;
  }
  chain->lfe_channel =
      channel >= 0 && static_cast<uint32_t>(channel) < chain->channels
          ? channel
          : -1;
  feq_room_set_layout(chain->room, chain->room_speakers, chain->lfe_channel);
  chain_apply_deesser_layout(chain);
  chain_apply_footsteps_layout(chain);
  chain_apply_dialogue_layout(chain);
  feq_compander_set_lfe(chain->compander, chain->lfe_channel);
  feq_knob_eq_set_lfe(chain->knob_eq, chain->lfe_channel);
}

void feq_chain_set_room_head(FeqChain* chain, const float* left,
                             const float* right, uint32_t directions,
                             uint32_t taps, int doubling) {
  if (chain == nullptr) {
    return;
  }
  feq_room_set_head(chain->room, left, right, directions, taps, doubling);
}

int feq_chain_set_room_recording(FeqChain* chain,
                                 const struct FeqRoomRecording* recording) {
  return chain == nullptr ? 0 : feq_room_set_recording(chain->room, recording);
}

void feq_chain_set_room_layout(FeqChain* chain, const int* speaker) {
  if (chain == nullptr) {
    return;
  }
  for (uint32_t channel = 0; channel < FEQ_CHAIN_MAX_CHANNELS; ++channel) {
    chain->room_speakers[channel] = speaker != nullptr ? speaker[channel] : -1;
  }
  feq_room_set_layout(chain->room, chain->room_speakers, chain->lfe_channel);
  chain_apply_deesser_layout(chain);
  chain_apply_footsteps_layout(chain);
  chain_apply_dialogue_layout(chain);
}

int feq_chain_room_active(const FeqChain* chain) {
  return chain == nullptr ? 0 : feq_room_active(chain->room);
}

void feq_chain_set_track_level_gains(FeqChain* chain,
                                     double input_gain_db,
                                     double master_loudness_gain_db,
                                     int snap) {
  if (chain == nullptr) {
    return;
  }
  // Somebody has measured this track, so the chain must not measure it again:
  // the Library's makeup and a live one would be the same correction twice.
  chain->host_track_gains = 1;
  if (chain->settings.normalizer.mode == 0) input_gain_db = 0.0;
  if (snap != 0) {
    chain->input_gain_now = std::pow(10.0, input_gain_db / 20.0);
    chain->master_loudness_now_db = master_loudness_gain_db;
    chain->transition_frames = 0;
    chain->transition_elapsed = 0;
  } else {
    chain->input_gain_start_db =
        20.0 * std::log10(chain->input_gain_now > 1e-12 ? chain->input_gain_now
                                                        : 1e-12);
    chain->master_loudness_start_db = chain->master_loudness_now_db;
    const bool moves = input_gain_db != chain->input_gain_start_db ||
                       master_loudness_gain_db != chain->master_loudness_start_db;
    chain->transition_frames =
        moves ? static_cast<int64_t>(std::ceil(
                    (kTrackLevelTransitionMs / 1000.0) * chain->sample_rate))
              : 0;
    chain->transition_elapsed = 0;
    // Headroom learned while an uncached song was still at raw unity describes
    // the wrong input level. The delay stays continuous; only that obsolete
    // held decision is discarded, so first play and replay converge.
    if (input_gain_db != chain->input_gain_target_db) {
      feq_post_filter_normalizer_rebase(&chain->post_normalizer);
    }
  }
  chain->input_gain_target_db = input_gain_db;
  chain->master_loudness_target_db = master_loudness_gain_db;
}

void feq_chain_reset_room(FeqChain* chain) {
  if (chain == nullptr) return;
  feq_room_reset_route(chain->room);
  // Punch's always-running standby alignment feeds the Room reference too.
  // Without clearing it, regular mode captures the pre-route block on return.
  feq_bass_punch_reset(&chain->bass_punch);
  // Room output already queued downstream is stale Room audio too.
  feq_dimension_reset(&chain->dimension);
  // And the De-esser's look-ahead line upstream of it, for Punch's reason.
  feq_deesser_reset(chain->deesser);
  for (uint32_t channel = 0; channel < chain->channels; ++channel) {
    // Both alignment lines, as `feq_chain_reset` clears them: each holds
    // audio from before the route changed, on its way to the Room. Only the
    // stereo host calls this today, where neither carries anything.
    for (auto* line : {&chain->post_delay[channel],
                       &chain->maximizer_delay[channel],
                       &chain->punch_align_line[channel],
                       &chain->denoise_align_line[channel]}) {
      std::fill(line->begin(), line->end(), 0.0f);
    }
  }
  const FeqRoomReport inactive{FEQ_ROOM_REPORT_TAG, 0};
  feq_meters_publish_room(chain->meters, &inactive);
}

namespace {

/**
 * Every history of the rack started over. `models` is whether the voice
 * models start over too, which loads each one afresh and may only be asked
 * of a control thread; without it nothing here allocates, waits or calls
 * Windows.
 */
void reset_histories(FeqChain* chain, FeqChainResetReason reason,
                     bool models) {
  for (auto& slot : chain->slots) {
    feq_biquad_reset(&slot.subsonic);
    feq_oversampler_reset(&slot.eq_oversampler);
    feq_oversampler_reset(&slot.isolate_oversampler);
    feq_oversampler_reset(&slot.isolate_colour_oversampler);
    if (slot.drive) {
      *slot.drive = ChainDriveBus{};
    }
    std::fill(slot.bypass_line.begin(), slot.bypass_line.end(), 0.0f);
    std::fill(slot.isolate_line.begin(), slot.isolate_line.end(), 0.0f);
  }
  for (auto& state : chain->band_states) {
    feq_biquad_reset(&state);
  }
  // Nothing of the previous passage is crossed from.
  chain_eq_fade_stop(chain);
  chain_crossing_stop(chain);
  if (models) {
    feq_denoise_reset(chain->denoise);
  } else {
    feq_denoise_restart(chain->denoise);
  }
  feq_live_normalizer_reset(chain->live_normalizer);
  chain->previous_input_peak = 0.0;
  chain_mono_maker_reset(chain);
  // A stream starts at the drive asked for; only a change glides.
  chain->maximizer_drive_now = chain_maximizer_drive(chain->settings);
  {
    // The platform is kept: a seek is the same record, and a new song or a
    // new stream is played as it would be straight after the last — which is
    // what the engine does between songs anyway. Thrown away, every seek in
    // the Library met the full drive with nothing under the peaks: about a
    // decibel loud for a second (measured 2026-11-07), 3-4 dB on a rack
    // driving 7.8 (`kMaximizerProgrammeFloorDb`).
    const double platform_db = chain->maximizer.platform_db;
    feq_linked_limiter_reset_control(&chain->maximizer);
    if (chain->settings.maximizer.enabled != 0) chain->maximizer.platform_db = platform_db;
  }
  // A seek or a new source must not arrive with the previous passage's bloom
  // tail still decaying under it, which is what these two hold that no filter
  // history above does.
  feq_bass_forge_reset(&chain->bass_forge);
  chain->bass_forge_run = FeqChain::BassForgeRun{};
  feq_bass_punch_reset(&chain->bass_punch);
  // Its look-ahead line is delayed audio, and its bands' beds belong to
  // the passage before.
  feq_deesser_reset(chain->deesser);
  // A new passage has a new bed, learnt again before anything is lifted.
  feq_footsteps_reset(chain->footsteps);
  // Its gains were the passage before's; the next one starts level.
  feq_compander_reset(chain->compander);
  // The gate starts open and the pop guard level, as on a fresh mic.
  feq_voice_reset(chain->voice);
  // A tail belongs to the passage it followed.
  feq_reverb_reset(chain->reverb);
  // A fade belongs to the passage it crossed in.
  feq_knob_eq_reset(chain->knob_eq);
  // A seek is the same film, whose voices keep their level; a new source
  // learns its own.
  if (models) {
    feq_dialogue_reset(chain->dialogue, reason != FEQ_CHAIN_RESET_SEEK ? 1 : 0);
  } else {
    feq_dialogue_restart(chain->dialogue);
  }

  if (reason != FEQ_CHAIN_RESET_SEEK) {
    /**
     * A new programme is a new measurement, and a seek is not a new programme.
     *
     * Integrated loudness describes one piece of music. Carrying it across a
     * track change would answer a question nobody asked — the average of the
     * last three songs — and the reading would drift further from the target
     * the longer the queue ran. Jumping about inside one song, on the other
     * hand, is still that song, and restarting the integration on every scrub
     * would make the number unreadable exactly when it is being watched.
     */
    feq_loudness_meter_reset(chain->loudness_meter);
    // And the Master's own measurement of the programme, for the same reason
    // and with the same exception for a seek.
    feq_loudness_meter_reset(chain->programme_meter);
    chain->live_master_peak_db = -120.0;
    chain->live_master_frames = 0;
    chain->live_master_target_db = 0.0;
  }

  feq_room_reset(chain->room);
  if (reason == FEQ_CHAIN_RESET_SOURCE_CHANGE) {
    /**
     * A source boundary empties every delayed sample.
     *
     * Not an A/B toggle: without this the previous song plays on under the
     * next song's gain for the length of the look-ahead, which is a quarter of
     * a second of the wrong track at the wrong level.
     */
    for (uint32_t channel = 0; channel < chain->channels; ++channel) {
      std::fill(chain->post_delay[channel].begin(),
                chain->post_delay[channel].end(), 0.0f);
      std::fill(chain->maximizer_delay[channel].begin(),
                chain->maximizer_delay[channel].end(), 0.0f);
      // The surround channels' alignment lines are delayed audio too, and
      // the front pair's own delays (the restoration's ring, Punch's FIR)
      // are emptied by the resets above this block.
      std::fill(chain->denoise_align_line[channel].begin(),
                chain->denoise_align_line[channel].end(), 0.0f);
      std::fill(chain->punch_align_line[channel].begin(),
                chain->punch_align_line[channel].end(), 0.0f);
    }
    feq_post_filter_normalizer_rebase(&chain->post_normalizer);
    // The Maximizer's ring is empty now, so the curve around it starts over
    // from silence rather than gliding from the last song's.
    chain_tone_restart(chain);
  }
}

}  // namespace

void feq_chain_reset(FeqChain* chain, FeqChainResetReason reason) {
  if (chain != nullptr) {
    reset_histories(chain, reason, true);
  }
}

void feq_chain_latency_parts(const FeqChain* chain, FeqChainLatencyParts* out) {
  if (out == nullptr) {
    return;
  }
  *out = FeqChainLatencyParts{};
  if (chain == nullptr || chain->settings.enabled == 0) {
    return;
  }
  out->eq = chain_eq_latency_frames(chain);
  // Denoise adds delay only for the modules that are on: the comb is zero
  // latency, the repair costs its lookahead, the spectral module its window
  // less a hop. A stage reporting a latency it is not actually adding puts the
  // deck's crossfade out by that much on every handoff.
  out->restoration = feq_denoise_latency_frames(chain->denoise);
  // Dialogue's voice model; nothing while it plays its own split. It was
  // counted with the restoration's, being the same cleaner, and the delay
  // menu then blamed a Denoise that was off.
  out->dialogue = feq_dialogue_latency_frames(chain->dialogue);
  out->deesser =
      feq_deesser_latency_frames(chain->deesser, chain_deesser_idle(chain) ? 1 : 0);
  out->leveler = feq_live_normalizer_latency(chain->live_normalizer);
  out->room = feq_room_latency_frames(chain->room);
  if (chain->channels >= 2 && !chain_bass_punch_idle(chain)) {
    // Bass Punch's FIR while it is on. Account for it when aligning deck
    // transitions.
    out->bass_punch = feq_bass_punch_latency_frames(chain->sample_rate);
  }
  // The two limiters at the end of the chain hold the audio back by their
  // look-ahead while they are on, and for years neither was counted here.
  // Read from the limiters themselves, so the number is whatever they were
  // last set to, an off stage's zero included.
  out->maximizer =
      chain->maximizer.delay != nullptr
          ? chain->maximizer.look_ahead
          : 0u;
  out->headroom = chain->post_normalizer.limiter.look_ahead;
}

int feq_chain_latency_parts_equal(const FeqChainLatencyParts* one,
                                  const FeqChainLatencyParts* other) {
  if (one == nullptr || other == nullptr) {
    return one == other ? 1 : 0;
  }
  return one->eq == other->eq && one->restoration == other->restoration &&
                 one->deesser == other->deesser &&
                 one->leveler == other->leveler && one->room == other->room &&
                 one->bass_punch == other->bass_punch &&
                 one->maximizer == other->maximizer &&
                 one->headroom == other->headroom &&
                 one->dialogue == other->dialogue
             ? 1
             : 0;
}

uint32_t feq_chain_latency_frames(const FeqChain* chain) {
  FeqChainLatencyParts parts{};
  feq_chain_latency_parts(chain, &parts);
  return parts.eq + parts.restoration + parts.deesser + parts.leveler +
         parts.room + parts.bass_punch + parts.maximizer + parts.headroom +
         parts.dialogue;
}

uint32_t feq_chain_active_stages(const FeqChain* chain) {
  if (chain == nullptr || chain->settings.enabled == 0) return 0u;
  const auto& settings = chain->settings;
  const bool active[] = {
      settings.normalizer.mode != 0,
      settings.denoise.enabled != 0,
      settings.exciter.enabled != 0,
      settings.bass_forge.enabled != 0,
      settings.eq.enabled != 0,
      settings.bass_punch.enabled != 0 && chain->channels >= 2,
      feq_chain_room_active(chain) != 0,
      settings.dimension.enabled != 0 && chain->channels >= 2 &&
          !(feq_chain_room_active(chain) && settings.room.preserve_position),
      settings.maximizer.enabled != 0,
      settings.master.enabled != 0 && settings.master.loudness_maximize != 0,
      settings.master.enabled != 0,
      settings.deesser.enabled != 0 && chain->deesser != nullptr,
      settings.footsteps.enabled != 0 && chain->footsteps != nullptr,
      // The Knob EQ and Dynamics add no delay, and were left out of the
      // list for it: the page's delay menu then had a filter that was on and
      // nowhere in it (Ivan, 2026-12-17: "knob eq still not counted in the
      // lag"). Every stage that is on is said, with whatever it adds.
      settings.knob_eq.enabled != 0 && chain->knob_eq != nullptr,
      settings.compander.enabled != 0 && chain->compander != nullptr,
      settings.dialogue.enabled != 0 && chain->dialogue != nullptr,
  };
  uint32_t mask = 0;
  for (uint32_t stage = 0; stage < FEQ_CHAIN_STAGE_BITS; ++stage) {
    if (active[stage]) mask |= 1u << stage;
  }
  return mask;
}

uint32_t feq_chain_processed_stages(const FeqChain* chain) {
  uint32_t mask = feq_chain_active_stages(chain);
  if (chain == nullptr || chain->settings.enabled == 0) return mask;
  FeqRoomReport report{};
  feq_room_report(chain->room, &report);
  mask &= ~((1u << 6) | (1u << 7));
  if ((report.flags & FEQ_ROOM_REPORT_ACTIVE) != 0) mask |= 1u << 6;
  if (chain->settings.dimension.enabled && chain->channels >= 2 &&
      (report.flags & FEQ_ROOM_REPORT_PROTECTED) == 0) mask |= 1u << 7;
  return mask;
}

void feq_chain_set_meters(FeqChain* chain, FeqMeters* meters) {
  if (chain != nullptr) {
    chain->meters = meters;
    // A mic's rack needs its arrival tap made before its first block.
    if (chain->settings.voice.enabled != 0) feq_meters_prepare_voice(meters);
  }
}

int feq_chain_enable_live_normalizer(FeqChain* chain) {
  if (chain == nullptr) return 0;
  if (chain->live_normalizer == nullptr) {
    chain->live_normalizer = feq_live_normalizer_create(chain->sample_rate, chain->channels);
    // Made after the chain was configured, so it learns here whether the
    // Normalizer is off and its look-ahead with it.
    feq_live_normalizer_set_standby(chain->live_normalizer,
                                    chain_leveler_idle(chain) ? 1 : 0);
  }
  return chain->live_normalizer != nullptr ? 1 : 0;
}
void feq_chain_attach_leveling_memory(FeqChain* chain, FeqLevelingMemory* memory) {
  if (chain == nullptr) return;
  feq_live_normalizer_attach_memory(chain->live_normalizer, memory);
  // The Master reads it too, for one thing only: whether the song changed,
  // because integrated loudness describes one piece of music.
  chain->leveling = memory;
  // And the Maximizer starts where this output's music last held it, as the
  // guard after the rack does (`auto_level_memory.h`): every lock builds a new
  // chain, and a platform starting at 0 dB let each stream's first half
  // second through at the full drive. A chain that takes over from a playing
  // one takes its platform at the handover instead (`chain_transfer.cpp`).
  if (memory != nullptr && chain->settings.maximizer.enabled != 0) {
    chain->maximizer.platform_db = feq_leveling::platform_start(
        *memory, chain->settings.maximizer.drive_db - chain->settings.maximizer.ceiling_db);
  }
}
void feq_chain_notify_input_silence(FeqChain* chain, uint32_t frames) {
  if (chain != nullptr) feq_live_normalizer_silence(chain->live_normalizer, frames);
}

}  // extern "C"

/**
 * The rack after a block that came out as something other than numbers.
 *
 * As at a new source, everything it holds dropped: which stage's history
 * went bad cannot be told, one that did plays silence for ever, and the
 * levels it measured since are no levels.
 */
void chain_recover(FeqChain* chain) {
  reset_histories(chain, FEQ_CHAIN_RESET_SOURCE_CHANGE, false);
  // And what a new source keeps, or never had to clear: it is good sound
  // there, and here each of these holds what is not a number for ever.
  feq_dimension_reset(&chain->dimension);
  for (FeqBandDynamics& band : chain->band_dynamics) {
    band.envelope = 0.0;
    band.amount = 0.0;
  }
  for (uint32_t path = 0; path < kExciterPaths; ++path) {
    // Its buffers keep their size, so nothing is allocated; its oversampling
    // is a choice of the settings and stays as it was.
    const auto quality = chain->paths[path].exciter.quality;
    chain_prepare_exciter_path(chain, path);
    chain->paths[path].exciter.quality = quality;
    chain->paths[path].organic_mix = 0.0;
  }
  for (uint32_t channel = 0; channel < FEQ_CHAIN_MAX_CHANNELS; ++channel) {
    feq_convolver_reset(chain->convolvers[channel]);
    feq_convolver_reset(chain->convolvers_next[channel]);
  }
  // The level held for peaks that were never sound: kept, the music came
  // back tens of dB down, and took ten seconds to climb.
  chain->maximizer.platform_db = 0.0;
}
