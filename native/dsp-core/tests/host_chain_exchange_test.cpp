/* FluidEQ — GPL-3.0-or-later */
#include "../src/chain_internal.h"
#include "../../dsp-host/src/chain_exchange.h"
#include <algorithm>
#include <atomic>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <new>
#include <thread>
#include <vector>

namespace {
thread_local bool watch_heap = false;
std::atomic<uint32_t> heap_operations{0};
void require(bool condition, const char* message) {
  if (!condition) { std::fprintf(stderr, "%s\n", message); std::abort(); }
}
FeqChain* make_chain(double gain, bool manual_leveling = true) {
  FeqChain* chain = feq_chain_create(48000, 2, 64);
  require(chain != nullptr, "chain allocation");
  FeqChainSettings settings{};
  feq_chain_settings_defaults(&settings);
  settings.enabled = 1;
  settings.normalizer.mode = manual_leveling ? 2 : 0;
  settings.eq.enabled = 1;
  settings.eq.band_count = 1;
  settings.eq.bands[0] = {1, 0, FEQ_FILTER_PK, 1000, gain, 0.7, 0, 0};
  feq_chain_configure(chain, &settings);
  float left[64]{};
  float right[64]{};
  float* planes[] = {left, right};
  feq_chain_process(chain, planes, 64);
  feq_chain_reset(chain, FEQ_CHAIN_RESET_STREAM_START);
  return chain;
}
void process(FeqChain* chain) {
  float left[64]{};
  float right[64]{};
  left[0] = right[0] = 0.1f;
  float* planar[] = {left, right};
  feq_chain_process(chain, planar, 64);
  for (float sample : left) require(std::isfinite(sample), "finite output");
}

/*
 * THE CROSSOVER (`ChainExchange`): an edit that moves the rack's delay.
 *
 * A stage switched off is out of the rack and holds nothing back, so
 * switching one moves the sound in time, and the Library's host handed the
 * new rack the old one's state as if it had not: the look-aheads' read
 * cursors jumped by the difference. Measured as `chain_switch_test.cpp`
 * measures a switch, under four low tones: the loudest millisecond above
 * 5 kHz around the switch against the loudest either rack puts there while
 * steady. Each case beside its control, the same switch handed over with no
 * crossing, which is what the host did.
 *
 * One stage alone switched is crossed inside the new rack, which has taken
 * the rest of the old one's state: it is adopted with nothing fresh in it.
 */
constexpr double kPi = 3.14159265358979323846;
constexpr uint32_t kBlock = 64;
constexpr uint32_t kBefore = 48000;  // a second of the first rack, 750 blocks
constexpr uint32_t kAfter = 28800;   // 600 ms of what follows
constexpr double kAllowedDb = 6.0;
constexpr double kControlDb = 20.0;

/** A rack as the host prepares one: played through once in silence. */
FeqChain* prepared(const FeqChainSettings& settings) {
  FeqChain* chain = feq_chain_create(48000, 2, kBlock);
  require(chain != nullptr, "chain allocation");
  feq_chain_configure(chain, &settings);
  float left[kBlock]{};
  float right[kBlock]{};
  float* planes[] = {left, right};
  feq_chain_process(chain, planes, kBlock);
  feq_chain_reset(chain, FEQ_CHAIN_RESET_STREAM_START);
  return chain;
}

FeqChainSettings everything_off() {
  FeqChainSettings settings{};
  feq_chain_settings_defaults(&settings);
  settings.enabled = 1;
  settings.normalizer.mode = 0;
  settings.master.enabled = 0;
  settings.exciter.enabled = 0;
  settings.dimension.enabled = 0;
  settings.bass_forge.enabled = 0;
  settings.deesser.enabled = 0;
  settings.eq.enabled = 0;
  settings.bass_punch.enabled = 0;
  settings.maximizer.enabled = 0;
  return settings;
}

/** Every stage off but the ones asked for, each of which brings a delay. */
FeqChain* rack(bool punch, bool maximizer, double eq_gain_db = 0.0) {
  FeqChainSettings settings = everything_off();
  settings.eq.enabled = eq_gain_db != 0.0 ? 1 : 0;
  settings.eq.band_count = 1;
  settings.eq.bands[0] = {1, 0, FEQ_FILTER_PK, 300, eq_gain_db, 0.7, 0, 0};
  settings.bass_punch.enabled = punch ? 1 : 0;
  settings.maximizer.enabled = maximizer ? 1 : 0;
  settings.maximizer.drive_db = 0.0;
  settings.maximizer.ceiling_db = 0.0;
  settings.maximizer.look_ahead_ms = 5.0;
  return prepared(settings);
}

/** Dynamics alone, holding the tones below and made up; it adds no delay. */
FeqChain* dynamics_rack(bool on, bool power = true) {
  FeqChainSettings settings = everything_off();
  settings.enabled = power ? 1 : 0;
  settings.compander.enabled = on ? 1 : 0;
  settings.compander.makeup_db = 3.0;
  for (FeqCompanderBand& band : settings.compander.bands) {
    band.down_threshold_db = -30.0;
    band.down_ratio = 3.0;
  }
  return prepared(settings);
}

/** Four low tones, the sides a little apart; nothing above 1.2 kHz. */
void tones(uint32_t from, float* left, float* right) {
  for (uint32_t at = 0; at < kBlock; ++at) {
    const double t = static_cast<double>(from + at) / 48000.0;
    left[at] = static_cast<float>(
        0.25 * std::sin(2 * kPi * 55.0 * t) + 0.12 * std::sin(2 * kPi * 180.3 * t) +
        0.06 * std::sin(2 * kPi * 441.7 * t) + 0.02 * std::sin(2 * kPi * 1103.0 * t));
    right[at] = static_cast<float>(
        0.23 * std::sin(2 * kPi * 55.0 * t + 0.3) + 0.12 * std::sin(2 * kPi * 180.3 * t + 0.9) +
        0.05 * std::sin(2 * kPi * 441.7 * t + 1.7) + 0.025 * std::sin(2 * kPi * 1103.0 * t + 2.2));
  }
}

/** The loudest millisecond above 5 kHz in [from, to), as an RMS. */
double loudest_top(const std::vector<float>& out, size_t from, size_t to) {
  struct Section {
    double b0, b1, b2, a1, a2, x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    double step(double x) {
      const double y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
      x2 = x1; x1 = x; y2 = y1; y1 = y;
      return y;
    }
  };
  const auto highpass = [](double q) {
    const double w = 2 * kPi * 5000.0 / 48000.0;
    const double c = std::cos(w);
    const double alpha = std::sin(w) / (2 * q);
    const double a0 = 1 + alpha;
    return Section{(1 + c) / 2 / a0, -(1 + c) / a0, (1 + c) / 2 / a0, -2 * c / a0,
                   (1 - alpha) / a0};
  };
  Section one = highpass(0.5412);
  Section two = highpass(1.3066);
  std::vector<double> top(out.size());
  for (size_t at = 0; at < out.size(); ++at) {
    top[at] = two.step(one.step(static_cast<double>(out[at])));
  }
  double loudest = 0;
  for (size_t at = from; at + 48 <= to && at + 48 <= top.size(); at += 24) {
    double sum = 0;
    for (size_t k = 0; k < 48; ++k) sum += top[at + k] * top[at + k];
    loudest = std::max(loudest, std::sqrt(sum / 48));
  }
  return loudest;
}

/** The switch against the steady racks either side of it, in dB. */
double over_steady(const std::vector<float>& out) {
  const double before = loudest_top(out, 24000, kBefore - 960);
  const double after = loudest_top(out, kBefore + 14400, out.size());
  const double seam = loudest_top(out, kBefore - 240, kBefore + 14400);
  return 20 * std::log10(std::max(seam, 1e-12) / std::max({before, after, 1e-9}));
}

/** One device block as the host's callback runs it: adopt, then the rack. */
struct Played {
  bool changed = false;
  bool fresh = false;
  bool freed = false;
};
Played block(feq_host::ChainExchange& exchange, uint32_t from,
             std::vector<float>& out) {
  float left[kBlock];
  float right[kBlock];
  tones(from, left, right);
  float* planes[] = {left, right};
  watch_heap = true;
  const auto adopted = exchange.adopt();
  const bool freed = exchange.process(planes, kBlock);
  watch_heap = false;
  out.insert(out.end(), left, left + kBlock);
  return {adopted.changed, adopted.fresh, freed};
}

/** A rack on its own, beside the exchange: what that rack alone puts out. */
void alone(FeqChain* chain, uint32_t from, uint32_t frames, std::vector<float>& out) {
  for (uint32_t done = 0; done < frames; done += kBlock) {
    float left[kBlock];
    float right[kBlock];
    tones(from + done, left, right);
    float* planes[] = {left, right};
    feq_chain_process(chain, planes, kBlock);
    out.insert(out.end(), left, left + kBlock);
  }
}

double largest_difference(const std::vector<float>& one, size_t one_from,
                          const std::vector<float>& other, size_t other_from,
                          size_t frames) {
  double largest = 0.0;
  for (size_t at = 0; at < frames; ++at) {
    largest = std::max(largest, std::fabs(static_cast<double>(one[one_from + at]) -
                                          static_cast<double>(other[other_from + at])));
  }
  return largest;
}

/** The whole switch through an exchange, crossing or not; its left channel. */
std::vector<float> switched(bool crossing, bool from_punch, bool from_maximizer,
                            bool to_punch, bool to_maximizer) {
  feq_host::ChainExchange exchange;
  exchange.replace_stopped(rack(from_punch, from_maximizer));
  if (crossing) exchange.prepare_crossing(2, kBlock, 48000);
  std::vector<float> out;
  for (uint32_t at = 0; at < kBefore; at += kBlock) block(exchange, at, out);
  exchange.publish(rack(to_punch, to_maximizer), true);
  for (uint32_t at = kBefore; at < kBefore + kAfter; at += kBlock) {
    block(exchange, at, out);
    exchange.reclaim();
  }
  return out;
}

void a_switch_that_moves_the_delay_crosses_over() {
  struct Case {
    const char* name;
    bool from_punch, from_maximizer, to_punch, to_maximizer;
  };
  const Case cases[] = {
      {"Bass Punch and the Maximizer switched off", true, true, false, false},
      {"Bass Punch and the Maximizer switched on", false, false, true, true},
      {"the Maximizer switched off", false, true, false, false},
      {"Bass Punch switched on", false, false, true, false},
  };
  for (const Case& one : cases) {
    const double crossed = over_steady(switched(
        true, one.from_punch, one.from_maximizer, one.to_punch, one.to_maximizer));
    const double handed = over_steady(switched(
        false, one.from_punch, one.from_maximizer, one.to_punch, one.to_maximizer));
    std::printf("  %-44s %+6.1f dB over steady (handed over %+6.1f)\n", one.name,
                crossed, handed);
    require(handed > kControlDb,
            "control: handed over with no crossing, a switch that moves the delay clicks");
    require(crossed < kAllowedDb, "crossed over, it does not");
  }
}

/** With no delay to move there is no crossing: Dynamics glides by itself. */
void a_switch_of_dynamics_is_handed_over() {
  for (const bool on : {true, false}) {
    feq_host::ChainExchange exchange;
    exchange.replace_stopped(dynamics_rack(!on));
    exchange.prepare_crossing(2, kBlock, 48000);
    std::vector<float> out, spliced, after;
    for (uint32_t at = 0; at < kBefore; at += kBlock) block(exchange, at, out);
    exchange.publish(dynamics_rack(on), true);
    const Played first = block(exchange, kBefore, out);
    require(first.changed && !first.fresh && !exchange.crossing(),
            "Dynamics switched is handed over, with nothing to cross");
    for (uint32_t at = kBefore + kBlock; at < kBefore + kAfter; at += kBlock) {
      block(exchange, at, out);
      exchange.reclaim();
    }
    FeqChain* one = dynamics_rack(!on);
    FeqChain* other = dynamics_rack(on);
    alone(one, 0, kBefore, spliced);
    alone(other, 0, kBefore + kAfter, after);
    spliced.insert(spliced.end(), after.begin() + kBefore, after.end());
    feq_chain_destroy(one);
    feq_chain_destroy(other);
    const double handed = over_steady(out);
    const double cut = over_steady(spliced);
    std::printf("  %-44s %+6.1f dB over steady (unsmoothed %+6.1f)\n",
                on ? "Dynamics switched on" : "Dynamics switched off", handed, cut);
    require(cut > kControlDb, "control: the two racks cut together click");
    require(handed < kAllowedDb, "handed over, they do not");
  }
}

/** The rack's own power, with nothing in the rack that moves the sound. */
void the_rack_s_power_crosses_with_no_delay_in_it() {
  for (const bool on : {true, false}) {
    feq_host::ChainExchange exchange;
    exchange.replace_stopped(dynamics_rack(true, !on));
    exchange.prepare_crossing(2, kBlock, 48000);
    std::vector<float> out, spliced, after;
    for (uint32_t at = 0; at < kBefore; at += kBlock) block(exchange, at, out);
    exchange.publish(dynamics_rack(true, on), true);
    const Played first = block(exchange, kBefore, out);
    const bool crossing = exchange.crossing();
    for (uint32_t at = kBefore + kBlock; at < kBefore + kAfter; at += kBlock) {
      block(exchange, at, out);
      exchange.reclaim();
    }
    FeqChain* one = dynamics_rack(true, !on);
    FeqChain* other = dynamics_rack(true, on);
    alone(one, 0, kBefore, spliced);
    alone(other, 0, kBefore + kAfter, after);
    spliced.insert(spliced.end(), after.begin() + kBefore, after.end());
    feq_chain_destroy(one);
    feq_chain_destroy(other);
    const double switched_db = over_steady(out);
    const double cut = over_steady(spliced);
    std::printf("  %-44s %+6.1f dB over steady (unsmoothed %+6.1f)\n",
                on ? "the rack switched on" : "the rack switched off", switched_db, cut);
    require(cut > kControlDb, "control: the rack cut in and out clicks");
    require(switched_db < kAllowedDb, "switched by its power, it does not");
    require(first.changed && first.fresh && crossing && !exchange.crossing(),
            "it is crossed to, and the crossing ends");
  }
}

void a_crossing_plays_the_old_rack_then_the_new_one() {
  feq_host::ChainExchange exchange;
  exchange.replace_stopped(rack(true, true));
  exchange.prepare_crossing(2, kBlock, 48000);
  FeqChain* old_alone = rack(true, true);
  FeqChain* new_alone = rack(false, false);
  std::vector<float> out, old_out, new_out;
  for (uint32_t at = 0; at < kBefore; at += kBlock) block(exchange, at, out);
  alone(old_alone, 0, kBefore, old_out);
  require(largest_difference(out, 0, old_out, 0, kBefore) == 0.0,
          "before the switch the exchange plays its rack (control)");

  exchange.publish(rack(false, false), true);
  const Played first = block(exchange, kBefore, out);
  require(first.changed && first.fresh, "the new rack is adopted fresh: it took no state");
  require(exchange.crossing(), "and the rack before it is still playing");
  require(feq_chain_latency_frames(exchange.published()) == 0,
          "the rack the window reads is the new one, which holds nothing back");
  bool freed = first.freed;
  uint32_t crossed_at = 0;
  for (uint32_t at = kBefore + kBlock; at < kBefore + kAfter; at += kBlock) {
    const Played played = block(exchange, at, out);
    require(!played.changed, "nothing else is adopted meanwhile");
    if (played.freed && crossed_at == 0) crossed_at = at + kBlock - kBefore;
    freed = freed || played.freed;
  }
  alone(old_alone, kBefore, kAfter, old_out);
  alone(new_alone, kBefore, kAfter, new_out);
  // The new rack's whole delay (none) and the settle, then the fade.
  const uint32_t prime = static_cast<uint32_t>(
      std::lround(feq_host::ChainExchange::kSettleSeconds * 48000));
  const uint32_t fade = static_cast<uint32_t>(
      std::lround(feq_host::ChainExchange::kFadeSeconds * 48000));
  require(freed && !exchange.crossing(), "the crossing ends, and says a rack is left to free");
  require(crossed_at >= prime + fade && crossed_at < prime + fade + kBlock,
          "after the new rack's delay, the settle and the fade, to the block");
  require(largest_difference(out, kBefore, old_out, kBefore, prime) == 0.0,
          "while the new rack fills, the old one is what is heard, untouched");
  const size_t after = kBefore + prime + fade;
  require(largest_difference(out, after, new_out, prime + fade,
                             kAfter - prime - fade) < 1e-6,
          "after the fade the new rack is what is heard");
  const double mid = largest_difference(out, kBefore + prime + fade / 2, old_out,
                                        kBefore + prime + fade / 2, 1);
  require(mid > 1e-4, "inside the fade the two are mixed (control)");
  require(heap_operations.load() == 0, "a crossing allocates and frees nothing on the audio thread");
  feq_chain_destroy(old_alone);
  feq_chain_destroy(new_alone);

  // The rack crossed from waits in the retirement slot: nothing is adopted
  // over it until control has freed it.
  std::vector<float> rest;
  exchange.publish(rack(false, false, 3.0), true);
  require(!block(exchange, kBefore + kAfter, rest).changed,
          "an edit waits for the crossed rack to be freed");
  exchange.reclaim();
  const Played edit = block(exchange, kBefore + kAfter + kBlock, rest);
  require(edit.changed && !edit.fresh && !exchange.crossing(),
          "an edit that keeps every delay is handed over as it always was");
  exchange.reclaim();
}

void one_stage_switched_crosses_inside_the_rack() {
  feq_host::ChainExchange exchange;
  exchange.replace_stopped(rack(true, true));
  exchange.prepare_crossing(2, kBlock, 48000);
  FeqChain* old_alone = rack(true, true);
  FeqChain* new_alone = rack(true, false);
  std::vector<float> out, old_out, new_out;
  for (uint32_t at = 0; at < kBefore; at += kBlock) block(exchange, at, out);
  heap_operations.store(0);
  exchange.publish(rack(true, false), true);
  const Played first = block(exchange, kBefore, out);
  require(first.changed && !first.fresh,
          "one stage switched: the new rack has the old one's state");
  require(exchange.crossing(), "and the old one still plays that stage");
  uint32_t ended = 0;
  for (uint32_t at = kBefore + kBlock; at < kBefore + kAfter; at += kBlock) {
    const Played played = block(exchange, at, out);
    require(!played.changed, "nothing else is adopted meanwhile");
    if (played.freed && ended == 0) ended = at + kBlock - kBefore;
  }
  // Off, the Maximizer holds nothing back: the settle and the fade.
  const uint32_t prime = static_cast<uint32_t>(
      std::lround(feq_host::ChainExchange::kSettleSeconds * 48000));
  const uint32_t fade = static_cast<uint32_t>(
      std::lround(feq_host::ChainExchange::kFadeSeconds * 48000));
  require(ended >= prime + fade && ended < prime + fade + kBlock,
          "the crossing ends with the fade, and says a rack is left to free");
  alone(old_alone, 0, kBefore + kAfter, old_out);
  alone(new_alone, 0, kBefore + kAfter, new_out);
  require(largest_difference(out, 0, old_out, 0, kBefore + prime) < 1e-6,
          "until it is heard, the old rack is, untouched");
  require(largest_difference(out, kBefore + 14400, new_out, kBefore + 14400,
                             kAfter - 14400) < 1e-4,
          "and then the new one");
  require(largest_difference(old_out, kBefore + 14400, new_out, kBefore + 14400, 4800) > 1e-2,
          "which are not the same sound (control)");
  require(heap_operations.load() == 0, "with nothing allocated or freed on the audio thread");
  require(over_steady(out) < kAllowedDb, "and no click");
  exchange.reclaim();
  feq_chain_destroy(old_alone);
  feq_chain_destroy(new_alone);
}

void edits_landing_on_one_stage_s_crossing() {
  const uint32_t prime = static_cast<uint32_t>(
      std::lround(feq_host::ChainExchange::kSettleSeconds * 48000));
  // Still filling: the rack playing is crossed from whole, the stage it is
  // crossing going on inside it, and both racks before are freed at the end.
  {
    feq_host::ChainExchange exchange;
    exchange.replace_stopped(rack(true, true));
    exchange.prepare_crossing(2, kBlock, 48000);
    std::vector<float> out;
    for (uint32_t at = 0; at < kBefore; at += kBlock) block(exchange, at, out);
    exchange.publish(rack(true, false), true);
    for (uint32_t at = kBefore; at < kBefore + 10 * kBlock; at += kBlock) block(exchange, at, out);
    exchange.publish(rack(true, false, 3.0), true);
    const Played second = block(exchange, kBefore + 10 * kBlock, out);
    require(second.changed && second.fresh && exchange.crossing(),
            "an edit on a stage's crossing is crossed to whole");
    for (uint32_t at = kBefore + 11 * kBlock; at < kBefore + kAfter; at += kBlock) {
      block(exchange, at, out);
      exchange.reclaim();
    }
    require(!exchange.crossing(), "and both crossings end");
    require(over_steady(out) < kAllowedDb, "with no click from either");
  }
  // In the stage's fade both are heard: the edit waits for it.
  {
    feq_host::ChainExchange exchange;
    exchange.replace_stopped(rack(true, true));
    exchange.prepare_crossing(2, kBlock, 48000);
    std::vector<float> out;
    for (uint32_t at = 0; at < kBefore; at += kBlock) block(exchange, at, out);
    exchange.publish(rack(true, false), true);
    uint32_t at = kBefore;
    for (; at < kBefore + prime + kBlock; at += kBlock) block(exchange, at, out);
    require(exchange.crossing(), "the stage's fade is under way (control)");
    exchange.publish(rack(true, false, 3.0), true);
    bool adopted = false;
    uint32_t waited = 0;
    for (; at < kBefore + kAfter; at += kBlock) {
      const bool mid_fade = exchange.crossing();
      const Played played = block(exchange, at, out);
      exchange.reclaim();
      if (played.changed) {
        require(!mid_fade && !played.fresh, "it is handed over once the stage has crossed");
        adopted = true;
      } else if (!adopted) {
        ++waited;
      }
    }
    require(adopted && waited > 0, "the edit waits out the fade, then lands");
    require(over_steady(out) < kAllowedDb, "and neither clicks");
  }
  // On the raw route, and at a new song, the stage's crossing is over.
  {
    feq_host::ChainExchange exchange;
    exchange.replace_stopped(rack(true, true));
    exchange.prepare_crossing(2, kBlock, 48000);
    std::vector<float> out;
    block(exchange, 0, out);
    exchange.publish(rack(true, false), true);
    block(exchange, kBlock, out);
    require(exchange.crossing(), "a stage is crossing (control)");
    require(exchange.drop_crossing() && !exchange.crossing(),
            "dropped, the rack behind it is left to free");
    require(feq_chain_crossing(exchange.published()) == 0, "and is played no more");
    require(!exchange.drop_crossing(), "and there is nothing to drop twice");
    exchange.reclaim();
    exchange.publish(rack(true, true), true);
    block(exchange, 2 * kBlock, out);
    require(exchange.crossing(), "another stage is crossing (control)");
    exchange.publish(rack(false, true), false);
    const Played boundary = block(exchange, 3 * kBlock, out);
    require(boundary.changed && boundary.fresh && !exchange.crossing(),
            "a new song's rack plays alone, whatever was crossing");
    exchange.reclaim();
  }
}

void edits_landing_on_a_crossing() {
  // While the new rack is still filling, never heard: it is passed over, and
  // the rack playing is crossed from again.
  {
    feq_host::ChainExchange exchange;
    exchange.replace_stopped(rack(true, true));
    exchange.prepare_crossing(2, kBlock, 48000);
    FeqChain* old_alone = rack(true, true);
    std::vector<float> out, old_out;
    for (uint32_t at = 0; at < kBefore; at += kBlock) block(exchange, at, out);
    exchange.publish(rack(false, false), true);
    for (uint32_t at = kBefore; at < kBefore + 10 * kBlock; at += kBlock) block(exchange, at, out);
    exchange.publish(rack(false, true), true);
    const Played second = block(exchange, kBefore + 10 * kBlock, out);
    require(second.changed && second.fresh && exchange.crossing(),
            "a second edit while the first is filling is adopted, crossing from the rack playing");
    const uint32_t landed = kBefore + 11 * kBlock;
    // 5 ms of look-ahead and the settle from the second edit, not the first.
    const uint32_t prime = 240 + static_cast<uint32_t>(
        std::lround(feq_host::ChainExchange::kSettleSeconds * 48000));
    for (uint32_t at = landed; at < kBefore + kAfter; at += kBlock) {
      block(exchange, at, out);
      exchange.reclaim();
    }
    alone(old_alone, 0, kBefore + kAfter, old_out);
    require(largest_difference(out, kBefore, old_out, kBefore,
                               10 * kBlock + prime - kBlock) == 0.0,
            "the rack playing is all that is heard until the second edit has filled");
    require(!exchange.crossing(), "and the crossing ends");
    require(over_steady(out) < kAllowedDb, "with no click from either edit");
    require(feq_chain_latency_frames(exchange.published()) == 240,
            "on the second edit's rack");
    feq_chain_destroy(old_alone);
  }
  // In the 30 ms both racks are heard: the edit waits for the fade.
  {
    feq_host::ChainExchange exchange;
    exchange.replace_stopped(rack(true, true));
    exchange.prepare_crossing(2, kBlock, 48000);
    std::vector<float> out;
    for (uint32_t at = 0; at < kBefore; at += kBlock) block(exchange, at, out);
    exchange.publish(rack(false, false), true);
    const uint32_t prime = static_cast<uint32_t>(
        std::lround(feq_host::ChainExchange::kSettleSeconds * 48000));
    uint32_t at = kBefore;
    for (; at < kBefore + prime + kBlock; at += kBlock) block(exchange, at, out);
    require(exchange.crossing(), "the fade is under way (control)");
    exchange.publish(rack(false, true), true);
    uint32_t waited = 0;
    bool adopted = false;
    for (; at < kBefore + kAfter; at += kBlock) {
      const bool mid_fade = exchange.crossing();
      const Played played = block(exchange, at, out);
      exchange.reclaim();
      if (played.changed) {
        require(!mid_fade, "an edit is never adopted while two racks are heard");
        adopted = true;
      } else if (!adopted) {
        ++waited;
      }
    }
    require(adopted && waited > 0, "the edit waits out the fade, then lands");
    require(over_steady(out) < kAllowedDb, "and neither switch clicks");
  }
  // A new song mid-crossing: nothing of the old one is crossed from.
  {
    feq_host::ChainExchange exchange;
    exchange.replace_stopped(rack(true, true));
    exchange.prepare_crossing(2, kBlock, 48000);
    std::vector<float> out;
    for (uint32_t at = 0; at < 100 * kBlock; at += kBlock) block(exchange, at, out);
    exchange.publish(rack(false, false), true);
    block(exchange, 100 * kBlock, out);
    require(exchange.crossing(), "a crossing is under way (control)");
    exchange.publish(rack(false, true), false);
    const Played boundary = block(exchange, 101 * kBlock, out);
    require(boundary.changed && boundary.fresh && !exchange.crossing(),
            "a source boundary ends the crossing: the new song's rack plays alone");
    exchange.reclaim();
    exchange.publish(rack(false, false), true);
    require(block(exchange, 102 * kBlock, out).changed,
            "and the two racks it replaced left the retirement slot together");
  }
  // On the raw route no rack is heard, so none is crossed to.
  {
    feq_host::ChainExchange exchange;
    exchange.replace_stopped(rack(true, true));
    exchange.prepare_crossing(2, kBlock, 48000);
    std::vector<float> out;
    block(exchange, 0, out);
    exchange.publish(rack(false, false), true);
    block(exchange, kBlock, out);
    require(exchange.crossing(), "a crossing is under way (control)");
    require(exchange.drop_crossing() && !exchange.crossing(),
            "dropped, the rack crossed from is left to free");
    require(!exchange.drop_crossing(), "and there is nothing to drop twice");
  }
}
}

