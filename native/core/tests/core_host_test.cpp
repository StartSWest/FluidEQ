/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The core between a main and an engine, on real pipes with names of this
 * run's own. The engine's end is the engine's own code (`owner_link.cpp`,
 * compiled in): what it says about FluidEQ being there is the thing itself,
 * not a stand-in's opinion.
 *
 * Held: while the core runs the engine sees FluidEQ; main ending, by its
 * connection or its process, takes the sound off once and lets the engine's
 * line go; a session ending does the same, and main ending after it does it
 * again over whatever main wrote in between; a core with no recipe touches
 * nothing (the control:
 * a core that reset every folder it was pointed at would pass the rest);
 * and a line another FluidEQ holds is taken up when that one lets go.
 *
 * And FluidEQ's keys: main is answered for every key it asks for, held or
 * not, a key that may not be held never reaches Windows, and a press is
 * told to main by the key's name.
 */

// First: it brings Windows' headers in as the core's own sources take them,
// and the engine's header after it then says nothing new about them.
#include "../src/core_host.h"

#include <atomic>
#include <future>
#include <mutex>
#include <thread>

#include "../../system-apo/src/owner_link.h"
#include "test_support.h"

namespace {

namespace io = feq::io;
namespace core = feq::core;
using feq::core::testing::Folder;

constexpr char kDisabledRoot[] = "# FluidEQ engine disabled";
/** The key the stand-in for Windows says another program holds: F24. */
constexpr unsigned kTakenKey = 0x87;

void quiet(std::string_view) noexcept {}

/** A core on a loop of its own thread, as `main.cpp` runs one. */
class Running {
 public:
  Running() : duty(std::make_shared<core::QuitDuty>()) {}

  bool start(const std::wstring& link_pipe, const std::wstring& owner_pipe) {
    std::promise<bool> served;
    thread_ = std::thread([this, &served, link_pipe, owner_pipe] {
      io::set_loop(&loop);
      auto started = core::CoreHost::start(
          link_pipe, owner_pipe, duty,
          core::HostParts{[this] {
                            closed_.set_value();
                            loop.stop(0);
                          },
                          [this](const core::QuitRecipe& recipe) {
                            applied += 1;
                            core::apply_recipe(recipe);
                          },
                          [this](const core::KeyAsk& ask) {
                            const std::lock_guard<std::mutex> hold(keys_lock_);
                            keys_.push_back(ask);
                            return ask.key != kTakenKey;
                          }});
      if (started.index() == 1) {
        served.set_value(false);
        return;
      }
      host = std::get<0>(started);
      served.set_value(true);
      loop.run();
      host.reset();
    });
    const bool ok = served.get_future().get();
    if (!ok) {
      thread_.join();
    }
    return ok;
  }

  /** Every key Windows was asked for, in order. */
  std::vector<core::KeyAsk> keys() {
    const std::lock_guard<std::mutex> hold(keys_lock_);
    return keys_;
  }

  /** Until the core has ended by itself. */
  void wait_ended() {
    closed_.get_future().get();
    thread_.join();
  }

  io::Loop loop;
  std::shared_ptr<core::QuitDuty> duty;
  std::shared_ptr<core::CoreHost> host;
  std::atomic<int> applied{0};

 private:
  std::promise<void> closed_;
  std::thread thread_;
  std::mutex keys_lock_;
  std::vector<core::KeyAsk> keys_;
};

/** Main's end of the link, read and written a line at a time. */
class Main {
 public:
  explicit Main(const std::wstring& pipe)
      : handle_(CreateFileW(pipe.c_str(), GENERIC_READ | GENERIC_WRITE, 0, nullptr,
                            OPEN_EXISTING, 0, nullptr)) {}
  ~Main() { end(); }
  Main(const Main&) = delete;
  Main& operator=(const Main&) = delete;

  bool connected() const { return handle_ != INVALID_HANDLE_VALUE; }

  /** The next line, or nothing once the link has ended. */
  std::optional<std::string> line() {
    std::string out;
    for (;;) {
      char byte = 0;
      DWORD taken = 0;
      if (ReadFile(handle_, &byte, 1, &taken, nullptr) == FALSE || taken == 0) {
        return std::nullopt;
      }
      if (byte == '\n') {
        return out;
      }
      out.push_back(byte);
    }
  }

  void say(const std::string& line) {
    const std::string whole = line + "\n";
    DWORD written = 0;
    WriteFile(handle_, whole.data(), static_cast<DWORD>(whole.size()), &written,
              nullptr);
  }

  void end() {
    if (handle_ != INVALID_HANDLE_VALUE) {
      CloseHandle(handle_);
      handle_ = INVALID_HANDLE_VALUE;
    }
  }

