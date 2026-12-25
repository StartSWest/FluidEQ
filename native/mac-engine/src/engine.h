/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The macOS engine's hold on one graph.
 *
 * The same `Graph` the Windows effect runs, built off the audio thread from
 * the same files by the same resolver, handed to the audio thread through the
 * same `GraphSlot`, and freed by the Windows effect's own rule
 * (`graph_reclaim.h`): two completed blocks after the publish that
 * superseded it, and never while a newer graph is still crossing over from
 * it. A preset switch that moves the delay plays the old graph beside the new
 * one until the cross is done, and this engine once freed it at the grace
 * period alone — the audio thread then ran a freed rack, and the engine
 * crashed on preset switches (2026-10-01, four times in a day).
 *
 * The DSP rack comes with it, as it does there: the resolver reads the app's
 * `fluideq-dsp-<guid>.txt`, the rack's live leveling keeps what it learns in the
 * output's memory (`leveling_board.h`) across every rebuild and follows the
 * song the app names in `fluideq-programme-<guid>.txt`, and the room is built from
 * the head the app writes beside them. Nothing here knows about Core Audio:
 * the tap, the device and the directory watch are the rest of this program.
 *
 * And Auto normalize's level with it (`mac_level_watcher.h`): each graph is
 * published the moment it is built and its level follows, worked out on the
 * music just heard by the effect's own code — a preset lands at its own
 * volume, a sound gone back to goes back by the distance it came, and a song
 * heard before starts where it settled.
 */
#ifndef FLUIDEQ_MAC_ENGINE_ENGINE_H
#define FLUIDEQ_MAC_ENGINE_ENGINE_H

#include <atomic>
#include <cstdint>
#include <functional>
#include <memory>
#include <optional>
#include <string>
#include <utility>
#include <vector>

#include "fluideq_engine/config.h"
#include "fluideq_engine/graph.h"
#include "graph_reclaim.h"
#include "graph_slot.h"
#include "leveling_board.h"
#include "mac_analysis_link.h"
#include "mac_level_watcher.h"
#include "room_head.h"
#include "source_analysis.h"
#include "speaker_layout.h"
#include "voice_model.h"

namespace fluideq_mac {

struct EngineFormat {
  uint32_t sample_rate = 0;
  /** The largest block one `Graph::process` call takes; bigger ones are cut. */
  uint32_t max_frames = 0;
  /** The channels the graph runs on, and the speakers they are. */
  SpeakerLayout layout{};
  /**
   * On an output taken apart into its speakers, that what plays reaches more
   * than the front pair (`surround_sound.h`). Stereo there is stereo to the
   * Room too, which spreads it if asked, instead of 5.1 with four silent
   * speakers.
   */
  bool surround_playing = false;
};

/** What one reload found, for the log and for whether to tap at all. */
struct ReloadResult {
  /** The graph now published does work: the sound must come through here. */
  bool processing = false;
  /** A new graph was built; false when nothing that decides it had changed. */
  bool rebuilt = false;
  /** The resolver found a block for this output (`Chain::matched`). */
  bool matched = false;
  /** This wake ended a song the app had named, which the status reports. */
  bool finished_song = false;
  std::vector<std::string> warnings;
  std::vector<std::string> problems;
  /** What the room folds and through which head, or empty. */
  std::string room_note;
};

/**
 * What the published graph does, in the status file's own terms
 * (`EngineStatus`). Kept from the build rather than read off the graph when a
 * status is written, because statuses are also written when no graph is
 * built — the tap starting, sound first arriving, a song ending — and the
 * published graph belongs to the audio thread by then.
 */
struct GraphFacts {
  bool processing = false;
  std::vector<std::string> problems;
  std::string room = "off";
  uint32_t latency = 0;
  std::vector<std::pair<std::string, unsigned>> latency_parts;
  std::vector<std::string> latency_active;
  bool game_mode = false;
};

class Engine {
 public:
  /**
   * `analysis` is where the published graphs report what the DSP page and
   * the automatic preamp's readout draw, or null for nowhere; it outlives
   * this engine. `voice_runtime` is the ONNX Runtime library the app ships,
   * which the rack's Voice module runs its model in; empty leaves Voice off
   * and the rest of the rack playing.
   */
  Engine(std::wstring config_dir, fluideq_engine::AnalysisLink* analysis,
         std::string voice_runtime = {});
  ~Engine();
  Engine(const Engine&) = delete;
  Engine& operator=(const Engine&) = delete;

