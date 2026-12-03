/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

#include "spatial_watch.h"

#include <winrt/Windows.Foundation.h>
#include <winrt/Windows.Media.Audio.h>

#include <algorithm>
#include <string>
#include <utility>
#include <vector>

namespace fluideq_outputs {

namespace {

namespace wma = winrt::Windows::Media::Audio;

/** One output being heard: Windows' object for it, and the subscription. */
struct Heard {
  std::wstring id;
  // Held as well as the subscription: the subscription lives on the object,
  // and an object nobody holds is released with its events.
  wma::SpatialAudioDeviceConfiguration configuration{nullptr};
  wma::SpatialAudioDeviceConfiguration::ConfigurationChanged_revoker changed;
};

/**
 * The name Windows answers for. The endpoint id alone is answered "not
 * supported" for every output; what it takes is the output's device
 * interface path, which is the id inside the render interface's class — the
 * same path `windows-audio-devices.ps1` reads the spatial sound with.
 */
std::wstring interface_path(const std::wstring& endpoint_id) {
  return L"\\\\?\\SWD#MMDEVAPI#" + endpoint_id +
         L"#{e6327cad-dcec-4949-ae8a-991e976a79d2}";
}

/** The id of every output that is plugged in and enabled. */
std::vector<std::wstring> active_outputs(IMMDeviceEnumerator& devices) {
  std::vector<std::wstring> ids;
  IMMDeviceCollection* outputs = nullptr;
  if (FAILED(devices.EnumAudioEndpoints(eRender, DEVICE_STATE_ACTIVE,
                                        &outputs)) ||
      outputs == nullptr) {
    return ids;
  }
  UINT count = 0;
  if (SUCCEEDED(outputs->GetCount(&count))) {
    for (UINT at = 0; at < count; ++at) {
      IMMDevice* output = nullptr;
      if (FAILED(outputs->Item(at, &output)) || output == nullptr) {
        continue;
      }
      LPWSTR id = nullptr;
      if (SUCCEEDED(output->GetId(&id)) && id != nullptr) {
        ids.emplace_back(id);
        CoTaskMemFree(id);
      }
      output->Release();
    }
  }
  outputs->Release();
  return ids;
}

}  // namespace

struct SpatialWatch::Impl {
  HANDLE changed = nullptr;
  std::vector<Heard> heard;
};

SpatialWatch::SpatialWatch(HANDLE changed) : impl_(std::make_unique<Impl>()) {
  impl_->changed = changed;
}

SpatialWatch::~SpatialWatch() = default;

void SpatialWatch::follow(IMMDeviceEnumerator& devices) {
  const std::vector<std::wstring> present = active_outputs(devices);
  std::vector<Heard>& heard = impl_->heard;
  heard.erase(std::remove_if(heard.begin(), heard.end(),
                             [&present](const Heard& one) {
                               return std::find(present.begin(), present.end(),
                                                one.id) == present.end();
                             }),
              heard.end());
  const HANDLE changed = impl_->changed;
  for (const std::wstring& id : present) {
    const bool is_heard =
        std::any_of(heard.begin(), heard.end(),
                    [&id](const Heard& one) { return one.id == id; });
    if (is_heard) {
      continue;
    }
    try {
      Heard one;
      one.id = id;
      one.configuration = wma::SpatialAudioDeviceConfiguration::GetForDeviceId(
          winrt::hstring{interface_path(id)});
      // Windows can answer success with no object, and the next call on an
      // empty answer is a read through address zero that no `catch` sees
      // (`winrt_present.h` in the media helper, which died of it).
      if (!one.configuration) {
        continue;
      }
      one.changed = one.configuration.ConfigurationChanged(
          winrt::auto_revoke,
          [changed](const wma::SpatialAudioDeviceConfiguration&,
                    const winrt::Windows::Foundation::IInspectable&) {
            SetEvent(changed);
          });
      heard.push_back(std::move(one));
    } catch (const winrt::hresult_error&) {
      // An output Windows keeps no spatial sound for, or a Windows from
      // before it could be asked (10 before 1903): nothing to hear there.
      // The list still reads the output whenever it is read, and the window
      // still reads on being come back to. Asked again at the next wake-up,
      // which costs one refused call.
    }
  }
}

void SpatialWatch::forget() { impl_->heard.clear(); }

}  // namespace fluideq_outputs