 private:
  HANDLE handle_;
};

std::string recipe_line(const std::wstring& folder) {
  std::string dir = core::narrow(folder);
  std::string escaped;
  for (const char c : dir) {
    if (c == '\\') {
      escaped += "\\\\";
    } else {
      escaped.push_back(c);
    }
  }
  return R"({"type":"recipe","recipe":{"configDir":")" + escaped +
         R"(","rootName":"fluideq.txt","rootText":")" + kDisabledRoot +
         R"(","removeNames":["fluideq-dsp.txt"],"removePrefixes":["fluideq-dsp-"]}})";
}

struct Names {
  std::wstring link = io::unique_pipe_name(L"FluidEQ-Core-test-link-");
  std::wstring owner = io::unique_pipe_name(L"FluidEQ-Core-test-owner-");
};

void main_ending_takes_the_sound_off() {
  std::printf("main ending takes the sound off\n");
  const Folder folder;
  folder.put(L"fluideq.txt", "Device: all\r\nPreamp: -3 dB\r\n");
  folder.put(L"fluideq-dsp.txt", "rack");
  folder.put(L"my-own.txt", "mine");
  const Names names;
  Running running;
  CHECK(running.start(names.link, names.owner));

  Main main(names.link);
  CHECK(main.connected());
  const auto hello = main.line();
  CHECK(hello.has_value());
  CHECK(hello->find(R"("type":"hello")") != std::string::npos);
  CHECK(hello->find(R"("ownerPipe":true)") != std::string::npos);
  CHECK(hello->find(R"("keys":true)") != std::string::npos);
  CHECK(hello->find("\"pid\":" + std::to_string(GetCurrentProcessId())) !=
        std::string::npos);

  // The engine's own end: FluidEQ is there for it while the core runs.
  auto engine = fluideq_engine::OwnerLink::acquire(names.owner, &quiet);
  CHECK(engine != nullptr);
  CHECK(engine->present());
  const HANDLE changed = CreateEventW(nullptr, FALSE, FALSE, nullptr);
  engine->subscribe(changed);

  main.say(recipe_line(folder.path()));
  // Nothing has happened to the folder while main is there.
  CHECK(running.applied == 0);
  main.end();
  running.wait_ended();

  CHECK(running.applied == 1);
  CHECK(folder.read(L"fluideq.txt") == std::string(kDisabledRoot));
  CHECK(!folder.has(L"fluideq-dsp.txt"));
  CHECK(folder.read(L"my-own.txt") == std::string("mine"));
  // And the engine heard FluidEQ go, by its line and nothing else.
  WaitForSingleObject(changed, INFINITE);
  CHECK(!engine->present());
  engine->unsubscribe(changed);
  CloseHandle(changed);
}

void no_recipe_touches_nothing() {
  std::printf("a core with no recipe touches nothing\n");
  const Folder folder;
  folder.put(L"fluideq.txt", "Device: all\r\nPreamp: -3 dB\r\n");
  folder.put(L"fluideq-dsp.txt", "rack");
  const Names names;
  Running running;
  CHECK(running.start(names.link, names.owner));
  Main main(names.link);
  CHECK(main.line().has_value());
  // Main says it has no engine folder yet.
  main.say(R"({"type":"recipe"})");
  main.end();
  running.wait_ended();
  CHECK(running.applied == 0);
  CHECK(folder.read(L"fluideq.txt") ==
        std::string("Device: all\r\nPreamp: -3 dB\r\n"));
  CHECK(folder.has(L"fluideq-dsp.txt"));
}

void a_session_ending_and_main_after_it() {
  std::printf("a session ending, and main ending after it\n");
  const Folder folder;
  folder.put(L"fluideq.txt", "Device: all\r\n");
  const Names names;
  Running running;
  CHECK(running.start(names.link, L""));
  Main main(names.link);
  const auto hello = main.line();
  CHECK(hello.has_value());
  // With no line to hold, main is told it holds none.
  CHECK(hello->find(R"("ownerPipe":false)") != std::string::npos);

  core::QuitRecipe recipe;
  recipe.config_dir = folder.path();
  recipe.root_name = L"fluideq.txt";
  recipe.root_text = kDisabledRoot;
  running.duty->set(recipe);
  // What the window's thread does when Windows ends the session.
  int at_session_end = 0;
  running.duty->carry_out([&at_session_end](const core::QuitRecipe& told) {
    at_session_end += 1;
    core::apply_recipe(told);
  });
  CHECK(at_session_end == 1);
  CHECK(folder.read(L"fluideq.txt") == std::string(kDisabledRoot));

  // Main writes its sound again in the moments it has left, and is ended.
  folder.put(L"fluideq.txt", "Device: all\r\n");
  main.end();
  running.wait_ended();
  CHECK(running.applied == 1);
  CHECK(folder.read(L"fluideq.txt") == std::string(kDisabledRoot));
}

