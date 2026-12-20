/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The Voice module's model, checked before the rack loads it.
 *
 * The app copies the model it downloaded into the engine's folder and names
 * it in `fluideq-source-analysis.txt`. The bytes are checked here too, as the
 * Windows effect checks them: a model nobody can identify is never loaded
 * into the audio path, whichever process is asked to.
 */
#ifndef FLUIDEQ_MAC_ENGINE_VOICE_MODEL_H
#define FLUIDEQ_MAC_ENGINE_VOICE_MODEL_H

#include <cstdint>
#include <memory>
#include <optional>
#include <string>
#include <utility>

namespace fluideq_mac {

class VoiceModel {
 public:
  /**
   * Control thread: the model at `path`, checked against the pinned digest
   * and held open, or null when it is absent or anything else. Hashed once:
   * a file already accepted or refused is asked about again only after its
   * size or its date has changed.
   */
  std::shared_ptr<void> verified(const std::string& path);

  /** No model is offered any more. */
  void let_go() noexcept;

 private:
  using Stamp = std::pair<int64_t, int64_t>;
  std::string path_;
  std::optional<Stamp> stamp_;
  std::shared_ptr<void> held_;
};

}  // namespace fluideq_mac

#endif  // FLUIDEQ_MAC_ENGINE_VOICE_MODEL_H
