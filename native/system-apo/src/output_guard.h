#ifndef FLUIDEQ_ENGINE_OUTPUT_GUARD_H
#define FLUIDEQ_ENGINE_OUTPUT_GUARD_H

#include <array>
#include <cstdint>
#include <limits>
#include <vector>
#include "fluideq/post_filter_normalizer.h"

namespace fluideq_engine {
class AutoLevelMemory;
class SongLevelMemory;
/**
 * Actual final samples, not a sum of filter gains. The 2 ms lookahead catches
 * peaks after DSP, IR, curves and preamp; linked gain preserves the stereo
 * image. Storage moves with the graph on edits, including the bypass path,
 * so toggling controls cannot reset the envelope or empty the delay line.
 */
class OutputGuard {
 public:
  /**
   * `holds` is whether it will ever have a peak to hold: Auto normalize on.
   * A guard that will not keeps no look-ahead, so it measures the music as
   * it passes and delays nothing. It used to keep its 2 ms either way,
   * "EQ peak protection, buffer while bypassed" on a page whose every
   * filter was off (Ivan, 2026-12-16: off means out of the chain). The
   * graph that switches Auto normalize crosses over, as any graph that
   * moves the sound in time does (`graph.h`).
   */
  OutputGuard(uint32_t rate, uint32_t channels, bool holds = true);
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
   * Where the level each song asks is kept (`song_level_memory.h`), and the
   * tag of the chain this guard plays through. While the song playing is
   * this chain's, the guard writes what its peaks ask, never climbs over
   * what it has asked so far, and starts a song heard before at the level
   * it asked then: a song is turned down once, the first time it is heard,
   * and after that not at all (Ivan, 2026-12-14: "I jump ahead to a hard
   * part and the volume lowers and lowers"; he chose it by ear against the
   * climb coming back in every quiet passage). Borrowed; it outlives every
   * guard. Null, or a song nobody can name, is the climb as it always was.
   */
  void follow_songs(SongLevelMemory* songs, uint32_t chain_tag) noexcept;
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
   * included.
   *
   * One that comes after the edit only ever lowers the level. Down is the
   * music kept clean and cannot wait; up is a guess at room the music has
   * not shown yet — a look is on a second and a half, and reads high when
   * the edit lowers the peaks — and a dial still turning would be followed
   * up and down by its own looks. The level that settles the edit
   * (`settle`) is the one that raises it, and that one comes only once the
   * writes have stopped, because every prediction gives way to a newer
   * write (Ivan, 2026-12-14: "it needs to make sure is safe ... hold volume
   * until final changes", "I want the user to not notice any volume change
   * while never distorting").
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
   * to a second and a half later — and takes `kLateDropSeconds` going down
   * and `kLateRiseSeconds` going up: in 20 ms it is a second, separate jump
   * in volume, 0.3 s after a dial was let go and up to 5 dB a second after
   * a preset was picked.
   */
  void move_target(double db, bool with_the_edit) noexcept;
  /** The level `process` hands the limiter now, gliding or not. */
  double applied_db() const noexcept;
  /**
   * One window of the song being followed (`follow_songs`): what it asked
   * (`asked`, NaN for a window not judged) is written down, a song heard
   * before is taken to its level, and the most the level may climb to comes
   * back. Unfollowed (`song_followed_` false after it), 0 dB.
   */
  double song_window(bool enabled, double asked) noexcept;
  /**
   * What the music has asked of the level over the last second, a lone
   * window apart: the second lowest of the last ten windows' needs, with
   * `required` the newest. The level itself moves only on the second window
   * over in a second (`process`), so that a stray peak is left to the
   * limiter; what a passage or a song is said to ask goes by the same rule,
   * or one stray peak would set the level of every later listen.
   */
  double sustained_need(double required) noexcept;

  double curve_level_db_ = 0;
  // A held edit (`hold`): the basis level and the curve level it went with.
  bool holding_ = false;
  double held_db_ = 0;
  double held_curve_db_ = 0;
  // The glide towards `target_db_` (`move_target`).
  double glide_from_db_ = 0;
  uint32_t glide_left_ = 0;
  uint32_t glide_frames_ = 1;
  // The level as the gain last handed to the limiter (`process`), which a
  // level on its way up is measured against.
  double level_gain_ = 1.0;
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
  // The song being followed (`follow_songs`, `song_window`): the memory and
  // this guard's chain in it, the turn last found there, and the level a
  // song heard before still has to be taken to (NaN when there is none).
  SongLevelMemory* songs_ = nullptr;
  uint32_t song_chain_ = 0;
  uint32_t song_turn_ = 0;
  bool song_followed_ = false;
  double song_start_db_ = std::numeric_limits<double>::quiet_NaN();
  // Windows of a turn's start still to be left out of what the song asks.
  uint32_t song_skip_ = 0;
  // The last ten windows' needs, for `sustained_need`.
  std::array<double, 10> recent_needs_{};
  uint32_t recent_at_ = 0;
  // Louder music (`process`): the windows since the level last stepped down
  // for it, whether that step went further than was asked and has not been
  // given back, and the most the passage has asked since.
  uint32_t windows_since_step_ = UINT32_MAX;
  bool step_further_ = false;
  double step_need_db_ = 0;
  uint32_t rate_;
  /** The limiter's ring, sized for the look-ahead whether it is used or not. */
  uint32_t capacity_;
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
