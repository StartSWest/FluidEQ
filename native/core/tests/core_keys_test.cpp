/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * FluidEQ's system-wide keys in the core: which keys may be held at all
 * (the same table `engineKey.test.ts` holds the window's own rule to, key
 * for key), the line main asks with (`soundCoreWire.test.ts` pins the same
 * bytes), and the window that holds one for real.
 *
 * The window's part takes a key from Windows for a moment: one no keyboard
 * types, F24 with all four modifier keys down. Its press is the message
 * Windows itself posts, put in the window's queue by hand: nothing is typed
 * into anybody's session. The controls: a second window is refused the same
 * key while the first holds it, and is given it once the first lets go.
 */

#include "../src/session_window.h"

#include <future>
#include <mutex>
#include <thread>

#include "test_support.h"

namespace {

namespace core = feq::core;
namespace json = feq::json;

/** `keyLine('power', hotKeyOf('Control+Shift+E'))`, as main writes it. */
constexpr char kKeyLine[] =
    R"({"type":"key","name":"power","modifiers":6,"key":69})";
/** `keyLine('power', undefined)`: the key let go. */
constexpr char kLetGoLine[] =
    R"({"type":"key","name":"power","modifiers":0,"key":0})";

constexpr unsigned kE = 0x45;
constexpr unsigned kNine = 0x39;
constexpr unsigned kF5 = 0x74;
constexpr unsigned kF12 = 0x7B;
constexpr unsigned kF13 = 0x7C;
constexpr unsigned kF24 = 0x87;

void which_keys_may_be_held() {
  std::printf("which keys may be held\n");
  using core::kKeyAlt;
  using core::kKeyControl;
  using core::kKeyShift;
  using core::kKeyWin;
  // Control+E, Super+9, Control+Alt+F5: a key with a real modifier.
  CHECK(core::may_hold(kKeyControl, kE));
  CHECK(core::may_hold(kKeyWin, kNine));
  CHECK(core::may_hold(kKeyControl | kKeyAlt, kF5));
  // F13 and Shift+F24: keys nothing types with stand alone.
  CHECK(core::may_hold(0, kF13));
  CHECK(core::may_hold(kKeyShift, kF24));
  // E and Shift+E are typing; F5 and Shift+F12 are other programs' keys.
  CHECK(!core::may_hold(0, kE));
  CHECK(!core::may_hold(kKeyShift, kE));
  CHECK(!core::may_hold(0, kF5));
  CHECK(!core::may_hold(kKeyShift, kF12));
  // Control+Alt+E is AltGr+E: the euro sign, with Shift added too.
  CHECK(!core::may_hold(kKeyControl | kKeyAlt, kE));
  CHECK(!core::may_hold(kKeyControl | kKeyAlt | kKeyShift, kNine));
  // Not a key FluidEQ offers: the space bar, a media key, a bit that is no
  // modifier.
  CHECK(!core::may_hold(kKeyControl, 0x20));
  CHECK(!core::may_hold(kKeyControl, 0xB3));
  CHECK(!core::may_hold(0x10 | kKeyControl, kE));
}

void the_names_keys_go_by() {
  std::printf("the names keys go by\n");
  CHECK(core::is_key_name("power"));
  CHECK(core::is_key_name("abcdefghijklmnop"));
  CHECK(!core::is_key_name(""));
  CHECK(!core::is_key_name("Power"));
  CHECK(!core::is_key_name("power1"));
  CHECK(!core::is_key_name("abcdefghijklmnopq"));
}

std::optional<core::KeyAsk> asked(const char* line) {
  const auto message = json::parse(line);
  CHECK(message.has_value());
  return message ? core::parse_key(*message) : std::nullopt;
}

void the_line_main_asks_with() {
  std::printf("the line main asks with\n");
  const auto ask = asked(kKeyLine);
  CHECK(ask.has_value());
  CHECK(ask->name == "power");
  CHECK(ask->modifiers == (core::kKeyControl | core::kKeyShift));
  CHECK(ask->key == kE);

  const auto let_go = asked(kLetGoLine);
  CHECK(let_go.has_value());
  CHECK(let_go->name == "power");
  CHECK(let_go->key == 0);

  // Refused, each for one reason: a key that may not be held, numbers that
  // are not whole or are not numbers, one of them missing, another type.
  CHECK(!asked(R"({"type":"key","name":"power","modifiers":0,"key":69})"));
  CHECK(!asked(R"({"type":"key","name":"power","modifiers":6,"key":69.5})"));
  CHECK(!asked(R"({"type":"key","name":"power","modifiers":"6","key":69})"));
  CHECK(!asked(R"({"type":"key","name":"power","modifiers":-2,"key":69})"));
  CHECK(!asked(R"({"type":"key","name":"power","key":69})"));
  CHECK(!asked(R"({"type":"key","name":"Power","modifiers":6,"key":69})"));
  CHECK(!asked(R"({"type":"recipe","name":"power","modifiers":6,"key":69})"));
  // The name is still read from an ask that is refused: main is answered.
  const auto refused =
      json::parse(R"({"type":"key","name":"power","modifiers":0,"key":69})");
  CHECK(refused.has_value() && core::key_name_of(*refused) == "power");
  const auto other = json::parse(R"({"type":"recipe","name":"power"})");
  CHECK(other.has_value() && core::key_name_of(*other).empty());
}

/** A hidden window on a thread of its own, as the core's main thread runs it. */
class Window {
 public:
  Window() {
    std::promise<bool> made;
    thread_ = std::thread([this, &made] {
      window_ = core::SessionWindow::create(
          GetModuleHandleW(nullptr), [] {}, [this](const std::string& name) {
            const std::lock_guard<std::mutex> hold(lock_);
            pressed_.push_back(name);
            SetEvent(told_);
          });
      thread_id_ = GetCurrentThreadId();
      made.set_value(window_ != nullptr);
      MSG message{};
      while (window_ && GetMessageW(&message, nullptr, 0, 0) > 0) {
        DispatchMessageW(&message);
      }
    });
    made_ = made.get_future().get();
  }
  ~Window() {
    if (made_) {
      window_->close();
    }
    thread_.join();
    CloseHandle(told_);
  }
  Window(const Window&) = delete;
  Window& operator=(const Window&) = delete;

