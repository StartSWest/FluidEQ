/* FluidEQ — GPL-3.0-or-later */
#include "capture_children.h"
#include "playback_runtime.h"
#include "replies.h"
#include "../../common/inherited_pipes.h"
#include "../../common/windows_audio_task.h"
#include <array>
#include <charconv>
#include <cmath>
#include <cstring>
#include <string_view>
#include <thread>
#include <vector>

/*
 * The app's LAN audio helper: it plays what other computers share with this
 * one, and it is the parent of every capture helper, so that the capture
 * sent to the network can leave this whole tree out (`capture_children.h`).
 * It outlives its output device for the same reason: a device unplugged
 * mid-song is reported (reply 4) and given back, and the captures under this
 * process — the second output's mirrors among them — carry on.
 *
 * Commands: 1 open output <guid>, 2 audio, 3 remove peer, 4 volume, 5 reset,
 * 6 quit, 7 close output, 8 start a capture "<pipe> <token> local|lan",
 * 9 smooth playback for one peer (on when the rate field is 1).
 * Replies: 1 ready, its rate field this helper's protocol version (an app
 * sends a command only to a helper whose version has it: an unknown one ends
 * the helper, and the captures under it), 3 result of 1/7/8 by id, 4 output
 * failed (id 0) or a bad command (then it ends), 5 meter, 6 output format,
 * 9 a capture started under that id has ended (its exit code in the rate
 * field).
 */

/** 2: command 9, smooth playback. Every helper before it answered ready
 * with 0 here. */
constexpr std::uint32_t kProtocolVersion = 2;

int main(int argc, char** argv) {
  feq::close_inherited_pipes();
  DWORD pid = 0;
  if (argc != 3 || std::string_view(argv[1]) != "--parent-pid") return 2;
  const std::string_view text(argv[2]);
  const auto parsed = std::from_chars(text.data(), text.data() + text.size(), pid);
  if (parsed.ec != std::errc() || parsed.ptr != text.data() + text.size() || pid == 0) return 2;
  const HANDLE parent = OpenProcess(SYNCHRONIZE, FALSE, pid);
  const HANDLE done = CreateEventW(nullptr, TRUE, FALSE, nullptr);
  if (!parent || !done) return 2;
  const HRESULT com = CoInitializeEx(nullptr, COINIT_MULTITHREADED);
  if (FAILED(com)) return 2;
  std::thread watcher([&] {
    const HANDLE handles[]{done, parent};
    if (WaitForMultipleObjects(2, handles, FALSE, INFINITE) == WAIT_OBJECT_0 + 1)
      TerminateProcess(GetCurrentProcess(), 0);
  });
  int exit_code = 0;
  {
    const feq::remote::AudioIoTask scheduling;
    CaptureChildren captures(pid, [](std::uint32_t id, DWORD code) {
      playback_reply(9, id, static_cast<std::uint32_t>(code));
    });
    PlaybackRuntime runtime(parent);
    std::vector<float> payload(feq::remote::kMaxPacketFrames * feq::remote::kMaxChannels + 1);
    std::array<std::uint32_t, feq::remote::kMaxPeers> meter_frames{};
    bool live = playback_reply(1, 0, kProtocolVersion);
    while (live) {
      PlaybackHeader header;
      if (!playback_read(&header, sizeof(header))) break;
      if (header.magic != 0x31504c46 || header.bytes > payload.size() * sizeof(float) ||
          !playback_read(payload.data(), header.bytes)) { exit_code = 1; break; }
      if (runtime.is_open() && FAILED(runtime.output().failure())) {
        live = playback_reply(4, 0, static_cast<std::uint32_t>(runtime.output().failure()));
        runtime.close();
        if (!live) break;
      }
      switch (header.kind) {
        case 1: {
          std::wstring guid;
          const auto* name = reinterpret_cast<const unsigned char*>(payload.data());
          if (header.bytes != 0 && header.bytes != 38) { live = false; break; }
          for (unsigned i = 0; i < header.bytes; ++i) {
            const unsigned char c = name[i];
            if (c > 127 || c == 0) { live = false; break; }
            guid.push_back(static_cast<wchar_t>(c));
          }
          if (!live) break;
          GUID parsed_guid{};
          if (!guid.empty() && FAILED(CLSIDFromString(guid.c_str(), &parsed_guid))) { live = false; break; }
          const HRESULT result = runtime.open(guid);
          live = playback_reply(3, header.id, static_cast<std::uint32_t>(result));
          if (SUCCEEDED(result)) {
            const double buffered_ms = static_cast<double>(runtime.output().frames()) * 1000 / runtime.output().rate();
            live = live && playback_reply(6, 0, runtime.output().rate(), &buffered_ms, sizeof(buffered_ms));
          }
          break;
        }
        case 2: {
          if (header.id == 0 || header.id > feq::remote::kMaxPeers || header.bytes != 4u + static_cast<std::uint32_t>(header.frames) * header.channels * 4u) { live = false; break; }
          // Sound that arrives with no device open — between a close and the
          // next open — is dropped, never a reason to end the helper and the
          // captures it is the parent of.
          if (!runtime.is_open()) break;
          std::uint32_t sequence = 0;
          std::memcpy(&sequence, payload.data(), 4);
          live = runtime.push(header.id, header.rate, header.channels, header.frames, sequence, payload.data() + 1);
          meter_frames[header.id - 1] += header.frames;
          if (live && meter_frames[header.id - 1] >= header.rate / 30) {
            meter_frames[header.id - 1] = 0;
            const auto stats = runtime.stats(header.id);
            const double values[]{stats.buffered_ms, stats.peak, stats.rms};
            live = playback_reply(5, header.id, header.rate, values, sizeof(values));
          }
          break;
        }
        case 3: if (header.bytes != 0 || header.id == 0 || header.id > feq::remote::kMaxPeers) live = false; else runtime.remove(header.id); break;
        case 4:
          if (header.bytes != 4 || !std::isfinite(payload[0]) || payload[0] < 0 || payload[0] > 1) live = false;
          else runtime.volume(payload[0]);
          break;
        case 5: if (header.bytes != 0) live = false; else runtime.reset(); break;
        case 6: live = false; break;
        case 7:
          if (header.bytes != 0) { live = false; break; }
          runtime.close();
          live = playback_reply(3, header.id, static_cast<std::uint32_t>(S_OK));
          break;
        case 9:
          if (header.bytes != 0 || header.id == 0 || header.id > feq::remote::kMaxPeers || header.rate > 1) live = false;
          else runtime.smooth(header.id, header.rate == 1);
          break;
        case 8: {
          const std::string_view request(reinterpret_cast<const char*>(payload.data()), header.bytes);
          // A malformed request is a broken app, like any other bad command.
          if (!capture_request_valid(request)) { live = false; break; }
          live = playback_reply(3, header.id, static_cast<std::uint32_t>(captures.spawn(request, header.id)));
          break;
        }
        default: live = false; break;
      }
      if (!live && header.kind != 6) { playback_reply(4, header.id, static_cast<std::uint32_t>(E_INVALIDARG)); exit_code = 1; }
    }
  }
  SetEvent(done);
  watcher.join();
  CloseHandle(done); CloseHandle(parent);
  CoUninitialize();
  return exit_code;
}
