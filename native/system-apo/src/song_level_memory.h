/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The level each song asks of Auto normalize under each sound, kept so a
 * song already heard plays at it from its first second and is never moved.
 *
 * Auto normalize finds its level from the peaks as they arrive, so a song
 * whose loudest passage comes late is turned down when it gets there, and
 * turned down again by every louder peak after: after a quiet start the
 * level had climbed, and a jump ahead to the hard part was heard as the
 * volume "lowering and lowering" (Ivan, 2026-12-14, in the Library; on his
 * headset with a +16 dB bass shelf, 4.2 dB in three steps as the bass came
 * in). What a song asks is a fact of the song and the chain it plays
 * through: the level at which its loudest peak meets the ceiling. Once
 * heard, it is known.
 *
 * A turn is one song under one chain. Three words say which turn is
 * playing: whose it is (the turn and a tag of its chain), what was kept of
 * it when it began, and the lowest level its peaks have asked so far. The
 * watcher thread starts a turn (`begin`), which files what the last one
 * heard. A guard finds the turn by its own chain's tag (`turn_of`) — a new
 * song under the same chain builds no new graph, so nobody could tell it —
 * and lowers what the turn has asked as the music plays (`note`), reads it
 * as the most the level may climb to (`cap`), and starts a song heard
 * before at its level (`known`). A guard still playing the chain before
 * finds another chain's tag there and keeps out, and a write for a turn
 * that is over is refused: one chain's peaks never count for another's.
 *
 * Per output, beside the leveling memory (`leveling_board.h`), for as long
 * as audiodg.exe lives.
 */
#ifndef FLUIDEQ_ENGINE_SONG_LEVEL_MEMORY_H
#define FLUIDEQ_ENGINE_SONG_LEVEL_MEMORY_H

#include <atomic>
#include <cmath>
#include <cstdint>
#include <cstring>
#include <deque>
#include <limits>
#include <mutex>
#include <optional>
#include <unordered_map>

namespace fluideq_engine {

/**
 * The Library's song, named by the three levels the Library measured of it
 * (`source_analysis.h`), to the last digit: they reach the engine in the
 * same write as the song's first notes, where the programme follows Windows'
 * media session a moment behind or ahead. Never 0, which is no song.
 */
inline uint64_t library_song(double level, double peak, double reference) noexcept {
  uint64_t song = 1469598103934665603ull;
  for (const double fact : {level, peak, reference}) {
    uint64_t bits = 0;
    std::memcpy(&bits, &fact, sizeof bits);
    for (int byte = 0; byte < 8; ++byte) {
      song = (song ^ ((bits >> (8 * byte)) & 0xFFu)) * 1099511628211ull;
    }
  }
  return song | 1u;
}

class SongLevelMemory {
 public:
  struct Turn {
    /** Whether this call started it: false for the song and chain already playing. */
    bool started = false;
    /** The level this song asked under this chain when it was last heard. */
    std::optional<double> known_db;
  };

  /** The tag a guard knows its chain by, never 0. */
  static uint32_t tag_of(uint64_t chain) noexcept {
    const auto tag = static_cast<uint32_t>(chain ^ (chain >> 32));
    return tag == 0 ? 1u : tag;
  }

  /**
   * Watcher thread: `song` is playing through `chain` from now on. 0 is no
   * song anybody can name: no guard follows it (the tag it is filed under is
   * nobody's), so a source with no titles keeps the climb it always had.
   */
  Turn begin(uint64_t song, uint64_t chain) {
    const std::lock_guard<std::mutex> lock(mutex_);
    const uint64_t word = word_.load(std::memory_order_relaxed);
    const auto turn = static_cast<uint32_t>(word >> 32);
    if (begun_ && song == song_ && chain == chain_) {
      return Turn{false, std::nullopt};
    }
    const float heard = need_of(word);
    if (begun_ && song_ != 0 && heard < 0.0f) {
      keep(key_of(song_, chain_), heard);
    }
    begun_ = true;
    song_ = song;
    chain_ = chain;
    Turn next{true, std::nullopt};
    float start = 0.0f;
    float known = std::numeric_limits<float>::quiet_NaN();
    if (song != 0) {
      const auto found = kept_.find(key_of(song, chain));
      if (found != kept_.end()) {
        start = found->second;
        known = start;
        next.known_db = static_cast<double>(start);
      }
    }
    // Whose turn it is goes last: a guard that reads the new owner finds the
    // new turn's words already there.
    known_.store(pack(turn + 1, known), std::memory_order_relaxed);
    word_.store(pack(turn + 1, start), std::memory_order_relaxed);
    who_.store((static_cast<uint64_t>(turn + 1) << 32) | (song != 0 ? tag_of(chain) : 0u),
               std::memory_order_release);
    return next;
  }

