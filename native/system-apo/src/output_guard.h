#ifndef FLUIDEQ_ENGINE_OUTPUT_GUARD_H
#define FLUIDEQ_ENGINE_OUTPUT_GUARD_H

#include <vector>
#include "fluideq/post_filter_normalizer.h"

namespace fluideq_engine {
class AutoLevelMemory;
/**
 * Actual final samples, not a sum of filter gains. The 2 ms lookahead catches
 * peaks after DSP, IR, curves and preamp; linked gain preserves the stereo
 * image. Storage moves with the graph on edits, including the bypass path,
 * so toggling controls cannot reset the envelope or empty the delay line.
 */
class OutputGuard {
 public:
  OutputGuard(uint32_t rate, uint32_t channels);
  void process(float* const* planar, uint32_t frames, bool enabled) noexcept;
  uint32_t latency() const noexcept { return latency_; }
  /**
   * What the window shows as Auto normalize's level: the limiter's own gain,
   * or with Punch the level the music rides at, without the dips the limiter
   * takes on every peak (`set_punch`).
   */
  double gain_db() const noexcept;
  /**
   * The loudest true peak the last `process` call was handed, before any gain:
   * what the EQ made of that block (`InputHistory::record_peak`).
   */
  double last_input_peak() const noexcept { return last_input_peak_; }
  void reassess(uint32_t settling_frames) noexcept;
  /**
   * The curve's own level, 0 dB or below: where Auto normalize starts when
   * this output has no level to go back to, and how much a louder curve has
   * to come down at once.
   *
   * The first enabled block starts here rather than at 0 dB, and the level is
   * brought back up from it as the music leaves room — Ivan's description of
   * his normalizer. A later, lower level (a band raised while playing) takes
   * the level down by the difference at once, so the boost never arrives over
   * the ceiling; a higher one is left to the recovery.
   */
  void set_curve_level(double db) noexcept;
  /**
   * Where this output's settled level is kept across locks
   * (`auto_level_memory.h`): the first enabled block starts from it rather
   * than from the curve's level, and every block with sound that plays at
   * the guard's own level writes it. Borrowed; it outlives every guard. Null
   * keeps nothing, and every start is the curve's level.
   */
  void remember_level_in(AutoLevelMemory* memory) noexcept { memory_ = memory; }
  /**
   * An edit whose level is being worked out on the music just heard
   * (`level_prediction.h`) while the edit already plays: the level the chain
   * before it had is kept as the basis the prediction will be applied to,
   * and until a look at the music arrives (`estimate`, `settle`) the level
   * STAYS WHERE IT IS — the basis, or the last look's answer while a drag
   * goes on. A second edit before the first's level has arrived keeps the
   * same basis: every look is made against the chain the basis was the
   * level for.
   *
   * It used to go by the curve's own level meanwhile, down by however much
   * the curve's worst case grew. That number says how loud a full-scale
   * sine at the curve's highest point would come out, and little about the
   * music: on Ivan's headset the correction's +10.6 dB at 4.3 kHz is the
   * highest point whatever the Tone's Bass does, so the Bass dial moved the
   * level by nothing while it was turned and by all of it 0.3 s after it
   * was let go (2.2 dB on a hip-hop record), and the Tilt, which does move
   * the highest point, took the level 4.7 dB down for a drag that needed
   * 3.7 (2026-12-11, "more smooth volume changes while keeping level as
   * same as possible"). A look now lands within a few blocks of the edit
   * (`LevelPredictor::quick_look`), and until it does the limiter holds
   * the ceiling, as it always has.
   *
   * `sound_changed` false keeps a hold already running and otherwise does
   * what `set_curve_level` does. Before the guard's first enabled block
   * nothing is held: the level starts where any first block does — where
   * this output last settled, or the curve's level.
   */
  void hold(double curve_level_db, uint32_t settling_frames,
            bool sound_changed) noexcept;
  /** Whether a held edit is waiting for its level. */
  bool holding() const noexcept { return holding_; }
  /**
   * Where a held edit's level is likely to land, while it is still being
   * worked out: the basis moved by `shift_db`, up or down, and the hold
   * kept, because the level that settles it is still to come. What is
   * remembered of the chain (`chain_level_memory.h`), then a first look on
   * the last moments of music (`level_mailbox.h`), one for every step of a
   * drag. Nothing happens unless a hold is running, or for a NaN.
   *
   * `arrival` says when it comes, which decides how the level gets there
   * (`move_target`): with the edit, inside the bands' own crossfade, as what
   * is remembered does; after it, as a look at the music does; or before
   * anything this guard puts out is audible — a graph still filling before
   * it crosses over (`graph.h`) — when the level is simply there, limiter
   * included. Heard, a level going up arrives at the limiter's own release
   * at the fastest, a third of a second for 6 dB, and a preset that crossed
   * over was heard swelling up to its level instead of at it.
   */
  enum class Arrival { kWithTheEdit, kAfterTheEdit, kUnheard };
  void estimate(double shift_db,
                Arrival arrival = Arrival::kAfterTheEdit) noexcept;
  /**
   * The held edit's level has arrived: the basis moved by `shift_db`, and
   * none of the after-edit catching up that `reassess` does, because what
   * it would have measured is already known. A NaN is a prediction that had
   * nothing to go on — silence, too little music — and the level is then
   * found the old way: down by however much the curve's worst case grew,
   * which a hold no longer takes at the edit, and back up as the music
   * shows how much of that it needed. Nothing happens unless a hold is
   * running.
   */
  void settle(double shift_db, uint32_t settling_frames) noexcept;
  /** A hold whose level will not come: the next edit finds it the old way. */
  void release_hold() noexcept { holding_ = false; }
  /**
   * Where `from` has the level, taken as this guard's own: its target and
   * where it is in getting there, and the gain its limiter is applying. The
   * look-ahead line stays this guard's, empty. For a graph crossing over
   * from `from` (`graph.h`), which plays on meanwhile, so nothing is moved.
   */
  void take_level(const OutputGuard& from) noexcept;
  /**
   * Punch: the level held `db` over where the peaks fit, for the limiter to
   * take that much off every peak that reaches the ceiling, and how its gain
   * comes back after each. 0 is Auto normalize as it has always been.
   *
   * Why it exists (Ivan, 2026-12-13, on Inna's "J'adore" through a +16 dB
   * bass shelf): with the preamp at 0 dB and Auto normalize off the music
   * "bumps ... but is so punchy", and under Auto normalize "all things get
   * softer". Measured, the first is Windows' own limiter at the end of the
   * output taking up to 9.1 dB off the whole mix on every kick and letting it
   * back over the beat: the body between the kicks plays 6.7 dB louder, the
   * chorus 4.2 LU. That limiter holds samples and not true peaks (+0.18 dBTP
   * came out), and nobody chose its amount. This is the same thing done on
   * purpose: the amount is the listener's, the ceiling is this guard's
   * -1 dBTP, and nothing reaches Windows' limiter.
   *
   * The level itself is found as before, on the peaks as they arrive; the
   * amount is a gain in front of the limiter, so everything the level is
   * told and remembers (`hold`, `settle`, `auto_level_memory.h`) is
   * unchanged by it. It moves at `kPunchDbPerSecond`, never in a step. Off
   * with Auto normalize: nothing limits then, and a gain alone would only be
   * a second preamp.
   *
   * `kTight` is the limiter as Auto normalize has it, held 50 ms and back in
   * 150: the music returns at once (the clip he called "D", "tiene más
   * fuerza"). `kBreathe` is Windows' return, no hold and a straight
   * 19.2 dB/s: 9 dB takes 0.47 s, a beat at 128 BPM, and the music swells
   * back in (his "C"). With no Punch the limiter is Tight whatever is asked.
   */
  enum class Return { kTight, kBreathe };
  void set_punch(double db, Return character) noexcept;
 private:
  /**
   * An edit's new level, glided to rather than stepped: a level stepped
   * down in the limiter's two milliseconds of look-ahead is heard as a
   * click (measured on a preset switch under four low tones: -79 dBFS above
   * 5 kHz for 3 dB, -69 for 10). Peaks are caught all the same: the
   * limiter's ceiling does not glide.
   *
   * `with_the_edit` is a level that changes in the same moment as the
   * sound, which crosses over `kEditGlideSeconds` beside the bands'
   * crossfade and is heard as part of the edit. Any other arrives after the
   * sound has already changed — a look at the music, tens of milliseconds
   * to a second and a half later — and goes at `kLateGlideDbPerSecond`: in
   * 20 ms it is a second, separate jump in volume, 0.3 s after a dial was
   * let go and up to 5 dB a second after a preset was picked.
   *
   * And of those, one that asks the level DOWN is not taken then at all: it
   * is owed (`owed_db_`). The music plays on where it was, the limiter
   * holding the ceiling, and what is owed comes off slowly once the edits
   * have stopped (`kOwedWaitSeconds`, `kOwedDbPerSecond`); a level that
   * asks up meanwhile is taken off what is owed first. Two things heard on
   * Ivan's headset on 2026-12-14 made it so. A band raised turned
   * everything else down within a tenth of a second, so the raise could not
   * be judged ("it immediately lowers the volume, not let me hear the
   * results; if it distorts let's hear it and then we fix it"). And a
   * preset is two writes, the curve and then its rack 90 to 480 ms later:
   * the curve alone under no rack asked 1.9 dB down and got it in 0.2 s,
   * the rack's Maximizer then asked 4.3 dB up and got it a second later
   * ("the volume suddenly lowering and rising like a bump"). Owed, the
   * first is never heard and the second is one rise of 2.4 dB.
   */
  void move_target(double db, bool with_the_edit) noexcept;
  /** The level itself, gliding or not, without what is owed. */
  double level_db() const noexcept;
  /** The level `process` hands the limiter now: `level_db` and what is owed. */
  double applied_db() const noexcept;
  /**
   * Whether what is owed is still to be left alone: inside its wait, or
   * while the level of the edit being held for is still on its way.
   */
  bool owed_waits() const noexcept;

