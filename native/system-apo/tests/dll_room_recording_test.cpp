/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A recorded room played by the built engine, from the three files the app
 * puts in its folder: the rack that names the room, the head, and the room.
 *
 * Every part of this had a test and none of them read the line and played the
 * room: the engine's reader refused the renderer its Room could play, and an
 * output that picked one lost its whole rack (2026-12-24). So nothing is set
 * by hand here. The line is the encoder's own, the files are the shipped
 * ones, and the engine is the DLL.
 *
 * What is played is the left channel alone: with no Room nothing reaches the
 * right one, and in a real room both ears hear the left speaker.
 */

#define WIN32_LEAN_AND_MEAN
#include <windows.h>
#include <initguid.h>
#include <propvarutil.h>
#include <propsys.h>

#include <array>
#include <cmath>
#include <string>

#include "dll_test_support.h"
#include "recorded_room_line_fixture.h"

using namespace fluideq_engine_test;

namespace {

constexpr wchar_t kEndpoint[] = L"{aaaaaaaa-1111-2222-3333-444455556666}";
constexpr wchar_t kSuffix[] = L"-aaaaaaaa-1111-2222-3333-444455556666.txt";

/** The shipped head and the shipped room, as the build names them. */
std::wstring g_head;
std::wstring g_room;

class Output {
 public:
  ~Output() {
    if (locked_) CHECK(configuration_->UnlockForProcess() == S_OK);
    if (configuration_ != nullptr) configuration_->Release();
    if (rt_ != nullptr) rt_->Release();
    if (apo_ != nullptr) apo_->Release();
    if (media_ != nullptr) media_->Release();
  }

  bool open(IClassFactory* factory) {
    apo_ = create_apo(factory);
    if (apo_ == nullptr) return false;
    IPropertyStore* properties = nullptr;
    CHECK(PSCreateMemoryPropertyStore(__uuidof(IPropertyStore),
        reinterpret_cast<void**>(&properties)) == S_OK);
    if (properties == nullptr) return false;
    const ScopeGuard release([&] { properties->Release(); });
    PROPVARIANT guid = {};
    CHECK(InitPropVariantFromString(kEndpoint, &guid) == S_OK);
    CHECK(properties->SetValue(PKEY_AudioEndpoint_GUID, guid) == S_OK);
    PropVariantClear(&guid);
    APOInitSystemEffects3 init = {};
    init.APOInit.cbSize = sizeof(init);
    init.APOInit.clsid = kEngineClsid;
    init.pAPOEndpointProperties = properties;
    CHECK(apo_->Initialize(sizeof(init), reinterpret_cast<BYTE*>(&init)) == S_OK);
    CHECK(apo_->QueryInterface(__uuidof(IAudioProcessingObjectRT),
        reinterpret_cast<void**>(&rt_)) == S_OK);
    CHECK(apo_->QueryInterface(__uuidof(IAudioProcessingObjectConfiguration),
        reinterpret_cast<void**>(&configuration_)) == S_OK);
    if (rt_ == nullptr || configuration_ == nullptr) return false;
    const WAVEFORMATEXTENSIBLE format = float_format(kChannels, kRate);
    CHECK(CreateAudioMediaType(&format.Format, sizeof(format), &media_) == S_OK);
    if (media_ == nullptr) return false;
    APO_CONNECTION_DESCRIPTOR connection = {};
    connection.Type = APO_CONNECTION_BUFFER_TYPE_EXTERNAL;
    connection.pBuffer = reinterpret_cast<UINT_PTR>(samples_.data());
    connection.u32MaxFrameCount = kFrames;
    connection.pFormat = media_;
    connection.u32Signature = APO_CONNECTION_DESCRIPTOR_SIGNATURE;
    APO_CONNECTION_DESCRIPTOR* connections[] = {&connection};
    const HRESULT result =
        configuration_->LockForProcess(1, connections, 1, connections);
    CHECK(result == S_OK);
    locked_ = SUCCEEDED(result);
    return locked_;
  }

  /** Blocks of a 500 Hz tone on the left alone; the last one's levels. */
  void play(int blocks) {
    for (int block = 0; block < blocks; ++block) {
      for (uint32_t at = 0; at < kFrames; ++at) {
        samples_[at * kChannels] =
            0.1f * static_cast<float>(std::sin(phase_));
        samples_[at * kChannels + 1] = 0.0f;
        phase_ += 2.0 * 3.14159265358979323846 * 500.0 / kRate;
      }
      APO_CONNECTION_PROPERTY in = {};
      in.pBuffer = reinterpret_cast<UINT_PTR>(samples_.data());
      in.u32ValidFrameCount = kFrames;
      in.u32BufferFlags = BUFFER_VALID;
      in.u32Signature = APO_CONNECTION_PROPERTY_SIGNATURE;
      APO_CONNECTION_PROPERTY out = in;
      out.u32BufferFlags = BUFFER_INVALID;
      APO_CONNECTION_PROPERTY* inputs[] = {&in};
      APO_CONNECTION_PROPERTY* outputs[] = {&out};
      rt_->APOProcess(1, inputs, 1, outputs);
      CHECK(out.u32BufferFlags == BUFFER_VALID);
    }
    double sums[kChannels] = {};
    for (uint32_t at = 0; at < kFrames * kChannels; ++at) {
      sums[at % kChannels] += static_cast<double>(samples_[at]) * samples_[at];
    }
    left = std::sqrt(sums[0] / kFrames);
    right = std::sqrt(sums[1] / kFrames);
  }