  /** Audio thread: the turn now playing, if it is the chain's whose tag is
   * `chain_tag`; nothing for any other chain, and for a song with no name. */
  std::optional<uint32_t> turn_of(uint32_t chain_tag) const noexcept {
    const uint64_t who = who_.load(std::memory_order_acquire);
    if (chain_tag == 0 || static_cast<uint32_t>(who) != chain_tag) {
      return std::nullopt;
    }
    return static_cast<uint32_t>(who >> 32);
  }

  /** Audio thread: the level turn `turn` asked when its song was last heard
   * through its chain; NaN when it never was, or for a turn that is over. */
  double known(uint32_t turn) const noexcept {
    const uint64_t word = known_.load(std::memory_order_relaxed);
    return static_cast<uint32_t>(word >> 32) == turn
               ? static_cast<double>(need_of(word))
               : std::numeric_limits<double>::quiet_NaN();
  }

  /** Audio thread: a window of turn `turn` asked the level down to `need_db`. */
  void note(uint32_t turn, double need_db) noexcept {
    // Kept as a float and never over what was asked: a level a hair over
    // the song's need would be found too loud by the very peak it came from.
    auto need = static_cast<float>(need_db);
    if (static_cast<double>(need) > need_db) {
      need = std::nextafter(need, -std::numeric_limits<float>::infinity());
    }
    uint64_t word = word_.load(std::memory_order_relaxed);
    while (static_cast<uint32_t>(word >> 32) == turn && need < need_of(word)) {
      if (word_.compare_exchange_weak(word, pack(turn, need), std::memory_order_relaxed)) {
        return;
      }
    }
  }

  /** Audio thread: the lowest level turn `turn` has asked so far; 0 dB for
   * any other turn, which is no limit at all. */
  double cap(uint32_t turn) const noexcept {
    const uint64_t word = word_.load(std::memory_order_relaxed);
    return static_cast<uint32_t>(word >> 32) == turn ? static_cast<double>(need_of(word)) : 0.0;
  }

 private:
  // A listener's evening is a few dozen songs under a handful of sounds;
  // beyond this the oldest go.
  static constexpr size_t kMostKept = 1024;

  static uint64_t pack(uint32_t turn, float need) noexcept {
    uint32_t bits = 0;
    std::memcpy(&bits, &need, sizeof bits);
    return (static_cast<uint64_t>(turn) << 32) | bits;
  }
  static float need_of(uint64_t word) noexcept {
    const auto bits = static_cast<uint32_t>(word);
    float need = 0;
    std::memcpy(&need, &bits, sizeof need);
    return need;
  }
  static uint64_t key_of(uint64_t song, uint64_t chain) noexcept {
    return (song * 0x9E3779B97F4A7C15ull) ^ (chain + 0x7F4A7C159E3779B9ull + (song << 6) + (song >> 2));
  }
  void keep(uint64_t key, float need) {
    const auto found = kept_.find(key);
    if (found != kept_.end()) {
      // Never shallower than it was: a turn starts at what is kept and only
      // goes down, so a song skipped after its quiet start loses nothing of
      // what a whole listen showed.
      found->second = need;
      return;
    }
    if (order_.size() >= kMostKept) {
      kept_.erase(order_.front());
      order_.pop_front();
    }
    kept_.emplace(key, need);
    order_.push_back(key);
  }

  std::atomic<uint64_t> who_{0};
  std::atomic<uint64_t> known_{0};
  std::atomic<uint64_t> word_{0};
  std::mutex mutex_;
  bool begun_ = false;
  uint64_t song_ = 0;
  uint64_t chain_ = 0;
  std::unordered_map<uint64_t, float> kept_;
  std::deque<uint64_t> order_;
};

}  // namespace fluideq_engine

#endif  // FLUIDEQ_ENGINE_SONG_LEVEL_MEMORY_H
