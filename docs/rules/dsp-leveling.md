# Leveling: songs, Auto normalize, the Maximizer platform, predicted levels

Part of the project rules (`CLAUDE.md`, at the root). Read it before touching this area; a new rule about it goes here, in the same commit as the code.

- **Live leveling in the engine knows which song is playing, and outlives
  its chain.** Windows re-locks an output's effect every time a stream starts,
  stops or changes format — eight times in thirteen minutes of ordinary
  listening — and each lock builds a new chain, so a leveler that lived in its
  chain went back to unity mid-song. The learned state now lives in a
  per-output `FeqLevelingMemory` (`leveling_memory.h`, kept for the life of
  audiodg by `leveling_board.h`) that every chain adopts and publishes to, on
  blocks that carry sound only — an idle stream on the same output publishing
  its copy would overwrite what the playing one learned. The app names the song
  in `fluideq-programme.txt` (`songProgramme.ts`: a hash of player, title and
  artist, never the title), outside the chain signature so a new song never
  rebuilds the rack; the engine reports each finished song as `lastSong` in its
  status, and `songLevels.ts` remembers it so the next play is levelled from
  its first second. Within a song the gain only goes down; the next song keeps
  a cut unless it is much quieter, and never a boost: a programme the engine
  has no level for starts at unity at most, and three seconds of digital
  silence (counted in samples on the audio thread) take a boost away while
  nothing is heard. In Loudness mode a song with no level is judged from its
  first 400 ms (down only, never waiting for the 3 s window), and wherever the
  gain is not yet decided from the song — that, or a remembered level still
  being reached — it comes down at 10 dB/s, not 1-2. Ivan heard the old way
  on 2026-11-08 ("when no sound is sounding for a while and I hit play on a
  song the music suddenly higher and then it normalized"): a loud master
  after silence stood up to 9.4 LU over the target for 10 s, and after a
  quiet song's boost up to 14.7 LU over for 21-23 s; now only the first
  second, the ramp itself, is over (`live_normalizer_test.cpp`,
  `a_loud_song_after_silence_comes_in_at_the_target`, beside a control that
  the song is that far over unprocessed). The programme text is pinned on both sides
  (`leveling_board_test.cpp`, `songProgramme.test.ts`), like the status.

- **Auto normalize starts at the curve's own level and climbs back.** The
  app's `Preamp:` becomes the start (`auto_preamp_start_db`, captured at the
  directive so a Preamp in the custom file stays a fixed gain); after 5 s of
  room the level recovers 0.15 dB/s toward 0 dB. Ivan's own design ("don't
  touch my auto normalizer", "recover to 0 dB"); 0.3 dB/s after 3 s made a
  jazz track 10 dB dirtier in its worst second, which is how the rate was
  chosen on five songs. Starting at 0 dB, and a 0.3 dB/s climb, were tried on
  2026-10-26 and both taken back the same day at his word ("when I change to
  another song it suddenly rises the volume", "keep as it was").
  **An output that has played goes on at the level it settled at**
  (2026-11-07, "the preamp kind of resets and needs to rise again ... we need
  to ensure stable volume"). Every lock is a new watcher with new graphs, and
  every lock's guard used to start over at the curve's level: -10 dB on his
  headset, half a minute of climbing each time Windows opened the output —
  at every FluidEQ restart, every time the Library's player started its
  stream again, every stream on an idle output, and every switch of FluidEQ or
  Auto normalize off and on. Each output now keeps the level and the curve
  level it was settled under, beside its leveling memory for the life of
  audiodg (`auto_level_memory.h`, `Leveling::auto_level`); a guard that would
  start over starts there instead, lower by however much louder the curve is
  now and never lifted by a quieter one (`hold`'s rule), and the curve's
  level remains the start where nothing is remembered. Written only from
  blocks with music, at the guard's own level (never a held edit's
  estimate, never while off), so a silent stream on the same output cannot
  overwrite it. Held by `output_guard_test.cpp`, `output_transition_test.cpp`
  and the real DLL locked twice on one endpoint (`dll_level_test.cpp`).
  **Room is music within 40 dB of what the level allows** (`kRoomRangeDb`,
  2026-11-08). Anything further down — a fade's tail, a pause's faint noise,
  another program idling — is read as nothing, like silence: counted as
  room, minutes of sound at -60 dBFS lifted his headset's level from -7.3 dB
  to 0 and the next song came in 4.7 dB loud for 20 s ("the music suddenly
  higher and then it normalized"). The climb, its 5 s and the start are
  unchanged; 158 of 166 reference clips play within 0.5 dB of before.

- **The Maximizer's platform is the reduction a record asks of the
  ceiling, and it is kept** (2026-11-08, same report: his rack drove 7.8 dB,
  and every song after a pause came in 3-4 dB loud for half a second). It
  waits through blocks under -65 dBFS, survives every `feq_chain_reset` (a
  Library seek cleared it), and is remembered per output in
  `FeqLevelingMemory` (`remember_platform`, `platform_start`), which
  `feq_chain_attach_leveling_memory` gives a new chain — deeper by however
  much more the drive pushes past the ceiling (`maximizer_hold_test.cpp`,
  each case beside a chain whose platform is thrown away). Music, however
  quiet, moves it at its own 150 ms and 3 s. A first version also let it go
  over 30 s while the music stayed 6 dB under the ceiling, for fades and
  quiet intros; it held dynamic records down through their quiet passages
  and put the orchestra rack over its limiter-loss budget in the music
  audit (Dvorak, 0.230 LU against 0.216), so it came out the same night. Do
  not slow the platform on quiet music again; the pause is silence, and the
  floor covers it.

- **An edit's level is predicted, never climbed to** (engine 1.16, Ivan
  2026-09-23: "jump straight to it and then the auto normalize just
  finetune"). The engine keeps the last 10 s of music as it leaves the rack
  (`input_history.h`, 8 MiB per output at most), replays that music through
  the new EQ and moves the level by how much louder or quieter its loudest
  true peak comes out than the chain the level was last settled for
  (`level_prediction.h`). That chain is judged by the peaks the guard
  measured on it while it played alone through the window in minimum phase,
  and replayed otherwise (the shadow), so a drag's steps telescope instead of
  counting the earlier ones again. Replays are always minimum phase (linear
  costs 8x and shifts peaks up to 1.8 dB) and judge 4 s instead of 10 when a
  curve or impulse is convolved. On his five songs, 25 edits: the level still
  moving 2.14 dB in the ten seconds after an edit became 0.51. What happens
  after — overloads, the 0.15 dB/s give-back — is untouched.

- **An edit never waits for its level** (Ivan, 2026-09-26: "the EQ changes
  are very slow noooo this needs to be instant ... when changing the preset
  all needs to be instant and no crac"). The prediction used to run before
  the publish — 90 to 190 ms a replay on a quiet machine, 200 to 300 inside
  audiodg with the window busy — and every write behind it waited: a drag
  was heard three or four times a second, a preset switch (two writes, the
  curve then the rack) half a second late. Now the graph is published the
  moment it is built (about 10 ms) and the level follows through a
  one-word mailbox (`level_mailbox.h`: the graph's generation and the shift,
  NaN for nothing to go on). The handover holds the level it replaces as the
  basis (`OutputGuard::hold`) and the level waits where it is until a look
  at the music moves it from that basis (`estimate`, `settle`; the next
  rule says why not by the curve's worst case, as it first did). The
  prediction runs after the publish and gives way to any newer write
  (`change_pending`, which is why the watch is re-armed before the reload,
  not after); the predictor's basis moves only when a level is settled.
  Every level an edit sets glides, handed to the limiter a sample at a time:
  stepped in its 2 ms look-ahead, a 3-10 dB drop at a preset switch clicked
  at -79 to -69 dBFS above 5 kHz (switch probe, four low tones), now at the
  floor. Auto normalize off on either side, or no chain settled yet: the old
  drop by the worst case and climb.

- **A preset switch's level is judged through the whole chain, its rack
  included** (Ivan, 2026-12-10: "when we switch presets or from none to a
  preset the preamp immediately lowers the volume ... the user needs to wait
  for the preamp to raise the volume again"). An edit's level was replayed
  through the new EQ alone, on the music as the OLD rack handed it on, so
  what a new rack does to the level was invisible — and a preset is a curve
  and a rack. Measured through the engine's own graphs on his headset's
  configuration (eight songs, 50 switches, each beside the preset playing
  from the song's start): None to a preset came out 3.4 dB quiet (4.3 at
  worst) and took 27 s of the 0.15 dB/s climb to come back; a preset to None
  arrived up to 4 dB over, squashed under the guard for one to three seconds.
  The controls: a plain EQ edit landed within 0.03 dB, the preset's curve
  alone within 0.2, its rack alone was the whole 4.8. Now a second history
  keeps the music as it ARRIVES (`Graph::own_history`'s `raw`,
  `keep_arriving`), and where the rack is another the watcher replays it
  through the whole new chain (`LevelPredictor::predict_whole`,
  `Watcher::whole_level`): None to a preset is within 0.3 dB a second after
  (2.4 at worst), at once when the preset has been heard before; a preset to
  None is over by 1.8 dB at most, for a third of a second; the true peak
  never passes the ceiling. Keep these:
  - **The level is what the peaks allow, never their plain difference**
    (`allowed_db`): the guard holds 0 dB at most, so two chains whose peaks
    are both under the ceiling both play at 0 dB. The plain difference moved
    a quiet classical record 2.4 dB going from a preset to None, for nothing.
    `predict` uses it too: an EQ boost on music under the ceiling no longer
    turns it down.
  - **Two looks, and the first only where it is worth it.** A rack replays
    at about a tenth of real time (an EQ at a hundredth), so ten seconds
    take about a second. A first look on the last second and a half lands in
    about 0.3 s (`LevelMailbox::post_first`, `OutputGuard::estimate`, which
    moves the held level and keeps the hold); it is within half a decibel of
    the level that follows as a rule and 1.3 dB off at worst (29 trials), so
    it is taken only where it stands 2 dB or more from where the level is
    waiting (`kFirstLookWorthDb`). Taken always, it put a preset-to-preset
    switch up to 2.7 dB under for a second, where the level waits within a
    decibel anyway. A five-second first look was accurate and too late: a
    preset to None stood 3.6 dB over for 0.65 s.
  - **A chain already heard starts where it is remembered**
    (`chain_level_memory.h`, per output, beside the leveling memory): how
    much louder the loudest peak leaves the whole chain than it arrived,
    kept as a difference — it moved 0.7 dB either way over one song and
    1.5 dB across eight — and applied to the music arriving now
    (`LevelPredictor::hint`, `Graph::hint_level`). No first look is made for
    it; the ten seconds still settle it. A graph that crosses over takes it
    before it is heard (`estimate`'s `unheard`): heard, a level going up
    arrives at the limiter's release, a third of a second for 6 dB.
  - **A rack that changes at the same delay is held for its level too**
    (`adopt_state`'s `rack_changed`). With nothing to judge it on — silence,
    under a second and a half of music — a rack that changed alone keeps its
    level, as it always did, and never takes the old way's drop and climb.

  A voice cleaner's rack is not replayed (its worker cannot be run in a
  replay). The app needs nothing new from the engine. Held by
  `level_whole_chain_test.cpp` and `level_handover_test.cpp` (each beside the
  switch as it was; no level a switch takes is a click, -96 dBFS above 5 kHz
  against a step's -45) and by the real DLL switching a rack under a tone
  (`dll_level_test.cpp`), which is the only test that runs the watcher's own
  reload.

- **The volume moves with the edit, not after it, and a sound gone back to
  comes back where it was** (Ivan, 2026-12-11: "more smooth volume changes
  while keeping level as same as possible while tuning EQ or changing preset
  or tune"). His own engine.log from that night: a dial written every 40 ms,
  no level until 0.3 s after it was let go (the ten seconds' replay takes
  that long inside audiodg and gives way to every write), then all of it in
  one 20 ms move, 7 dB at worst; a preset's level 1 to 1.7 s after the pick.
  Measured through the engine's own graphs on his headset's chain, six songs,
  210 edits: after 33 of them the level
  moved 2 dB or more inside a tenth of a second, 0.15 s or more after the
  edit was heard (4.7 dB at worst for a Tone dial, 5.1 for a preset); none
  does now, and what is left is the glide's own pace. Keep these:
  - **A held level waits where it is, never on the curve's worst case.**
    The worst case is a full-scale sine at the curve's highest point. On his
    headset that point is the correction's +10.6 dB at 4.3 kHz whatever the
    Tone's Bass does, so the Bass dial moved the level by nothing while it
    turned; and the Tilt, which does move it, took the level 4.7 dB down
    for a drag that needed 3.7. The limiter holds the ceiling until a look
    arrives, as it always did. Only a level with nothing to go on (silence,
    under a second and a half of music) takes the worst case, at `settle`.
  - **An EQ edit gets a first look in a few blocks, and every third step of
    a drag at least** (`LevelPredictor::quick_look`, `kFirstLookPatience`):
    a second and a half replayed, a fifth of the ten seconds' cost. A look
    gives way to a newer write like every level, except after two in a row
    have, or a whole drag goes without one.
  - **The look is at the passage that set the level, not the last moments**
    (`look_at_the_loudest`, `InputHistory::loudest_over`): the loudest
    second and a half the accepted chain played alone, judged against the
    guard's own peaks there, so only the new EQ is replayed. On the last
    moments a rock master's Bass dial moved the level 0.8 dB for an edit
    that needed none (its level was a snare's, six seconds back). It is an
    upper bound when the edit lowers the peaks (the loudest passage may
    become another): 1.1 dB over at worst in 66 drags (the Mid dial turned
    back on an EDM record), taken back by the ten seconds.
  - **A level that arrives after its edit is there at once: a tenth of a
    second going down, a quarter going up, whatever the distance**
    (`OutputGuard::move_target`, `kLateDropSeconds`, `kLateRiseSeconds`),
    and the limiter's own gain is lifted with a rising level (`process`)
    instead of letting it go at its release. Only a level that changes in
    the same moment as the sound takes the bands' own 20 ms: what is
    remembered, a way back, the old way's drop. It first went at 12 dB a
    second, which he chose before hearing it; heard (2026-12-14), a
    flattened EQ took over a second to come back and a band raised stood
    that long against the limiter: "volume needs to get resolved asap and
    no more changes after a sec". Both numbers are his ears' to change.
  - **A look after the edit only lowers; the level that settles the edit is
    the one that raises** (`OutputGuard::estimate`). His words the same
    day: "it needs to make sure is safe ... hold volume until final
    changes", "I want the user to not notice any volume change while never
    distorting". Down keeps the music clean and cannot wait. Up is a guess
    at room (a look reads high when an edit lowers the peaks), and the
    settling level comes only once the writes stop, because every
    prediction gives way to a newer write: a dial still turning holds the
    volume with no timer and no count of edits. What is remembered and a
    way back still come with the edit, up or down.
  - **Never hold a level that is asked down.** Tried on 2026-12-14 morning
    as "owed" (the music left up to 6 dB over its level under the limiter
    for a second and a half after the last edit, then taken off at
    2 dB a second, landed as 2ccc7dbf9) on his "let it distort a little
    bit before lowering", and rejected by ear within the hour: "it
    continues lowering volume after a sec, that sucks". The limiter does
    not distort a band raised, it ducks everything under it, so nothing
    was gained and the slow descent was a second volume change. The same
    hold had hidden a preset's two writes (the curve, then the rack 90 to
    480 ms later, each given a level); that is the app's to fix by writing
    a pick once, not the engine's to hide.
  - **A sound gone back to within a minute of music goes the distance it
    came** (`level_returns.h`): judged afresh on the ten seconds it happened
    to be left on, a Tone toggled on and off left a hip-hop record 2 dB
    quieter than it had been (3.9 dB at worst), and between two presets each
    pick overshot by 1 to 3 dB and was corrected a second later. The
    distance is the watcher's to keep, a new song forgets it, and a level
    that goes back is not judged again (it is told to the graph twice, as
    its start and as its level, and the second telling leaves the first's
    glide alone).

  Held by `level_glide_test.cpp`, `level_quick_look_test.cpp` and the real
  DLL edited under a tone (`dll_level_test.cpp`, read from the engine's own
  log, which now says an edit's first look and a level that went back). The
  app needs nothing new from the engine. Not covered by any test: the two
  looks in a row that may be lost (`kFirstLookPatience`), which needs a
  watcher under a timed drag.

- **A song is turned down once, and one already heard is not moved at all**
  (Ivan, 2026-12-14, in the Library: "a song starts at nice volume and I
  jump ahead to a hard part and the volume lowers and lowers"; he chose both
  halves by ear on a page of three clips, "B y C"). The level is found from
  the peaks as they arrive, so after a quiet start the climb had raised it,
  and the hard part took it down again one louder peak at a time. Through
  the real DLL on his headset with the Tone's bass at +16 dB and Punch 2.7,
  J'adore jumped to 1:00 after a quiet minute: 4.2 dB in three steps over a
  second as the bass came in. Now 3.8 dB on the first hit and 0.3 after,
  still for the rest of the song; and heard a second time, at its level
  0.3 s after its first note and not moved through the same passage. Not the
  rack: in the Library the Normalizer is one analysed gain a song, and a seek
  changes nothing the engine is told. Keep these:
  - **The first step of louder music goes half as far again, 1.5 dB at
    most** (`kLouderMarginDb`, `kLouderMarginShare` in output_guard.cpp):
    the loudest peak of a passage is seldom in its first two tenths of a
    second. A share, so a song's ordinary loudest hit does not cost 1.5 dB
    each time; none within five seconds of the last step, nor under an
    edit's hold. **What it took too much is given back** at the climb's own
    0.15 dB/s once five seconds pass with nothing over, to what the passage
    has asked since and no further: left where it was it took as much off
    Punch (9 dB was 7.5 from the first loud passage on).
  - **A song's level is the level its peaks have asked, a lone window
    apart** (`OutputGuard::sustained_need`: the second lowest of the last
    ten windows), the same rule the level itself steps by. A stray peak
    would otherwise set the level of every later listen.
  - **Within a song the climb stops at what the song has asked so far**, so
    its quiet passages no longer raise the level for the next loud one to
    take back; and up to that level it needs no decibel of room, since the
    song is known to fit there. A source nobody can name (no Library
    analysis, no programme) keeps the climb as it was.
  - **Kept by song and by chain** (`song_level_memory.h`, per output beside
    the leveling memory, for the life of audiodg): the Library's song is the
    three levels the Library measured of it (`library_song`), which arrive
    in the same write as its first notes; any other player's is the
    programme's. A guard finds the turn by its own chain's tag, because a
    new song under the same chain builds no graph and nobody could tell it;
    a guard still playing the chain before finds another tag and keeps out.
    A turn's first three seconds are left out (the song before is still
    sounding: a window half its own, a two-second cross-over, a media
    session a moment early), and a deeper need is never forgotten for a
    shallower one (a song skipped after its quiet start has shown less).
  - **What is kept is never over what was asked**: stored as a float rounded
    down. Rounded to nearest, the level stood a ten-millionth of a decibel
    over the song's own peak, was found too loud by it and stepped, every
    five seconds for as long as the song played.
  - **Not kept across a restart of Windows' audio.** Carrying it there is
    the app's (as `songLevels.ts` carries the leveler's), on a format both
    sides pin; until then a restart is a first listen again.

  Held by `song_level_test.cpp`, the real DLL playing one song twice and
  across an edit (`dll_level_test.cpp`, read from the engine's log, which
  now says each song as it begins), and the Punch tests, which measure once
  the level is at rest (`kAtRest`). Not covered by any test: the watcher
  choosing the Library's name over the programme's, one line, seen on the
  bench (`song 3577…: level -9.58 dB, where it is remembered`). Trap met on
  the way: the bench's songs are 32-bit float, and read as 16-bit they give
  plausible garbage; a wrong "4.4 steps a jump" nearly went into a comment.
