/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The core reads what main's `JSON.stringify` wrote and writes what main's
 * `JSON.parse` reads. Each case below is what Node itself answers for the
 * same text, so a line never means one thing on one side and another on the
 * other.
 */

#include "../src/json.h"
#include "test_support.h"

namespace {

namespace json = feq::json;

void what_main_writes_is_read() {
  std::printf("what main writes is read\n");
  const auto value = json::parse(
      R"({"type":"recipe","n":-12.5e1,"ok":true,"none":null,"list":["a","b\n\"c\"","\u00f1\ud83c\udfb5"]})");
  CHECK(value.has_value());
  CHECK(value->is_object());
  CHECK(*json::string_at(*value, "type") == "recipe");
  CHECK(value->get("n")->as_number() == -125.0);
  CHECK(value->get("ok")->as_bool());
  CHECK(value->get("none")->is_null());
  const auto& list = value->get("list")->items();
  CHECK(list.size() == 3);
  CHECK(list[1].as_string() == "b\n\"c\"");
  // An escape outside the first plane arrives as its four UTF-8 bytes.
  CHECK(list[2].as_string() == "\xC3\xB1\xF0\x9F\x8E\xB5");
  // A member that is absent, or not a string, is no string.
  CHECK(json::string_at(*value, "missing") == nullptr);
  CHECK(json::string_at(*value, "n") == nullptr);
}

void what_is_not_json_is_nothing() {
  std::printf("what is not JSON is nothing\n");
  CHECK(!json::parse("").has_value());
  CHECK(!json::parse("{").has_value());
  CHECK(!json::parse(R"({"a":1,})").has_value());
  CHECK(!json::parse(R"({'a':1})").has_value());
  CHECK(!json::parse(R"({"a":01})").has_value());
  CHECK(!json::parse(R"({"a":1} x)").has_value());
  CHECK(!json::parse("\"a\nb\"").has_value());
}

void a_key_given_twice() {
  std::printf("a key given twice keeps its last value\n");
  const auto value = json::parse(R"({"a":1,"b":2,"a":3})");
  CHECK(value.has_value());
  CHECK(value->members().size() == 2);
  CHECK(value->get("a")->as_number() == 3.0);
  CHECK(json::stringify(*value) == R"({"a":3,"b":2})");
}

void written_as_main_reads_it() {
  std::printf("written as main reads it\n");
  const auto hello = json::Value::object({
      {"type", json::Value::string("hello")},
      {"pid", json::Value::number(48244)},
      {"ownerPipe", json::Value::boolean(true)},
  });
  CHECK(json::stringify(hello) == R"({"type":"hello","pid":48244,"ownerPipe":true})");
  CHECK(json::stringify(json::Value::string("a\"b\\c\n\x01")) ==
        R"("a\"b\\c\n\u0001")");
  CHECK(json::stringify(json::Value::number(0.1)) == "0.1");
  CHECK(json::stringify(json::Value::number(1e21)) == "1e+21");
  CHECK(json::stringify(json::Value::number(-0.0)) == "0");
  CHECK(json::stringify(json::Value::array({json::Value::null(),
                                            json::Value::boolean(false)})) ==
        "[null,false]");
}

void bytes_that_are_not_text() {
  std::printf("bytes that are not text\n");
  // `Buffer.toString('utf8')` puts U+FFFD where the bytes are not UTF-8.
  CHECK(json::well_formed("a\xFFz") == "a\xEF\xBF\xBDz");
  const auto value = json::parse("\"a\xFFz\"");
  CHECK(value.has_value());
  CHECK(value->as_string() == "a\xEF\xBF\xBDz");
}

}  // namespace

int main() {
  what_main_writes_is_read();
  what_is_not_json_is_nothing();
  a_key_given_twice();
  written_as_main_reads_it();
  bytes_that_are_not_text();
  return feq::core::testing::finished();
}
