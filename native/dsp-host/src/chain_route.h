/* FluidEQ — GPL-3.0-or-later */
#ifndef FLUIDEQ_CHAIN_ROUTE_H
#define FLUIDEQ_CHAIN_ROUTE_H

#include "chain_exchange.h"
#include "fluideq/chain.h"
#include "fluideq/meters.h"
#include "processing_latency.h"

// Audio-owned route state. Control publishes only the requested raw flag.
// A route boundary invalidates the Room capture and all of its delayed audio;
// resetting the whole chain here is unsafe (voice reset can allocate a worker).
class ChainRoute {
 public:
  /**
   * The host's block: the rack the exchange has playing, and the one it is
   * crossing from while an edit that moved the delay is still landing
   * (`ChainExchange`). `chain` is the exchange's playing rack. True when
   * the block left a rack for control to free (a crossing ended).
   */
  bool process(feq_host::ChainExchange& exchange, FeqChain* chain,
               FeqMeters* meters, bool raw, float* const* planar,
               uint32_t frames, ProcessingLatency& latency) noexcept {
    return route(
        chain, meters, raw, planar, frames, latency,
        [&]() noexcept { return exchange.process(planar, frames); },
        // No rack is heard on the raw route, so none is crossed to either.
        [&]() noexcept { return exchange.drop_crossing(); });
  }

  /** A rack on its own, with no exchange to cross inside. */
  void process(FeqChain* chain, FeqMeters* meters, bool raw,
               float* const* planar, uint32_t frames,
               ProcessingLatency& latency) noexcept {
    route(
        chain, meters, raw, planar, frames, latency,
        [&]() noexcept {
          feq_chain_process(chain, planar, frames);
          return false;
        },
        []() noexcept { return false; });
  }

 private:
  template <typename Play, typename Skip>
  bool route(FeqChain* chain, FeqMeters* meters, bool raw,
             float* const* planar, uint32_t frames, ProcessingLatency& latency,
             Play&& play, Skip&& skip) noexcept {
    if (raw != raw_) feq_chain_reset_room(chain);
    raw_ = raw;
    bool freed = false;
    if (raw) {
      freed = skip();
      const FeqRoomReport inactive{FEQ_ROOM_REPORT_TAG, 0};
      feq_meters_publish_room(meters, &inactive);
      // The rack's input tap still publishes on the raw route: the block is
      // the record as decoded, and Smart correction measures every Library
      // song from this tap (`rawSource.ts`). Under the FluidEQ Engine the
      // Library's rack belongs to the engine, so the host runs raw for every
      // Library song, and skipping the tap with the chain left Smart on
      // "Listening" with nothing heard, song after song (Ivan, 2026-11-20).
      feq_meters_capture(meters, FEQ_METER_STAGE_DENOISE, planar, frames);
    } else {
      freed = play();
    }
    // Zero is processing delay only, not device/network/end-to-end latency.
    latency.publish(raw ? nullptr : chain);
    return freed;
  }

  bool raw_ = false;
};

#endif
