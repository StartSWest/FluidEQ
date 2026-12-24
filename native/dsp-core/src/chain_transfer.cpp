#include "chain_internal.h"

#include <algorithm>
#include <utility>

namespace {

bool same_kernel(const FeqChain& prepared, const FeqChain& previous) noexcept {
  if (prepared.kernel_wanted != previous.kernel_wanted ||
      prepared.kernel_changes != previous.kernel_changes ||
      prepared.kernel_band_count != previous.kernel_band_count ||
      prepared.kernel_engine != previous.kernel_engine ||
      prepared.kernel_model != previous.kernel_model ||
      prepared.kernel_model_amount != previous.kernel_model_amount ||
      prepared.kernel_matched != previous.kernel_matched ||
      prepared.kernel_subsonic_hz != previous.kernel_subsonic_hz) {
    return false;
  }
  for (uint32_t index = 0; index < prepared.kernel_band_count; ++index) {
    const auto& wanted = prepared.kernel_bands[index];
    const auto& playing = previous.kernel_bands[index];
    if (wanted.enabled != playing.enabled || wanted.dynamic != playing.dynamic ||
        wanted.type != playing.type || wanted.frequency != playing.frequency ||
        wanted.gain_db != playing.gain_db || wanted.quality != playing.quality) {
      return false;
    }
    // A band moved between the ears leaves the kernel's bands alike: both
    // kernels leave it out, and run it after them on another channel.
    if (prepared.kernel_ears[index] != previous.kernel_ears[index]) {
      return false;
    }
  }
  return true;
}

void transfer_convolvers(FeqChain& prepared, FeqChain& previous) noexcept {
  using std::swap;
  prepared.defer_convolver_retirement = true;
  if (same_kernel(prepared, previous)) {
    swap(prepared.kernel, previous.kernel);
    swap(prepared.kernel_next, previous.kernel_next);
    swap(prepared.convolvers, previous.convolvers);
    swap(prepared.convolvers_next, previous.convolvers_next);
    swap(prepared.queued_kernel, previous.queued_kernel);
    swap(prepared.queued_convolvers, previous.queued_convolvers);
    swap(prepared.convolver_blend, previous.convolver_blend);
    swap(prepared.convolver_warmup, previous.convolver_warmup);
    swap(prepared.convolver_priming, previous.convolver_priming);
  } else if (prepared.kernel != nullptr && previous.kernel != nullptr) {
    const bool blending = previous.convolvers_next[0] != nullptr &&
        (previous.convolver_blend[0] > 0.0 || previous.convolver_blend[1] > 0.0);
    swap(prepared.kernel, previous.kernel);
    swap(prepared.convolvers, previous.convolvers);
    prepared.convolver_priming = previous.convolver_priming;
    if (blending) {
      swap(prepared.kernel_next, previous.kernel_next);
      swap(prepared.convolvers_next, previous.convolvers_next);
      swap(prepared.convolver_blend, previous.convolver_blend);
      swap(prepared.convolver_warmup, previous.convolver_warmup);
      swap(prepared.queued_kernel, previous.kernel);
      swap(prepared.queued_convolvers, previous.convolvers);
    } else {
      swap(prepared.kernel_next, previous.kernel);
      swap(prepared.convolvers_next, previous.convolvers);
      prepared.convolver_warmup = static_cast<int64_t>(
          feq_convolver_kernel_warmup(prepared.kernel_next->convolution));
    }
  }
}

/** The Equaliser's own, and the mono maker that runs as its last step. */
void transfer_eq(FeqChain& prepared, FeqChain& previous) noexcept {
  using std::swap;
  swap(prepared.slots, previous.slots);
  swap(prepared.band_states, previous.band_states);
  for (size_t index = 0; index < prepared.band_dynamics.size(); ++index) {
    prepared.band_dynamics[index].envelope = previous.band_dynamics[index].envelope;
    prepared.band_dynamics[index].amount = previous.band_dynamics[index].amount;
  }
  // The histories above are in the order the previous rack played its
  // bands; with what it played, the new chain's first block finds each band
  // its own and crosses from the old rack to its own.
  chain_eq_fade_transfer(prepared, previous);
  swap(prepared.mono_maker, previous.mono_maker);
}

void transfer_maximizer(FeqChain& prepared, FeqChain& previous) noexcept {
  using std::swap;
  swap(prepared.maximizer, previous.maximizer);
  swap(prepared.maximizer_detectors, previous.maximizer_detectors);
  swap(prepared.maximizer_delay, previous.maximizer_delay);
  swap(prepared.maximizer_delay_pointers, previous.maximizer_delay_pointers);
  swap(prepared.maximizer_reduction, previous.maximizer_reduction);
  swap(prepared.maximizer_reduction_db, previous.maximizer_reduction_db);
  swap(prepared.maximizer_drive_now, previous.maximizer_drive_now);
  feq_linked_limiter_set_look_ahead(&prepared.maximizer,
                                    prepared.maximizer_look_ahead);
}

/** A surround channel's alignment line: delayed audio, like any other. */
void transfer_alignment(FeqDelayLine& prepared, std::vector<float>& line,
                        const FeqDelayLine& previous,
                        const std::vector<float>& before) noexcept {
  if (line.size() == before.size()) {
    std::copy(before.begin(), before.end(), line.begin());
    prepared.cursor = previous.cursor;
  }
}

void transfer_bass_punch(FeqChain& prepared, FeqChain& previous) noexcept {
  using std::swap;
  swap(prepared.bass_punch, previous.bass_punch);
  swap(prepared.bass_punch_low, previous.bass_punch_low);
  swap(prepared.bass_punch_bloom, previous.bass_punch_bloom);
  swap(prepared.bass_punch_bloom_pointers, previous.bass_punch_bloom_pointers);
  for (uint32_t channel = 0; channel < FEQ_CHAIN_MAX_CHANNELS; ++channel) {
    transfer_alignment(prepared.punch_align[channel],
                       prepared.punch_align_line[channel],
                       previous.punch_align[channel],
                       previous.punch_align_line[channel]);
  }
}

/**
 * Every stage's histories but `apart`'s, which stays with the rack that
 * plays it: with none apart, a rack whose delays are the other's; with one,
 * a rack that stage alone is being crossed to (`chain_crossing.cpp`).
 */
void transfer_histories(FeqChain& prepared, FeqChain& previous,
                        ChainStage apart, bool dimension_apart) noexcept {
  using std::swap;
  swap(prepared.paths, previous.paths);
  if (apart != ChainStage::kEq) {
    transfer_eq(prepared, previous);
  }
  // With the Maximizer's ring below: the ring holds audio the curve was
  // played on, and the inverse that follows it has to pick up where it was.
  chain_tone_transfer(prepared, previous);
  if (apart != ChainStage::kMaximizer) {
    transfer_maximizer(prepared, previous);
  }

  swap(prepared.bass_forge, previous.bass_forge);
  swap(prepared.bass_forge_run, previous.bass_forge_run);
  swap(prepared.bass_forge_low, previous.bass_forge_low);
  swap(prepared.bass_forge_scratch, previous.bass_forge_scratch);
  if (apart != ChainStage::kBassPunch) {
    transfer_bass_punch(prepared, previous);
  }
  // What the De-esser is hearing, holding and cutting; the prepared chain
  // keeps the layout it was configured with (`feq_deesser_transfer`).
  if (apart != ChainStage::kDeesser) {
    feq_deesser_transfer(prepared.deesser, previous.deesser);
  }
  // What Footsteps has learnt of the bed and is lifting now: an edit of any
  // dial in the rack must not start it learning again, or every turn of a
  // knob would hold the lift off for 0.4 s.
  feq_footsteps_transfer(prepared.footsteps, previous.footsteps);
  // Its gains and levels likewise: a turned knob must not drop every lift
  // to nothing and bring it back over the release.
  feq_compander_transfer(prepared.compander, previous.compander);
  // The filters, the pop guard and the gate keep running: a profile
  // switched mid-word must not open a closed gate or reset the low cut.
  feq_voice_transfer(prepared.voice, previous.voice);
  // The tail goes on ringing through a turned knob.
  feq_reverb_transfer(prepared.reverb, previous.reverb);
  // Its filters go on from where they were, and where a knob was turned
  // the sound before it plays out beside the new one (`knob_eq.h`).
  feq_knob_eq_transfer(prepared.knob_eq, previous.knob_eq);
  // The voice's learnt level and every gain it holds go on through an edit.
  if (apart != ChainStage::kDialogue) {
    feq_dialogue_transfer(prepared.dialogue, previous.dialogue);
  }

  // The room's tail and the surround channels' alignment lines: both are
  // delayed audio, and a line that starts empty at a handover is a hole in
  // every channel behind the front pair. The lines are sized once at
  // create to the most either stage can need, so the copy fits; the delay
  // each is set to stays the prepared chain's own.
  if (apart != ChainStage::kRoom) {
    feq_room_transfer(prepared.room, previous.room);
  }
  if (apart != ChainStage::kRestoration) {
    for (uint32_t channel = 0; channel < FEQ_CHAIN_MAX_CHANNELS; ++channel) {
      transfer_alignment(prepared.denoise_align[channel],
                         prepared.denoise_align_line[channel],
                         previous.denoise_align[channel],
                         previous.denoise_align_line[channel]);
    }
  }

  if (!dimension_apart) {
    swap(prepared.dimension, previous.dimension);
    swap(prepared.dimension_allpass, previous.dimension_allpass);
    swap(prepared.dimension_allpass_pointers,
         previous.dimension_allpass_pointers);
  }

  swap(prepared.post_normalizer, previous.post_normalizer);
  swap(prepared.post_detectors, previous.post_detectors);
  swap(prepared.post_delay, previous.post_delay);
  swap(prepared.post_delay_pointers, previous.post_delay_pointers);
  swap(prepared.post_reduction, previous.post_reduction);
  // The limiter came over with the previous chain's look-ahead; the delay is
  // this chain's to decide, as the Maximizer's is above.
  feq_linked_limiter_set_look_ahead(&prepared.post_normalizer.limiter,
                                    chain_headroom_look_ahead(&prepared));
  swap(prepared.loudness_meter, previous.loudness_meter);

  swap(prepared.input_gain_now, previous.input_gain_now);
  swap(prepared.previous_input_peak, previous.previous_input_peak);
  swap(prepared.live_normalizer, previous.live_normalizer);
  // What it learned is the programme's and comes across whole; its standby is
  // this chain's own, not the previous one's.
  feq_live_normalizer_set_standby(prepared.live_normalizer,
                                  chain_leveler_idle(&prepared) ? 1 : 0);
  swap(prepared.input_gain_target_db, previous.input_gain_target_db);
  swap(prepared.input_gain_start_db, previous.input_gain_start_db);
  swap(prepared.master_loudness_now_db, previous.master_loudness_now_db);
  swap(prepared.master_loudness_target_db, previous.master_loudness_target_db);
  swap(prepared.master_loudness_start_db, previous.master_loudness_start_db);
  swap(prepared.transition_frames, previous.transition_frames);
  swap(prepared.transition_elapsed, previous.transition_elapsed);
  swap(prepared.master_gain_now, previous.master_gain_now);
  /**
   * What the Master learned about the programme comes across whole.
   *
   * Windows rebuilds this chain every time a stream starts, stops or changes
   * format — eight times in thirteen minutes of ordinary listening — and a
   * makeup that started measuring again at each of those would put the song
   * back to unity in the middle of itself, which is the fault the leveler's
   * memory exists to prevent one stage earlier.
   */
  swap(prepared.programme_meter, previous.programme_meter);
  swap(prepared.live_master_song, previous.live_master_song);
  swap(prepared.live_master_peak_db, previous.live_master_peak_db);
  swap(prepared.live_master_target_db, previous.live_master_target_db);
  swap(prepared.live_master_now_db, previous.live_master_now_db);
  swap(prepared.live_master_frames, previous.live_master_frames);
  swap(prepared.host_track_gains, previous.host_track_gains);
}

}  // namespace

