/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Each channel of an output of eight, from the sound Windows hands the engine
 * to the bytes FluidEQ reads.
 *
 * `channel_meter_test.cpp` holds the meter itself; this holds where it sits:
 * after the equalizer, which is what a speaker is given, but before the Room,
 * which leaves two ears where the speakers were. Every channel has a level no
 * other has, and the equalizer takes 6 dB off all of them, so that a level
 * says whose it is and on which side of the graph it was read.
 */
#define WIN32_LEAN_AND_MEAN
#include <windows.h>
#include <initguid.h>
#include <propvarutil.h>
#include <propsys.h>

#include <algorithm>
#include <array>
#include <cmath>
#include <string>
#include <vector>

#include "dll_test_support.h"
#include "recorded_room_line_fixture.h"

using namespace fluideq_engine_test;

namespace {

constexpr wchar_t kEndpoint[] = L"{aaaaaaaa-1111-2222-3333-444455556666}";
constexpr wchar_t kSuffix[] = L"-aaaaaaaa-1111-2222-3333-444455556666.txt";
/** FL FR FC LFE BL BR SL SR. */
constexpr DWORD kSevenOne = 0x63F;
constexpr uint32_t kMost = 8;
constexpr std::array<float, kMost> kLevels = {0.5f, 0.4f, 0.8f,  0.2f,
                                              0.1f, 0.3f, 0.05f, 0.6f};
/** What `Preamp: -6 dB` leaves of a level. */
const float kHalf = std::pow(10.0f, -6.0f / 20.0f);

constexpr DWORD kPatience = 5000;

std::wstring g_head;
std::wstring g_room;

/** FluidEQ's end of the display connection. */
class Display {
 public:
  explicit Display(const std::wstring& name)
      : pipe_(CreateNamedPipeW(name.c_str(),
                               PIPE_ACCESS_DUPLEX | FILE_FLAG_OVERLAPPED,
                               PIPE_TYPE_BYTE | PIPE_READMODE_BYTE | PIPE_WAIT,
                               1, 4096, 4096, 0, nullptr)),
        done_(CreateEventW(nullptr, TRUE, FALSE, nullptr)) {
    CHECK(pipe_ != INVALID_HANDLE_VALUE);
  }
  ~Display() {
    CloseHandle(pipe_);
    CloseHandle(done_);
  }
  Display(const Display&) = delete;
  Display& operator=(const Display&) = delete;

  /** The engine's greeting: false where nobody came. */
  bool greeted() {
    OVERLAPPED operation = {};
    operation.hEvent = done_;
    ResetEvent(done_);
    if (ConnectNamedPipe(pipe_, &operation) == 0) {
      const DWORD error = GetLastError();
      if (error != ERROR_PIPE_CONNECTED &&
          (error != ERROR_IO_PENDING || !finished(operation, 0))) {
        return false;
      }
    }
    return transfer(hello.data(), static_cast<DWORD>(hello.size()), false);
  }

  /** One request, and its answer: empty where the engine has none. */
  std::vector<unsigned char> ask(unsigned char command) {
    uint32_t size = 0;
    const bool is_answered =
        say(command) && transfer(&size, sizeof(size), false) && size <= 4096;
    CHECK(is_answered);
    if (!is_answered) return {};
    std::vector<unsigned char> answer(size);
    CHECK(size == 0 || transfer(answer.data(), size, false));
    return answer;
  }

  bool say(unsigned char command) {
    return transfer(&command, sizeof(command), true);
  }

  std::array<unsigned char, 44> hello{};

 private:
  bool finished(OVERLAPPED& operation, DWORD size) {
    DWORD count = 0;
    if (WaitForSingleObject(done_, kPatience) != WAIT_OBJECT_0) {
      CancelIoEx(pipe_, &operation);
      GetOverlappedResult(pipe_, &operation, &count, TRUE);
      return false;
    }
    return GetOverlappedResult(pipe_, &operation, &count, FALSE) != 0 &&
           count == size;
  }

  bool transfer(void* data, DWORD size, bool writing) {
    OVERLAPPED operation = {};
    operation.hEvent = done_;
    ResetEvent(done_);
    const BOOL now = writing
                         ? WriteFile(pipe_, data, size, nullptr, &operation)
                         : ReadFile(pipe_, data, size, nullptr, &operation);
    if (now == 0 && GetLastError() != ERROR_IO_PENDING) return false;
    return finished(operation, size);
  }

