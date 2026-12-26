/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The watcher's reload: reading the configuration, building the graph it
 * describes and handing that graph to the audio thread. Split from
 * `watcher.cpp`, which runs the thread and decides when a reload happens.
 */

#include <algorithm>
#include <exception>
#include <functional>
#include <memory>
#include <optional>
#include <string>
#include <utility>
#include <vector>

#include "chain_signature.h"
#include "config_file.h"
#include "dsp_chain.h"
#include "room_head.h"
#include "room_recording_file.h"
#include "song_level_memory.h"
#include "watcher.h"

namespace fluideq_engine {

namespace {

/**
 * The graph's delay stage by stage, by the names the app reads, in the order
 * the audio meets them, and only the stages that add anything.
 */
std::vector<std::pair<std::string, unsigned>> latency_parts_of(
    const Graph& graph) {
  const Graph::LatencyParts& parts = graph.latency_parts();
  // In the order the sound meets them — the rack's stages as
  // `feq_chain_process` runs them, then the graph's as `Graph::process`
  // does — because the page lists them as they come.
  const std::pair<const char*, uint32_t> named[] = {
      {"leveler", parts.rack.leveler},
      {"restoration", parts.rack.restoration},
      {"deEsser", parts.rack.deesser},
      {"dialogue", parts.rack.dialogue},
      {"exciter", 0u},
      {"bassForge", 0u},
      {"linearEq", parts.rack.eq},
      {"knobEq", 0u},
      {"footsteps", 0u},
      {"bassPunch", parts.rack.bass_punch},
      {"room", parts.rack.room},
      {"dimension", 0u},
      {"dynamics", 0u},
      {"maximizer", parts.rack.maximizer},
      {"headroom", parts.rack.headroom},
      {"master", 0u},
      {"eqPhase", parts.eq_phase},
      {"driver", 0u},
      {"headset", 0u},
      {"curve", 0u},
      {"smart", 0u},
      {"curvePhase", parts.curve_phase},
      {"convolution", parts.convolution},
      {"curves", parts.curves},
      {"guard", parts.guard},
      {"filters", 0u},
      {"preamp", 0u},
  };
  std::vector<std::pair<std::string, unsigned>> out;
  for (const auto& one : named) {
    const auto& active = graph.active_stages();
    if (one.second > 0u || std::find(active.begin(), active.end(), one.first) != active.end()) {
      out.emplace_back(one.first, one.second);
    }
  }
  return out;
}

}  // namespace

void Watcher::reload() {
  // The edit is heard first; its level follows (`level_mailbox.h`). A wake
  // that changed nothing — a flush, the app's temporary files — still gets
  // on with a level an interrupted reload left owed.
  load_chain();
  settle_level();
}

void Watcher::load_chain() {
  if (analysis_) analysis_->retry();
  try {
    const FileProvider provider = [](const std::wstring& path) {
      return read_config_file(path);
    };
    // With FluidEQ gone, nothing is read at all: the graph is built from an
    // empty chain, which is pass-through, rack included.
    const bool owner = owner_present();
    const Chain chain =
        owner ? resolve_chain(config_dir_, endpoint_, provider) : Chain{};
    // `UnlockForProcess` waits for this thread with no timeout, so every
    // phase that takes real time is followed by a chance to abandon: the
    // resolve above reads a directory of files, the construction below
    // designs a FIR and allocates a convolver per channel.
    if (stop_requested()) {
      return;
    }
    // Source ownership is independent of each output's controls. Resolve
    // routing first so a receiver uses the source scan only while it reads
    // that exact endpoint; all other outputs retain their own live leveling.
    const bool finished_song = owner && follow_programme();
    // Another song: what the level moved by between two sounds on the last
    // one says nothing of this one (`level_returns.h`).
    if (finished_song && returns_) {
      returns_->forget();
    }
    const bool split_moved = follow_split(owner);
    const SourceAnalysis source = read_source(owner);
    if (source_invalid_) {
      source_prepare_failed_ = true;
      report_status(true);
      return;
    }

    // A head edit can leave every rack value unchanged. Read its identity
    // before the signature comparison, or a head published after its rack
    // would never be heard until an unrelated control moved.
    const auto head_name = endpoint_config_name(kRoomHeadFileStem, endpoint_);
    std::optional<std::string> head_text = owner && head_name
        ? read_config_file(config_dir_ + L"\\" + *head_name) : std::nullopt;
    if (head_text != room_head_text_) {
      std::optional<RoomHead> parsed = head_text
          ? parse_room_head(*head_text, static_cast<double>(sample_rate_))
          : std::nullopt;
      // Swap only after parsing succeeds, keeping the cached identity and
      // generation coherent even when an allocation fails during reload.
      room_head_.swap(parsed);
      room_head_text_.swap(head_text);
      room_head_generation_ += 1;
      // The new head was parsed without the recording the old one carried.
      room_recording_key_ = 0;
    }
    if (stop_requested()) return;

    // Main publishes the selected head before its rack. A notification can
    // land between those atomic file replacements; keep the complete graph
    // already playing until both files name the same head.
    FeqChainSettings requested{};
    if (room_head_ && room_head_->size >= 0 &&
        decode_dsp_chain(chain.dsp_values, &requested) &&
        requested.enabled != 0 && requested.room.enabled != 0 &&
        requested.room.head != room_head_->size) {
      return;
    }
    // A recorded room is a file of its own, named by the rack and read only
    // when it names another: a second of seven speakers is megabytes, and a
    // dial being turned loads this chain again and again.
    const uint32_t recording_key =
        requested.enabled != 0 && requested.room.enabled != 0 &&
                requested.room.renderer_version == FEQ_ROOM_RECORDED
            ? static_cast<uint32_t>(requested.room.preset) : 0u;
    if (room_head_ && recording_key != room_recording_key_) {
      std::shared_ptr<const FeqRoomRecording> recording;
      if (recording_key != 0) {
        const auto name =
            endpoint_config_name(kRoomRecordingFileStem, endpoint_);
        const std::optional<std::string> bytes = owner && name
            ? read_config_file(config_dir_ + L"\\" + *name,
                               kMaxRoomRecordingBytes)
            : std::nullopt;
        const auto key = bytes ? room_recording_key(*bytes) : std::nullopt;
        // The app writes the room and then the rack that names it. Between
        // the two, what is playing goes on.
        if (key && *key != recording_key) return;
        if (bytes) {
          recording = parse_room_recording(*bytes,
                                           static_cast<double>(sample_rate_));
        }
      }
      room_recording_key_ = recording != nullptr ? recording_key : 0;
      if (recording != room_head_->recording) {
        room_head_->recording = std::move(recording);
        room_head_generation_ += 1;
      }
      if (stop_requested()) return;
    }

    // Presence and head content both change the graph independently of the
    // chain. A generation represents the exact cached bytes, including a
    // missing or invalid head, without copying its 600 kB into the signature.
    std::string next = signature_of(chain) + (owner ? "|o=1" : "|o=0") +
                       "|h=" + std::to_string(room_head_generation_) +
                       "|s=" + source.identity;
    // Nothing to do when the configuration is byte-for-byte what it already
    // was — which is every flush of the audio pipeline, and most of the wakes
    // this directory produces, the app's own temporary files included.
    if (have_signature_ && next == signature_) {
      // A new song through the chain already playing builds no graph: the
      // guard finds it by its chain (`SongLevelMemory::turn_of`).
      follow_song(source);
      const bool recovered = source_prepare_failed_;
      source_prepare_failed_ = false;
      if (recovered && rack_source_ != nullptr) source_report_ = rack_source_->source_report();
      if (finished_song || split_moved || recovered) {
        report_status(true);
      }
      return;
    }

    const RoomHead* const head = room_head_ ? &*room_head_ : nullptr;
    // The graph published last runs a rack this one may be able to keep
    // running (`Graph`'s `rack_from`), but only if it was built through the
    // same head: the head is one object, re-parsed in place when it changes.
    const Graph* const rack_from =
        rack_source_head_ == room_head_generation_ ? rack_source_ : nullptr;
    // Whether the graph being replaced was changing the sound: if so, a
    // chain with nothing for this output still fades the EQ out rather than
    // cutting it, and keeps the timeline (`Graph`'s `follows_processing`).
    // `active()` cannot return a graph already destroyed — see `GraphSlot`.
    const Graph* const running = slot_.active();
    const bool follows_processing =
        running != nullptr && !running->is_passthrough();
    auto graph = std::make_unique<Graph>(
        chain, sample_rate_, channels_, max_frames_,
        leveling_ ? leveling_->memory() : nullptr, channel_mask_, head,
        follows_processing, rack_from, &source);
    if (!graph->source_report().ready) {
      source_report_ = graph->source_report();
      source_prepare_failed_ = true;
      for (const auto& warning : graph->warnings()) log_.write(warning);
      report_status(true);
      return;
    }
    // Once per rack built: a kept rack has said it already.
    const bool rack_kept = rack_from != nullptr && graph->rack_is_shared_with(*rack_from);
    if (!graph->room_note().empty() && !rack_kept) {
      log_.write(graph->room_note());
    }
    if (stop_requested()) {
      // The half-built graph dies with the `unique_ptr`, having never been
      // reachable from the slot. Recording the signature is left undone with
      // it, so an abandoned rebuild cannot be mistaken for a loaded one.
      return;
    }
    if (rack_source_ != nullptr) {
      const auto& before = rack_source_->source_report();
      const auto& after = graph->source_report();
      if (before.library != after.library || before.engine_owner != after.engine_owner ||
          before.source != after.source ||
          before.epoch != after.epoch) {
        // A different source/seek gets a fresh prediction window. Old graphs
        // own the old window until their ordinary control-thread retirement;
        // no history is cleared under an active audio callback.
        owed_level_.reset();
        others_from_ = UINT64_MAX;
        open_level_prediction();
      }
    }
    graph->request_state_transfer();
    // As the rack just built was given it, for a replay of that rack
    // (`whole_level`) — less the voice cleaner's model and runtime.
    replay_source_ = source;
    replay_source_.voice_available = false;
    replay_source_.voice_model.clear();
    replay_source_.voice_runtime.clear();
    replay_source_.voice_model_guard.reset();
    const bool level_owed = plan_level(chain, *graph);
    // Which song plays through this chain, told before the graph can be
    // heard: its guard finds the turn already its own.
    song_chain_ = 0;
    try {
      song_chain_ = std::hash<std::string>{}(LevelPredictor::whole_signature(chain)) | 1u;
    } catch (...) {
      // Without a name for the chain no song is followed through it.
    }
    follow_song(source);
    if (leveling_ && song_chain_ != 0) {
      graph->follow_songs(leveling_->song_levels(), SongLevelMemory::tag_of(song_chain_));
    }
    // Said once, as the graph that did it is replaced: a count that only
    // ever lived on the audio thread, where nothing may write a log line.
    if (const Graph* previous = slot_.active()) {
      const uint32_t silenced = previous->silenced_blocks();
      if (silenced > 0) {
        log_.write("silenced " + std::to_string(silenced) +
                   " block(s) whose samples were not all real numbers");
      }
    }
    log_chain(chain, *graph, owner);
    const bool processing = !graph->is_passthrough();
    std::vector<std::string> problems = graph->problems();
    room_state_ = graph->room_state();
    latency_ = processing ? graph->latency_frames() : 0u;
    latency_active_ = processing ? graph->active_stages() : std::vector<std::string>{};
    latency_parts_ = processing ? latency_parts_of(*graph)
                                : std::vector<std::pair<std::string, unsigned>>{};
    // Like the delay above: passing the sound through, nothing runs in any
    // mode, and a page saying "game mode" over a chain that is not playing
    // would be describing the configuration, not the sound.
    game_mode_ = processing && graph->low_latency();
    publish(std::move(graph));
    owe_level(chain, level_owed);
    signature_.swap(next);
    have_signature_ = true;
    last_processing_ = processing;
    last_owner_ = owner;
    graph_problems_.swap(problems);
    reload_failed_ = false;
    source_prepare_failed_ = false;
    report_status(true);
  } catch (const std::exception& error) {
    log_.write(std::string("configuration reload failed: ") + error.what());
    reload_failed_ = true;
    report_status(true);
  } catch (...) {
    log_.write("configuration reload failed");
    reload_failed_ = true;
    report_status(true);
  }
}

void Watcher::publish(std::unique_ptr<Graph> graph) {
  if (analysis_) graph->set_meters(analysis_->meters(), analysis_->activity());
  if (analysis_) graph->set_output_meters(&analysis_->output_gain, &analysis_->output_enabled, &analysis_->output_active);
  graph->own_history(history_, raw_history_);
  if (leveling_) graph->remember_level_in(leveling_->auto_level());
  // Ownership is recorded before the graph becomes reachable: if this
  // allocation throws, the unique_ptr still holds the only reference and
  // frees it, and the audio thread never saw it.
  owned_.push_back(OwnedGraph{graph.get(), 0});
  Graph* const raw = graph.release();
  rack_source_ = raw;
  source_report_ = raw->source_report();
  rack_source_head_ = room_head_generation_;

  slot_.set_latency(raw->latency_frames());
  Graph* const unconsumed = slot_.publish(raw);
  // Read after the exchange: a block that increments this counter from here
  // on cannot have adopted anything older than what was just published.
  owned_.back().blocks_at_publish = slot_.blocks();

  if (unconsumed != nullptr) {
    // The exchange took it back out of `pending` still unread, which is proof
    // the audio thread never adopted it — the common case on an idle endpoint,
    // and what stops a user dragging a band with nothing playing from piling
    // up a graph per frame until the stream starts.
    const auto found = std::find_if(
        owned_.begin(), owned_.end(),
        [unconsumed](const OwnedGraph& at) { return at.graph == unconsumed; });
    if (found != owned_.end()) {
      delete found->graph;
      owned_.erase(found);
    }
  }
  reclaim();
}

void Watcher::reclaim() { reclaim_graphs(owned_, slot_.blocks()); }

}  // namespace fluideq_engine
