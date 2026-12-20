/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { type IKaraokeHeardSpan } from '../../common/karaoke/singerLag';
import { createKaraokeSingerLag } from '../../renderer/karaoke/karaokeSingerLag';

/** What a singer on these notes sounds like when the voice is `lateMs` late. */
const NOTES = Array.from({ length: 24 }, (_, index) => ({
  startMs: 1_000 + index * 300,
  endMs: 1_000 + (index + 1) * 300,
  targetMidi: [60, 64, 67, 62][index % 4],
}));
const heardSinging = (lateMs: number): IKaraokeHeardSpan[] => {
  const spans: IKaraokeHeardSpan[] = [];
  for (let at = 900; at < 8_400; at += 16) {
    spans.push({
      fromMs: at,
      toMs: at + 16,
      midi: NOTES.find(
        (note) =>
          at + 16 - lateMs >= note.startMs && at + 16 - lateMs < note.endMs,
      )?.targetMidi,
    });
  }
  return spans;
};

describe("the microphone's learned lag", () => {
  beforeEach(() => window.localStorage.clear());

  it('starts from what the browser reports and the detector', () => {
    const lag = createKaraokeSingerLag();
    lag.setDetectorMs(140);
    lag.setDevice('usb-mic', () => 12);
    expect(lag.read()).toBe(152);
  });

  it('ignores a report no microphone path could take', () => {
    const lag = createKaraokeSingerLag();
    lag.setDetectorMs(140);
    lag.setDevice('usb-mic', () => 9_000);
    expect(lag.read()).toBe(140);
  });

  it('learns from the singing and keeps it for that microphone alone', () => {
    const lag = createKaraokeSingerLag();
    lag.setDetectorMs(140);
    lag.setDevice('usb-mic', () => undefined);
    heardSinging(240).forEach((span) => lag.hear(span));
    lag.learn(NOTES);
    expect(Math.abs(lag.read() - 240)).toBeLessThanOrEqual(10);

    const again = createKaraokeSingerLag();
    again.setDetectorMs(140);
    again.setDevice('usb-mic', () => undefined);
    expect(Math.abs(again.read() - 240)).toBeLessThanOrEqual(10);

    const other = createKaraokeSingerLag();
    other.setDetectorMs(140);
    other.setDevice('headset', () => undefined);
    expect(other.read()).toBe(140);
  });

  it('learns nothing from what was heard before a jump', () => {
    const lag = createKaraokeSingerLag();
    lag.setDetectorMs(140);
    lag.setDevice('usb-mic', () => undefined);
    heardSinging(240).forEach((span) => lag.hear(span));
    lag.forget();
    lag.learn(NOTES);
    expect(lag.read()).toBe(140);
  });
});
