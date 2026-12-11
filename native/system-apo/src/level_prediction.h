/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Where Auto normalize should put the level for a new EQ, worked out as the
 * EQ starts to play (Ivan, 2026-09-23: "precalculate the preamp when setting
 * a curve or EQ ... jump straight to it and then the auto normalize just
 * finetune").
 *
 * An edit used to take the level down by the most the new curve could ever
 * need — the curve's worst case — and then climb back at about 1 dB/s while
 * the music showed how much of that it really needed: 4 dB down for Bass +6 on
 * every song, then 1.4 to 6.2 dB of climbing over the next ten seconds, and on
 * a quiet passage past where the song needs it, so down again at the next loud
 * one. Here the last seconds of music (`InputHistory`) are replayed through
 * the EQ that is playing and through the new one, and the level moves once,
 * as soon as that is known (`level_mailbox.h`), by how much louder or quieter
 * the new EQ makes that music's loudest peak. What Auto normalize does after
 * that is untouched.
 *
 * Measured offline on Ivan's five songs through his BlackShark chain, five
 * edits each: how far the level still moved in the ten seconds after an edit,
 * 2.14 dB on average and 6.2 at most the old way, 0.51 this way (the normal
 * give-back); the limiter's deepest cut in the three seconds after, 1.62 dB
 * against 1.82. Ten seconds of music rather than three: three moved 0.68 dB
 * and cut 2.61; twenty did no better than ten.
 *
 * THE CHAIN PLAYING IS JUDGED BY WHAT IT DID, OR REPLAYED. Where it has played
 * through the whole window, the peaks the output guard measured on it are its
 * peaks (`InputHistory::record_peak`), and only the new EQ is replayed: the
 * first edit after a while of listening, which is picking a curve. A drag is
 * many edits inside one window, and there those measured peaks came through
 * the drag's own earlier chains: they would count every earlier step again at
 * each step. So within a drag both chains are replayed — the difference
 * between two replays of the same music is what adds up to the right total
 * however many edits share the window — and the new EQ's replay is kept as
 * the next edit's replay of the chain playing (the shadow), so each step still
 * replays only once. Measured on Ivan's chain, ten seconds: 60 to 90 ms a
 * replay on the watcher thread.
 *
 * REPLAYED IN MINIMUM PHASE, whatever phase the listener chose. A layer in
 * linear phase is a FIR of tens of thousands of taps, and replaying it cost
 * eight times the same bands as biquads; the peaks it is judged by differ by
 * up to 1.8 dB between the two designs, but the same way in both replays, and
 * only their difference is used. Which is also why the measured peaks stand
 * in for a replay only for a chain playing in minimum phase: next to a
 * minimum-phase replay, a linear one's peaks would be that 1.8 dB off.
 *
 * A NEW RACK IS REPLAYED TOO, ON THE MUSIC AS IT ARRIVED (Ivan, 2026-12-10:
 * "when we switch presets or from none to a preset the preamp immediately
 * lowers the volume ... the user needs to wait for the preamp to raise the
 * volume again"). The history above is the music as the rack hands it on, so
 * a replay of it says what a new EQ does and nothing of what a new rack
 * does — and a preset is both. The rack sets its own level (a factory rack's
 * drive, the listener's Normalizer and Master, which run only while a rack
 * is on), 3 to 5 dB on Ivan's headset between None and a preset, and the
 * level was judged as if it had not changed: measured through this engine's
 * own graphs on eight songs, None to a preset came out 3.4 dB quiet (4.3 at
 * worst) and took 27 s of the 0.15 dB/s climb to come back, and a preset to
 * None arrived up to 4 dB over, held under the ceiling by the limiter for one
 * to three seconds. The controls: the preset's curve alone landed within
 * 0.2 dB, its rack alone was the whole 4.8 dB. So where the rack is another,
 * the music is replayed from a second history, kept before the rack
 * (`Graph::own_history`), through the WHOLE new chain (`predict_whole`):
 * None to a preset heard within 0.3 dB of where it ends a second after the
 * pick (2.4 dB at worst), a preset to None never more than 1.8 dB over, and
 * that for a third of a second. That replay costs about a second (a rack
 * runs at a tenth of real time where an EQ runs at a hundredth), so the
 * level arrives in two looks — a first on the last second and a half
 * (`kFirstLookSeconds`, about a third of a second in; within half a decibel
 * of the full one as a rule, 1.3 dB at worst in 29 trials, and so taken
 * only where it is worth it, `kFirstLookWorthDb`), then the ten seconds
 * that settle it. A chain this output has played before starts where it is
 * remembered instead (`chain_level_memory.h`), and gets no first look.
 *
 * THE LEVEL IS WHAT THE PEAKS ALLOW, NOT THEIR DIFFERENCE. The guard holds a
 * level of 0 dB at most, so a chain whose loudest peak is under the ceiling
 * is allowed 0 dB whatever that peak is. The plain difference of two peaks
 * moved the level between two such chains — 2.4 dB down on a quiet classical
 * record going from a preset to None, where both play at 0 dB with room to
 * spare. The shift is the difference of what each chain's peak allows
 * (`min(0, ceiling - peak)`), which is the same number wherever both peaks
 * are over the ceiling and nothing at all where neither is.
 *
 * AN EQ EDIT GETS A FIRST LOOK TOO, AND A DRAG ONE FOR EVERY FEW STEPS
 * (Ivan, 2026-12-11: "more smooth volume changes while keeping level as same
 * as possible while tuning EQ or changing preset or tune"). The ten seconds
 * above take a tenth of a second to replay on a quiet machine and three
 * inside audiodg, and give way to every newer write, so a dial turned at a
 * write every 40 ms (engine.log) got no level at all until 0.3 s after it
 * was let go — and then all of it at once: 1 to 4.4 dB on six songs through
 * his headset's chain, 7 dB in his own log. `quick_look` judges a second
 * and a half the same way, at a fifth of the cost, and its answer moves the
 * held level while the drag goes on (`level_mailbox.h`'s first look); the
 * ten seconds still settle it once the drag stops.
 *
 * WHICH SECOND AND A HALF: THE LOUDEST THE ACCEPTED CHAIN PLAYED, not the
 * last. The level stands where the loudest peak of the last ten seconds put
 * it, and what a new EQ does to THAT passage is what moves it. The last
 * moments are usually another passage: on a rock master whose level was set
 * by a snare six seconds back, the Bass dial raised the last moments' kick
 * by a decibel and the looks took the level a decibel down, which the ten
 * seconds then gave back (0.8 dB of level moved for an edit that needed
 * none). The guard's own peaks say where that passage is
 * (`InputHistory::loudest_over`), for as long as the accepted chain played
 * it alone, and stand for the accepted chain there, so only the new EQ is
 * replayed. Where they cannot — a second drag before the first's ten seconds
 * have gone by, a chain in linear phase — the last moments are judged, both
 * chains replayed, the accepted one in a replay kept for these looks alone
 * (`quick_shadow_`) and fed only the frames new since the last.
 *
 * A SOUND GONE BACK TO IS NOT JUDGED AGAIN while the move is fresh: it goes
 * back the distance it came (`level_returns.h`), which is the watcher's to
 * keep and nothing this class works out.
 */
#ifndef FLUIDEQ_ENGINE_LEVEL_PREDICTION_H
#define FLUIDEQ_ENGINE_LEVEL_PREDICTION_H

#include <algorithm>
#include <cstdint>
#include <functional>
#include <memory>
#include <optional>
#include <string>
#include <vector>

#include "fluideq_engine/config.h"
#include "input_history.h"

namespace fluideq_engine {

class ChainLevelMemory;
struct RoomHead;
struct SourceAnalysis;

/** How much music a level is judged on: see the measurements above. */
constexpr double kLevelHistorySeconds = 10.0;

/**
 * The music a first look at a new rack's level is judged on. Long enough to
 * hold a bar of most music, short enough to replay in a fifth of a second:
 * five seconds agreed with ten to 0.2 dB and took half a second, which is no
 * first look any more.
 */
constexpr double kFirstLookSeconds = 1.5;

/**
 * The music an EQ edit's first look is judged on (`quick_look`), past the
 * warm-up: as long as a rack's first look, and a fifth of the ten seconds'
 * cost (`level_quick_look_test.cpp`).
 */
constexpr double kQuickLookSeconds = 1.5;

/**
 * How far a first look has to stand from where the level is already waiting
 * before it is taken. In 29 trials it was within half a decibel of the level
 * that followed as a rule and 1.3 dB off at worst: right for None to a preset
 * and back, 3 to 5 dB that would otherwise be heard for a second, and wrong
 * between two presets, where the level waits within a decibel anyway and a
 * first look put it up to 2.7 dB under for that second.
 */
constexpr double kFirstLookWorthDb = 2.0;

class LevelPredictor {
 public:
  /** For a history of `window_frames` at `rate` (`InputHistory::window_frames`). */
  LevelPredictor(uint32_t rate, uint32_t channels, uint64_t window_frames);
  ~LevelPredictor();
  LevelPredictor(const LevelPredictor&) = delete;
  LevelPredictor& operator=(const LevelPredictor&) = delete;

  struct Prediction {
    /** How far the level moves: negative when the new EQ is louder. */
    double shift_db = 0.0;
    /** How much music it was judged on. */
    double seconds = 0.0;
    /**
     * `predict_whole` only: how much louder than it arrived the loudest
     * peak left the chain playing and the new one, for the output to
     * remember (`chain_level_memory.h`). NaN where the arriving music's
     * own peak could not be read.
     */
    double playing_gain_db = 0.0;
    double next_gain_db = 0.0;
  };

  /** What can be said of `next` against the chain accepted, replaying nothing. */
  enum class Judgement {
    /** Nothing: no chain accepted yet, or Auto normalize off on either side. */
    kNone,
    /** The same EQ and rack as the chain accepted: its level is the level. */
    kSame,
    /** Another EQ, which `predict` replays, or another rack (`rack_changed`). */
    kChanged,
  };
  Judgement judge(const Chain& next) const;
  /** The chain accepted, or null before the first. */
  const Chain* accepted() const noexcept { return current_ ? &*current_ : nullptr; }
  /** Whether `next` runs another rack than the chain accepted. */
  bool rack_changed(const Chain& next) const;
  /** Whether `next`'s EQ is another than the chain accepted's. */
  bool eq_changed(const Chain& next) const;

  /** What a rack is built with besides its chain: the watcher's, borrowed. */
  struct Surroundings {
    const RoomHead* room_head = nullptr;
    unsigned long channel_mask = 0;
    const SourceAnalysis* source = nullptr;
  };

  /**
   * Watcher thread, for a `next` whose rack is another: the level through
   * the whole chain, rack and EQ, replayed on `raw` — the music as it
   * arrived, frame for frame the same count as `history` — over the last
   * `window_seconds` of it (the warm-up included). The chain playing is
   * judged by the peaks `history` measured on it where it played that
   * window alone, and replayed whole otherwise. Nothing on the same terms
   * as `predict`, and for a rack with work of its own to wake (a voice
   * cleaner), which a replay cannot run.
   */
  std::optional<Prediction> predict_whole(const Chain& next,
                                          const InputHistory& history,
                                          const InputHistory& raw,
                                          const Surroundings& around,
                                          double window_seconds,
                                          const std::function<bool()>& stop_requested,
                                          uint64_t others_from = UINT64_MAX);

  /**
   * Watcher thread, before `next` is published, replaying nothing: where
   * its level is likely to land, from what `memory` holds of it and of the
   * chain playing, against the peaks of the music arriving now. The chain
   * playing is measured, and remembered afresh, where it has played the
   * window alone. Nothing unless `next` has been heard on this output.
   */
  std::optional<double> hint(const Chain& next, const InputHistory& history,
                             const InputHistory& raw, ChainLevelMemory& memory,
                             uint64_t others_from = UINT64_MAX) const;

  /** A chain's name in `ChainLevelMemory`: everything that shapes its sound. */
  static std::string whole_signature(const Chain& chain);

  /**
   * Watcher thread, with `next` resolved — and, since edits stopped waiting
   * for their level (`level_mailbox.h`), usually already playing.
   *
   * Nothing when there is nothing to go on: Auto normalize off before or
   * after, the EQ unchanged (a rack change, a flush), fewer than a second of
   * music heard through both chains, or silence. The level is then found the
   * old way. `stop_requested` is asked between the replay's blocks: the
   * thread waiting for this one to stop waits without a limit, and a newer
   * edit makes this one's level worthless.
   *
   * `others_from` is the history's frame count when a chain other than the
   * one accepted was first published: from there on, the peaks the history
   * measured are not the accepted chain's, and only a replay can stand in.
   */
  std::optional<Prediction> predict(const Chain& next,
                                    const InputHistory& history,
                                    const std::function<bool()>& stop_requested,
                                    uint64_t others_from = UINT64_MAX);

  /**
   * Watcher thread: the same judgement on `kQuickLookSeconds` alone — the
   * loudest the accepted chain played by itself, or the last (the header) —
   * for a level to move to while the ten seconds are worked out and while a
   * drag goes on. Nothing on the same terms as `predict`; it leaves
   * `predict`'s own replays alone.
   */
  std::optional<Prediction> quick_look(const Chain& next,
                                       const InputHistory& history,
                                       const std::function<bool()>& stop_requested,
                                       uint64_t others_from = UINT64_MAX);

  /**
   * The chain whose level was just settled, which the next prediction starts
   * from, published when the history had `heard_frames`: from a little after
   * that, the peaks the history measured are this chain's.
   */
  void accept(const Chain& published, uint64_t heard_frames);

 private:
  struct Replay;

  /**
   * `predict` and `quick_look`: `next` against the accepted chain over
   * the last `window` frames. `shadow` is the accepted chain's replay to
   * use and keep; `candidate` receives `next`'s.
   */
  std::optional<Prediction> look(const Chain& next, const InputHistory& history,
                                 const std::function<bool()>& stop_requested,
                                 uint64_t others_from, uint64_t window,
                                 std::unique_ptr<Replay>& shadow,
                                 std::unique_ptr<Replay>& candidate);

  /**
   * `quick_look` on the passage that set the level: `next` replayed over
   * the loudest `kQuickLookSeconds` the accepted chain played alone, against
   * the peaks the guard measured on it there. Nothing where it did not play
   * that long alone, or not as a replay would play it.
   */
  std::optional<Prediction> look_at_the_loudest(
      const Chain& next, const InputHistory& history,
      const std::function<bool()>& stop_requested, uint64_t others_from);

  std::unique_ptr<Replay> start(const Chain& probe, std::string signature,
                                uint64_t from,
                                const Surroundings* around = nullptr) const;
  /** Puts the history up to `to` through `replay`; false on a gap. */
  bool advance(Replay& replay, const InputHistory& history, uint64_t to,
               const std::function<bool()>& stop_requested);
  /** The loudest peak `replay` put out in the whole chunks of `[from, to)`. */
  double peak_over(const Replay& replay, uint64_t from, uint64_t to) const;

  const uint32_t rate_;
  const uint32_t channels_;
  const uint32_t chunk_frames_;
  const size_t ring_chunks_;
  std::optional<Chain> current_;
  std::string current_signature_;
  // The history's frame count when the chain playing sounded as it does now.
  uint64_t current_since_ = 0;
  // The same for the whole chain: its EQ, or its rack, changed then.
  uint64_t whole_since_ = 0;
  // The chain playing, replayed as far as the last prediction; and the new
  // chain's replay, which becomes it when that chain is published.
  std::unique_ptr<Replay> shadow_;
  std::unique_ptr<Replay> candidate_;
  // The chain playing over the last moments, for `quick_look`: its own, so
  // a look at a second and a half never cuts short the ten seconds' replay.
  std::unique_ptr<Replay> quick_shadow_;
  // One block of every channel, copied out of the history to be replayed.
  std::vector<std::vector<float>> scratch_;
  std::vector<float*> planes_;
};

/** A chain as the replay runs it: see `LevelPredictor`. */
Chain replay_chain_of(const Chain& chain);
/** The same with its rack kept, for the music as it arrived. */
Chain whole_replay_chain_of(const Chain& chain);

}  // namespace fluideq_engine

#endif  // FLUIDEQ_ENGINE_LEVEL_PREDICTION_H
