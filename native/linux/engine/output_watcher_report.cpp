/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The Linux watcher's level for an edit, its log lines, its status file and
 * the song it follows — the Windows watcher's `watcher_level.cpp` and
 * `watcher_log.cpp`, with the same words and fields so the app and a bug
 * report read both platforms alike.
 */

#include <algorithm>
#include <cmath>
#include <cstdio>
#include <exception>
#include <functional>
#include <limits>
#include <memory>
#include <string>
#include <string_view>

#include "chain_level_memory.h"
#include "config_file.h"
#include "output_watcher.h"
#include "paths.h"
#include "programme.h"
#include "song_level_memory.h"

namespace fluideq_linux {

using fluideq_engine::Chain;
using fluideq_engine::EngineStatus;
using fluideq_engine::InputHistory;
using fluideq_engine::LevelPredictor;

namespace {

constexpr float kNoLevel = std::numeric_limits<float>::quiet_NaN();
constexpr size_t kMaxIgnoredSetsLogged = 32;
// How many edits in a row may go without their first look before one is
// finished whatever else is waiting (`watcher_level.cpp` says why two).
constexpr unsigned kFirstLookPatience = 2;

std::string join(const std::vector<std::string>& items) {
  std::string out;
  for (const std::string& item : items) {
    if (!out.empty()) out += ", ";
    out += item;
  }
  return out;
}

}  // namespace

void OutputWatcher::open_level_prediction() {
  try {
    history_ = std::make_shared<InputHistory>(
        sample_rate_, channels_, fluideq_engine::kLevelHistorySeconds);
    raw_history_ = std::make_shared<InputHistory>(
        sample_rate_, channels_, fluideq_engine::kLevelHistorySeconds);
    predictor_ = std::make_unique<LevelPredictor>(sample_rate_, channels_,
                                                  history_->window_frames());
    returns_.emplace(static_cast<uint64_t>(
        sample_rate_ * fluideq_engine::kLevelReturnSeconds));
  } catch (...) {
    history_.reset();
    raw_history_.reset();
    predictor_.reset();
    returns_.reset();
    log_.write("level prediction unavailable; each edit's level is found "
               "the old way");
  }
}

bool OutputWatcher::plan_level(const Chain& chain, Graph& graph) {
  hinted_ = false;
  back_.reset();
  if (!predictor_ || !history_) return false;
  try {
    if (predictor_->judge(chain) == LevelPredictor::Judgement::kNone) {
      return false;
    }
  } catch (...) {
    log_.write("level prediction skipped: out of memory");
    return false;
  }
  generation_ = generation_ == UINT32_MAX ? 1u : generation_ + 1u;
  graph.expect_level(&level_mailbox_, generation_);
  // A sound gone back to goes back by the distance it came
  // (`level_returns.h`): a draft and what was there before it, a preset and
  // the one before, a song's own sound and the listener's.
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
        const auto hint =
            predictor_->hint(chain, *history_, *raw_history_,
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

std::optional<float> OutputWatcher::whole_level() {
  const auto superseded = [this] {
    return stop_requested() || change_pending();
  };
  // As `load_chain` built the graph: this output's head and mask, and no
  // source scan, which the Linux engine is not handed.
  LevelPredictor::Surroundings around;
  around.room_head = room_head_ ? &*room_head_ : nullptr;
  around.channel_mask = channel_mask_;
  // A first look, on the last moments alone (`level_prediction.h`). Not for
  // a chain that started where it is remembered; and taken only where it
  // says more than it can be wrong by (`kFirstLookWorthDb`).
  std::optional<LevelPredictor::Prediction> first;
  if (!owed_level_->looked) {
    first = predictor_->predict_whole(
        owed_level_->chain, *history_, *raw_history_, around,
        fluideq_engine::kFirstLookSeconds + 0.5, superseded, others_from_);
    if (superseded()) return std::nullopt;
    if (first &&
        std::abs(first->shift_db) >= fluideq_engine::kFirstLookWorthDb) {
      level_mailbox_.post_first(owed_level_->generation,
                                static_cast<float>(first->shift_db));
    }
    owed_level_->looked = true;
  }
  const auto level = predictor_->predict_whole(
      owed_level_->chain, *history_, *raw_history_, around,
      fluideq_engine::kLevelHistorySeconds, superseded, others_from_);
  if (!level) return std::nullopt;
  if (leveling_ && std::isfinite(level->next_gain_db)) {
    // For the next time either chain is picked (`plan_level`'s hint).
    const std::shared_ptr<fluideq_engine::ChainLevelMemory> memory =
        leveling_->chain_levels();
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
      "level %+.2f dB from %.1f s of music through the whole chain (first "
      "look %+.2f dB)",
      level->shift_db, level->seconds,
      first ? first->shift_db : std::numeric_limits<double>::quiet_NaN());
  if (written > 0) {
    log_.write(std::string_view(note, static_cast<size_t>(written)));
  }
  return static_cast<float>(level->shift_db);
}

void OutputWatcher::owe_level(const Chain& chain, bool owed) {
  const uint64_t heard = history_ ? history_->written() : 0;
  if (!owed) {
    owed_level_.reset();
    others_from_ = UINT64_MAX;
    accept_level(chain, heard);
    return;
  }
  if (others_from_ == UINT64_MAX) others_from_ = heard;
  try {
    // A chain that started where it is remembered needs no first look.
    owed_level_.emplace();
    owed_level_->chain = chain;
    owed_level_->generation = generation_;
    owed_level_->published_at = heard;
    owed_level_->hinted = hinted_;
    owed_level_->looked = hinted_;
    owed_level_->back = back_;
  } catch (...) {
    owed_level_.reset();
    level_mailbox_.post(generation_, kNoLevel);
    log_.write("level prediction skipped: out of memory");
  }
}

void OutputWatcher::settle_level() {
  if (!owed_level_) return;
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
    const auto superseded = [this] {
      return stop_requested() || change_pending();
    };
    try {
      measured = true;
      switch (predictor_->judge(owed_level_->chain)) {
        case LevelPredictor::Judgement::kNone:
          break;
        case LevelPredictor::Judgement::kSame:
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
            if (superseded()) return;
            if (!predictor_->eq_changed(owed_level_->chain)) {
              shift_db = 0.0f;
              break;
            }
          }
          // A first look, on a second and a half
          // (`LevelPredictor::quick_look`): the level eases to it and the
          // ten seconds below settle it. It gives way to a newer write like
          // they do, except where that has already cost the edits before
          // this one theirs (`kFirstLookPatience`).
          if (!owed_level_->looked) {
            const bool patient = looks_missed_ < kFirstLookPatience;
            const auto first = predictor_->quick_look(
                owed_level_->chain, *history_,
                patient ? std::function<bool()>(superseded)
                        : std::function<bool()>(
                              [this] { return stop_requested(); }),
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
            if (superseded()) return;  // Still owed; the next wake retries.
            break;
          }
          shift_db = static_cast<float>(level->shift_db);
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

void OutputWatcher::follow_song() noexcept {
  if (!leveling_ || song_chain_ == 0) return;
  try {
    const uint64_t song = programme_song_;
    const fluideq_engine::SongLevelMemory::Turn turn =
        leveling_->song_levels()->begin(song, song_chain_);
    if (turn.started && song != 0) {
      // One line a song: which one the level was kept for is the first
      // thing asked of a log when a song comes in at the wrong volume.
      char note[96] = {};
      const int written = turn.known_db
          ? std::snprintf(
                note, sizeof(note),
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

void OutputWatcher::accept_level(const Chain& chain, uint64_t heard_frames) {
  if (!predictor_) return;
  try {
    predictor_->accept(chain, heard_frames);
  } catch (...) {
    predictor_.reset();
    log_.write("level prediction stopped: it could not keep up with the "
               "chain now playing");
  }
}

void OutputWatcher::log_chain(const Chain& chain, const Graph& graph) {
  std::string files;
  for (const std::wstring& file : chain.files_read) {
    if (!files.empty()) files += ", ";
    files += fluideq_engine::to_utf8(fluideq_engine::file_name_of(file));
  }
  std::string line =
      "chain loaded: files=" + std::to_string(chain.files_read.size());
  if (!files.empty()) line += " (" + files + ")";
  line += " bands=" + std::to_string(chain.bands.size());
  line += " graphic_curves=" + std::to_string(chain.graphic_curves.size());
  line += " preamp=" + fluideq_engine::decibels(chain.preamp_db) + " dB";
  line += " ir=" + (chain.convolution_path.empty()
                        ? std::string("none")
                        : fluideq_engine::to_utf8(chain.convolution_path));
  line += " rack=" + (chain.dsp_values.empty()
                          ? std::string("none")
                          : std::to_string(chain.dsp_values.size()) + " values");
  line += " latency=" + std::to_string(graph.latency_frames()) + " frames";
  log_.write(line);

  for (const std::string& warning : graph.warnings()) {
    log_.write("graph warning: " + warning);
  }
  if (!chain.ignored.empty() &&
      logged_ignored_.size() < kMaxIgnoredSetsLogged) {
    const std::string set = join(chain.ignored);
    if (std::find(logged_ignored_.begin(), logged_ignored_.end(), set) ==
        logged_ignored_.end()) {
      logged_ignored_.push_back(set);
      log_.write("ignored commands (this engine does not run them): " + set);
    }
  }

  std::string reason;
  if (graph.is_passthrough()) {
    if (!fluideq_engine::is_directory(config_dir_)) {
      reason = "no configuration directory";
    } else if (chain.files_read.empty()) {
      reason = "no config.txt in the configuration directory";
    } else if (!chain.matched) {
      reason = "no configuration block names this endpoint";
    } else {
      reason = "the configuration asks for nothing on this endpoint";
    }
  }
  if (!have_passthrough_reason_ || reason != passthrough_reason_) {
    passthrough_reason_ = reason;
    have_passthrough_reason_ = true;
    log_.write(reason.empty() ? std::string("processing this endpoint")
                              : "pass-through: " + reason);
  }
}

void OutputWatcher::log_timing() noexcept {
  try {
    const auto timing = fluideq_engine::output_block_timing(endpoint_.guid);
    if (!timing) return;
    const fluideq_engine::BlockTiming::Reading reading = timing->read();
    const uint32_t step = fluideq_engine::timing_step(reading.slowest_permille);
    if (reading.blocks == 0 || step <= timing_step_logged_) return;
    timing_step_logged_ = step;
    log_.write(fluideq_engine::describe_timing(reading));
  } catch (...) {
    // A line the log never gets costs the report, not the audio.
  }
}

void OutputWatcher::report_status(bool locked) noexcept {
  try {
    bool written = true;
    std::string why;
    if (!locked) {
      written = status_.leave(&why);
    } else if (!endpoint_.guid.empty()) {
      EngineStatus status;
      status.endpoint = endpoint_.guid;
      status.locked = true;
      status.processing = last_processing_;
      status.owner = true;  // This engine only runs as FluidEQ's child.
      status.reason = passthrough_reason_;
      status.problems = graph_problems_;
      status.channels = channels_;
      status.room = room_state_;
      status.rate = sample_rate_;
      status.latency = latency_;
      status.latency_parts = latency_parts_;
      status.latency_active = latency_active_;
      status.game_mode = game_mode_;
      if (const auto carried = fluideq_engine::output_carried_flag(endpoint_.guid)) {
        status.carried = carried->load(std::memory_order_relaxed);
      }
      if (const auto timing = fluideq_engine::output_block_timing(endpoint_.guid)) {
        const fluideq_engine::BlockTiming::Reading reading = timing->read();
        if (reading.blocks > 0) status.load = reading;
      }
      if (reload_failed_) status.problems.push_back("reload-failed");
      if (unwatched_) status.problems.push_back("unwatched");
      if (const auto song = leveling_ ? leveling_->last_song() : std::nullopt) {
        char id[17] = {};
        std::snprintf(id, sizeof(id), "%016llx",
                      static_cast<unsigned long long>(song->song_id));
        status.last_song = EngineStatus::FinishedSong{
            id, song->level_lufs, song->peak_db, song->seconds};
      }
      written = status_.publish(status, &why);
    }
    if (written) {
      status_failure_logged_ = false;
    } else if (!status_failure_logged_) {
      status_failure_logged_ = true;
      log_.write("could not write this output's status for the app (" + why +
                 ")");
    }
  } catch (...) {
    // A status the app never sees costs its notice, not the audio.
  }
}

bool OutputWatcher::follow_programme() noexcept {
  if (!leveling_) return false;
  try {
    const std::optional<std::string> text =
        read_endpoint_file(fluideq_engine::kProgrammeFileStem);
    const fluideq_engine::Programme programme =
        text ? fluideq_engine::parse_programme(*text)
             : fluideq_engine::Programme{};
    programme_song_ = programme.song_id;
    return leveling_->announce(programme);
  } catch (...) {
    return false;
  }
}

}  // namespace fluideq_linux
