# The Room's rooms, its page and Fit

Part of the project rules (`CLAUDE.md`, at the root). Read it before touching this area; a new rule about it goes here, in the same commit as the code.

- **The featured rooms are measured through the shipped head, from the
  app's own table.** `room_profiles_test.cpp` reads
  `room_profiles_fixture.h`, which `generate-room-profiles-fixture.ts` writes
  out of `roomPresets.ts` and `dspRoomProfiles.test.ts` holds to it byte for
  byte: retune a featured room, regenerate the header, same commit. "Off" is
  measured there as a difference — a room whose tail is off renders the same
  samples whatever the tail's decay is set to, with a room whose tail is on
  as the control — because the bass crossover rings on every room and a
  quiet window proves nothing. The tail's loudness is a rule, not a taste:
  at full Ambience it carries what the walls that feed it carry, whatever
  its length (`kLateDrive` in `room_ambience.cpp`, injection by energy). It
  used to sit 40 to 52 dB under those walls — 70 dB under the direct sound,
  heard by nobody at any setting, and quieter the longer it was asked to be.

- **The Room's page hides nothing, and its picker is the one every stage
  has.** A first version put the rooms behind a "Browse" library with a
  profile emblem in the header, and what a room is made of behind "Tune" and
  "Fit" tabs; Ivan sent all of it back on 2026-09-19 ("I want same profile
  select as other filters do on the left top", "is hard to find things tune
  etc", "all filters ui fills the width make this one does"). Do not bring
  them back. The header is the standard `dsp-eq-bar` (`DspRoomBar`: one
  RichPick under three headings — Featured, Classic rooms, Yours — the
  arrows, Reset, Restore profile only while there is one, Save, Delete on a
  saved room); under it a status line saying what is playing (Compare stood
  at its other end, and "My source is already spatial" in the Stereo band,
  until Ivan took both off on 2026-09-19 — each "is same as off" —
  and `clampDspSettings` holds both false, because the engine still reads
  them and a room stored with one on would pass the sound through with
  nothing on the page to say why); then the picture on the left, sticky, and six bands beside
  it in three, two or one columns and never four (six divides by those; four
  left a hole the size of two bands at a 2560px window), each row's name
  over its controls so nothing breaks in two. The selected speaker's pane is
  the first band and is there from the press of a drag; its angle is a typed
  field laid out as a dial, because a knob cannot be typed into. Space and
  Ambience are not drawn on a classic room — they would turn and change
  nothing — and a classic room moves to the new renderer only on its own
  button (`roomOnNewRenderer`). Restore is offered only while the room on the
  card is the card's own last edit of a room it remembers applying
  (`roomProfileMemory.ts`); a custom room met after a restart gets none
  rather than a guess. `.claude/harness-room` (launch entry `room-harness`)
  mounts the real card with a simulated source, account and engine report.

- **Never make the featured rooms wetter by arithmetic, and never add a room
  that measures as another one.** On 2026-09-19 the four rooms with air were
  lifted from walls at -28 dB and a tail at -38 dB to about -21 and -22 —
  still 16 dB under the direct sound, every check green, no third octave
  moved by more than 1.4 dB — and Ivan heard "too much echo on all those and
  same sounding... it was so nice before" within minutes; the values went
  back the same evening. The tail is four delay lines between 30 and 44 ms:
  raised to where it can be picked out, what is picked out is its repeats,
  and it is the same four lines in every room. Live Venue (walls -21, tail
  -26.5) is the wettest room he has called nice and no room exceeds it; a
  wetter one needs a denser tail in the engine first. What tells rooms apart
  is where the speakers stand and what is sent to them, and
  `no_two_rooms_are_one_room` (`room_profiles_test.cpp`) measures it: level,
  width at the ears from 700 Hz to 4 kHz, top against bottom, and on 7.1 the
  centre, a side and a rear against the front above 250 Hz. Three rooms
  written that night measured as copies of others and were taken out again.
  The same measuring found that the sub dial does nothing to a stereo record
  (it is the LFE's; managed bass is at unity), that a speaker's level does
  not reach the managed bass, and that a record leaves every room about 3 dB
  louder and 3 to 4 dB darker than it came — which the rack's Room copies
  answer with five EQ bands in front of the Room (`roomTone.ts`, held by
  `a_room_copy_keeps_its_chains_tone` with the room alone as its control),
  and the Room switched on by hand does not. The whole answer is a tone hold
  inside the second renderer, and it wants his ears before it ships.

- **Fit renders its listening pairs in the window, offline, never through
  either engine.** `DspRoomFitDialog` reads each shipped head's text over
  `READ_ROOM_HEAD` (`roomHeadText.ts` parses the 48 kHz block), renders one
  buffer per head with `OfflineAudioContext` — the same pink burst at 0°,
  90°, 180°, 270° through a two-channel `ConvolverNode` (`roomFitAudio.ts`)
  — and plays the buffers through one `AudioContext` opened on the first
  press. Which pairs are asked and who wins is `roomFit.ts` (three opening
  pairs, then the top two again with the sides swapped, medium on a tie),
  pinned by `roomFit.test.ts`; the dialog's own test mocks the audio. The
  heads load once per opening: the card hands the dialog a new close
  callback every render, so the loading effect reads it through a ref
  rather than depending on it.
