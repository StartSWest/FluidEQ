/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Auto normalize's level for an edit, on a Mac: the half of the Windows
 * effect's `Watcher` that decides it.
 *
 * The effect's `watcher_level.cpp` keeps the music a level is judged on, says
 * before a graph is published whether a level will follow it, works that
 * level out once the graph is playing and remembers what each chain and each
 * song asked. This engine once had none of it: a preset switch dropped the
 * level by the worst case and climbed back over half a minute, which 3.0
 * ended on Windows. That file is compiled here exactly as `main` wrote it
 * (`CMakeLists.txt` copies it beside a "watcher.h" that is this header), so
 * what it does next on Windows it does on a Mac without a line written for
 * the Mac.
 *
 * So this class is named `Watcher` and has the members that file names, and
 * nothing of the effect's thread, events or files: `fluideq_mac::Engine`
 * builds and publishes the graphs and calls in here around each one, in the
 * order `watcher_load.cpp` does. A member that file starts to use and this
 * lacks stops the Mac build at that line, which is the moment to add it.
 */
#ifndef FLUIDEQ_MAC_ENGINE_MAC_LEVEL_WATCHER_H
#define FLUIDEQ_MAC_ENGINE_MAC_LEVEL_WATCHER_H

#include <cstdint>
#include <functional>
#include <limits>
#include <memory>
#include <optional>

#include "fluideq_engine/config.h"
#include "fluideq_engine/graph.h"
#include "input_history.h"
#include "level_mailbox.h"
#include "level_prediction.h"
#include "level_returns.h"
#include "leveling_board.h"
#include "mac_effect_log.h"
#include "room_head.h"
#include "source_analysis.h"

namespace fluideq_engine {

class Watcher {
 public:
  // --- Defined by the effect's own `watcher_level.cpp`. ---

  /** A fresh window of music and a predictor that has accepted no chain. */
  void open_level_prediction();
  /** Before a graph is published: whether a level will be sent after it. */
  bool plan_level(const Chain& chain, Graph& graph);
  /** After the publish: what is now owed, or that this chain is the basis. */
  void owe_level(const Chain& chain, bool owed);
  /** Works the owed level out and posts it; gives way to a newer change. */
  void settle_level();
  /** Which song plays through the chain last published. */
  void follow_song(const SourceAnalysis& source) noexcept;

  // --- What the engine keeps in step, where the effect's watcher holds
  // --- them itself.

  /** Asked between a replay's passes; either set means "leave it owed". */
  std::function<bool()> stopping_;
  std::function<bool()> changing_;

  uint32_t sample_rate_ = 0;
  uint32_t channels_ = 0;
  /** 0 for a stereo mix (`speaker_layout.h`). */
  unsigned long channel_mask_ = 0;
  std::shared_ptr<Leveling> leveling_;
  /**
   * The engine's head, or null. A pointer where the effect holds the head
   * itself: read the same way (`room_head_ ? &*room_head_ : nullptr`).
   */
  const RoomHead* room_head_ = nullptr;
  SourceAnalysis replay_source_;
  uint64_t programme_song_ = 0;
  uint64_t song_chain_ = 0;
  std::shared_ptr<InputHistory> history_;
  std::shared_ptr<InputHistory> raw_history_;
  std::optional<LevelReturns> returns_;

  /** The level still to be worked out; the effect's own record of it. */
  struct OwedLevel {
    Chain chain;
    uint32_t generation = 0;
    uint64_t published_at = 0;
    bool hinted = false;
    bool looked = false;
    float first_db = std::numeric_limits<float>::quiet_NaN();
    std::optional<float> back;
  };
  std::optional<OwedLevel> owed_level_;
  uint64_t others_from_ = UINT64_MAX;
  unsigned looks_missed_ = 0;

 private:
  std::optional<float> whole_level();
  void accept_level(const Chain& chain, uint64_t heard_frames);
  bool stop_requested() const noexcept { return stopping_ && stopping_(); }
  bool change_pending() const noexcept { return changing_ && changing_(); }

  Log log_;
  std::unique_ptr<LevelPredictor> predictor_;
  LevelMailbox level_mailbox_;
  uint32_t generation_ = 0;
  std::optional<float> back_;
  bool hinted_ = false;
};

}  // namespace fluideq_engine

#endif  // FLUIDEQ_MAC_ENGINE_MAC_LEVEL_WATCHER_H
