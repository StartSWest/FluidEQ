/* FluidEQ — GPL-3.0-or-later */

/**
 * Auto normalize's level when Windows opens the same output again: the real
 * DLL locked, played, unlocked and locked again on one endpoint, which is
 * what audiodg does whenever FluidEQ restarts, the Library's player starts
 * its stream again, or anything starts playing on an idle output.
 *
 * Each lock used to start over at the curve's own level and climb back for
 * half a minute (Ivan, 2026-11-07: "the preamp kind of resets and needs to
 * rise again ... we need to ensure stable volume"). The control is the first
 * lock's own start, at the curve's level: the second lock must start where the
 * first one's music had climbed to instead.
 */

#define WIN32_LEAN_AND_MEAN
#include <windows.h>
#include <initguid.h>
#include <propvarutil.h>
#include <propsys.h>

#include <algorithm>
#include <array>
#include <cmath>
#include <cstdlib>
#include <cstring>
#include <string>
#include <vector>

#include "dll_test_support.h"
#include "dsp_reference_line.h"

using namespace fluideq_engine_test;

namespace {

constexpr wchar_t kOutput[] = L"{12121212-3434-5656-7878-909090909090}";

/** One lock of the effect on `kOutput`, unlocked when it goes. */
class Lock {
 public:
  ~Lock() {
    if (locked_) CHECK(configuration_->UnlockForProcess() == S_OK);
    if (configuration_) configuration_->Release();
    if (rt_) rt_->Release();
    if (apo_) apo_->Release();
    if (media_) media_->Release();
  }

  bool open(IClassFactory* factory, const wchar_t* output = kOutput) {
    apo_ = create_apo(factory);
    if (!apo_) return false;
    IPropertyStore* properties = nullptr;
    CHECK(PSCreateMemoryPropertyStore(__uuidof(IPropertyStore),
        reinterpret_cast<void**>(&properties)) == S_OK);
    if (!properties) return false;
    const ScopeGuard release([&] { properties->Release(); });
    PROPVARIANT guid = {};
    CHECK(InitPropVariantFromString(output, &guid) == S_OK);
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
    if (!rt_ || !configuration_) return false;
    const WAVEFORMATEXTENSIBLE format = float_format(static_cast<WORD>(kChannels), kRate);
    CHECK(CreateAudioMediaType(&format.Format, sizeof(format), &media_) == S_OK);
    if (!media_) return false;
    APO_CONNECTION_DESCRIPTOR connection = {};
    connection.Type = APO_CONNECTION_BUFFER_TYPE_EXTERNAL;
    connection.pBuffer = reinterpret_cast<UINT_PTR>(samples_.data());
    connection.u32MaxFrameCount = kFrames;
    connection.pFormat = media_;
    connection.u32Signature = APO_CONNECTION_DESCRIPTOR_SIGNATURE;
    APO_CONNECTION_DESCRIPTOR* connections[] = {&connection};
    const HRESULT result = configuration_->LockForProcess(1, connections, 1, connections);
    CHECK(result == S_OK);
    locked_ = SUCCEEDED(result);
    return locked_;
  }

  /** One block of a steady `input` through the effect; what came out last. */
  float render(float input) {
    samples_.fill(input);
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
    return samples_.back();
  }

  /**
   * One block of a 1 kHz tone of `amplitude` through the effect, its phase
   * carried from block to block; the loudest sample that came out.
   */
  float render_tone(float amplitude) {
    constexpr double kTwoPi = 6.283185307179586;
    for (uint32_t frame = 0; frame < kFrames; ++frame) {
      const auto sample = static_cast<float>(
          amplitude * std::sin(kTwoPi * 1000.0 * static_cast<double>(tone_frame_ + frame) / kRate));
      for (uint32_t channel = 0; channel < kChannels; ++channel) {
        samples_[frame * kChannels + channel] = sample;
      }
    }
    tone_frame_ += kFrames;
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
    float loudest = 0.0f;
    for (const float sample : samples_) loudest = (std::max)(loudest, std::fabs(sample));
    return loudest;
  }