void a_main_that_ends_before_it_connects() {
  std::printf("a main that ends before it connects\n");
  const Names names;
  Running running;
  CHECK(running.start(names.link, names.owner));
  // What `main.cpp` posts when main's process ends.
  running.loop.post([&running] { running.host->main_ended(); });
  running.wait_ended();
  CHECK(running.applied == 0);
  // The engine's line went with it.
  auto engine = fluideq_engine::OwnerLink::acquire(names.owner, &quiet);
  CHECK(engine == nullptr || !engine->present());
}

void only_the_first_connection_is_main() {
  std::printf("only the first connection is main\n");
  const Names names;
  Running running;
  CHECK(running.start(names.link, L""));
  Main main(names.link);
  CHECK(main.line().has_value());
  Main second(names.link);
  CHECK(second.connected());
  // Turned away: its line ends with nothing said.
  CHECK(!second.line().has_value());
  // And the first is still main: its ending is what ends the core. The
  // second goes first, so a core that took it for main ends here and the
  // check above has already said so, rather than this waiting for ever.
  CHECK(running.applied == 0);
  second.end();
  main.end();
  running.wait_ended();
}

void taking_the_line_over_from_another_fluideq() {
  std::printf("taking the line over from another FluidEQ\n");
  const Names names;
  // Another FluidEQ holds the engine's line first.
  const HANDLE other = CreateNamedPipeW(
      names.owner.c_str(), PIPE_ACCESS_DUPLEX | FILE_FLAG_FIRST_PIPE_INSTANCE,
      PIPE_TYPE_BYTE | PIPE_READMODE_BYTE | PIPE_WAIT, 1, 16, 16, 0, nullptr);
  CHECK(other != INVALID_HANDLE_VALUE);

  Running running;
  CHECK(running.start(names.link, names.owner));
  Main main(names.link);
  const auto hello = main.line();
  CHECK(hello.has_value());
  CHECK(hello->find(R"("ownerPipe":false)") != std::string::npos);

  // That FluidEQ ends. The core takes the line up, and says so.
  CloseHandle(other);
  const auto owner = main.line();
  CHECK(owner.has_value());
  CHECK(owner == std::string(R"({"type":"owner"})"));
  auto engine = fluideq_engine::OwnerLink::acquire(names.owner, &quiet);
  CHECK(engine != nullptr);
  CHECK(engine->present());

  main.end();
  running.wait_ended();
}

}  // namespace

void the_keys_main_asks_for() {
  std::printf("the keys main asks for\n");
  const Names names;
  Running running;
  CHECK(running.start(names.link, std::wstring()));
  Main main(names.link);
  CHECK(main.line().has_value());

  // Control+Shift+E, as `soundCoreWire.test.ts` pins the line: held.
  main.say(R"({"type":"key","name":"power","modifiers":6,"key":69})");
  CHECK(main.line() ==
        std::string(R"({"type":"key","name":"power","held":true})"));
  // A key another program holds: Windows was asked, and said no.
  main.say(R"({"type":"key","name":"power","modifiers":6,"key":135})");
  CHECK(main.line() ==
        std::string(R"({"type":"key","name":"power","held":false})"));
  // A letter by itself is typing: answered, and Windows never asked.
  main.say(R"({"type":"key","name":"power","modifiers":0,"key":69})");
  CHECK(main.line() ==
        std::string(R"({"type":"key","name":"power","held":false})"));
  // The key let go: carried out, and nothing is held.
  main.say(R"({"type":"key","name":"power","modifiers":0,"key":0})");
  CHECK(main.line() ==
        std::string(R"({"type":"key","name":"power","held":false})"));
  const auto asked = running.keys();
  CHECK(asked.size() == 3);
  if (asked.size() == 3) {
    CHECK(asked[0].name == "power" && asked[0].modifiers == 6 &&
          asked[0].key == 69);
    CHECK(asked[1].key == kTakenKey);
    CHECK(asked[2].key == 0);
  }

  // A press, told to the loop as the window tells it.
  running.loop.post([&running] { running.host->key_pressed("power"); });
  CHECK(main.line() ==
        std::string(R"({"type":"pressed","name":"power"})"));
  main.end();
  running.wait_ended();
}

int main() {
  main_ending_takes_the_sound_off();
  no_recipe_touches_nothing();
  a_session_ending_and_main_after_it();
  a_main_that_ends_before_it_connects();
  only_the_first_connection_is_main();
  taking_the_line_over_from_another_fluideq();
  the_keys_main_asks_for();
  return feq::core::testing::finished();
}
