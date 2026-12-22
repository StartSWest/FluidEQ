/* FluidEQ — GPL-3.0-or-later */
#ifndef FLUIDEQ_PROCESSING_LATENCY_H
#define FLUIDEQ_PROCESSING_LATENCY_H

#include <array>
#include <atomic>
#include <cstdint>
#include "fluideq/chain.h"

// A bounded, lock-free snapshot from the audio callback. Every word is atomic:
// a seqlock over ordinary fields would still be a C++ data race.
class ProcessingLatency {
 public:
  // Called only after the old audio thread joined and before a new device starts.
  void clear() noexcept { sequence_.store(0); }
  void publish(const FeqChain* chain) noexcept {
    FeqChainLatencyParts parts{};
    feq_chain_latency_parts(chain, &parts);
    // The mask's word has Dialogue's delay in its upper half, the frame being
    // full: sixteen stages are named in the lower, and 90 ms at 384 kHz is
    // 34,560 frames. Left out, the parts did not add up to the whole, and the
    // app took the reading for a torn one and had no delay at all.
    const uint32_t dialogue =
        parts.dialogue < 0xffffu ? parts.dialogue : 0xffffu;
    static_assert(FEQ_CHAIN_STAGE_BITS <= 16u);
    // The word before the mask carried the final guard's look-ahead until the
    // guard was removed on 2026-09-22; it carries the De-esser's look-ahead
    // now, which the host and the app always ship together to read.
    const uint32_t words[] = {
        feq_chain_latency_frames(chain), parts.eq, parts.restoration,
        parts.leveler, parts.room, parts.bass_punch, parts.maximizer,
        parts.headroom, parts.deesser,
        feq_chain_processed_stages(chain) | (dialogue << 16)};
    sequence_.fetch_add(1);
    for (size_t i = 0; i < values_.size(); ++i) values_[i].store(words[i]);
    sequence_.fetch_add(1);
  }

  bool read(std::array<uint32_t, 10>& words) const noexcept {
    const uint32_t before = sequence_.load();
    if (before == 0 || (before & 1u) != 0) return false;
    for (size_t i = 0; i < values_.size(); ++i) words[i] = values_[i].load();
    return before == sequence_.load();
  }

 private:
  std::atomic<uint32_t> sequence_{0};
  std::array<std::atomic<uint32_t>, 10> values_{};
};

#endif
