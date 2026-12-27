/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

#include "session_window.h"

namespace feq::core {
namespace {

constexpr wchar_t kClassName[] = L"FluidEQ.Core.Session";
constexpr UINT kCloseMessage = WM_APP + 1;
constexpr UINT kHoldKeyMessage = WM_APP + 2;
// One name, one key: the on/off key today. Room for the few FluidEQ could
// ever hold, and a ceiling on what this window can take from other programs.
constexpr size_t kMostKeys = 8;
// The last number Windows lets a program name a key by (RegisterHotKey).
constexpr int kLastKeyId = 0xBFFF;

}  // namespace

SessionWindow::SessionWindow(
    std::function<void()> session_ending,
    std::function<void(const std::string&)> key_pressed)
    : session_ending_(std::move(session_ending)),
      key_pressed_(std::move(key_pressed)) {}

SessionWindow::~SessionWindow() {
  if (window_ != nullptr) {
    DestroyWindow(window_);
  }
}

std::unique_ptr<SessionWindow> SessionWindow::create(
    HINSTANCE instance, std::function<void()> session_ending,
    std::function<void(const std::string&)> key_pressed) {
  WNDCLASSEXW type{};
  type.cbSize = sizeof(type);
  type.lpfnWndProc = &SessionWindow::procedure;
  type.hInstance = instance;
  type.lpszClassName = kClassName;
  if (RegisterClassExW(&type) == 0 &&
      GetLastError() != ERROR_CLASS_ALREADY_EXISTS) {
    return nullptr;
  }
  std::unique_ptr<SessionWindow> made(new SessionWindow(
      std::move(session_ending), std::move(key_pressed)));
  // A top-level window that is never given WS_VISIBLE: Windows asks only
  // top-level windows whether the session may end, never a message-only one.
  if (CreateWindowExW(0, kClassName, L"FluidEQ", WS_OVERLAPPED, 0, 0, 0, 0,
                      nullptr, nullptr, instance, made.get()) == nullptr) {
    return nullptr;
  }
  made->target_ = made->window_;
  return made;
}

void SessionWindow::close() { PostMessageW(target_, kCloseMessage, 0, 0); }

bool SessionWindow::hold_key(const KeyAsk& ask) {
  // Sent, not posted: the answer is whether Windows gave the key, and only
  // the window's thread can ask it. A window already gone answers 0.
  return SendMessageW(target_, kHoldKeyMessage, 0,
                      reinterpret_cast<LPARAM>(&ask)) != 0;
}

void SessionWindow::let_go(const std::string& name) {
  for (auto at = held_.begin(); at != held_.end(); ++at) {
    if (at->name == name) {
      UnregisterHotKey(window_, at->id);
      held_.erase(at);
      return;
    }
  }
}

bool SessionWindow::hold_here(const KeyAsk& ask) {
  let_go(ask.name);
  if (ask.key == 0) {
    return true;
  }
  if (held_.size() >= kMostKeys) {
    return false;
  }
  // Windows knows a held key by a number, and tells of a press by it. A
  // number is used once: a press still in the queue when its key is let go
  // must never be told under the name of the key held after it.
  if (next_id_ > kLastKeyId) {
    return false;
  }
  // Once a press, however long it is held down: a key that repeated would
  // switch the sound off and on for as long as a finger rested on it.
  if (RegisterHotKey(window_, next_id_, ask.modifiers | MOD_NOREPEAT,
                     ask.key) == FALSE) {
    // A key Windows did not give was never told of: its number is free.
    return false;
  }
  held_.push_back(HeldKey{ask.name, next_id_});
  next_id_ += 1;
  return true;
}

LRESULT CALLBACK SessionWindow::procedure(HWND window, UINT message, WPARAM w,
                                          LPARAM l) {
  if (message == WM_NCCREATE) {
    const auto* made = reinterpret_cast<const CREATESTRUCTW*>(l);
    auto* self = static_cast<SessionWindow*>(made->lpCreateParams);
    self->window_ = window;
    SetWindowLongPtrW(window, GWLP_USERDATA, reinterpret_cast<LONG_PTR>(self));
    return DefWindowProcW(window, message, w, l);
  }
  auto* self = reinterpret_cast<SessionWindow*>(
      GetWindowLongPtrW(window, GWLP_USERDATA));
  if (self == nullptr) {
    return DefWindowProcW(window, message, w, l);
  }
  switch (message) {
    case kCloseMessage:
      DestroyWindow(window);
      return 0;
    case kHoldKeyMessage:
      return self->hold_here(*reinterpret_cast<const KeyAsk*>(l)) ? 1 : 0;
    case WM_HOTKEY:
      for (const HeldKey& each : self->held_) {
        if (each.id == static_cast<int>(w)) {
          if (self->key_pressed_) {
            // A copy: what the press does may let this very key go.
            const std::string name = each.name;
            self->key_pressed_(name);
          }
          break;
        }
      }
      return 0;
    case WM_DESTROY:
      while (!self->held_.empty()) {
        self->let_go(self->held_.back().name);
      }
      SetWindowLongPtrW(window, GWLP_USERDATA, 0);
      self->window_ = nullptr;
      PostQuitMessage(0);
      return 0;
    case WM_QUERYENDSESSION:
      return TRUE;
    case WM_ENDSESSION:
      // After this returns the process can be ended at any moment, so what
      // has to happen happens inside it.
      if (w != FALSE && self->session_ending_) {
        self->session_ending_();
      }
      return 0;
    default:
      return DefWindowProcW(window, message, w, l);
  }
}

}  // namespace feq::core
