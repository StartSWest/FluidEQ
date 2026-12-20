# The rack's stages and their profiles

Part of the project rules (`CLAUDE.md`, at the root). Read it before touching this area; a new rule about it goes here, in the same commit as the code.

- **Every chain's stage profiles are its own, and a loudness target only
  where the name says level.** Default carried the Master's streaming target
  (-14 LUFS) and played loud records up to 5 LU under DSP Off; the two
  restorations borrowed the Master's lathe profile (Vinyl, -3 dBTP) and its
  comparison tool (Reference, -18 LUFS), and the Character group's Tape and
  Vinyl EQ curves — so picking those Character entries gave a repair curve,
  and the repairs added the characters' fuzz. Now Default has the
  Maximizer's `default` (1 dB), the restorations the EQ's `tapeRestore` and
  `vinylRestore` (repair group, no harmonics) and the Maximizer's `tape` and
  `vinyl`, and Character Tape and Vinyl are their 2026-08-22 curves again:
  +0.6, +0.5 and +0.4 LU over DSP Off on the corpus, nothing past -0.86 dBTP
  after the curve. Repair compressed shared the Character group's Air curve
  (+4 dB at 16 kHz, into the octave where an encoder leaves its swirl) and
  now has `lossyRestore` and the Maximizer's `lossy` (+0.46 LU); Air had the
  Speakers width, built for two boxes across a room, and now has its own
  (`air`, only the top opened). A Master target stays in Reference, Speech,
  Podcast and Audiobook. A new chain gets profiles of its own, never another
  purpose's that happens to share a name.

- **Bass Forge is a harmonic generator, so a genre that takes no exciter
  takes no Forge.** Its Presence dial makes harmonics, its Drive saturates
  and its octave divider makes a subharmonic, and it ran in ten genres whose
  research forbids exciter or saturation — hip-hop, rap, reggae, dub,
  dancehall, reggaeton, corridos, Afrobeats, Amapiano, downtempo — putting
  13-16% of generated content on a 60 Hz note (`genre/thd_probe.cpp`, four
  tones through the rack and then the curve). Each of those offers its
  profile under its own name and leaves it off (`offered`), and the bass
  support is the curve's, which generates nothing. It cost no loudness: all
  ten came out the same or up to 0.04 LU louder, because the stage is
  level-neutral by design — what it added was only the distortion. Trap
  keeps it for the research's own exception (the 80/120/160 Hz overtones of
  an 808 a phone cannot play) with `subAmount` 0, and Car keeps the
  harmonics alone, no octave and no Drive: a cabin already lifts the note.
  The audit's "no exciter" rule fails on Forge too now.

- **The rack's EQ has the main EQ's Treble choice** (`IEqSettings.treble`,
  Precise by default). Precise builds every band that has a matched design
  analog-matched — the character model's Q first, then
  `feq_biquad_coefficients_designed` — in the cascade, the oversampled
  cascade, the dynamic bands and the linear-phase kernel alike. It is the
  listener's, like the surround switch: factory, saved and chain picks all
  keep it, and changing it leaves the preset's name alone. It rides the
  Room's retired headphone slot on the wire, which every engine decodes and
  none before 1.16 read, so an older engine plays the cookbook and no layout
  moved; natively it defaults to the cookbook, which the parity fixtures
  were frozen from. The page draws Precise only where it is heard
  (`rackPlaysMatched`, `ENGINE_RACK_TREBLE_SINCE`) from `biquadMatched.ts`,
  the native design transcribed (`dspBiquadMatched.test.ts` holds it to the
  engine's own coefficients, 9 decimals) — change the two together, and
  `playsAnalogMatched`'s rule with them.

- **Dimension's Spread makes side out of the centre** (Ivan, 2026-09-25:
  "really add widening stereo fx"). The widths only scale a record's own
  side, so a mono record stayed mono under every profile. The mid above the
  bass corner — through a Linkwitz-Riley high-pass, so the bass stays mono
  (-45 dB at 60 Hz under a 200 Hz corner) — goes through an all-pass network
  of its own and joins the side BEFORE the band split, so the widths act on
  it as on the record's side and the guard closes it; the mono sum stays the
  input's. The network's instantaneous return is taken off first: a copy of
  the centre with no delay in the side is a pan, not a width. Spread 0.5 at
  unity makes a mono record about as wide as an ordinary stereo mix. A
  profile whose centre carries speech or a position (Movie, Gaming) keeps
  the made side 10 dB or more under the centre between 500 Hz and 2 kHz.
