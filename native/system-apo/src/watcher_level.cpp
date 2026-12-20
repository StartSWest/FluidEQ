/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The watcher's side of Auto normalize's level for an edit: keeping the
 * music it is judged on, saying before a graph is published whether a level
 * will follow it, working that level out once the graph is playing, and
 * telling the predictor which chain the level was settled for. Split from
 * `watcher.cpp`, which gets a graph onto the audio thread; this only decides
 * the level that graph plays at (`level_prediction.h`, `level_mailbox.h`).
 */

#include <cmath>
#include <cstdio>
#include <exception>
#include <functional>
#include <limits>
#include <memory>
#include <string>
#include <string_view>

#include "chain_level_memory.h"
#include "song_level_memory.h"
#include "watcher.h"

namespace fluideq_engine {

namespace {

/** A level with nothing to go on: the audio thread finds it the old way. */
constexpr float kNoLevel = std::numeric_limits<float>::quiet_NaN();

/**
 * How many edits in a row may go without their first look before one is
 * finished whatever else is waiting. A look gives way to a newer write, as
 * every level does, so that an edit is never heard late (`level_mailbox.h`);
 * but a dial is written every 40 ms and a look takes about 20 on a quiet
 * machine and 60 inside audiodg with the window busy, so giving way every
 * time would leave a whole drag without a level, which is the defect this
 * look is here for. Every third step's look is therefore finished: one write
 * in three is published up to a look late, and the level follows the dial a
 * tenth of a second behind.
 */
constexpr unsigned kFirstLookPatience = 2;

}  // namespace

void Watcher::open_level_prediction() {
  try {
    history_ = std::make_shared<InputHistory>(sample_rate_, channels_,
                                              kLevelHistorySeconds);
    raw_history_ = std::make_shared<InputHistory>(sample_rate_, channels_,
                                                  kLevelHistorySeconds);
    predictor_ = std::make_unique<LevelPredictor>(sample_rate_, channels_,
                                                  history_->window_frames());
    returns_.emplace(static_cast<uint64_t>(sample_rate_ * kLevelReturnSeconds));
  } catch (...) {
    history_.reset();
    raw_history_.reset();
    predictor_.reset();
    returns_.reset();
    log_.write("level prediction unavailable; each edit's level is found "
               "the old way");
  }
}

bool Watcher::plan_level(const Chain& chain, Graph& graph) {
  hinted_ = false;
  back_.reset();
  if (!predictor_ || !history_) {
    return false;
  }
  try {
    if (predictor_->judge(chain) == LevelPredictor::Judgement::kNone) {
      return false;
    }
  } catch (...) {
    // Judging builds two signatures and nothing else; out of memory for
    // those, the edit's level is found the old way.
    log_.write("level prediction skipped: out of memory");
    return false;
  }
  generation_ = generation_ == UINT32_MAX ? 1u : generation_ + 1u;
  graph.expect_level(&level_mailbox_, generation_);
  // A sound gone back to goes back by the distance it came (`level_returns.h`):
  // a draft and what was there before it, a preset and the one before, a
  // song's own sound and the listener's.
  try {
    const Chain* const playing = predictor_->accepted();
    if (returns_ && playing != nullptr) {
      const std::optional<double> back = returns_->between(
          LevelPredictor::whole_signature(*playing),
          LevelPredictor::whole_signature(chain), history_->written());
      if (back) {
        back_ = static_cast<float>(*back);
        graph.hint_level(*back_);
        hinted_ = true;
        return true;
      }
    }
  } catch (...) {
    // Without it the level is looked for, as for a sound never heard.
    back_.reset();
    hinted_ = false;
  }
  // A rack this output has played before, longer ago than that, starts
  // where it is remembered: its level takes most of a second to work out,
  // where an EQ's first look is there in a few blocks.
  if (raw_history_ && leveling_) {
    try {
      if (predictor_->rack_changed(chain)) {
        const auto hint = predictor_->hint(chain, *history_, *raw_history_,
                                           *leveling_->chain_levels(), others_from_);
        if (hint) {
          graph.hint_level(static_cast<float>(*hint));
          hinted_ = true;
          char note[80] = {};
          const int written = std::snprintf(
              note, sizeof(note),
              "level starts %+.2f dB, where this preset is remembered", *hint);
          if (written > 0) {
            log_.write(std::string_view(note, static_cast<size_t>(written)));
          }
        }
      }
    } catch (...) {
      // A hint is a place to start; the level that settles it still follows.
    }
  }
  return true;
}

std::optional<float> Watcher::whole_level() {
  const auto superseded = [this] { return stop_requested() || change_pending(); };
  LevelPredictor::Surroundings around;
  around.room_head = room_head_ ? &*room_head_ : nullptr;
  around.channel_mask = channel_mask_;
  around.source = &replay_source_;
  // A first look, on the last moments alone: about a fifth of a second of
  // work where the whole answer takes most of one (`level_prediction.h`).
  // Not for a chain that started where it is remembered, which is as near
  // as a first look gets; and taken only where it says more than it can be
  // wrong by (`kFirstLookWorthDb`).
  std::optional<LevelPredictor::Prediction> first;
  if (!owed_level_->looked) {
    first = predictor_->predict_whole(
        owed_level_->chain, *history_, *raw_history_, around,
        kFirstLookSeconds + 0.5, superseded, others_from_);
    if (superseded()) {
      return std::nullopt;
    }
    // The level is waiting where it was (`OutputGuard::hold`), so how far
    // the look stands from it is the look's own size.
    if (first && std::abs(first->shift_db) >= kFirstLookWorthDb) {
      level_mailbox_.post_first(owed_level_->generation,
                                static_cast<float>(first->shift_db));
    }
    owed_level_->looked = true;
  }
  const auto level = predictor_->predict_whole(
      owed_level_->chain, *history_, *raw_history_, around,
      kLevelHistorySeconds, superseded, others_from_);
  if (!level) {
    return std::nullopt;
  }
  if (leveling_ && std::isfinite(level->next_gain_db)) {
    // For the next time either chain is picked (`plan_level`'s hint).
    const std::shared_ptr<ChainLevelMemory> memory = leveling_->chain_levels();
    memory->remember(LevelPredictor::whole_signature(owed_level_->chain),
                     level->next_gain_db);
    if (const Chain* playing = predictor_->accepted()) {
      memory->remember(LevelPredictor::whole_signature(*playing),
                       level->playing_gain_db);
    }
  }
  char note[112] = {};
  const int written = std::snprintf(
      note, sizeof(note),
      "level %+.2f dB from %.1f s of music through the whole chain (first look %+.2f dB)",
      level->shift_db, level->seconds,
      first ? first->shift_db : std::numeric_limits<double>::quiet_NaN());
  if (written > 0) {
    log_.write(std::string_view(note, static_cast<size_t>(written)));
  }
  return static_cast<float>(level->shift_db);
}

void Watcher::owe_level(const Chain& chain, bool owed) {
  const uint64_t heard = history_ ? history_->written() : 0;
  if (!owed) {
    // Nothing will be sent, and this chain is what the next edit is judged
    // against.
    owed_level_.reset();
    others_from_ = UINT64_MAX;
    accept_level(chain, heard);
    return;
  }
  if (others_from_ == UINT64_MAX) {
    others_from_ = heard;
  }
  try {
    // A chain that started where it is remembered needs no first look.
    owed_level_ = OwedLevel{chain, generation_, heard, hinted_, hinted_};
    owed_level_->back = back_;
  } catch (...) {
    // The graph is playing and holding its level for one that would now
    // never come: tell it at once to find its own.
    owed_level_.reset();
    level_mailbox_.post(generation_, kNoLevel);
    log_.write("level prediction skipped: out of memory");
  }
}

void Watcher::settle_level() {
  if (!owed_level_) {
    return;
  }
  float shift_db = kNoLevel;
  bool measured = false;
  if (owed_level_->back) {
    // The way it came: its start is its level, and nothing is judged.
    shift_db = *owed_level_->back;
    char note[80] = {};
    const int written = std::snprintf(
        note, sizeof(note), "level goes back %+.2f dB, the way it came",
        static_cast<double>(shift_db));
    if (written > 0) {
      log_.write(std::string_view(note, static_cast<size_t>(written)));
    }
  } else if (predictor_ && history_) {
    const auto superseded = [this] { return stop_requested() || change_pending(); };
    try {
      measured = true;
      switch (predictor_->judge(owed_level_->chain)) {
        case LevelPredictor::Judgement::kNone:
          break;
        case LevelPredictor::Judgement::kSame:
          // Back to the EQ the level was last settled for, as a drag that
          // returns to where it started: that level again.
          shift_db = 0.0f;
          break;
        case LevelPredictor::Judgement::kChanged: {
          // Another rack: through the whole chain, on the music as it
          // arrived. Where that has nothing to go on, what was always done:
          // the level kept for the same EQ, the EQ alone replayed otherwise.
          if (raw_history_ && predictor_->rack_changed(owed_level_->chain)) {
            const std::optional<float> whole = whole_level();
            if (whole) {
              shift_db = *whole;
              break;
            }
            if (superseded()) {
              return;
            }
            if (!predictor_->eq_changed(owed_level_->chain)) {
              shift_db = 0.0f;
              break;
            }
          }
          // A first look, on a second and a half (`LevelPredictor::quick_look`):
          // the level eases to it and the ten seconds below settle it. It
          // gives way to a newer write like they do, except where that has
          // already cost the edits before this one theirs
          // (`kFirstLookPatience`).
          if (!owed_level_->looked) {
            const bool patient = looks_missed_ < kFirstLookPatience;
            const auto first = predictor_->quick_look(
                owed_level_->chain, *history_,
                patient ? std::function<bool()>(superseded)
                        : std::function<bool()>([this] { return stop_requested(); }),
                others_from_);
            if (first) {
              owed_level_->first_db = static_cast<float>(first->shift_db);
              level_mailbox_.post_first(owed_level_->generation,
                                        owed_level_->first_db);
              looks_missed_ = 0;
            } else if (superseded()) {
              looks_missed_ += 1;
              return;
            }
            owed_level_->looked = true;
          }
          const auto level = predictor_->predict(owed_level_->chain, *history_,
                                                 superseded, others_from_);
          if (!level) {
            if (superseded()) {
              // Still owed: the next wake publishes the newer edit, or finds
              // nothing new and starts this one again.
              return;
            }
            break;
          }
          shift_db = static_cast<float>(level->shift_db);
          // One line an edit, the drag's last: its looks on the way are not
          // logged, 25 a second while a dial turns.
          char note[96] = {};
          const int written = std::snprintf(
              note, sizeof(note),
              "level %+.2f dB from %.1f s of music (first look %+.2f dB)",
              level->shift_db, level->seconds,
              static_cast<double>(owed_level_->first_db));
          if (written > 0) {
            log_.write(std::string_view(note, static_cast<size_t>(written)));
          }
          break;
        }
      }
    } catch (const std::exception& error) {
      log_.write(std::string("level prediction failed: ") + error.what());
    } catch (...) {
      log_.write("level prediction failed");
    }
  }
  // A level judged on the music is the distance to go back by; one that
  // went back by a distance is no new measurement of it.
  if (measured && returns_ && predictor_ && std::isfinite(shift_db)) {
    try {
      if (const Chain* playing = predictor_->accepted()) {
        returns_->settled(LevelPredictor::whole_signature(*playing),
                          LevelPredictor::whole_signature(owed_level_->chain),
                          shift_db, owed_level_->published_at);
      }
    } catch (...) {
      returns_->forget();
    }
  }
  level_mailbox_.post(owed_level_->generation, shift_db);
  accept_level(owed_level_->chain, owed_level_->published_at);
  owed_level_.reset();
  others_from_ = UINT64_MAX;
  looks_missed_ = 0;
}

void Watcher::follow_song(const SourceAnalysis& source) noexcept {
  if (!leveling_ || song_chain_ == 0) {
    return;
  }
  try {
    const uint64_t song = source.library && source.has_level
        ? library_song(source.level, source.peak, source.reference.value_or(0.0))
        : programme_song_;
    const SongLevelMemory::Turn turn = leveling_->song_levels()->begin(song, song_chain_);
    if (turn.started && song != 0) {
      // One line a song: which one the level was kept for is the first
      // thing asked of a log when a song comes in at the wrong volume. The
      // name is the app's own hash of it, or of the Library's levels.
      char note[96] = {};
      const int written = turn.known_db
          ? std::snprintf(note, sizeof(note),
                          "song %016llx: level %+.2f dB, where it is remembered",
                          static_cast<unsigned long long>(song), *turn.known_db)
          : std::snprintf(note, sizeof(note),
                          "song %016llx: not heard through this sound before",
                          static_cast<unsigned long long>(song));
      if (written > 0) {
        log_.write(std::string_view(note, static_cast<size_t>(written)));
      }
    }
  } catch (...) {
    // A song not followed is levelled as one never heard.
  }
}

void Watcher::accept_level(const Chain& chain, uint64_t heard_frames) {
  if (!predictor_) {
    return;
  }
  try {
    predictor_->accept(chain, heard_frames);
  } catch (...) {
    // Half-accepted, the predictor would judge the next edit against a chain
    // that is not playing: without it, edits find their level the old way.
    predictor_.reset();
    log_.write("level prediction stopped: it could not keep up with the "
               "chain now playing");
  }
}

}  // namespace fluideq_engine
