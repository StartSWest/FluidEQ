/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

#include "core_host.h"

namespace feq::core {

void QuitDuty::set(std::optional<QuitRecipe> recipe) {
  const std::lock_guard<std::mutex> hold(lock_);
  recipe_ = std::move(recipe);
}

void QuitDuty::carry_out(const std::function<void(const QuitRecipe&)>& apply) {
  const std::lock_guard<std::mutex> hold(lock_);
  if (recipe_) {
    apply(*recipe_);
  }
}

std::variant<std::shared_ptr<CoreHost>, io::Failure> CoreHost::start(
    const std::wstring& link_pipe, const std::wstring& owner_pipe,
    std::shared_ptr<QuitDuty> duty, HostParts parts) {
  auto host = std::make_shared<CoreHost>(std::move(duty), std::move(parts));
  std::weak_ptr<CoreHost> weak = host;
  auto link = MainLink::serve(
      link_pipe,
      MainLink::Events{
          [weak] {
            if (const auto self = weak.lock()) {
              self->arrived();
            }
          },
          [weak](const json::Value& message) {
            if (const auto self = weak.lock()) {
              self->heard(message);
            }
          },
          [weak] {
            if (const auto self = weak.lock()) {
              self->main_ended();
            }
          }});
  if (link.index() == 1) {
    return std::get<1>(link);
  }
  host->link_ = std::get<0>(link);
  if (!owner_pipe.empty()) {
    host->line_ = EngineLine::hold(owner_pipe, [weak] {
      if (const auto self = weak.lock()) {
        self->engine_line_taken();
      }
    });
  }
  return host;
}

CoreHost::CoreHost(std::shared_ptr<QuitDuty> duty, HostParts parts)
    : duty_(std::move(duty)), parts_(std::move(parts)) {}

void CoreHost::arrived() {
  main_here_ = true;
  link_->send(json::Value::object({
      {"type", json::Value::string("hello")},
      {"pid", json::Value::number(static_cast<double>(GetCurrentProcessId()))},
      {"ownerPipe", json::Value::boolean(holds_engine_line())},
      // What this core can be asked for beyond the engine's line. A main
      // newer than its core reads the word missing as "no", and does that
      // job itself as it did before the core could.
      {"keys", json::Value::boolean(static_cast<bool>(parts_.hold_key))},
  }));
}

void CoreHost::heard(const json::Value& message) {
  if (ending_) {
    return;
  }
  if (auto recipe = parse_recipe(message)) {
    duty_->set(std::move(recipe->recipe));
    return;
  }
  if (const std::string name = key_name_of(message); !name.empty()) {
    asked_for_key(name, message);
  }
}

void CoreHost::asked_for_key(const std::string& name,
                             const json::Value& message) {
  // Every ask is answered, a refused one too: main waits on the answer to
  // tell the listener whether the key they picked is theirs.
  const auto ask = parse_key(message);
  const bool carried_out = ask && parts_.hold_key && parts_.hold_key(*ask);
  link_->send(json::Value::object({
      {"type", json::Value::string("key")},
      {"name", json::Value::string(name)},
      {"held", json::Value::boolean(carried_out && ask->key != 0)},
  }));
}

void CoreHost::key_pressed(const std::string& name) {
  if (ending_ || !main_here_) {
    return;
  }
  link_->send(json::Value::object({
      {"type", json::Value::string("pressed")},
      {"name", json::Value::string(name)},
  }));
}

void CoreHost::engine_line_taken() {
  // The FluidEQ that held it emptied the engine's folder as it left: main
  // writes this one's sound again. A main not there yet is told in `hello`.
  if (ending_ || !main_here_) {
    return;
  }
  link_->send(json::Value::object({
      {"type", json::Value::string("owner")},
  }));
}

void CoreHost::main_ended() {
  if (ending_) {
    return;
  }
  main_here_ = false;
  finish();
}

void CoreHost::finish() {
  ending_ = true;
  duty_->carry_out(parts_.apply);
  if (line_) {
    line_->close();
  }
  link_->close();
  parts_.close();
}

}  // namespace feq::core
