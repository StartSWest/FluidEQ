# FluidEQ 2.6

> Your sound, finally worth watching.

**[fluideq.com](https://fluideq.com)** · [Download](https://github.com/StartSWest/FluidEQ/releases)
· [What's new](CHANGELOG.md) · [Report a bug](https://github.com/StartSWest/FluidEQ/issues)

FluidEQ is a free, open-source system-wide parametric equalizer for Windows 10
and 11, processed by its own audio engine or by
[Equalizer APO](https://sourceforge.net/projects/equalizerapo/) — your choice.
Tune once per output, and the right sound follows the right device without you
touching anything again.

![FluidEQ 2.6 on its EQ page, with the Synthwave look playing on the graph: a pale sun dissolving into violet stripes as it sets behind two ranges of mountains, the near one the music's own spectrum, a neon grid rolling toward you under a violet horizon, and over it all the EQ’s curve with a point for each of its fifteen bands and the curves of the other layers. Across the top, the title bar with FluidEQ’s name, the tabs either side, and the wave in the middle naming the Custom preset that is playing. Under the graph, the Your EQ, Preset and Tone tabs, the band count, Add, Clear, Saved EQs, Curves, EQ mode on Normal and Auto EQ, then the fifteen band sliders. Down the left, the power key, the preamp, Auto normalize and the output meter; down the right, EQ mode’s Treble choice, the output with its profiles and the second output.](docs/readme/window.jpg)

## Coming from another equalizer?

| You use now   | Read                                                                                                                               |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Equalizer APO | [FluidEQ vs Equalizer APO](https://fluideq.com/compare/equalizer-apo) — FluidEQ runs on it, or on an engine of its own             |
| Peace         | [FluidEQ vs Peace Equalizer](https://fluideq.com/compare/peace-equalizer) — Peace needs Equalizer APO underneath; FluidEQ does not |
| FxSound       | [FluidEQ vs FxSound](https://fluideq.com/compare/fxsound) — no virtual audio device                                                |
| Boom 3D       | [FluidEQ vs Boom 3D](https://fluideq.com/compare/boom-3d) — free, with surround on headphones in the Room                          |

**Headphone corrections.** 6,229 headphones and 12,594 corrections are built
in, made by AutoEq, oratory1990 and Rtings from measurements by crinacle,
Innerfidelity, Super Review and others, and collected by
[OPRA](https://github.com/opra-project/OPRA).
[Find yours, and who made it](https://fluideq.com/headphones): every model has a
page with its corrections drawn and given as Equalizer APO settings.

## New in 2.6

A new window, a sound for every song, and your microphone. The whole list is
in the [release notes](CHANGELOG.md); these are the headlines.

- **A new window, flat and calm.** Brightness runs from fully dark to fully
  white, the Tint gives the window your colour and a second one beside it,
  and the menus, dialogs and panes lie flat, with no drop shadows.
- **Auto EQ decides each song's sound.** Save a sound for a song, or for a
  whole album, and it comes back every time it plays — Spotify, YouTube and
  the browser included — without ever overwriting your own EQ. Smart
  correction measures each song and holds what it found for that song alone.
- **The EQ page in three tabs: Your EQ, Preset and Tone,** each with its
  tools on its row and the bands right under the graph. **Save EQ** keeps an
  EQ you made under a name, to give to songs and albums.
- **A Mic tab** shapes each microphone's own sound in every app that uses it:
  nine stages, from noise cancelling and a steady voice level to a reverb,
  with profiles for streaming, podcasts, game chat and singing.
- **The Compact player's sound is the EQ page's own:** Your EQ, the preset
  and Tone on one line, the tools under them as icons, Auto EQ at the right
  end, and the pet on the picture beside the song.
- **The playing preset on the title bar's wave,** a press away from any other
  preset, None or a favourite.
- **A new Library,** with lyrics lit word by word as the song plays, tags you
  can edit, Cover Flow in 3D, videos with subtitles and a Plays count.
- **Karaoke scores your singing,** a verdict on every note, and plays through
  the Library's player.
- **Dynamics draws each band's curve**, with the level riding it live.
- **Plus, optional, for the scenes:** every scene in the gallery, FluidEQ's
  own and the community's, for as long as it runs. A credit keeps one scene
  for good, and a new account starts with one free. Everything else in
  FluidEQ stays free.

### New in 2.1

Every output gets a sound of its own.

- **Every output keeps its own sound.** The EQ, the preset, the Tone, the
  DSP rack, the Room and the leveling come back with each output the moment
  you switch to it, and a second output plays straight from the FluidEQ
  Engine with a sound of its own.
- **Tune each ear on its own.** Any band can become one band per ear, in the
  EQ and in the DSP rack.
- **My curves.** Your own list of curves beside OPRA's library: from
  Squiglink, a .txt file, your EQ or an OPRA pick, each named, drawn and one
  press from playing, and the whole list exported or imported as one file.
  Squiglink has a tab of its own, and the EQ mode card switches corrections in
  one press.
- **Songs that remember how you like them**: tune a song once and it plays
  that way every time, on the output you tuned it on.
- **A De-esser in the DSP rack** that turns down only a voice's sharp S.
- **Share Audio works both ways** between two computers, each direction with
  its own switch, pause and volume.
- **Every band's numbers on the graph**, with EQ mode as a card beside it.
- **Ask the Studio for a change and watch it on the stage**: a chat beside the
  Studio's stage, running on your own Claude Code.

## What it does

The title bar has **Scenes**, **Share Audio**, **Mic**, **Gaming Lab** and
**EQ** on the left of its wave, which names the preset that is playing, with
**DSP**, **Library**, **Karaoke** and **Online Media** on the right.

![The EQ page on its Bands tab: its four pages — Bands, Headphone corrections, Convolution and Config — along the top, with the FluidEQ Engine’s name, Game mode and the processing delay at the right. The graph fills the middle: what is playing drawn live as a spectrum from 20 Hz to 20 kHz with its level scale on the right, and over it the EQ’s curve with a point for every band. Under it, the row of tabs — Your EQ with its ten bands, Preset and Tone — beside the band count, Add, Clear, Saved EQs and the disk that saves, the curves shown, EQ mode on Normal and Auto EQ, and under that the ten bands as vertical sliders from 31.5 Hz to 16 kHz, each with its gain beneath.](docs/help/plain/eq-page.png)

**Follows your output.** Every setting below belongs to the device you tuned it
on. Plug in your headphones and their tuning comes back; switch to speakers and
theirs does. FluidEQ maps the stable Windows endpoint ID, not the display name,
so it survives renames and re-plugs. Games can have a sound of their own too:
add it in the **Gaming Lab** and choose a Gaming profile to start its own copy
from. FluidEQ switches to that copy when the game comes to the front, keeps
it until the game is closed, however often you alt-tab, and then puts back
what you had. The desktop notice names the loaded profile on a separate line
and names your music profile when it returns.

The game list scrolls independently of the editor. Drag its divider to change
its width, or its height in a narrow layout, and use the chevron to hide or
show it. The size and folded state are remembered. FluidEQ, Windows Explorer,
known system and launcher processes, and shared runtime installers stay out
of **Add a game**; old saved entries cannot target these processes either.

**Seven layers, one chain.** Each is written as its own file in the Equalizer
APO config, included in this order:

| Layer                | What it is                                                                                                                                                                                      |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Convolution          | A measured impulse response applied before anything else — from the AutoEq catalogue or a WAV of your own.                                                                                      |
| Driver type          | Twelve compensation profiles for the kind of transducer you are listening on: dynamic and planar headphones, dynamic, balanced-armature and hybrid IEMs, three diaphragm materials, four sizes. |
| Headphone correction | A published measurement for your exact model, applied as a layer beside your tuning rather than into it.                                                                                        |
| Parametric EQ        | Your own bands, up to 128 of them. Peak, low/high shelf, low/high pass, band pass and notch, each with frequency, gain and Q.                                                                   |
| Tone                 | Bass, Mid and Treble, turned with no band selected: two shelves and a bell, as a curve of their own that never rewrites your bands.                                                             |
| Preset               | The tone of the preset you pick — one of 107 whole DSP chains, 83 of them music styles — as a curve of its own, on either engine.                                                               |
| Smart correction     | What a measurement of your own output asked for while a song played, kept for that song alone.                                                                                                  |

A low cut and a high cut, either side of the Tone knobs, follow the preamp: they
only take away, so no headroom is reserved for them. The treble of every layer
plays exactly as drawn up to 20 kHz on the FluidEQ Engine, or built the way
Equalizer APO builds it, as you choose in the EQ mode menu.

**Any layer can be switched off without being lost.** Every one of them has a
switch on its chip, and the four curves — driver, headphone, preset and
Smart correction — have a strength from 0 to 100% beside it. Switching one off leaves its
file out of the chain and touches nothing it holds, so pressing the switch again
puts exactly the same settings back: which is how you find out whether a
correction is actually an improvement, the same passage both ways, a second
apart. It survives a restart, because a config with an include missing is a
truthful config.

Everything active is named on the EQ page, so a bump in the graph is never a
mystery — you can see what put it there and remove it in one click.

**Start from a measurement.** 6,229 headphones and 12,594 published curves ship
offline from [OPRA](https://github.com/opra-project/OPRA), the community
directory of headphone EQ profiles, grouped by brand and credited to whoever
measured them. For anything not in it, the EQ Presets tab links to Squiglink so
you can export its EQ text and import it locally. Published corrections remain
their own layer; an external export becomes editable EQ bands with a visible
source and curve preview.

Preset, Convolution, Library and Help searches accept differences in case,
accents, spaces and punctuation: `kpop` finds **K-pop**. A genre preset's
information explains its sound; press a song under **Listen for it in** to
open its video on YouTube.

![The Headphone corrections page on My curves: three saved curves — an HD 650 correction from OPRA, playing as the EQ, an IE 200 curve imported from Squiglink and a curve of your own — each with its response, the ears it plays in, and Apply as curve or Apply as EQ, under a search box, Recent or A–Z, and Import list, Export list, Import from Squiglink and Add curve. The OPRA library tab sits beside My curves, and a line at the top right says the library is up to date.](docs/help/plain/headphones-page.png)

**Auto EQ.** One panel on the EQ page decides each song's sound: a song with
a saved sound plays it, an album set to a sound plays it on every song, and
anything else plays the sound you picked last. Change the sound while a song
plays and press **Save for this song**; it works for songs from Spotify,
YouTube and the browser too, and their names are never kept. A song's sound
covers the preset and never overwrites your own bands or Tone.
**Smart correction**, inside the same panel, measures what is actually coming
out of your output while the song plays, rather than assuming a target. It
subtracts the rest of the chain as it measures, so it corrects the recording
and the hardware rather than undoing your own tuning, comes in half a decibel
at a time with its curve forming on the graph, and once it stops moving keeps
the correction for that song alone.

**One preamp, computed.** Every layer contributes to a single `Preamp:` line
derived from the real combined response, so adding a preset or a convolution
cannot clip you — and removing one gives the headroom back.

Computing it from the response alone is a worst case, though: it assumes the
music has full-scale energy at the exact frequency where your chain peaks, and
real music never does. So auto-normalize — still the one switch it always was —
also measures what is actually coming out, and reserves what the programme asks
for rather than what the chain could theoretically need. A 6 dB boost at 10 kHz
stops costing 6 dB of volume when the music up there is 30 dB down.

The two halves answer questions neither can answer alone. The arithmetic is a
proof about what happens inside Equalizer APO, so it holds whatever plays and
wherever the volume sits, and it stays underneath as the floor: a cold start, a
silent room or a measurement that is wholly wrong behaves exactly like the
worst case, never like distortion. The measurement covers what happens after,
where Windows applies its own volume and ends the path with a limiter — whether
that fires depends on a number the main process cannot compute. A sample-peak
supervisor holds the output under −0.3 dBFS, which is the limiter's own
documented figure with two tenths of margin. Nothing measured is stored; every
launch starts at the worst case and works up. A clip indicator watches where
the output really clips, not where the chain theoretically could.

**Import what you already have.** An Equalizer APO ParametricEQ or GraphicEQ
file, a FluidEQ profile, or any WAV impulse response. The **Convolution** tab
also carries the AutoEq catalogue itself, searchable by model or by whoever
measured it, so a verified impulse can be fetched and applied without leaving
the app.

![The Convolution page: a searchable library of verified minimum-phase headphone impulse responses from the AutoEq catalogue. A search for HD 65 lists the Sennheiser HD 650 measured by oratory1990, applied to this output, another HD 650 measured by crinacle and the HD 660S2, each a 48 kHz WAV with a Source link and Download & apply. Above the list, the correction applied to this output with Clear and a note that each download matches the rate Windows runs the output at; Import a WAV sits at the top right.](docs/help/plain/convolution-page.png)

**Send a chain to somebody.** A **Config** tab shows the config the engine has
actually got on disk, per output, as the include tree it really is — what each
file holds, which layers are on, and any include pointing at nothing. Every
output also gets one file FluidEQ never rewrites, for the APO commands that have
no interface here. From that tab a whole chain exports to a `.fluideq` file and
imports back onto the output you are listening to.

![The Config page, headed “FluidEQ Engine config” and “what is on disk right now, not what FluidEQ intends”, with a line confirming the FluidEQ Engine is applying this config and a Reload button. A card for every output runs across the top, the headphones in use marked “playing now”. Below them, that output’s include tree with Export chain and Import chain: the device file with its preamp, and under it a generated file for each layer that is on — the EQ’s ten filters and the Tone’s two shelves — each with its filter count, an Edit link and the actual Filter lines it holds, then your own custom file, which is never overwritten.](docs/help/plain/config-page.png)

**One transport, at the foot of every tab.** It follows whichever of FluidEQ's
own players is going — the Library, Karaoke, Online Media — and when none of
them is, it shows what the rest of the computer is playing and names it, with
play, pause, skip and seek reaching that player instead. Where a loaded page
exposes its own Previous, Next, Play and Pause, Online Media uses those rather
than guessing. Only one thing plays at a time: starting a song in the Library
stops the Karaoke stage, and starting either stops Online Media. It will stop
players outside FluidEQ too, if you ask it to. Its volume slider is Windows' own
volume, so it sets the level of everything the computer plays.

**Shrinks to a player.** One switch in the title bar, beside Help, turns the
window into the **Compact player**: one column, the same in every window
colour. The look or scene is at the top with the song over it and the pet
beside it, then the transport, then the EQ page's own sound — the EQ power key,
then Your EQ, the preset and Tone on one line, the bands or the Bass, Mid and
Treble dials under them, and one row of tools as icons with **Auto EQ** at its
right end — and Up next and Playlists at the foot, each folding away when you
want the room. Every menu opens over the player. Music dropped anywhere on it
goes on the end of Up next. It keeps one width, and its height is yours, from
its top edge or its bottom one. It folds to one line, stays on top of other
windows if you ask it to, and the full app and the player each remember their
own size and place. Its volume, like the transport's, is the computer's own.
The same switch brings the full app back on the page you left.

<p align="center"><img src="docs/readme/compact-player.png" alt="The Compact player in its cyan Tint: the Analyzer moving behind the cover of Afterglow Avenue by Velvet Circuit, with the pet beside the song and its level in decibels under the title; the seek bar and the play controls, with play as a large disc, and the look’s name; then the sound row — the EQ power key, Your EQ with its ten bands, the Custom preset and Tone — over the ten band sliders from 31 Hz to 16 kHz with their gains, and a row of tools as icons with Curves, EQ mode and Auto EQ at its end; and at the foot Up next, the songs to come each with its own cover, over the output and a line saying the FluidEQ Engine is on." width="360"></p>

**Watch the sound, however you like to.** The graph measures what is playing
the way studio analysers do: twelve views, from the Analyzer, a spectrogram and
a waterfall to stereo, loudness and phase, the live sound drawn 80 dB deep and
down to 10 Hz, a twelfth of an octave per point, on scales that hold still while
the music moves. Or it draws the music: thirty-three looks in all, every one on
your graphics card at your screen's own refresh rate — a synthwave sunset, a
skyline, a halo, LED and neon bars, glass towers, a horizon of bars — each one
yours to recolour and reshape in a designer that opens on the look you are
using. The stereo output meter has ten looks of its own: bar, segments, LEDs,
fluid, mercury, needle, pulse, stack, flow and centre.

![The graph on its Analyzer with a song playing: the live spectrum as a filled curve from 20 Hz to 20 kHz, its peaks traced above it as a dashed line, and the EQ’s curves on top — the bright line of the bands with a point for each of the fifteen, and the grey and violet curves of the other layers — with the equaliser’s scale on the left, compressed past ±20 dB, the analyser’s 0 to −80 dB on the right, and the Live and Peak key in the corner.](docs/readme/graph-analyzer.jpg)

![Four of the graph's looks, each under the EQ's curves with its name in the corner: Halo, a ring of rays round a glowing disc, each ray as long as its band is loud; Glass towers, a row of lit glass columns with their peaks floating above them; Horizon, tall bars standing on their own reflection; and LED wall, the spectrum as a wall of glowing dots.](docs/graph-looks.jpg)

**Plays in two places at once.** A second output mirrors what you are hearing to
any number of other devices, with a level for each, and nothing to install.
Game/Video starts with about 30 ms in reserve and catches up after a hiccup;
Music starts with about 100 ms for smoother playback. Actual delay also depends
on the devices. On Windows the mirror captures audio before endpoint EQ, so
each output applies only its own APO profile. The profile picker below each
enabled second output shows that device's saved profiles and applies a selection
there without switching the main output. Mirroring runs only while FluidEQ is
open. Switching the main output stops the old mirrors before the change.

<p align="center"><img src="docs/help/plain/sound-panel.png" alt="The right side of the window. At the top, Output: the headphones the sound is following, marked Active, and their profiles — Music, which is on, Films and Late night — with New profile, Restore and Update, and a note that edits save to the profile that is on. Under it, Second output: the One player at a time switch and the speakers playing beside the headphones with a sound of their own. At the foot, Driver type, here No compensation." width="300"></p>

**Plays one headset from every computer on the desk.** The **Share Audio** tab
lets your gaming PC, your work laptop and the media box all play into the one
headset you are wearing: over your own network, losslessly, encrypted, and
through the EQ you already tuned on the computer the headset is plugged into.
One computer creates a connection code, the others paste it, and nothing is
installed and nothing leaves your network.

![The Share Audio tab, headed “Share audio between your computers”, for a group of four: Your mix down the left, with a slider for each computer you hear and the output it plays through; beside it the whole group — this computer sharing what it plays, one offline, and two that send and receive — each with the song it is playing drawn as it plays, its Receive and Send switches and the lag either way. The group stays on the private network, lossless and encrypted, with Add computer at the top right.](docs/help/plain/share-page.png)

**Shapes your microphone, in every app.** The **Mic** tab works on the
microphone itself on the FluidEQ Engine, so every app that uses it — a call, a
stream, a game's chat — hears the result. Nine stages, each with presets of its
own: Low cut with a pop guard, Noise cancelling, Gate, Voice level, which brings
your voice to one steady level without lifting the room between words,
De-esser, EQ, Compressor, Limiter and Reverb. Profiles start you off for
streaming, podcasts, game chat, singing, broadcast, a noisy room and meetings,
and each microphone keeps its own settings. The microphone's own maker effects
are listed too, and can come off with one Windows permission and go back
exactly as they were.

![The Mic tab on a USB microphone with the Streaming profile, live in every app. Down the left, Mic processing and its nine stages in order — Low cut, Noise cancelling, Gate, Voice level, De-esser, EQ, Compressor, Reverb and Limiter — each with its switch and the delay it adds, and Mic's own effects at the foot. Along the top, your voice drawn as it arrives, what others hear over it and where the gate closes. The EQ stage is open: its preset, character, oversampling, treble, engine and phase choices, four bands drawn as a curve from 30 Hz to 10 kHz, and under it the selected band's threshold, shape, frequency, gain and width.](docs/help/plain/mic-page.png)

**12 interface languages.** English, 简体中文, 繁體中文, हिन्दी, Español, Français,
Português, Русский, 日本語, 한국어, Deutsch, Italiano.
The installer offers a language too, preselecting your Windows one, and the app
does the same on first run. Change it any time from the actions menu. Every
label, hint, error and tooltip is translated, and a test fails the build if a
locale falls behind English. Right-to-left languages are deliberately absent:
the layout has never been mirrored, and a broken Arabic is worse than none.

**A guide inside the app.** F1 opens a user guide from anywhere, searched the
way you would ask a friend — "no sound", "limiter", "wallpaper" — in any of the
supported languages, forgiving typos and plurals. The best chapter comes first,
and every control on its pictures is numbered like a printed manual, with the one
you asked about ringed. An English edition is in [docs/USER-GUIDE.md](docs/USER-GUIDE.md).

**Updates itself, from wherever it came from.** The build published here checks
GitHub for a new version, downloads it in the background and offers to restart.
A signed build checks its own address instead and never this repository, since
signed installers are not published here. Whichever it is was decided when the
build was made and is compiled into it, and each verifies what it downloaded —
so an installer that ended up on the wrong side is refused rather than run. A
build you made yourself does not update. Being offline is not an error and says
nothing. After updating, a **What's new** tour shows what changed; it is in
the Help menu any time.

**Reopens where you left it.** Size, position and maximized state are
remembered. The position is only reused if a display still covers it, so
unplugging a second monitor cannot strand the window somewhere you cannot
reach it.

**Closing the window does not stop it.** FluidEQ carries on in the notification
area, because a window you tidied away is not a reason to stop equalising the
machine. Its tray icon reopens the window, carries a badge when an update is
waiting, and its menu installs that update, checks for one, or quits for real.
A Windows shutdown, a session logout and the installer all still end it
properly. Only one copy runs at a time — two would both write the same Equalizer
APO config and spend the session undoing each other.

**Plays something to tune against.** An **Online Media** tab opens a small set of
music and video sites — YouTube, YouTube Music, Bandcamp, Twitch and Suno — in a
window inside the app, so a track can be playing while the spectrum moves
underneath it and a band is dragged. It is not a browser: it goes to those sites
and nowhere else, and it saves a file only when a site offers one and you choose
where it goes.

![The Online Media tab on YouTube: the sites down the left — YouTube, YouTube Music, Bandcamp, Twitch and Suno — with your recent searches under them, and Match FluidEQ’s colours and Sign out of all sites at the foot; along the top, FluidEQ’s own back, forward, reload and search bar, and the site itself filling the rest, here playing a video.](docs/help/plain/online-page.png)

You can sign in, and it remembers you next time. Its cookies live in a store of
its own that no other part of FluidEQ reads, encrypted at rest by Windows the
same way any browser profile on the machine is, and one button in its toolbar
throws the whole lot away — every cookie, sign-in and cached page — in a single
press. Sign-in through a Google account may be refused; Google decides for itself
whether it will complete one inside an embedded view, and often will not.

FluidEQ is not affiliated with, endorsed by, or connected to any of those sites.
They are opened as they are, in an ordinary Chromium window; the app neither
hosts, stores, copies nor redistributes anything from them. Whoever uses it is
responsible for keeping to each site's own terms of service.

**Play what is already on the machine.** A **Library** tab reads the folders you
add — MP3, WAV, OGG, FLAC, M4A, Opus, AAC and more, plus video — and browses them
by album, artist, genre, song, folder or video, as a dense sortable list, a grid
of covers, or a Cover Flow you sweep through. Folders read either as the tree they
actually sit in, which is how you see that thirty of your forty albums live in
one place, or as every folder at once, which is the one to use when you would
rather find than browse. Everything in a folder appears the moment you add
it, titled from the filename and grouped by the folder it sits in; the scan then
fills in the real tags, cover art and durations behind it, so a large library is
usable while it is still being read rather than blank until it finishes.

![The Library on its Albums shelf, as a grid of covers with each album’s artist, year and song count. Down the left, the shelves — Albums, Artists, Genres, Songs, Folders, Videos — and your playlists, with Add folder and Your folders at the foot; along the top, back and forward, the search box, Details, Grid and Cover Flow, the sort order and Up next. A line at the foot counts the songs, the hours and the albums and says the Library is up to date.](docs/help/plain/library-page.png)

Cover art comes from the file's own tags, or a `cover.jpg` beside it, or a tile
drawn from the album's name — nothing is fetched from the internet, and no album
name leaves the machine. A track in a format Chromium cannot decode says so
rather than failing silently; a folder on a drive that is not plugged in keeps
its songs and dims them rather than losing them; and an album that does not
account for every file in its folder lists the rest underneath it instead of
hiding them.

![An album opened in the Library: Neon Weather, with its artwork, title, artist, year, song count, length and format, Fix tags, Play, Shuffle, Add to up next, Show in Explorer and the album’s own sound, a box to filter its songs, and the songs as a table of title, artist, format, plays and time, the one playing marked.](docs/help/plain/library-record.png)

Playback carries on while you look at any other tab, with a transport at the
foot of the window. **Lyrics as the song plays:** the Lyrics tab beside Up next
shows a song's words from its tags or a lyrics file beside it, timed lines lit
word by word, and a press on a line plays from there. Lyrics can be looked up
on LRCLIB, Genius or Musixmatch in your own browser and brought back in any
common timed format, and **Open in Karaoke** takes the song to the stage.

<p align="center"><img src="docs/help/plain/library-lyrics.png" alt="The Library's right pane on its Lyrics tab, twice. On the left, Afterglow Avenue by Velvet Circuit from the album Neon Weather, its words scrolling with the line being sung lit word by word — “Hold the light” bright, “before it fades” still to come — the lines around it dimmed, and at the foot the file they came from with Open in Karaoke and Find other lyrics. On the right, Find other lyrics: LRCLIB, Genius and Musixmatch, each opened in the browser with the song's artist and title as the search, and Import lyrics and Paste to keep them with the song." width="560"></p>

**Sing over what you already own.** A **Karaoke** tab turns your own files into
a stage. Open a song or add a folder — MP3, WAV, OGG, FLAC or M4A, with lyrics
from an `.lrc`, an enhanced `.lrc` for word timing, or an UltraStar `.txt` for
syllables and real target notes — and files sharing a name pair themselves into
a playlist. The words follow the audio's own clock rather than a timer, so a
long song cannot drift away from them. A microphone you pick and switch on
yourself draws your pitch live, named as a note and marked high, in tune or low,
against the song's target notes where the file genuinely carries them and
against nothing invented where it does not. It names the chord under the
playhead and the one coming next, collects the places you sang high, low or
missed so you can jump back to one and be counted in, and goes full screen with
the controls fading out of the way. Nothing is recorded, nothing is sent
anywhere, and no music ships with it — the songs are your own, and the
instrumental is either one you already have or one the Karaoke Maker splits out
of the song itself.

![The Karaoke tab mid-song: the song’s name over Pitch, Chords and the stage’s backgrounds; the current line large and lit in the middle as it is sung, with the lines around it dimmed; the chord now and the ones coming; and along the foot the pitch lane — the song’s notes as labelled bars, your own voice traced over them and graded as you sing — with each line’s score and the running total.](docs/help/plain/karaoke-stage.png)

**And make the file when the song does not have one.** The **Karaoke Maker**
builds one out of a song and nothing else. It can split that song into two
tracks first, here on your machine with no service involved: the backing track
is the instrumental to sing over, and the isolated voice is what the transcriber
and the melody detector read instead of a full mix — reading the words off the
audio requires it. Both stems follow the same transport with a level each, save
as WAV or MP3, and are kept with the project. It is a model listening to a
finished mix rather than the studio's own multitrack, so it gives you a good
separation and not a clean one; it takes well under a minute on a machine with a
usable GPU, and about six without. The words can be transcribed from the
audio or pasted in and kept. The timing is recorded by ear — play the track, mark
each line as it begins and ends, then mark individual words where a line needs
that detail, nudging any mark earlier or later instead of doing it again. The
melody is read off the recording into notes you can hear, split, delete, retune
or add to by hand. There is a counted-in preview, undo and redo throughout, and
what comes out either goes straight to the player or saves as a project to
return to.

![The Karaoke Maker with a song open: its tools along the top beside the song’s name and Use in player; under them the song’s waveform, the words laid out in staggered rows over the pitch grid where the melody sits as labelled note blocks; the song position with a scrubber over the whole track and Follow lyrics; and a live preview that draws the stage as the player will, above a count of the notes and words adjusted and pending, the artist field, and a box confirming there is permission to use and export this audio and these lyrics.](docs/help/plain/maker-editor.png)

**Shape the sound with a studio rack.** A **DSP** tab adds a rack of twelve
stages — Normalizer, Denoise, De-esser, Exciter, Bass Forge, Equaliser, Bass
Punch, Dimension, Room, Dynamics, Maximizer and Master — with a crossfade between Library
tracks beside them. The order the sound takes through them is fixed, because it is the order
the arithmetic makes sense in; the Room, listed after Dimension, runs just ahead
of it. Every stage starts off except the Normalizer, whose True Peak mode only
ever turns a hot record down, and every one of them draws what it is actually
doing while it works rather than what it was asked to do.

Where it runs depends on the engine. Under the FluidEQ Engine it runs on
everything the computer plays, every app through the same chain. Under
Equalizer APO it stops at the app's own edge: it applies to tracks played in the
Library and changes nothing about Spotify, YouTube or anything else on the
machine — that is what the equaliser and its per-output profiles are for, and
they are untouched by it. The DSP tab says so at the top of its own page.

| Stage                  | What it does                                                                                                                                                                                         |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Normalizer             | Measures a Library track whole, then applies one stereo-linked gain before anything colours it, so nothing pumps. Live sound it levels song by song, and remembers the songs it has heard.           |
| Denoise                | Finds the noise floor and the mains hum that are really there rather than assuming them, draws the floor it is subtracting while it subtracts it, and repairs clicks without eating percussion.      |
| Exciter                | Harmonics that were never in the signal — even orders for body, odd for air — over three bands you place, plus Organic for density and Timing, which sharpens attacks and adds no harmonics at all.  |
| Bass Forge, Bass Punch | Forge synthesises the missing fundamental for speakers that cannot reach it. Punch works on time instead of frequency: the fifteen milliseconds of attack no filter can get at.                      |
| Equaliser              | Six to thirty-one bands, drawn as the filters actually respond. Serial or parallel, minimum or linear phase, stereo, mid or sides, up to 4× oversampling, dynamic bands, and over a hundred presets. |
| Room                   | Surround on headphones: every channel becomes a speaker around your head, heard through a measured head and the walls of a room. Twenty-four rooms to start from, all of it free.                    |
| Dimension, Maximizer   | A widener that works per band and can never change what a mono listener hears, and a maximizer that raises the level without letting peaks past the ceiling, showing how much it holds down.         |
| Master                 | A destination rather than a number — Streaming, Podcast, Audiobook, Broadcast, Cinema, CD, Vinyl, Club, Reference — each setting the loudness target and ceiling delivery really uses.               |

![The Denoise stage of the DSP tab: what it repairs — hiss, mains hum, clicks and a neural voice cleaner, measured from the track itself rather than guessed — over a graph of the output, the noise floor, the hiss reduction applied, the hum and the click repairs, each as its own line. Under it, the source analysis, Scanned or Adaptive with Rescan, and what it found: the noise floor, the hum at 50 Hz and the clicks a minute. Below those, four panels with their own switches — hiss with its amount, reduction limit, sensitivity and smoothing; hum with Auto, 50 Hz or 60 Hz and its harmonics, depth and width; clicks with a sensitivity and a longest repair; and the voice cleaner — over readouts of what is being reduced, repaired and dropped. The stage’s preset picker sits at the top left, Isolate and On at the top right.](docs/help/plain/dsp-denoise.png)

Anything that adds level can hand it back: gain match takes the makeup off again
so switching a stage on and off compares the sound rather than the volume, and
Isolate on the stages that have it plays only what is being removed or added,
which is the only honest way to judge one. A whole rack saves, names and exports
as a chain file of its own, distinct from an EQ curve, with per-stage profiles
and a crossfade curve you draw beside it.

The chain is C++, the same code wherever it runs: inside Windows' audio service
under the FluidEQ Engine, and for the Library in a process of its own, named
`FluidEQ-DSP` so a task list says something, which ends when the app does
however the app ended. If that process cannot start, Library playback carries
on: under the FluidEQ Engine the engine's rack takes it, and under Equalizer APO
it plays unchanged, with every stage visibly disabled and the app saying why —
there is no second implementation waiting to drift away from it.

![The DSP tab on the Pop chain, with its arrows, About, Reset, Save, Export and Import beside the picker, and All channels and the rack’s On switch at the top right. Down the left, the stages in their fixed order, each with its own switch — Normalizer under Source level; Denoise, De-esser, Exciter, Bass Forge, Equaliser, Bass Punch, Dimension, Room, Dynamics, Maximizer and Master under Filters — and Crossfade under the playback options. The Maximizer is open: the reduction it applies over the last six seconds against its ceiling, and its Drive, Ceiling, Look-ahead and Release.](docs/help/plain/dsp-overview.png)

**Dynamics draws each band's curve.** Lows, middle and highs each get a
transfer curve — what comes in against what goes out — with the band's level
riding it live as the music plays, a lift under one point and a hold over
another, and the points dragged to shape it. It lifts what is quiet and holds
what is loud, so a whisper and an explosion meet in the middle, and it adds no
delay.

![The DSP rack's Dynamics stage, switched on: three graphs side by side — Lows under 150 Hz, Middle from 150 Hz to 4 kHz and Highs over 4 kHz — each drawing what comes in against what goes out, shaded where the band is lifted and hatched where it is held down, with two points to drag and a dot for the band's level now. Under each graph, where the lift starts and the hold begins, their ratios and how much the lift may add; at the foot, Timing and level, with Attack, Release, Make-up and Mix.](docs/help/plain/dsp-dynamics.png)

**Sit in the Room.** The Room turns headphones into a listening room, every
channel a speaker standing around you, heard through a measured head and the
walls of a room: stereo becomes two speakers in front of you, or fills the room
if you ask; a 5.1 film is five speakers and the sub; a 7.1 game the whole ring.
Twenty-four rooms to start from — eleven classics and thirteen new ones, each
told apart by measurement — under Featured, Classic rooms and your own, and
everything a room is made of is on its page: where each speaker stands, how far,
its level, the walls, the space and the bass management. A listening test picks
the head that puts sounds in front of you, by ear, in five pairs. All of it is
free.

![The Room stage of the DSP tab on Game World, folding a 7.1 stream into a full room. On the left, the room drawn from above: your head in the middle and the seven speakers and the sub around it, 1.6 m away in a room 5 m wide. Beside it, a pane to pick a speaker and change its settings; Make it yours, with Space, Ambience and Distance; Room character, with Size, Walls, Tail length and Tail tone and a switch to keep the speakers’ positions; Bass and centre, to the sub or full range, with the crossover and the centre and sub levels; Stereo source, Front stage or Fill the room; and Your head, Small, Medium or Large, with Start the listening test.](docs/help/plain/dsp-room.png)

**Local, and no account needed to use it.** No cloud processing, no telemetry,
no analytics, no proprietary driver, no virtual audio device. Your audio never leaves the
machine, except to another computer of yours when you share it with Share
Audio, over your own network and encrypted. Signing in is optional and changes
none of that — the equaliser, the rack, the library and the players neither
know nor care whether you have. Four downloads are worth naming, because being
caught out by one of them later is worse than the download itself: asking the
Karaoke Maker to transcribe lyrics fetches a speech-recognition model (about
570 MB where your graphics card can run it, about 1.1 GB where it cannot),
asking it to read a melody fetches a 361 MB pitch model, asking it to split a
song into voice and backing fetches a 700 MB separation model, and switching on
the Denoise stage's voice cleaner fetches an 11 MB model. Each comes down once,
on your press rather than at launch, and the Maker lists what is on disk and
what is in memory with a button to give the memory back. Your audio is not part
of any of those requests — the separation, the transcription, the timing, the
melody analysis and the voice cleaning all run on your machine. Pasting the
words in skips the first, bringing your own instrumental skips the third, and a
song you time by ear fetches nothing at all.

## Visualizers: scenes that are yours for good

A tab of its own that keeps FluidEQ growing. The equaliser, the DSP rack, the
Room, the Library, Karaoke and the players stay free, as they always have been;
what is sold is scenes. There is no subscription: a scene costs one credit and
stays yours, on every computer you sign in to, with every new version its maker
publishes. Credits come in packs paid once, nothing renews, and a confirmed
account gets three to start.

- **Visualizers.** Living scenes — mountains under the stars, curtains of
  aurora, a neon city, real 3D worlds — drawn on your graphics card under your
  EQ curves, where the bass, the beat and the treble each move something
  different. A gallery holds FluidEQ's own and the ones members publish, and
  anyone signed in can watch any of them for ten seconds before getting it.
- **The Studio.** Describe a scene, open its folder in your own AI assistant,
  and every file it saves plays on the Studio's stage at once, beside meters of
  what the scene hears of your song. It is free for every account. A scene you
  publish is reviewed before it reaches the gallery, and once it is approved it
  plays free for you everywhere. Every two sales of it — a member getting it
  with a credit they paid for — earn you a credit for anyone else's scene,
  FluidEQ's included.
- **Your desktop and your desk.** A scene of yours can play behind your
  desktop icons, a different one on every monitor, pausing while windows cover
  it, while the computer is locked and on battery; and your RGB keyboard,
  mouse, headset and stand can take its colours and rhythm through Windows
  Dynamic Lighting and Razer Chroma (in beta).

Paying happens in your browser, on Stripe, and the app never sees a card. The
terms, under Account in the app, say in plain words what your account sends to
FluidEQ's server and what is kept — never your audio, what you play, your EQ or
your devices.

![A scene’s page in the Scenes gallery: Neon City, a skyline of neon towers in violet and cyan under a full moon, reflected in the water in front of it, playing on your music, with its category, its maker FluidEQ, its version and its likes beside it, and Play on the graph, Set as desktop background and Open in Studio under them. Under it, more by FluidEQ: Bloom, a lotus of glowing petals; Chrome, a mirrored sphere on a ring of light; Aurora; and Alpine, violet peaks under a starry sky.](docs/help/plain/gallery-scene.png)

![The Studio with a project, Northern Lake, on its stage: green aurora over dark mountains and a lake. Above it, the project picker, the version that is in the gallery, and Play on the graph, Add to my looks and Publish. Under the stage, the Tune, Code, Performance and What it hears now tabs, here on What it hears now: your music or a test signal driving the preview, and the level, bass, mids, treble, voice, balance and width it hears, a spectrum and its rhythm. Down the right, Make with AI: the conversation that made the aurora swell with the bass, with the picture Claude looked at and the version it made.](docs/help/plain/studio-bench.png)

## The config is the source of truth

FluidEQ used to keep its own copy of the state and write the Equalizer APO
config from it. That is backwards whenever anything else touches that config — a
hand edit, another tool, an APO reinstall, a restore from backup — because the
file is what you are hearing and the app's copy is only what it last believed.
On startup the file wins.

This used to be hedged, and the hedge is most of why the config is split into
one file per layer. A preset, a driver correction and a Smart correction curve all
reached APO as ordinary `Filter N:` lines with nothing marking them as layers, so
reading a config back would have turned every one of them into hand-placed bands
— the pickers reading "none" while the sound was unchanged, and the next edit
writing the layers in again on top of their own flattened copies. The only safe
answer was to refuse to read anything at all whenever a layer was live.

An `Include:` naming a file answers the question the text never could. Startup
adopts the bands and leaves the layers alone, and it learns which layers you had
switched off from which includes are missing. The old refusal is kept exactly
where it still applies: a flat config — an older FluidEQ's, a hand-written one,
another tool's — attributes nothing, and there nothing is adopted.

| Owned by the APO config                                                                          | Owned by the profile                                                            |
| ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------- |
| Bands, preamp, GraphicEQ points, which impulse response is loaded, which layers are switched off | Which preset, which driver profile, which headphone reference, the profile name |

Nothing in the second column is audible on its own. Everything in the first
column is.

## How device switching works

FluidEQ writes one `Device:` block per assigned output into its own config file,
which the chosen engine includes. Because it accumulates every block whose device
matches, the block for the output you are listening on is the one that applies.
Each block names a file of its own:

```text
# Neutral fallback for every output without an attached profile.
Device: all
Channel: all

# Headphones -> Sony XM5 · Music
Device: {HEADPHONE-ENDPOINT-GUID}
Channel: all
Include: fluideq-device-8f2a1c9b4d70.txt
```

The device's own file states the impulse response, includes one file per layer
in the order APO applies them, and ends with the single computed preamp — and
then your own file, which FluidEQ creates once and never writes again:

```text
# Headphones -> Sony XM5 · Music
Convolution: fluideq-convolution-8f2a1c9b4d70.wav
Include: fluideq-8f2a1c9b4d70-driver.txt
Include: fluideq-8f2a1c9b4d70-headphone.txt
Include: fluideq-8f2a1c9b4d70-eq.txt
Include: fluideq-8f2a1c9b4d70-preset.txt
Include: fluideq-8f2a1c9b4d70-smart.txt
Preamp: -6.4 dB
Include: fluideq-8f2a1c9b4d70-custom.txt
```

A layer that is switched off is an `Include:` that is not written. The name in
the middle is a digest of the Windows endpoint id, so an output's files are
findable again rather than accumulating a fresh set every launch.

No virtual output device and no kernel driver.

## Audio engine

FluidEQ runs on either of two engines, chosen once during install and
changeable any time from the engine card at the top of the actions menu. The
**FluidEQ Engine** is FluidEQ's own audio processing engine: it sits after
your sound card's own effects, so the manufacturer's panel and its own
effects keep working, and switching to it needs no reboot — one Windows
permission prompt while audio catches up. **Equalizer APO** is the classic
third-party engine this project has carried since the start: it runs custom
APO commands, Peace and VST plugins, but it takes over your sound card's
effects slot and needs a restart after install.

The FluidEQ Engine installs to `%ProgramFiles%\FluidEQ Engine` and keeps its
configuration in `%ProgramData%\FluidEQ\engine\config`, the file FluidEQ
writes and the engine reads back. Windows will not load an unsigned audio
effect at all until something clears `DisableProtectedAudioDG` in the
registry — the same switch Equalizer APO has always flipped — so the FluidEQ
Engine sets it too, and leaves it set on removal in case another effect on
the machine still needs it. It needs Windows 10 version 1803 or later.

Under the FluidEQ Engine, the DSP rack runs for the whole PC rather than only
what the Library plays — every app's sound goes through the same chain.
Two limits still apply: Denoise's neural voice cleaner still only works on
Library tracks, and switching the parametric Equaliser to linear phase adds
about 171 ms of delay. The EQ and DSP pages show the delay FluidEQ adds, broken
down by the effects that add it, and **Game mode**, which the Gaming presets
turn on, cuts it for aim and for voice chat by giving up whatever is only there
for comfort.

**EQ mode → Phase** offers independent **Minimum** and **Linear** processing
for **Your EQ** and **Curves** with FluidEQ Engine 1.6 or later. Minimum is
the default and keeps the original parametric filters. Linear preserves their
tuning within a checked tolerance, but adds about 350 ms at 48/96 kHz — once,
however many groups are set to it, because they share one filter and one delay
— and can ring before sharp transients. If a correction is too
narrow for the bounded linear filter, the original filters stay active and the
app reports it rather than silently reshaping the correction. Smoothing remains
independent. These phase choices apply across the FluidEQ Engine's outputs;
they do not change the DSP rack, imported convolution impulses or Equalizer APO.
Changing parametric phase while audio plays changes its delay: entering Linear
can briefly repeat part of the sound; returning to Minimum can skip ahead.
The engine crossfades the handover, but does not time-stretch the music or add
permanent delay to Minimum just to hide that change. Switch during a pause
when an uninterrupted passage matters.

Your EQ applies only while FluidEQ is running. Closing the window keeps
FluidEQ running in the tray, and the EQ with it; **Quit** from the tray icon
turns every output back to flat — the DSP rack included — and the next launch
puts your settings back. Shutting down or signing out of Windows does the same.
Under the FluidEQ Engine that holds even when FluidEQ is ended from Task
Manager or crashes: the engine notices FluidEQ has gone and passes the sound
through untouched until it is back.
Uninstalling FluidEQ turns its EQ off in both engines, including an Equalizer
APO you choose to keep.

To remove the FluidEQ Engine, uninstall FluidEQ — its uninstaller takes the
engine out with it. To remove just the engine without uninstalling FluidEQ,
run `FluidEQ-Engine-Setup.exe uninstall` from the `resources\native` folder
inside FluidEQ's install directory.

## Getting started

### Ubuntu and Debian (amd64)

Add FluidEQ's signed apt repository once. The Linux release publisher also
puts this same block in the GitHub release notes and the website's Linux
download instructions. It becomes available with the first apt release,
2.3.0; earlier GitHub installers keep the same settings folder.

<!-- FLUIDEQ_APT_SETUP_START -->

```bash
sudo apt install -y ca-certificates curl
tmp=$(mktemp -d)
curl --fail --location https://fluideq.com/apt/fluideq-archive-keyring.gpg -o "$tmp/fluideq-archive-keyring.gpg"
printf '%s\n' 'Types: deb' 'URIs: https://fluideq.com/apt' 'Suites: stable' 'Components: main' 'Architectures: amd64' 'Signed-By: /usr/share/keyrings/fluideq-archive-keyring.gpg' > "$tmp/fluideq.sources"
sudo install -m 0644 "$tmp/fluideq-archive-keyring.gpg" /usr/share/keyrings/fluideq-archive-keyring.gpg.tmp
sudo mv /usr/share/keyrings/fluideq-archive-keyring.gpg.tmp /usr/share/keyrings/fluideq-archive-keyring.gpg
sudo install -m 0644 "$tmp/fluideq.sources" /etc/apt/sources.list.d/fluideq.sources.tmp
sudo mv /etc/apt/sources.list.d/fluideq.sources.tmp /etc/apt/sources.list.d/fluideq.sources
rm -r "$tmp"
sudo apt update && sudo apt install fluideq
```

<!-- FLUIDEQ_APT_SETUP_END -->

After setup, `sudo apt upgrade` installs new Linux releases. Both apt and the
in-app updater use the same signed-release `.deb`; neither automatically
downgrades an installed package. Existing `~/.config/fluideq-app` settings are
preserved. Explicit downgrades remain available with
`sudo apt install fluideq=<version> --allow-downgrades`.

See [Linux apt publishing](docs/linux-apt.md) for signing, release publishing
and repository recovery. AppImage users can continue using in-app updates.

### Windows

1. Download the installer from
   [Releases](https://github.com/StartSWest/FluidEQ/releases) and run it.
2. Choose an engine when asked — the FluidEQ Engine or Equalizer APO, see
   [Audio engine](#audio-engine) above. Nothing is downloaded and there is no
   second website to visit; both installers are carried inside FluidEQ's own.
   Picking Equalizer APO opens its own setup so you can tick every output you
   want FluidEQ to manage; reboot when it asks. Already have Equalizer APO
   installed? It is left completely alone.
3. Pick your output at the top right, then tune.

That is the whole setup. Nothing needs saving — every edit attaches itself to
the current output automatically. Every output keeps at least one profile, and
you only need more if you want several tunings for the same device. Rename one
with the pencil on its row.

> Windows SmartScreen may hold the installer on first run, and again on an
> update. Choose **More info → Run anyway**, or build it yourself from source
> below.

## Known limitations

- **SmartScreen warns.** On install, and on updates.
- **Windows only.** Both audio engines are Windows-specific and there is no
  equivalent to target elsewhere. On other platforms FluidEQ starts with two
  demonstration endpoints so the UI can be developed, and touches nothing.
  The native DSP host builds on every platform but only has a real audio
  backend on Windows, so `pnpm build` needs Visual Studio 2022 there and the
  media player, Karaoke and Share Audio are Windows features.
- **No right-to-left languages.** See above — the layout has not been mirrored.

## Where things live

| Path            | What is in it                                                                                                                                                                                           |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/common/`   | Pure logic, no Electron: filter maths, the APO text reader and writer, preset and driver profiles, translations, validation.                                                                            |
| `src/main/`     | Electron main. `flush.ts` renders the chain, `deviceProfiles.ts` lays it out as files and writes them, `apoConfigReader.ts` reads it back, `ipc/` and `main.ts` own the IPC surface and the live state. |
| `src/renderer/` | React. `FluidEqContext` holds the live EQ, `I18nContext` holds the language.                                                                                                                            |
| `native/`       | The C++ audio engine: `dsp-core` is the chain itself, `dsp-host` the executable that runs it in a process of its own, `remote-audio-capture` the Share Audio capture binary. Built with CMake.          |
| `.erb/scripts/` | Every build, check, smoke-test and packaging script.                                                                                                                                                    |
| `docs/`         | [ARCHITECTURE.md](docs/ARCHITECTURE.md), the generated user guide, design briefs and specs, and dated QA snapshots under `docs/qa/`.                                                                    |
| `CHANGELOG.md`  | The release notes, which the app opens from its **What's new** tour.                                                                                                                                    |
| `CLAUDE.md`     | Instructions for coding agents; `AGENTS.md` points at it.                                                                                                                                               |

## Supporting the work

Nothing here is tracked. No telemetry, no analytics, and no account is
required — signing in is optional, and nothing that shapes the sound is gated
behind it.

**This is one person's work — mine, Ivan Carmenates Garcia — built with a lot of love
and an unreasonable amount of attention to detail.** Every panel was drawn by
hand and argued over: how the response curve reads at a glance, the way a menu
unfolds, what a knob does when you drag it slowly, which words go on a button,
whether a chip should truncate its label or its value. Nothing here is a stock
component with a theme painted on top. The parts you are not supposed to notice
are the parts that took the longest.

If it earned a place in your setup, a contribution funds the time that keeps it
maintained and the next ideas out of the same workshop.

<a href="https://buymeacoffee.com/startswest"><img src="assets/support-qr.png" alt="QR code for the FluidEQ Buy Me a Coffee page" width="200" align="left" hspace="20"></a>

**[buymeacoffee.com/startswest](https://buymeacoffee.com/startswest)**

A one-off tip, no account needed. Click the link, or scan the code with your
phone.

<br clear="left">

<a href="https://github.com/sponsors/StartSWest"><img src="assets/support-sponsors-qr.png" alt="QR code for Ivan Carmenates Garcia's GitHub Sponsors page" width="200" align="left" hspace="20"></a>

**[github.com/sponsors/StartSWest](https://github.com/sponsors/StartSWest)**

Monthly or one-off, through your GitHub account. Click the link, or scan the
code with your phone.

Prefer to contribute time? Issues and pull requests are just as welcome — see
[CONTRIBUTING.md](CONTRIBUTING.md).

<br clear="left">

There is also a game hidden in that panel. Tap the pet or press space on the
beat of whatever you are playing — it reads the real percussion out of your own
audio, so it is your music you are playing along to — and share your score as a
card when you are proud of it. **Rainbow mode**, which it used to unlock, is
simply a switch in 2.0, on from the start.

## Development

### Requirements

- Windows 10 or 11
- [Node.js](https://nodejs.org/) 22+ and pnpm
- Visual Studio 2022 with **Desktop development with C++**
- Equalizer APO, for real system-audio integration

### Run it

```powershell
git clone https://github.com/StartSWest/FluidEQ.git
cd FluidEQ
pnpm install
pnpm dev
```

`pnpm dev` compiles the native code first, the FluidEQ Engine included. When
the engine is installed on the machine and the build changed it, `pnpm dev`
installs the new build over it — Windows asks for permission, and audio
restarts for a few seconds — because Windows only ever runs the installed copy.

Only one FluidEQ runs at a time, development or installed: a second launch
hands over to the window already open.

On non-Windows systems FluidEQ exposes two demonstration endpoints, so the UI
and the device-assignment flow can be worked on without touching system audio.

### Commands

```powershell
pnpm typecheck
pnpm typecheck:styles
pnpm typecheck:encoding
pnpm lint
pnpm build            # native host first, then main and renderer bundles
pnpm test             # unit tests, then the native smoke tests
pnpm test:cucumber    # not part of pnpm test
pnpm package
```

Jest refuses to start without a build, so `pnpm build` always comes before
`pnpm test`.

`pnpm package` builds an installer into `release/build`, which is what you want
for checking a change end to end on a real machine. It is unsigned and has no
updater: only a release build updates itself.

`pnpm package:signed` builds the release: the signed installer and
`release/build/signed.yml`, the feed signed copies read from the public GitHub
releases (`src/common/updateChannel.ts`). It refuses to run unless its whole
configuration is present, so it cannot quietly produce an unsigned one.

`pnpm package:bridge` builds the one unsigned `<version>-bridge` that carries
copies of 2.4.x — which accept only an unsigned installer, from `latest.yml` —
onto the signed line; it needs only `FLUIDEQ_SIGN_PUBLISHER`, the publisher it
hands over to. Both scripts sign their feed with the update feed key, and every
installed copy refuses an update whose feed is not signed with a key it trusts
(`src/main/updateFeedSignature.ts`).
The key pair is made once with `pnpm update-feed-keys`, which writes the public
half into the source and keeps the private half encrypted for your Windows
account, outside the project (`%APPDATA%/FluidEQ Release`) — never in `.env`,
whose values are public, and signing refuses to run while `.env` holds one.
`pnpm update-feed-key copy` puts the key on the clipboard, kept out of
clipboard history, to store in a password manager; `pnpm update-feed-key import`
brings it onto another machine from the clipboard; `pnpm update-feed-key check`
says whether this machine can sign. Without the key, no installed copy can be
updated.

The version lives in both `package.json` and `release/app/package.json` and the
two must agree, or the artifact is named after the wrong one.

### Build-time configuration

Copy `.env.example` to `.env` to set the contribution links. Every value in it
is inlined into the renderer bundle and is therefore public by construction —
the file says so at the top, at length, because that is exactly the kind of
thing people get wrong once.

**No payment key is in the app or in this repository, and none may be.**
Payments are made on the payment provider's own page in the browser. The
checkout is created by FluidEQ's server for the signed-in account, which holds
the provider's secret key and webhook signing secret as server-side secrets;
the app only opens the page the server hands back and reads the result from
the server afterwards. The server's address and its public (anon) key are the
only service values a build carries, and both are meant to be public: what an
account may read or change is enforced by the server, never by the app.

## Where this came from

FluidEQ is designed, written and maintained by Ivan Carmenates Garcia. It began
as a fork of [AQUA](https://github.com/h39s/AQUA), which gave it a foundation:
an Electron and React shell, Equalizer APO integration, filter controls, presets
and a response graph. That foundation is credited here with thanks.

Roughly a tenth of the source is still theirs, and the rest is new work. What
remains is mostly plumbing — a number input, a spinner, part of the IPC
scaffold. Everything below was written for FluidEQ, and it is essentially all of
what you interact with.

**Sound**

- **Automatic per-output profiles.** Tune once and the tuning attaches itself to
  the Windows endpoint you were listening on, by stable GUID rather than by
  display name. Switch outputs and the right sound follows, with no save step.
  This is the idea the whole app is built around.
- **Driver-type compensation.** Twelve profiles for the kind of transducer you
  are actually listening on — dynamic and planar headphones, dynamic,
  balanced-armature and hybrid IEMs, three diaphragm materials and four driver
  sizes — each its own APO layer with a strength control and its own curve on
  the graph.
- **A headphone correction that is a layer, not your bands.** A published
  measurement for your model is applied beside your own tuning rather than over
  the top of it, so clearing the EQ does not take it with it and it can be
  weakened or switched off on its own.
- **Presets.** 105 whole DSP chains, 81 of them music styles, each measured and
  levelled so switching changes the character and not the volume. A preset's
  tone is a layer of its own in the main equaliser, on either engine, written
  after your bands so your own tuning is never overwritten and taking the
  preset away restores it exactly.
- **Gaming Lab.** A sound for each game, switched in the moment the game
  comes to the front and kept until it is closed, however often you alt-tab,
  with a Game mode that cuts the delay FluidEQ adds.
- **Convolution.** Verified minimum-phase impulse responses from the AutoEq
  catalogue, or any WAV of your own, applied ahead of the parametric stage.
- **Smart EQ.** Measures what is actually coming out of your output and
  flattens what it hears, rather than assuming a target curve. It subtracts the
  rest of the chain as it measures, and **Continuous EQ** keeps it measured
  while music plays.
- **A file per layer.** The chain is a root file, a file per output and a file
  per layer, so a layer can be switched off by leaving its include out, its
  origin can be told apart from your own bands when the config is read back,
  and every output has one file FluidEQ never rewrites.
- **A second output.** What you are hearing, mirrored to other devices with a
  level for each, without a routing driver.
- **One computed preamp.** Every layer contributes to a single `Preamp:` line
  derived from the real combined response, so stacking a preset on a
  convolution cannot clip you and removing one gives the headroom back.
- **The APO config as source of truth.** FluidEQ reads what is on disk on
  startup instead of trusting its own copy, so a hand edit or another tool
  wins rather than being silently overwritten.
- **Every APO filter type**, not just peak and shelf: low/high pass, band pass
  and notch, with the pass forms written without the `Gain` token APO rejects.
  Up to 128 bands.
- **Bass, Mid and Treble** across the whole band rack, the way an amplifier has
  them: each dial moves its own third of the spectrum across every band at
  once, on top of the shape you set by hand.
- **Import** of Equalizer APO ParametricEQ and GraphicEQ files, FluidEQ
  profiles, and WAV impulse responses.
- **A guided external import**, with a link to Squiglink and a
  preview of the EQ text you paste or open locally.
- **An eleven-stage DSP rack**, on everything the computer plays under the
  FluidEQ Engine and on the Library under Equalizer APO, running on a C++ engine
  of its own: normalisation, denoise, a de-esser, exciter, two bass stages, an
  equaliser of six to thirty-one bands, width, headphone surround in twenty-four rooms, maximiser
  and a mastering stage with a delivery target, saved and exchanged as complete
  racks.

**Interface**

- A rebuilt UI: a shared design-token layer, a scrolling workspace that stops
  panels fighting over the window, a response graph with draggable points and a
  live output curve, and a motion vocabulary that respects
  `prefers-reduced-motion`.
- **A switch and a strength on every layer**, so any of them can be compared
  against, weakened, or taken out without being taken apart.
- **A Config tab** showing what the engine has actually got on disk, and
  **export and import** of a whole chain as a `.fluideq` file.
- **An Online Media tab** with a player for a fixed list of sites, so something
  can be playing while a band is dragged.
- **A Karaoke tab** built out of your own files: a playlist paired from audio
  and lyrics, words that follow the audio's own clock, a live pitch lane drawn
  against the song's target notes where it has them, a chord guide read out of
  the backing track, and a full-screen stage.
- **A Library tab** for the music and video on your own drives, browsed by
  album, artist, song, folder or video, with one transport at the foot of every
  tab and only one thing playing at a time.
- **A Compact player**, the whole app folded into one narrow column — the song
  and its clock, the equaliser, a visualizer and Up Next — that shrinks to a
  single line and can stay on top of other windows.
- **A live spectrum, a response graph and a real level meter**, in three sizes
  that each remember how you left them, the spectrum drawn as a measuring view
  or a drawn form and the meter in any of ten looks.
- **12 interface languages**, with a test that fails the build when one falls
  behind.
- **In-app updates** and a What's new dialog rendered from the changelog, with a
  tray icon that keeps the equaliser running when the window is closed.
- Window position and size remembered, and no white flash on launch.
- A small animated companion in the titlebar, because the app should be
  pleasant to leave open.

The Git history is kept whole, every file that came from the fork still carries
its notice, and the licence is unchanged. FluidEQ is neither an official
continuation of that project nor endorsed by its maintainers.

## Attribution

Parts of FluidEQ derive from [AQUA](https://github.com/h39s/AQUA), © 2023 AQUA
Dev Team, used under the GPL. Full notices, and what was changed, are in
[NOTICE.md](NOTICE.md).

The headphone correction library is [OPRA](https://github.com/opra-project/OPRA)
(Open Profiles for Revealing Audio), a project of Roon Labs, used under
[CC BY-SA 4.0](assets/licenses/CC-BY-SA-4.0-LICENSE.txt). What ships here is
that dataset reshaped for the application to read, under the same licence and
with no curve altered; individual curves are credited to their authors —
oratory1990, the AutoEq project and Rtings — both in the application and in
[OPRA-ATTRIBUTION.txt](assets/licenses/OPRA-ATTRIBUTION.txt). Maintainers can
refresh it with `pnpm opra:update` and validate the result with `pnpm test:opra`.

Convolution impulse responses are AutoEq's, credited to
[Jaakko Pasanen](https://github.com/jaakkopasanen/AutoEq) and used under the MIT
licence. AutoEq is also the origin of much of the data OPRA redistributes.

The Room's heads derive from the MIT KEMAR measurements —
[_HRTF Measurements of a KEMAR Dummy-Head Microphone_](https://sound.media.mit.edu/resources/KEMAR.html),
Bill Gardner and Keith Martin, MIT Media Laboratory, 1994. That data is
copyright 1994 the MIT Media Laboratory and provided free with no restrictions
on use, "provided the authors are cited when the data is used in any research
or commercial application" — which this application is, so FluidEQ cites them
here, in its About panel and in its third-party notices. What ships is the
horizontal ring of the compact set, diffuse-field equalised and resampled by
[`build-room-heads.ts`](.erb/scripts/build-room-heads.ts); the terms and what
was changed sit beside the data in
[assets/room/heads/LICENSES.md](assets/room/heads/LICENSES.md).

Squiglink is linked as an external calculator, not bundled as a database. Users
can export the EQ text there and paste it into FluidEQ; the
import keeps the source link and a visible curve preview with the applied EQ.

**Equalizer APO** is a separate project by
[Jonas Thedering](https://sourceforge.net/projects/equalizerapo/), licensed
GPL-2.0-or-later and therefore compatible with FluidEQ's GPL-3.0. FluidEQ does
not link any of its code — it writes the configuration file that APO reads —
but the FluidEQ installer **bundles APO's own installer** and offers to run it,
so that getting started never means going off to find a download.

Because that means redistributing APO's binary, every FluidEQ release also
publishes the matching **`EqualizerAPO-src-<version>.zip`** as a release asset,
which is how the GPL's source requirement is met. It is deliberately hosted
alongside the installer rather than linked elsewhere. APO's licence text ships
in `resources/assets/licenses/EqualizerAPO-LICENSE.txt`, its installer is bundled
unmodified, and the version is pinned and checksum-verified in
[`.erb/scripts/fetch-equalizer-apo.ts`](.erb/scripts/fetch-equalizer-apo.ts).
If you bump that version, publish the matching source archive with it.

**FluidEQ is not affiliated with or endorsed by Equalizer APO or Jonas
Thedering.** It is an independent front end that happens to write the
configuration file APO reads. If something goes wrong in FluidEQ, please
[open an issue here](https://github.com/StartSWest/FluidEQ/issues) rather than
on the Equalizer APO tracker — a bug in this app is not his to answer for, and
his time is better spent on the engine all of us depend on.

FluidEQ is not affiliated with or endorsed by Dolby Laboratories.

See [NOTICE.md](NOTICE.md) for the full derivative-work notice.

## User guide

Open **Help → User guide** in FluidEQ, or press **F1**, for the searchable
offline handbook: 31 practical chapters in six parts, from your first five
minutes to your account, credits and the Visualizers tab, illustrated with 43
real interface captures. Each capture numbers its controls the way a printed
manual does, and the list underneath names each one under the same number, with
its shortcut where it has one; point at a line and the control is ringed on the
capture. Click any capture to enlarge it.
Ask the search in your own words: it ranks what it finds, forgives typos and
plurals, knows the words people use for things in all supported languages and
searches the English guide alongside yours, then takes you to the passage and
rings the control it is about. The guide follows the app's selected language
and theme.

English editions are available as an [illustrated, print-ready document](docs/user-guide.html)
and a [Markdown user guide](docs/USER-GUIDE.md). Keep the HTML beside the PNG
captures when copying it for offline use. Use its **Print / Save as PDF** button
for a paper or PDF copy. Regenerate both documents with `pnpm docs:guide` after
editing the guide text.

## License

FluidEQ is free software under the
[GNU General Public License v3.0 or later](LICENSE).

Copyright © 2026 Ivan Carmenates Garcia<br>
Portions copyright © 2023 AQUA Dev Team

You may use, study, modify and redistribute this software under the GPL. A
distributed modified version must also make its corresponding source available
under the same license. This summary is not a substitute for the license text.

### Additional term under GPL-3.0 section 7(e)

As section 7(e) of the GNU General Public License version 3 expressly permits,
this program is distributed with one additional term:

> Rights under trademark law to use the name **FluidEQ** or the FluidEQ logo
> are not granted. This term declines to grant those rights. It does not
> restrict any right the GPL grants, and it does not apply to the source code.

You may redistribute FluidEQ unchanged under its own name, and you may always
say truthfully that your work is based on it. Give a modified version you
distribute a name and an icon of your own — the branding is centralised in
[`src/common/branding.ts`](src/common/branding.ts) so that this is a one-file
change. Section 7 also lets you remove this term from material you convey. The
full policy, and what it deliberately does not cover, is in
[TRADEMARK.md](TRADEMARK.md).

### Additional permission under GPL-3.0 section 7 — scenes

FluidEQ runs small visualizer programs, called scenes, that its users write for
it in the Studio. So that a person's own scene stays theirs to license as they
choose, this program is distributed with one additional permission:

> **Additional permission under GNU GPL version 3 section 7 — scenes.**
> A _scene_ is a program in the OpenGL ES Shading Language written to be run by
> FluidEQ through its scene contract: the declarations, entry point and
> wrapper FluidEQ supplies around a function named `sceneColour`, together with
> any artwork and metadata distributed with it. As a special exception, the
> combination of a scene with that contract, when run by FluidEQ, does not
> require the scene to be licensed under this License; you may license your
> scene under terms of your choice. This permission does not apply to FluidEQ
> itself or to any other part of it, and does not permit you to distribute
> FluidEQ, or a modified version of it, under any licence other than this one.

The scene contract is [`src/common/sceneUniformContract.ts`](src/common/sceneUniformContract.ts).
A modified version of FluidEQ may keep or remove this permission, as section 7
allows.