  double curve_level_db_ = 0;
  // A held edit (`hold`): the basis level and the curve level it went with.
  bool holding_ = false;
  double held_db_ = 0;
  double held_curve_db_ = 0;
  // The glide towards `target_db_` (`move_target`).
  double glide_from_db_ = 0;
  uint32_t glide_left_ = 0;
  uint32_t glide_frames_ = 1;
  // How far over its level the music still plays (`move_target`), 0 or more,
  // and the frames left before that starts to come off: counted from the
  // last edit, or the last look that asked for more.
  double owed_db_ = 0;
  uint32_t owed_wait_ = 0;
  // Frames played since the edit being held for (`hold`), for `owed_waits`.
  uint32_t hold_frames_ = 0;
  double last_input_peak_ = 0;
  // Punch (`set_punch`): what is asked for, and where the gain in front of
  // the limiter is on its way there, in dB and as the factor it multiplies by.
  double punch_goal_db_ = 0;
  double punch_db_ = 0;
  double punch_gain_ = 1.0;
  Return punch_return_ = Return::kTight;
  /** Whether this guard has put out anything yet (`process`). */
  bool heard_ = false;
  /** The next enabled block starts over: from `memory_`, or the curve's level. */
  bool armed_ = true;
  AutoLevelMemory* memory_ = nullptr;
  uint32_t rate_;
  uint32_t latency_;
  uint32_t window_frames_;
  uint32_t measured_frames_ = 0;
  double window_peak_ = 0;
  double quiet_seconds_ = 0;
  double target_db_ = 0;
  uint32_t overload_age_ = 10;
  uint32_t settling_frames_ = 0;
  uint32_t reassess_frames_ = 0;
  double reassess_peak_ = 0;
  double edit_goal_db_ = 0;
  bool edit_recovery_ = false;
  FeqPostFilterNormalizer state_{};
  std::vector<FeqTruePeak> detectors_;
  std::vector<std::vector<float>> delay_;
  std::vector<float*> planes_;
  std::vector<float> reductions_;
  std::vector<float*> processing_planes_;
};
}
#endif