  HANDLE pipe_;
  HANDLE done_;
};

/** What command 4 answers, taken apart. */
struct Levels {
  explicit Levels(const std::vector<unsigned char>& packet)
      : heard(packet.size() == 76) {
    if (!heard) return;
    std::array<uint32_t, 3> words{};
    std::memcpy(words.data(), packet.data(), sizeof(words));
    std::memcpy(peak.data(), packet.data() + 12, sizeof(peak));
    std::memcpy(rms.data(), packet.data() + 44, sizeof(rms));
    CHECK(words[0] == 0x4c514546);
    channels = words[1];
    mask = words[2];
  }

  /** Every channel at its own level, `gain` of what came in. */
  bool are(float gain) const {
    bool same = heard && channels == kMost;
    for (size_t at = 0; same && at < kLevels.size(); ++at) {
      same = std::fabs(peak[at] - kLevels[at] * gain) < 2e-3f &&
             std::fabs(rms[at] - kLevels[at] * gain) < 2e-3f;
    }
    return same;
  }

  void print(const char* what) const {
    std::printf("%-22s", what);
    for (uint32_t at = 0; heard && at < channels; ++at) {
      std::printf(" %.3f", peak[at]);
    }
    std::printf("%s\n", heard ? "" : " nothing");
  }

  bool heard = false;
  uint32_t channels = 0;
  uint32_t mask = 0;
  std::array<float, kMost> peak{};
  std::array<float, kMost> rms{};
};

class Output {
 public:
  Output(WORD channels, DWORD mask) : channels_(channels), mask_(mask) {}
  ~Output() {
    if (locked_) CHECK(configuration_->UnlockForProcess() == S_OK);
    if (configuration_ != nullptr) configuration_->Release();
    if (rt_ != nullptr) rt_->Release();
    if (apo_ != nullptr) apo_->Release();
    if (media_ != nullptr) media_->Release();
  }
  Output(const Output&) = delete;
  Output& operator=(const Output&) = delete;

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
    WAVEFORMATEXTENSIBLE format = float_format(channels_, kRate);
    format.dwChannelMask = mask_;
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

  /**
   * Blocks of each channel at its level. The sign turns every 48 frames:
   * 500 Hz, which every stage lets through. `peak` is what came of the last.
   */
  void play(int blocks, bool is_silent = false) {
    for (int block = 0; block < blocks; ++block) {
      for (uint32_t at = 0; at < kFrames * channels_; ++at) {
        const uint32_t frame = at / channels_;
        const float level = kLevels[at % channels_];
        // Bytes under a silence flag are not to be read, whatever they say.
        samples_[at] = frame / 48 % 2 == 0 ? level : -level;
      }
      APO_CONNECTION_PROPERTY in = {};
      in.pBuffer = reinterpret_cast<UINT_PTR>(samples_.data());
      in.u32ValidFrameCount = kFrames;
      in.u32BufferFlags = is_silent ? BUFFER_SILENT : BUFFER_VALID;
      in.u32Signature = APO_CONNECTION_PROPERTY_SIGNATURE;
      APO_CONNECTION_PROPERTY out = in;
      out.u32BufferFlags = BUFFER_INVALID;
      APO_CONNECTION_PROPERTY* inputs[] = {&in};
      APO_CONNECTION_PROPERTY* outputs[] = {&out};
      rt_->APOProcess(1, inputs, 1, outputs);
    }
    peak.fill(0.0f);
    for (uint32_t at = 0; at < kFrames * channels_; ++at) {
      float& loudest = peak[at % channels_];
      loudest = (std::max)(loudest, std::fabs(samples_[at]));
    }
  }

  /** What left the engine, by channel. */
  std::array<float, kMost> peak{};

