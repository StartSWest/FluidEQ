/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

#pragma once

#define WIN32_LEAN_AND_MEAN
#include <windows.h>

#include <mmdeviceapi.h>

#include <memory>

namespace fluideq_outputs {

/**
 * Windows' spatial sound being switched on an output, told by Windows.
 *
 * The output list names the spatial sound each output has on (Windows Sonic,
 * Dolby Atmos for Headphones, DTS Headphone:X), and that is a setting no
 * endpoint callback announces under a documented name: it is not an effect
 * list, not the enhancements switch, not the format. So the card went on
 * saying "Windows Sonic for Headphones" beside a Sound page that said Dolby
 * Atmos, until FluidEQ's window was clicked (Ivan's screenshot, 2026-12-02).
 * Windows does say when it moves, per output
 * (`SpatialAudioDeviceConfiguration.ConfigurationChanged`), and this hears it
 * for every active output and sets the loop's own "changed" event, exactly as
 * the endpoint callback does.
 *
 * Kept behind a pointer so the helper's main file needs none of C++/WinRT.
 * Used from the main loop's thread only; Windows' callbacks arrive on threads
 * of its own and only set the event.
 */
class SpatialWatch final {
 public:
  /** `changed` is the loop's wake-up; it must outlive this object. */
  explicit SpatialWatch(HANDLE changed);
  ~SpatialWatch();
  SpatialWatch(const SpatialWatch&) = delete;
  SpatialWatch& operator=(const SpatialWatch&) = delete;

  /**
   * Hears every active output there is now: one that has arrived is added,
   * one that has gone is let go, and one already heard is left alone — so a
   * call per wake-up costs an enumeration and nothing else, and subscribing
   * can never be what wakes the loop again.
   */
  void follow(IMMDeviceEnumerator& devices);

  /**
   * Lets every output go. Before the audio services' return is followed
   * afresh, and before COM is closed.
   */
  void forget();

 private:
  struct Impl;
  std::unique_ptr<Impl> impl_;
};

}  // namespace fluideq_outputs