  bool made() const { return made_; }
  bool hold(const std::string& name, unsigned modifiers, unsigned key) {
    return window_->hold_key(core::KeyAsk{name, modifiers, key});
  }

  /**
   * The message Windows posts for a press of the key held as `id`: the
   * window numbers the keys it holds from 1, each number used once.
   */
  void press(int id) { EnumThreadWindows(thread_id_, &Window::post_press, id); }

  /**
   * The names told so far, once at least `count` have been. A press that
   * is never told ends the wait after ten seconds with what there is, so
   * that a window that loses one fails its check and does not hang the run.
   */
  std::vector<std::string> told(size_t count) {
    for (;;) {
      {
        const std::lock_guard<std::mutex> hold(lock_);
        if (pressed_.size() >= count) {
          return pressed_;
        }
      }
      if (WaitForSingleObject(told_, 10000) != WAIT_OBJECT_0) {
        const std::lock_guard<std::mutex> hold(lock_);
        return pressed_;
      }
    }
  }

 private:
  static BOOL CALLBACK post_press(HWND window, LPARAM id) {
    PostMessageW(window, WM_HOTKEY, static_cast<WPARAM>(id), 0);
    return TRUE;
  }

  std::unique_ptr<core::SessionWindow> window_;
  std::thread thread_;
  DWORD thread_id_ = 0;
  bool made_ = false;
  std::mutex lock_;
  std::vector<std::string> pressed_;
  HANDLE told_ = CreateEventW(nullptr, FALSE, FALSE, nullptr);
};

void a_window_holds_a_key_for_real() {
  std::printf("a window holds a key for real\n");
  constexpr unsigned kAll =
      core::kKeyAlt | core::kKeyControl | core::kKeyShift | core::kKeyWin;
  // Whether this session gives keys at all: a build machine with no desktop
  // gives none, and then there is nothing here to hold a window to.
  if (RegisterHotKey(nullptr, 1, kAll | MOD_NOREPEAT, 0x86) == FALSE) {
    std::printf("  this session gives no keys: not run\n");
    return;
  }
  UnregisterHotKey(nullptr, 1);

  Window first;
  Window second;
  CHECK(first.made() && second.made());
  if (!first.made() || !second.made()) {
    return;
  }
  CHECK(first.hold("power", kAll, kF24));
  // THE CONTROL: Windows gives a key once. The second window is refused it
  // for as long as the first holds it, so "held" above was Windows' word.
  CHECK(!second.hold("power", kAll, kF24));

  // A press of it reaches the window by the key's name.
  first.press(1);
  const auto told = first.told(1);
  CHECK(told.size() == 1 && told[0] == "power");

  // The same name with another key lets the first one go...
  CHECK(first.hold("power", kAll, 0x86));
  CHECK(second.hold("power", kAll, kF24));
  // ...and a key of 0 lets go and holds nothing.
  CHECK(first.hold("power", 0, 0));
  CHECK(second.hold("other", kAll, 0x86));

  // Nothing is told for a number no key is held under: one never given
  // (9), and the two the first window gave and has let go of. The messages
  // are taken in the order they were posted, so by the time the press that
  // IS held has been told, the ones before it have been read and dropped.
  second.press(9);
  second.press(2);
  const auto later = second.told(1);
  CHECK(later.size() == 1 && later[0] == "other");
  first.press(1);
  first.press(2);
  CHECK(first.hold("again", kAll, 0x85));
  first.press(3);
  const auto last = first.told(2);
  CHECK(last.size() == 2 && last[1] == "again");
}

}  // namespace

int main() {
  which_keys_may_be_held();
  the_names_keys_go_by();
  the_line_main_asks_with();
  a_window_holds_a_key_for_real();
  return feq::core::testing::finished();
}
