/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

#include "engine.h"

#include <algorithm>
#include <functional>
#include <string>
#include <utility>

#include "config_file.h"
#include "dsp_chain.h"
#include "level_prediction.h"
#include "posix_path.h"
#include "programme.h"
#include "room_head.h"
#include "song_level_memory.h"
#include "status_report.h"

namespace fluideq_mac {

namespace {

/** The rack's "every channel" switch on the wire: the last value but two. */
constexpr size_t kEveryChannel = FEQ_CHAIN_PARAM_LEAD - 3;

/**
 * Stereo on an output with more speakers: the rack runs on the front pair,
 * so its Room takes two channels for what they are — a front stage, or
 * spread round the room if that is asked — and the silent speakers pass by
 * it. The Room holds that switch on by itself, which is right for 5.1 and
 * leaves stereo with nothing to spread, so only a rack with the Room on is
 * touched: any other sounds the same either way. True when it was.
 */
bool keep_to_the_front(fluideq_engine::Chain& chain) {
  FeqChainSettings asked{};
  if (chain.dsp_values.size() <= kEveryChannel ||
      !fluideq_engine::decode_dsp_chain(chain.dsp_values, &asked) ||
      asked.room.enabled == 0 || asked.surround_all_channels == 0) {
    return false;
  }
  const double before = chain.dsp_values[kEveryChannel];
  chain.dsp_values[kEveryChannel] = 0.0;
  // Read back rather than trusted: a value added to the wire moves this one,
  // and another switched off in its place would be heard and never explained.
  if (!fluideq_engine::decode_dsp_chain(chain.dsp_values, &asked) ||
      asked.surround_all_channels != 0) {
    chain.dsp_values[kEveryChannel] = before;
    return false;
  }
  return true;
}

}  // namespace

Engine::Engine(std::wstring config_dir, fluideq_engine::AnalysisLink* analysis,
               std::string voice_runtime)
    : config_dir_(std::move(config_dir)),
      analysis_(analysis),
      voice_runtime_(std::move(voice_runtime)) {}

Engine::~Engine() { release_all(); }

std::optional<fluideq_engine::SongReport> Engine::last_song() const {
  return leveling_ ? leveling_->last_song() : std::nullopt;
}

void Engine::give_way_to(std::function<bool()> stopping,
                         std::function<bool()> changing) {
  level_.stopping_ = std::move(stopping);
  level_.changing_ = std::move(changing);
}

void Engine::settle_level() noexcept {
  try {
    level_.settle_level();
  } catch (...) {
    // The graph then finds its level the way it did before there was one to
    // send: the worst case, and a climb.
  }
}

void Engine::open_level(const EngineFormat& format) {
  level_.owed_level_.reset();
  level_.others_from_ = UINT64_MAX;
  level_.looks_missed_ = 0;
  level_.sample_rate_ = format.sample_rate;
  level_.channels_ = format.layout.channels;
  level_.channel_mask_ = format.layout.mask;
  level_layout_ = format.layout;
  // Says so itself, and leaves every edit's level found the old way, if the
  // window cannot be had.
  level_.open_level_prediction();
}

bool Engine::follow_programme() noexcept {
  if (!leveling_) {
    return false;
  }
  try {
    const auto name = fluideq_engine::endpoint_config_name(
        fluideq_engine::kProgrammeFileStem,
        fluideq_engine::Endpoint{leveling_endpoint_, {}});
    const std::optional<std::string> text = name
        ? read_config_file(config_dir_ + L"\\" + *name) : std::nullopt;
    // No file is no song: the app deletes it on quit, and silence is then
    // what ends a programme — the Windows effect's own rule.
    const fluideq_engine::Programme programme =
        text ? fluideq_engine::parse_programme(*text)
             : fluideq_engine::Programme{};
    // The song a level is remembered for (`Watcher::follow_song`).
    level_.programme_song_ = programme.song_id;
    return leveling_->announce(programme);
  } catch (...) {
    return false;  // A song not followed levels like a source with no title.
  }
}

fluideq_engine::SourceAnalysis Engine::read_source() {
  const std::optional<std::string> text = read_config_file(
      config_dir_ + L"\\" + fluideq_engine::kSourceAnalysisFile);
  std::optional<fluideq_engine::SourceAnalysis> parsed =
      text ? fluideq_engine::parse_source_analysis(*text) : std::nullopt;
  if (parsed && parsed->voice_available && !voice_runtime_.empty()) {
    parsed->voice_runtime = voice_runtime_;
    parsed->voice_model_guard = voice_model_.verified(parsed->voice_model);
  } else {
    voice_model_.let_go();
  }
  // Always a live source, never the Library's own: on a Mac the Library's
  // player runs the rack on what it plays, and the app is told so by a status
  // that claims no source (`Controller::report`). What is taken from the file
  // is the Voice module's model, which every app's sound can use.
  return fluideq_engine::source_for_endpoint(parsed, fluideq_engine::Endpoint{},
                                             std::wstring(), false);
}

ReloadResult Engine::reload(const fluideq_engine::Endpoint& endpoint,
                            const EngineFormat& format) {
  reclaim();
  // The app's display connection, if it is not up: the effect asks again on
  // every reload too, which is how a window opened after the engine started
  // gets its meters without anything waiting on a clock.
  if (analysis_ != nullptr) {
    analysis_->retry();
  }

  ReloadResult result;
  // Kept per output for the life of this process, so a song learned on the
  // headphones is still learned when they come back from the speakers.
  const bool another_output = !leveling_ || leveling_endpoint_ != endpoint.guid;
  if (another_output) {
    leveling_ = fluideq_engine::leveling_for(endpoint.guid);
    leveling_endpoint_ = endpoint.guid;
    level_.leveling_ = leveling_;
  }
  // The music a level is judged on is one output's, in one format: another
  // of either starts a fresh window, as a new lock does on Windows.
  if (another_output || level_.sample_rate_ != format.sample_rate ||
      !(level_layout_ == format.layout)) {
    open_level(format);
  }
  // Before the comparison and outside the signature: a new song is a change
  // worth reading on every wake, and never one worth a new chain.
  result.finished_song = follow_programme();
  // Another song: what the level moved by between two sounds on the last
  // one says nothing of this one (`level_returns.h`).
  if (result.finished_song && level_.returns_) {
    level_.returns_->forget();
  }

  // Everything the resolver opened, byte for byte, with the output and the
  // format beside it. The watch wakes this for every file the app writes —
  // its temporary files included — and most of those wakes change nothing
  // the graph is made of; rebuilding anyway would re-prime every filter for
  // a configuration that is the same one.
  std::string seen;
  const fluideq_engine::FileProvider provider =
      [&seen](const std::wstring& path) {
        std::optional<std::string> text = read_config_file(path);
        seen += fluideq_engine::posix_path(path);
        seen.push_back('\0');
        if (text) {
          seen += *text;
        } else {
          // A byte no text file FluidEQ writes contains, so "absent" can
          // never be confused with a file whose contents are that word.
          seen.push_back('\x01');
        }
        seen.push_back('\0');
        return text;
      };
  fluideq_engine::Chain chain =
      fluideq_engine::resolve_chain(config_dir_, endpoint, provider);
  const bool front_only = format.layout.surround() &&
                          !format.surround_playing && keep_to_the_front(chain);
  // The room's head, beside the rack file, read through the same provider so
  // a new head is a change like any other file. No file is no head, which the
  // rack reports as a room it cannot build. Main writes a head per output:
  // the retired shared file must never supply another output's head when this
  // one has none.
  const auto head_name = fluideq_engine::endpoint_config_name(
      fluideq_engine::kRoomHeadFileStem, endpoint);
  std::optional<std::string> head_text = head_name
      ? provider(config_dir_ + L"\\" + *head_name) : std::nullopt;
  if (head_text != head_text_ || head_rate_ != format.sample_rate) {
    std::optional<fluideq_engine::RoomHead> parsed = head_text
        ? fluideq_engine::parse_room_head(
              *head_text, static_cast<double>(format.sample_rate))
        : std::nullopt;
    // Swapped only after parsing, so a failed allocation leaves what is kept
    // in step with what the graphs already playing were built through.
    head_.swap(parsed);
    head_text_.swap(head_text);
    head_rate_ = format.sample_rate;
    head_generation_ += 1;
  }
  // Re-parsed in place, so the address holds for as long as there is a head.
  level_.room_head_ = head_ ? &*head_ : nullptr;
  const fluideq_engine::SourceAnalysis source = read_source();

  // Main writes the head before the rack that asks for it, and a wake can
  // land between the two: what is playing stays until both name one head.
  FeqChainSettings requested{};
  if (have_signature_ && head_ && head_->size >= 0 &&
      fluideq_engine::decode_dsp_chain(chain.dsp_values, &requested) &&
      requested.enabled != 0 && requested.room.enabled != 0 &&
      requested.room.head != head_->size) {
    result.processing = processing_;
    result.matched = matched_;
    return result;
  }

  std::string next = std::move(seen);
  next += fluideq_engine::posix_path(endpoint.guid);
  next += '|';
  next += std::to_string(format.sample_rate);
  next += '|';
  next += std::to_string(format.max_frames);
  next += '|';
  next += std::to_string(format.layout.channels);
  next += '|';
  next += std::to_string(format.layout.mask);
  next += front_only ? "|front|" : "|";
  next += source.identity;

  if (have_signature_ && next == signature_) {
    // A new song through the chain already playing builds no graph: the
    // guard finds it by its chain (`SongLevelMemory::turn_of`).
    level_.follow_song(source);
    result.processing = processing_;
    result.matched = matched_;
    return result;
  }

  // A stereo mix has no channel mask, which is what a plain two-channel
  // format means to the rack: the front pair, and no subwoofer feed for the
  // exciter to leave alone. An output's own speakers name theirs.
  //
  // The graph published last hands its rack on where nothing the rack is
  // built from has changed, so an EQ drag over a Room preset neither rebuilds
  // the room at every step nor restarts what the rack has learned.
  const fluideq_engine::Graph* const rack_from =
      rack_source_head_ == head_generation_ ? rack_source_ : nullptr;
  auto graph = std::make_unique<fluideq_engine::Graph>(
      chain, format.sample_rate, format.layout.channels, format.max_frames,
      leveling_ ? leveling_->memory() : nullptr, format.layout.mask,
      head_ ? &*head_ : nullptr, false, rack_from, &source);
  const bool rack_kept =
      rack_from != nullptr && graph->rack_is_shared_with(*rack_from);
  if (rack_source_ != nullptr) {
    const auto& before = rack_source_->source_report();
    const auto& after = graph->source_report();
    if (before.library != after.library ||
        before.engine_owner != after.engine_owner ||
        before.source != after.source || before.epoch != after.epoch) {
      // Another source gets a fresh window; the graphs still playing keep
      // the old one alive until they are retired.
      open_level(format);
    }
  }
  graph->request_state_transfer();
  // From here to the publish, the order the effect keeps (`watcher_load.cpp`).
  // As the rack just built was given it, for a replay of that rack — less the
  // voice cleaner's model, which a replay must not load a second time.
  level_.replay_source_ = source;
  level_.replay_source_.voice_available = false;
  level_.replay_source_.voice_model.clear();
  level_.replay_source_.voice_runtime.clear();
  level_.replay_source_.voice_model_guard.reset();
  const bool level_owed = level_.plan_level(chain, *graph);
  // Which song plays through this chain, told before the graph can be heard:
  // its guard finds the turn already its own.
  level_.song_chain_ = 0;
  try {
    level_.song_chain_ =
        std::hash<std::string>{}(
            fluideq_engine::LevelPredictor::whole_signature(chain)) |
        1u;
  } catch (...) {
    // Without a name for the chain no song is followed through it.
  }
  level_.follow_song(source);
  if (leveling_ && level_.song_chain_ != 0) {
    graph->follow_songs(
        leveling_->song_levels(),
        fluideq_engine::SongLevelMemory::tag_of(level_.song_chain_));
  }

  result.rebuilt = true;
  result.processing = !graph->is_passthrough();
  result.matched = chain.matched;
  result.warnings = graph->warnings();
  result.problems = graph->problems();
  // Once per rack built: a kept rack has said it already.
  result.room_note = rack_kept ? std::string() : graph->room_note();

  // Like the delay itself: passing the sound through, nothing runs in any
  // mode, and a page saying "game mode" over a chain that is not playing
  // would be describing the configuration, not the sound.
  GraphFacts facts;
  facts.processing = result.processing;
  facts.problems = graph->problems();
  facts.room = graph->room_state();
  if (result.processing) {
    facts.latency = graph->latency_frames();
    facts.latency_parts = latency_parts_of(*graph);
    facts.latency_active = graph->active_stages();
    facts.game_mode = graph->low_latency();
  }

  if (analysis_ != nullptr) {
    graph->set_meters(analysis_->meters(), analysis_->activity());
    graph->set_output_meters(&analysis_->output_gain,
                             &analysis_->output_enabled,
                             &analysis_->output_active);
  }
  // Auto normalize goes on from where this output's music last settled, for
  // as long as this process lives (`auto_level_memory.h`): the engine frees
  // every graph whenever it lets the sound go — nothing playing needs it, the
  // output changed — and each start would otherwise climb from the curve's
  // own level again.
  if (leveling_) {
    graph->remember_level_in(leveling_->auto_level());
  }
  // The music as it reaches the EQ and as it arrives, kept for the level of
  // the edit after this one; a graph keeps its window alive until retired.
  graph->own_history(level_.history_, level_.raw_history_);
  channels_.store(format.layout.channels, std::memory_order_relaxed);
  chunk_frames_.store(format.max_frames, std::memory_order_relaxed);
  publish(std::move(graph));
  level_.owe_level(chain, level_owed);
  signature_.swap(next);
  have_signature_ = true;
  processing_ = result.processing;
  matched_ = result.matched;
  facts_ = std::move(facts);
  return result;
}

void Engine::publish(std::unique_ptr<fluideq_engine::Graph> graph) {
  // Ownership is recorded before the graph becomes reachable: if this
  // allocation throws, the unique_ptr still holds the only reference and
  // frees it, and the audio thread never saw it.
  owned_.push_back(fluideq_engine::OwnedGraph{graph.get(), 0});
  fluideq_engine::Graph* const raw = graph.release();
  rack_source_ = raw;
  rack_source_head_ = head_generation_;

  fluideq_engine::Graph* const unconsumed = slot_.publish(raw);
  // Read after the exchange: a block that increments this counter from here
  // on cannot have adopted anything older than what was just published.
  owned_.back().blocks_at_publish = slot_.blocks();

  if (unconsumed != nullptr) {
    // Taken back out of `pending` unread, which is proof the audio thread
    // never adopted it — a band dragged with nothing playing.
    const auto found = std::find_if(
        owned_.begin(), owned_.end(),
        [unconsumed](const fluideq_engine::OwnedGraph& at) {
          return at.graph == unconsumed;
        });
    if (found != owned_.end()) {
      delete found->graph;
      owned_.erase(found);
    }
  }
  reclaim();
}

void Engine::reclaim() noexcept {
  fluideq_engine::reclaim_graphs(owned_, slot_.blocks());
}

void Engine::release_all() noexcept {
  slot_.clear();
  for (const fluideq_engine::OwnedGraph& retired : owned_) {
    delete retired.graph;
  }
  owned_.clear();
  rack_source_ = nullptr;
  have_signature_ = false;
  processing_ = false;
  matched_ = false;
  facts_ = GraphFacts{};
  chunk_frames_.store(0, std::memory_order_relaxed);
  channels_.store(0, std::memory_order_relaxed);
  // No graph is left to send a level to, and the next one starts as a new
  // lock does on Windows: a fresh window at the next `reload`. What the
  // output remembers of its chains and songs is kept (`leveling_board.h`).
  level_.owed_level_.reset();
  level_.others_from_ = UINT64_MAX;
  level_.sample_rate_ = 0;
}

void Engine::process(float* const* planar, uint32_t frames) noexcept {
  fluideq_engine::Graph* const graph = slot_.adopt();
  const uint32_t chunk = chunk_frames_.load(std::memory_order_relaxed);
  if (graph != nullptr) {
    // Every block, as the effect does, so the DSP page stops on the last
    // frame of music rather than freezing on it when there is none.
    graph->report_meter_activity(chunk > 0 && !graph->is_passthrough());
  }
  if (graph != nullptr && chunk > 0 && !graph->is_passthrough()) {
    const uint32_t channels = channels_.load(std::memory_order_relaxed);
    float* pieces[FEQ_CHAIN_MAX_CHANNELS];
    for (uint32_t done = 0; done < frames;) {
      const uint32_t now = std::min(chunk, frames - done);
      for (uint32_t channel = 0; channel < channels; ++channel) {
        pieces[channel] = planar[channel] + done;
      }
      graph->process(pieces, now);
      done += now;
    }
  }
  slot_.finish_block();
  // Last, as the effect does it: the rack's Voice module works on a thread of
  // its own and sleeps until a block rings for it. One atomic exchange and a
  // kernel wake, and nothing at all while no worker is armed.
  if (graph != nullptr) {
    graph->wake_workers();
  }
}

}  // namespace fluideq_mac