 private:
  const WORD channels_;
  const DWORD mask_;
  /** On the heap, which is aligned to the 16 bytes a connection asks for. */
  std::vector<float> samples_ = std::vector<float>(size_t{kMost} * kFrames);
  IAudioProcessingObject* apo_ = nullptr;
  IAudioProcessingObjectRT* rt_ = nullptr;
  IAudioProcessingObjectConfiguration* configuration_ = nullptr;
  IAudioMediaType* media_ = nullptr;
  bool locked_ = false;
};

void after_the_equalizer(IClassFactory* factory, const std::wstring& name) {
  Display display(name);
  Output output(kMost, kSevenOne);
  const bool is_connected = output.open(factory) && display.greeted();
  CHECK(is_connected);
  if (!is_connected) return;
  CHECK(display.hello[39] == 7);

  // Nobody has asked yet, so nothing was measured of these.
  output.play(40);
  CHECK(display.ask(4).empty());
  output.play(1);
  const Levels played(display.ask(4));
  played.print("after the equalizer");
  CHECK(played.are(kHalf));
  CHECK(played.mask == kSevenOne);
  CHECK(std::fabs(output.peak[2] - played.peak[2]) < 1e-5f);

  output.play(1, true);
  const Levels silent(display.ask(4));
  silent.print("silence");
  CHECK(silent.heard && silent.peak[2] == 0.0f && silent.rms[2] == 0.0f);

  // Let go: no answer to that, so the preamp's says it has been heard.
  CHECK(display.say(5));
  CHECK(display.ask(2).size() == 12);
  output.play(1);
  CHECK(display.ask(4).empty());
}

void of_two_channels(IClassFactory* factory, const std::wstring& name) {
  Display display(name);
  Output output(2, 0x3);
  const bool is_connected = output.open(factory) && display.greeted();
  CHECK(is_connected);
  if (!is_connected) return;
  // The two requests there always were, and not the channels.
  CHECK(display.hello[39] == 3);
}

void before_the_room(IClassFactory* factory, const std::wstring& name) {
  Display display(name);
  Output output(kMost, kSevenOne);
  const bool is_connected = output.open(factory) && display.greeted();
  CHECK(is_connected);
  if (!is_connected) return;
  CHECK(display.ask(4).empty());
  output.play(100);
  const Levels played(display.ask(4));
  played.print("into the Room");
  CHECK(played.are(1.0f));
  // The control: what leaves it is two ears, and nothing in the centre.
  std::printf("out of it              %.3f %.3f, centre %.6f\n", output.peak[0],
              output.peak[1], output.peak[2]);
  CHECK(output.peak[0] > 0.01f && output.peak[1] > 0.01f);
  CHECK(output.peak[2] < 1e-4f);
}

void run(const wchar_t* dll_path, const std::wstring& root) {
  const std::wstring config = root + L"\\config";
  const std::wstring rack = config + L"\\fluideq-dsp" + kSuffix;
  const std::wstring head = config + L"\\fluideq-room-head" + kSuffix;
  const std::wstring room = config + L"\\fluideq-room-recording" + kSuffix;
  CHECK(CreateDirectoryW(config.c_str(), nullptr) != 0);
  const ScopeGuard cleanup([&] {
    for (const auto& file : {rack, head, room}) {
      DeleteFileW(file.c_str());
    }
  });
  CHECK(write_text_file(config + L"\\config.txt", "Preamp: -6 dB\r\n"));

  const std::wstring name = L"\\\\.\\pipe\\fluideq-engine-test-display-" +
                            std::to_wstring(GetCurrentProcessId());
  SetEnvironmentVariableW(L"FLUIDEQ_ENGINE_ANALYSIS_PIPE", name.c_str());
  const ScopeGuard unname([] {
    SetEnvironmentVariableW(L"FLUIDEQ_ENGINE_ANALYSIS_PIPE", nullptr);
  });

  EngineModule engine = load_engine(dll_path);
  const ScopeGuard unload([&] { unload_engine(engine); });
  if (!engine.usable()) return;
  IClassFactory* factory = create_factory(engine);
  if (factory == nullptr) return;
  const ScopeGuard release([&] {
    factory->Release();
    CHECK(engine.can_unload_now() == S_OK);
  });

  after_the_equalizer(factory, name);
  of_two_channels(factory, name);

  CHECK(CopyFileW(g_head.c_str(), head.c_str(), TRUE) != 0);
  CHECK(CopyFileW(g_room.c_str(), room.c_str(), TRUE) != 0);
  CHECK(write_text_file(rack, (std::string("# FluidEQ Engine DSP chain v1\r\n") +
                               kRecordedRoomLine + "\r\n").c_str()));
  before_the_room(factory, name);
}

}  // namespace

int wmain(int argc, wchar_t** argv) {
  if (argc < 4) {
    std::printf("  usage: <test> <FluidEQ-Engine.dll> <head.txt> <room.fqroom>\n");
    return 1;
  }
  g_head = argv[2];
  g_room = argv[3];
  return run_dll_test(argc, argv,
                      "fluideq engine DLL tells each channel of an output",
                      L"fluideq-engine-channels-", &run);
}
