/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * An EQ edit's first look (`level_prediction.h`, "an EQ edit gets a first
 * look too"): a second and a half judged as the ten seconds are — the
 * loudest the accepted chain played alone, or the last where it has not
 * played alone that long.
 */

#include "level_prediction.h"

#include <algorithm>
#include <cstdint>
#include <functional>
#include <memory>
#include <optional>
#include <string>
#include <utility>

#include "chain_signature.h"
#include "input_history.h"
#include "level_prediction_internal.h"

namespace fluideq_engine {

using namespace level_prediction_internal;

std::optional<LevelPredictor::Prediction> LevelPredictor::look_at_the_loudest(
    const Chain& next, const InputHistory& history,
    const std::function<bool()>& stop_requested, uint64_t others_from) {
  if (!current_ || !current_->auto_preamp || !next.auto_preamp ||
      !next.output_guard || !plays_as_replayed(*current_)) {
    return std::nullopt;
  }
  const Chain replay = replay_chain_of(next);
  std::string signature = signature_of(replay);
  if (signature == current_signature_) {
    return std::nullopt;
  }
  const uint64_t now = history.written();
  const uint64_t window = history.window_frames();
  const auto scored = static_cast<uint64_t>(rate_ * kQuickLookSeconds);
  // What a replay needs before its first peak counts: the warm-up, and room
  // for the chain's own delay, which is known only once it is built.
  const uint64_t lead = static_cast<uint64_t>(rate_ * kWarmUpSeconds) + rate_ / 10;
  // Where the guard's peaks are the accepted chain's own (see `look`), and
  // far enough into what is kept for the replay's lead to be kept as well.
  const uint64_t alone_from = std::max(
      {now > window ? now - window : uint64_t{0}, lead, current_since_ + rate_ / 10});
  const uint64_t alone_to =
      std::min(others_from, now - std::min(now, 2 * uint64_t{chunk_frames_}));
  if (alone_to <= alone_from || alone_to - alone_from < scored) {
    return std::nullopt;
  }
  const std::optional<InputHistory::Loudest> loudest =
      history.loudest_over(alone_from, alone_to);
  if (!loudest || to_db(loudest->peak) < kSilenceDb) {
    return std::nullopt;
  }
  // The loudest chunk in the middle of what is scored, as far as the
  // stretch played alone lets it be.
  const uint64_t lo = std::clamp(
      loudest->frame > scored / 2 ? loudest->frame - scored / 2 : uint64_t{0},
      alone_from, alone_to - scored);
  const uint64_t hi = lo + scored;
  // Read before the replay, not after it (`predict_whole` says why): the
  // passage may be the oldest second and a half still kept.
  const std::optional<double> measured = history.peak_over(lo, hi);
  if (!measured) {
    return std::nullopt;
  }
  std::unique_ptr<Replay> candidate = start(replay, std::move(signature), lo - lead);
  if (candidate->valid_from > lo || !advance(*candidate, history, hi, stop_requested)) {
    return std::nullopt;
  }
  const double before = to_db(*measured);
  const double after = to_db(peak_over(*candidate, lo, hi));
  if (before < kSilenceDb || after < kSilenceDb) {
    return std::nullopt;
  }
  return Prediction{allowed_db(after) - allowed_db(before),
                    static_cast<double>(hi - lo) / rate_};
}

std::optional<LevelPredictor::Prediction> LevelPredictor::quick_look(
    const Chain& next, const InputHistory& history,
    const std::function<bool()>& stop_requested, uint64_t others_from) {
  if (std::optional<Prediction> loudest =
          look_at_the_loudest(next, history, stop_requested, others_from)) {
    return loudest;
  }
  if (stop_requested && stop_requested()) {
    return std::nullopt;
  }
  // Its own candidate: `candidate_` is the ten seconds' replay, which
  // `accept` keeps as the next edit's shadow.
  std::unique_ptr<Replay> candidate;
  const auto window = static_cast<uint64_t>(
      rate_ * (kQuickLookSeconds + kWarmUpSeconds));
  return look(next, history, stop_requested, others_from,
              std::min(window, history.window_frames()), quick_shadow_,
              candidate);
}

}  // namespace fluideq_engine