 private:
  alignas(16) std::array<float, kChannels * kFrames> samples_{};
  IAudioProcessingObject* apo_ = nullptr;
  IAudioProcessingObjectRT* rt_ = nullptr;
  IAudioProcessingObjectConfiguration* configuration_ = nullptr;
  IAudioMediaType* media_ = nullptr;
  // Frames of tone rendered so far (`render_tone`): its phase.
  uint64_t tone_frame_ = 0;
  bool locked_ = false;
};

// Parenthesised: <windows.h> is included here without NOMINMAX.
double db(float value) { return 20.0 * std::log10((std::max)(1e-9f, value)); }

/** The output of the preset switch below: its own, so nothing is remembered. */
constexpr wchar_t kSwitched[] = L"{34343434-5656-7878-9090-121212121212}";
constexpr wchar_t kSwitchedRack[] =
    L"fluideq-dsp-34343434-5656-7878-9090-121212121212.txt";

/**
 * A rack file from the frozen reference line (`dsp_reference_line.h`): off,
 * which is None as the app writes it, or on with a Maximizer whose drive is
 * the one thing it does to a tone's level.
 */
std::string rack_file(bool on, int drive_db) {
  std::vector<std::string> values;
  std::string value;
  for (const char* at = kReferenceLine;; ++at) {
    if (*at == ' ' || *at == '\0') {
      if (!value.empty()) values.push_back(value);
      value.clear();
      if (*at == '\0') break;
    } else {
      value.push_back(*at);
    }
  }
  values[kRackEnabled] = on ? "1" : "0";
  values[kExciterEnabled] = "0";
  values[kMaximizerEnabled] = "1";
  values[kMaximizerDriveDb] = std::to_string(drive_db);
  values[values.size() - kNormalizerModeFromEnd] = "0";
  std::string text = "# FluidEQ Engine DSP chain v1\r\n";
  for (size_t at = 0; at < values.size(); ++at) {
    text += (at == 0 ? "" : " ") + values[at];
  }
  return text + "\r\n";
}

/** How many times the engine's log says `text`. */
size_t times_in_log(const std::wstring& root, const char* text) {
  const std::string log = read_text_file(root + L"\\engine.log");
  size_t times = 0;
  for (size_t at = log.find(text); at != std::string::npos; at = log.find(text, at + 1)) {
    times += 1;
  }
  return times;
}

/**
 * Whether the engine's log says `text` `times` times, waited for on the
 * folder's own change notifications for ten seconds at most: the engine
 * works a level out on its own thread, and says so there when it has.
 */
bool wait_for_log(const std::wstring& root, const char* text, size_t times = 1) {
  HANDLE changed = FindFirstChangeNotificationW(root.c_str(), FALSE,
      FILE_NOTIFY_CHANGE_FILE_NAME | FILE_NOTIFY_CHANGE_LAST_WRITE |
          FILE_NOTIFY_CHANGE_SIZE);
  if (changed == INVALID_HANDLE_VALUE) return false;
  const ScopeGuard close([&] { FindCloseChangeNotification(changed); });
  const ULONGLONG until = GetTickCount64() + 10000;
  for (;;) {
    if (times_in_log(root, text) >= times) return true;
    const ULONGLONG now = GetTickCount64();
    if (now >= until || WaitForSingleObject(changed,
        static_cast<DWORD>(until - now)) != WAIT_OBJECT_0) return false;
    if (!FindNextChangeNotification(changed)) return false;
  }
}

/**
 * A preset picked while music plays, through the engine as Windows runs it:
 * the watcher's own thread reading the new rack, judging the level through
 * the whole chain and handing it to the audio thread (`level_prediction.h`,
 * "a new rack is replayed too").
 *
 * None to a rack that turns the music down 6 dB, under an EQ whose boost
 * keeps the guard at work. The rack's cut used to be invisible to the level
 * (Ivan, 2026-12-10: "the preamp immediately lowers the volume ... the user
 * needs to wait for the preamp to raise the volume again"): the tone came out
 * the rack's whole 6 dB down, less the few tenths the slow climb gives back
 * in three seconds, which is the control the numbers below are held against.
 */
void a_preset_switch_lands_at_its_level(IClassFactory* factory,
                                        const std::wstring& root) {
  const std::wstring config = root + L"\\config\\";
  CHECK(write_text_file(config + L"config.txt",
                        "Filter: ON PK Fc 1000 Hz Gain 8 dB Q 1\nPreamp: -8.2 dB\n"
                        "# FluidEQAutoPreamp: ON\n"));
  CHECK(write_text_file(config + kSwitchedRack, rack_file(false, 0).c_str()));
  Lock lock;
  if (!lock.open(factory, kSwitched)) return;
  // Twelve seconds of a tone the boost lifts 2 dB over full scale: the ten
  // the level is judged on, and the guard settled on them.
  constexpr float kTone = 0.5f;
  float before = 0;
  for (uint32_t block = 0; block < 12 * kRate / kFrames; ++block) {
    before = lock.render_tone(kTone);
  }
  CHECK(write_text_file(config + kSwitchedRack, rack_file(true, -6).c_str()));
  const bool judged = wait_for_log(root, "through the whole chain");
  CHECK(judged);
  // Three seconds: the cross-over, and the limiter letting go as far as the
  // new level; the slow climb waits five before it gives anything back.
  float after = 0;
  for (uint32_t block = 0; block < 3 * kRate / kFrames; ++block) {
    after = lock.render_tone(kTone);
  }
  const double moved = db(after) - db(before);
  std::printf("preset switch: the tone came out %.2f dB from where it was\n", moved);
  // The rack takes 6 dB off; the peaks it leaves are 3 dB under what the
  // guard was holding the level down for, and the level comes up by those.
  CHECK(moved > -4.0);
  // And by no more than those: the level is what the peaks allow.
  CHECK(moved < -2.0);
}

/** The output of the EQ edits below: its own, so nothing is remembered of it. */
constexpr wchar_t kEdited[] = L"{56565656-7878-9090-1212-343434343434}";

/**
 * An EQ edited while music plays, and gone back and forth on, through the
 * engine as Windows runs it: the watcher's own thread giving the edit a
 * first look before the ten seconds settle it (`level_prediction.h`, "an EQ
 * edit gets a first look too"), and taking a sound gone back to the distance
 * it came (`level_returns.h`). Read from the engine's own log, because the
 * limiter holds the tone at the ceiling whether the level has arrived or not.
 */
void an_eq_edit_is_looked_at_and_then_remembered(IClassFactory* factory,
                                                 const std::wstring& root) {
  const std::wstring config = root + L"\\config\\";
  const char* const quieter =
      "Filter: ON PK Fc 1000 Hz Gain 8 dB Q 1\nPreamp: -8.2 dB\n# FluidEQAutoPreamp: ON\n";
  const char* const louder =
      "Filter: ON PK Fc 1000 Hz Gain 12 dB Q 1\nPreamp: -12.2 dB\n# FluidEQAutoPreamp: ON\n";
  const char* const kLevel = "s of music (first look";
  const char* const kRemembered = "the way it came";
  CHECK(write_text_file(config + L"config.txt", quieter));
  Lock lock;
  if (!lock.open(factory, kEdited)) return;
  constexpr float kTone = 0.5f;
  for (uint32_t block = 0; block < 12 * kRate / kFrames; ++block) lock.render_tone(kTone);
  const size_t levels = times_in_log(root, kLevel);
  const size_t remembered = times_in_log(root, kRemembered);

  // The boost raised 4 dB: a first look, then the level, 4 dB down.
  CHECK(write_text_file(config + L"config.txt", louder));
  CHECK(wait_for_log(root, kLevel, levels + 1));
  const std::string log = read_text_file(root + L"\\engine.log");
  const size_t line = log.rfind("level ", log.rfind(kLevel));
  // "level -4.00 dB from 9.5 s of music (first look -4.00 dB)"
  const auto number_after = [&log, line](const char* word) {
    const size_t at = line == std::string::npos ? line : log.find(word, line);
    return at == std::string::npos
        ? std::nan("")
        : std::strtod(log.c_str() + at + std::strlen(word), nullptr);
  };
  const double level = number_after("level ");
  const double seconds = number_after(" dB from ");
  const double first = number_after("(first look ");
  CHECK(std::isfinite(level) && std::isfinite(seconds));
  std::printf("EQ edit: first look %+.2f dB, then %+.2f dB from %.1f s of music\n", first,
              level, seconds);
  // POSITIVE CONTROL: there was a level to find, on the ten seconds.
  CHECK(level < -3.0 && seconds > 8.0);
  CHECK(std::isfinite(first) && std::abs(first - level) < 0.5);
  // A sound never heard on this output has no way back to take.
  CHECK(times_in_log(root, kRemembered) == remembered);
  for (uint32_t block = 0; block < 3 * kRate / kFrames; ++block) lock.render_tone(kTone);

  // Back to the first sound, and to the second again: each goes the
  // distance measured, the other way and then the same way, with nothing
  // judged again (no new level line).
  CHECK(write_text_file(config + L"config.txt", quieter));
  CHECK(wait_for_log(root, kRemembered, remembered + 1));
  for (uint32_t block = 0; block < 3 * kRate / kFrames; ++block) lock.render_tone(kTone);
  CHECK(write_text_file(config + L"config.txt", louder));
  CHECK(wait_for_log(root, kRemembered, remembered + 2));
  // Said when the level is handed over, in place of a level judged: up the
  // 4 dB on the way back first, then down them again.
  const std::string after = read_text_file(root + L"\\engine.log");
  const size_t up = after.find("level goes back +4.00 dB");
  const size_t down = after.find("level goes back -4.00 dB");
  CHECK(up != std::string::npos && down != std::string::npos && up < down);
  CHECK(times_in_log(root, kLevel) == levels + 1);
}

void run(const wchar_t* dll_path, const std::wstring& root) {
  CHECK(CreateDirectoryW((root + L"\\config").c_str(), nullptr) != 0);
  // A curve whose own level is -12 dB, Auto normalize on.
  CHECK(write_text_file(root + L"\\config\\config.txt",
                        "Preamp: -12 dB\n# FluidEQAutoPreamp: ON\n"));
  EngineModule module = load_engine(dll_path);
  const ScopeGuard unload([&] { unload_engine(module); });
  if (!module.usable()) return;
  IClassFactory* factory = create_factory(module);
  if (!factory) return;
  const ScopeGuard release([&] {
    factory->Release();
    CHECK(module.can_unload_now() == S_OK);
  });

  // -6 dBFS in: room for the level to climb towards -1 dB under the ceiling.
  constexpr float kInput = 0.5f;
  float started = 0;
  float settled = 0;
  {
    Lock first;
    if (!first.open(factory)) return;
    // The second block, past the guard's two milliseconds of delay.
    first.render(kInput);
    started = first.render(kInput);
    // Twenty-five seconds: five waited, twenty climbing at 0.15 dB/s.
    for (uint32_t block = 0; block < 25 * kRate / kFrames; ++block) {
      settled = first.render(kInput);
    }
  }
  std::printf("first lock: started at %.2f dB, climbed to %.2f dB\n",
              db(started) - db(kInput), db(settled) - db(kInput));
  CHECK(std::abs(db(started) - db(kInput) + 12.0) < 0.05);
  CHECK(db(settled) - db(started) > 2.5);

  {
    Lock again;
    if (!again.open(factory)) return;
    again.render(kInput);
    const float resumed = again.render(kInput);
    std::printf("second lock: started at %.2f dB\n", db(resumed) - db(kInput));
    CHECK(std::abs(db(resumed) - db(settled)) < 0.05);
  }
  a_preset_switch_lands_at_its_level(factory, root);
  an_eq_edit_is_looked_at_and_then_remembered(factory, root);
}

}  // namespace

int wmain(int argc, wchar_t** argv) {
  return run_dll_test(argc, argv, "fluideq engine dll level across locks",
                      L"fluideq-engine-level-", &run);
}