bool chain_accepts(const FeqChain* prepared, const FeqChain* previous) {
  return !(prepared == nullptr || previous == nullptr || prepared == previous ||
      prepared->sample_rate != previous->sample_rate ||
      prepared->channels != previous->channels ||
      prepared->max_frames != previous->max_frames ||
      // A same-song Library scan upgrades supported facts from v1 to v2.
      // Its delays/filters still belong to the current passage; rejecting
      // solely on the fact version would restart them in the middle of it.
      (prepared->source_analysis_version != previous->source_analysis_version &&
       !(prepared->source_library &&
         (prepared->source_analysis_version == 1 || prepared->source_analysis_version == 2) &&
         (previous->source_analysis_version == 1 || previous->source_analysis_version == 2))) ||
      prepared->source_library != previous->source_library ||
      (prepared->source_library &&
       (prepared->source_id != previous->source_id ||
        prepared->source_epoch != previous->source_epoch)) ||
      (prepared->live_normalizer == nullptr) != (previous->live_normalizer == nullptr) ||
      prepared->kernel_handoff.load(std::memory_order_relaxed) != nullptr ||
      previous->kernel_handoff.load(std::memory_order_relaxed) != nullptr ||
      // One stage of the playing rack is still its predecessor's to play.
      prepared->crossing.from != nullptr || previous->crossing.from != nullptr ||
      prepared->defer_convolver_retirement);
}