void* operator new(std::size_t size) {
  if (watch_heap) ++heap_operations;
  if (void* value = std::malloc(size == 0 ? 1 : size)) return value;
  throw std::bad_alloc();
}
void* operator new[](std::size_t size) { return ::operator new(size); }
void operator delete(void* value) noexcept {
  if (watch_heap && value != nullptr) ++heap_operations;
  std::free(value);
}
void operator delete[](void* value) noexcept { ::operator delete(value); }
void operator delete(void* value, std::size_t) noexcept { ::operator delete(value); }
void operator delete[](void* value, std::size_t) noexcept { ::operator delete(value); }

int main() {
  using feq_host::ChainExchange;
  ChainExchange exchange;
  exchange.replace_stopped(make_chain(0));
  exchange.publish(make_chain(1), true);
  watch_heap = true;
  const auto first = exchange.adopt();
  process(first.chain);
  watch_heap = false;
  require(first.changed && !first.fresh, "same-source edit transfers history");
  require(heap_operations.load() == 0, "audio adoption/process must not allocate or free");

  exchange.publish(make_chain(2), true);
  require(!exchange.adopt().changed, "retirement must be acknowledged before next adoption");
  exchange.reclaim();
  require(exchange.adopt().changed, "prepared edit survives occupied retirement slot");
  exchange.reclaim();
  exchange.publish(make_chain(3), false);
  exchange.publish(make_chain(4), true);
  require(exchange.adopt().fresh, "coalesced edit must preserve an unconsumed source boundary");
  exchange.reclaim();

  feq_host::TrackGainMailbox gains;
  FeqChain* playing = exchange.published();
  std::atomic<bool> complete{false};
  std::thread publisher([&] {
    for (uint32_t at = 1; at <= 20000; ++at) {
      const double value = static_cast<double>(at % 12);
      gains.publish(value, -value, true);
    }
    gains.publish(8, -8, true);
    complete.store(true, std::memory_order_release);
  });
  do {
    watch_heap = true;
    gains.apply(playing, false);
    watch_heap = false;
    require(playing->input_gain_target_db == -playing->master_loudness_target_db,
            "gain pair must never tear across concurrent publications");
  } while (!complete.load(std::memory_order_acquire));
  publisher.join();
  gains.apply(playing, false);
  require(playing->input_gain_target_db == 8, "latest gain must arrive");
  require(heap_operations.load() == 0, "audio gain application must not allocate or free");

  exchange.replace_stopped(make_chain(0));
  gains.reset_stopped();
  gains.apply(exchange.published(), false);
  require(exchange.published()->input_gain_target_db == 8,
          "a device rebuild must retain the measured track gain");

  exchange.publish(make_chain(0, false), true);
  const auto fixed = exchange.adopt();
  require(fixed.changed && !fixed.fresh, "fixed rack carries the current passage");
  gains.publish(8, -8, true);
  gains.apply(fixed.chain, false);
  float left[64]{0.3f};
  float right[64]{-0.2f};
  float* planes[] = {left, right};
  chain_process_input_gain(fixed.chain, planes, 64);
  require(left[0] == 0.3f && right[0] == -0.2f,
          "an old publication cannot boost a fixed rack's first input");
  heap_operations.store(0);
  a_switch_that_moves_the_delay_crosses_over();
  a_switch_of_dynamics_is_handed_over();
  the_rack_s_power_crosses_with_no_delay_in_it();
  a_crossing_plays_the_old_rack_then_the_new_one();
  one_stage_switched_crosses_inside_the_rack();
  edits_landing_on_one_stage_s_crossing();
  edits_landing_on_a_crossing();
  require(heap_operations.load() == 0, "no crossing touches the heap on the audio thread");
  std::puts("host chain ownership, source boundary, gain coherence, crossings and real-time heap contracts passed");
  return 0;
}