  /**
   * Control thread. Reads the configuration for `endpoint` and publishes a
   * graph for it when anything that decides the graph has changed — the
   * bytes of any file the resolver opened, the room's head, the output, or
   * the format. Follows the song the app names on every call, whether or not
   * a graph is built. Throws only what `Graph`'s constructor throws (an
   * allocation failure).
   */
  ReloadResult reload(const fluideq_engine::Endpoint& endpoint,
                      const EngineFormat& format);

  /**
   * Control thread, once the audio thread has stopped for good: every graph
   * is freed and the next `reload` builds from scratch. What leveling learned
   * is kept — it is the output's, not the graph's.
   */
  void release_all() noexcept;

  /**
   * Audio thread. In place over the planar buffers of the last format's
   * layout, which only changes with the audio thread stopped and the graphs
   * let go (`release_all`). `frames`
   * may be larger than the graph's block; it is processed in pieces.
   * No allocation, lock, system call or throw.
   */
  void process(float* const* planar, uint32_t frames) noexcept;

  /** Control thread: the published graph, as the status describes it. */
  const GraphFacts& facts() const noexcept { return facts_; }

  /** Control thread: the last song live leveling finished on this output. */
  std::optional<fluideq_engine::SongReport> last_song() const;

  /**
   * Control thread, after `reload` and whatever the caller does with its
   * answer: works out the level the newest graph is waiting for and sends it
   * (`Watcher::settle_level`). Apart from `reload` because it replays up to
   * ten seconds of music, and the sound must not wait behind that to start.
   * Gives way to a newer change and is then called again by the wake that
   * change makes. Nothing to do, and nothing done, when no level is owed.
   */
  void settle_level() noexcept;

  /**
   * Once, before the first `reload`: how a level being worked out learns
   * that the engine is stopping or that the configuration changed again
   * (`DirWatch::stop_requested`, `DirWatch::change_pending`).
   */
  void give_way_to(std::function<bool()> stopping,
                   std::function<bool()> changing);

 private:
  bool follow_programme() noexcept;
  fluideq_engine::SourceAnalysis read_source();
  /** A fresh window of music for a level to be judged on, in this format. */
  void open_level(const EngineFormat& format);
  void publish(std::unique_ptr<fluideq_engine::Graph> graph);
  void reclaim() noexcept;

  std::wstring config_dir_;
  fluideq_engine::AnalysisLink* analysis_;
  fluideq_engine::GraphSlot slot_;
  /** Every graph that may still be reachable, oldest first. */
  std::vector<fluideq_engine::OwnedGraph> owned_;
  std::string signature_;
  bool have_signature_ = false;
  bool processing_ = false;
  bool matched_ = false;
  GraphFacts facts_;
  std::string voice_runtime_;
  VoiceModel voice_model_;
  /**
   * The room's head, one object for this engine's life and re-parsed in
   * place: a rack is handed on to the next graph only while the head it was
   * built through is still this one, which `head_generation_` counts.
   */
  std::optional<fluideq_engine::RoomHead> head_;
  std::optional<std::string> head_text_;
  uint32_t head_rate_ = 0;
  uint64_t head_generation_ = 0;
  /** The graph published last, whose rack the next may keep running. */
  const fluideq_engine::Graph* rack_source_ = nullptr;
  uint64_t rack_source_head_ = 0;
  /** The output's leveling, for as long as this process lives. */
  std::shared_ptr<fluideq_engine::Leveling> leveling_;
  std::wstring leveling_endpoint_;
  /** The published graphs' block size, read by the audio thread to cut. */
  std::atomic<uint32_t> chunk_frames_{0};
  /** And how many channels they run on. */
  std::atomic<uint32_t> channels_{0};
  /** The layout the window of music below was opened for. */
  SpeakerLayout level_layout_;
  /**
   * Each graph's level, as the effect decides it. Outlives every graph: a
   * graph reads its level from this object's mailbox on the audio thread,
   * and the destructor frees the graphs before any member goes.
   */
  fluideq_engine::Watcher level_;
};

}  // namespace fluideq_mac

#endif  // FLUIDEQ_MAC_ENGINE_ENGINE_H