  double left = 0.0;
  double right = 0.0;

 private:
  alignas(16) std::array<float, kChannels * kFrames> samples_{};
  double phase_ = 0.0;
  IAudioProcessingObject* apo_ = nullptr;
  IAudioProcessingObjectRT* rt_ = nullptr;
  IAudioProcessingObjectConfiguration* configuration_ = nullptr;
  IAudioMediaType* media_ = nullptr;
  bool locked_ = false;
};

/** The engine's word on the Room, waited for on the folder it writes it in. */
bool room_becomes(const std::wstring& root, const char* state) {
  const HANDLE changed = FindFirstChangeNotificationW(root.c_str(), FALSE,
      FILE_NOTIFY_CHANGE_FILE_NAME | FILE_NOTIFY_CHANGE_LAST_WRITE);
  if (changed == INVALID_HANDLE_VALUE) return false;
  const ScopeGuard close([&] { FindCloseChangeNotification(changed); });
  const std::string wanted = std::string("\"room\":\"") + state + "\"";
  const ULONGLONG until = GetTickCount64() + 5000;
  for (;;) {
    const std::string status =
        read_text_file(root + L"\\status-" + kEndpoint + L".json");
    if (status.find(wanted) != std::string::npos) return true;
    const ULONGLONG now = GetTickCount64();
    if (now >= until || WaitForSingleObject(changed,
        static_cast<DWORD>(until - now)) != WAIT_OBJECT_0) {
      std::printf("  wanted the room %s; the engine says %s\n", state,
                  status.c_str());
      return false;
    }
    if (!FindNextChangeNotification(changed)) return false;
  }
}

void run(const wchar_t* dll_path, const std::wstring& root) {
  const std::wstring config = root + L"\\config";
  const std::wstring rack = config + L"\\fluideq-dsp" + kSuffix;
  const std::wstring head = config + L"\\fluideq-room-head" + kSuffix;
  const std::wstring room = config + L"\\fluideq-room-recording" + kSuffix;
  const std::wstring aside = root + L"\\room.pending";
  CHECK(CreateDirectoryW(config.c_str(), nullptr) != 0);
  const ScopeGuard cleanup([&] {
    for (const auto& file : {rack, head, room, aside}) {
      DeleteFileW(file.c_str());
    }
  });
  CHECK(write_text_file(config + L"\\config.txt", "Preamp: 0 dB\r\n"));
  CHECK(CopyFileW(g_head.c_str(), head.c_str(), TRUE) != 0);
  CHECK(write_text_file(rack, (std::string("# FluidEQ Engine DSP chain v1\r\n") +
                               kRecordedRoomLine + "\r\n").c_str()));

  EngineModule engine = load_engine(dll_path);
  const ScopeGuard unload([&] { unload_engine(engine); });
  if (!engine.usable()) return;
  IClassFactory* factory = create_factory(engine);
  if (factory == nullptr) return;
  const ScopeGuard release([&] {
    factory->Release();
    CHECK(engine.can_unload_now() == S_OK);
  });

  {
    // The room is not there yet: the Room waits for it, and the rest plays.
    Output output;
    if (!output.open(factory)) return;
    CHECK(room_becomes(root, "no-recording"));
    output.play(40);
    CHECK(output.left > 0.03);
    CHECK(output.right < 1.0e-6);
    std::printf("without its recording: left %.4f, right %.6f\n", output.left,
                output.right);

    // It comes, whole, the way the app puts it there; nothing else is touched.
    CHECK(CopyFileW(g_room.c_str(), aside.c_str(), TRUE) != 0);
    CHECK(MoveFileExW(aside.c_str(), room.c_str(), 0) != 0);
    CHECK(room_becomes(root, "front-stage"));
    output.play(100);
    CHECK(output.left > 0.03);
    CHECK(output.right > 0.003);
    std::printf("once it is there:      left %.4f, right %.6f\n", output.left,
                output.right);
  }
  {
    // A new stream finds all three, as at a start of Windows or of the app.
    Output output;
    if (!output.open(factory)) return;
    CHECK(room_becomes(root, "front-stage"));
    output.play(100);
    CHECK(output.left > 0.03);
    CHECK(output.right > 0.003);
    std::printf("from the start:        left %.4f, right %.6f\n", output.left,
                output.right);
  }
}

}  // namespace

int wmain(int argc, wchar_t** argv) {
  if (argc < 4) {
    std::printf("  usage: <test> <FluidEQ-Engine.dll> <head.txt> <room.fqroom>\n");
    return 1;
  }
  g_head = argv[2];
  g_room = argv[3];
  return run_dll_test(argc, argv, "fluideq engine DLL plays a recorded room",
                      L"fluideq-engine-room-", &run);
}