void chain_carry_over(FeqChain* prepared, FeqChain* previous, ChainStage apart,
                      bool dimension_apart) {
  if (apart != ChainStage::kRestoration &&
      (prepared->settings.denoise.enabled != 0 || previous->settings.denoise.enabled != 0)) {
    // Incompatible restoration keeps its freshly prepared state. It must not
    // discard the level learned by the input Normalizer or unrelated delays.
    feq_denoise_transfer_state(prepared->denoise, previous->denoise);
  }
  // Histories belong to this passage. Its NEW gains belong to the new
  // settings/analysis: blindly swapping their targets loses a completed scan
  // or makes this output keep the old normalizer dial indefinitely.
  const double input_target = prepared->input_gain_target_db;
  const double master_target = prepared->master_loudness_target_db;
  transfer_histories(*prepared, *previous, apart, dimension_apart);
  prepared->release_source_gain = previous->release_source_gain;
  prepared->release_master_gain = previous->release_master_gain;
  prepared->level_release_left = previous->level_release_left;
  chain_release_obsolete_gain(prepared,
      previous->settings.normalizer.mode != 0 || previous->release_source_gain,
      chain_master_maximizes(previous->settings) || previous->release_master_gain);
  if (prepared->source_library) {
    feq_chain_set_track_level_gains(prepared, input_target, master_target, 0);
  }
  if (apart != ChainStage::kEq) {
    transfer_convolvers(*prepared, *previous);
  } else {
    // Each rack keeps its own kernel, and neither may free one here.
    prepared->defer_convolver_retirement = true;
    previous->defer_convolver_retirement = true;
  }
}

extern "C" int feq_chain_carries_restoration(const FeqChain* prepared,
                                             const FeqChain* previous) {
  return chain_accepts(prepared, previous) &&
         feq_denoise_can_transfer_state(prepared->denoise, previous->denoise) != 0;
}

extern "C" int feq_chain_transfer_state(FeqChain* prepared, FeqChain* previous) {
  if (!chain_accepts(prepared, previous)) {
    return 0;
  }
  chain_carry_over(prepared, previous, ChainStage::kNone, false);
  return 1;
}
