# FluidEQ · User guide

> Find your sound. Make yourself at home.

A practical guide to FluidEQ, with illustrations drawn by the app’s own controls. Start with your first listening session, then explore at your own pace.

Every picture is drawn by FluidEQ's own interface, in English and its default colours; in the app the same figures follow your language and window colours. Example settings illustrate the controls; they are not recommended presets.

**In FluidEQ: Help → User guide, or press F1.**

[Open the illustrated, print-ready edition](user-guide.html)

**Get started**

1. [Your first five minutes](#start)
2. [Around the window](#window)
3. [The Compact player](#player)
4. [What your PC needs](#requirements)
5. [The FluidEQ Engine](#engine)

**Shape your sound**

6. [Shape your sound with EQ](#eq)
7. [EQ mode and band designs](#eqmode)
8. [Gaming Lab](#games)
9. [The Game filter: steps, surroundings and voices](#gamefilter)
10. [Headphone correction & imports](#headphones)
11. [My curves: import, edit and share](#mycurves)
12. [Use an impulse response](#convolution)
13. [Devices, profiles & second output](#profiles)
14. [Auto EQ: each song’s sound](#songs)
15. [Inspect & back up a chain](#config)
16. [Explore the DSP rack](#dsp)
17. [Smart EQ: a preset with no AI](#smarteq)
18. [Tune with AI](#tune)
19. [Use your own AI](#ownai)
20. [Normalizer and live level control](#normalizer)
21. [Denoise & source analysis](#denoise)
22. [De-esser: soften sharp voices](#deesser)
23. [Dialogue: hear the voices in a film](#dialogue)
24. [Knob EQ: shape the sound by ear](#knobeq)
25. [Dynamics: quiet and loud passages](#dynamics)
26. [The Room: surround on headphones](#room)
27. [Crossfade and custom fade curves](#crossfade)
28. [Your microphone’s sound](#mic)

**See your music**

29. [The graph and its controls](#graph)
30. [Styles and scenes](#looks)

**Scenes and your account**

31. [Your account, Plus and credits](#plus)
32. [The Scenes gallery](#gallery)
33. [Make scenes in the Studio](#studio)
34. [Desktop backgrounds](#desktop)
35. [Dynamic lighting (beta)](#lighting)

**Listen, sing and share**

36. [Listen with Online Media](#online)
37. [Browse and tidy your Library](#library)
38. [Records, Up next and lyrics](#queue)
39. [Sing with Karaoke](#karaoke)
40. [Create in Karaoke Maker](#maker)
41. [Share audio between computers](#share)

**When you need help**

42. [When something sounds wrong](#trouble)
43. [Ask in the Forum](#forum)

<a id="start"></a>

## Your first five minutes

Start with a familiar song at a comfortable volume. The left rail holds FluidEQ’s power key and the preamp; the centre is your workspace, with the graph over your bands; the sound panel on the right follows your output and its profiles. The bar at the foot of the window controls whatever is playing. The tour below streams only when you press Play. For the gaming page, see Gaming Lab.

![Your first five minutes](help/eq-page.png)

1. **The EQ’s pages** — Bands, Headphone corrections, Convolution and Config: what shapes the sound, one page each.
2. **The engine** — Which engine plays your EQ: the FluidEQ Engine or Equalizer APO. A red dot means it is not reaching the output you are listening to.
3. **Game mode** — Cuts the delay FluidEQ adds, for games and calls. Gaming presets turn it on.
4. **Processing delay** — How late the engine plays the sound on this output. Press it for every filter that is on and the delay it adds; a filter switched off adds none.
5. **The graph** — Your EQ’s curve and a point on every band, with what you hear moving behind it. Drag a point to shape the sound; the graph chapter has the rest.
6. **Your EQ, Preset, Tone** — Three tabs under the graph: your own bands, a ready-made preset under them, and the Tone’s cuts and dials. Each tab’s tools stand at the row’s end.
7. **Your bands** — One slider per band, its frequency on top and its gain below. The EQ chapter shows each part.

### Try it

1. Install FluidEQ and keep the FluidEQ Engine selected when setup asks how to process your sound. Windows asks for permission once, with no restart.
2. Choose your listening device in the sound panel’s Output card. Press the power key at the top of the left rail and leave Auto normalize on.
3. Play a song, open EQ → Bands, drag one band’s slider a little, and compare with the power key off and on.

> **Good to know:** System-wide EQ needs Windows and an audio engine: the FluidEQ Engine or Equalizer APO. On macOS and Linux the app shows demonstration outputs, so a moving graph there is not proof that anything is processed.

<a id="window"></a>

## Around the window

The header takes you between FluidEQ’s pages and shows the sound as it plays. The left rail holds FluidEQ’s power key, the preamp and the level meter; the sound panel on the right follows your output and its profiles.

### The header, up to the signal

![The header, up to the signal](help/header-left.png)

1. **Plus** — Scenes and their Studio, looks for FluidEQ itself, the Plus subscription and Dynamic lighting.
2. **Share Audio** — Sends this computer’s sound to another one, or plays another one’s here.
3. **Mic** — Your microphones, each with a voice sound of its own that every app hears.
4. **Gaming Lab** — Your games, each with a sound of its own, tuned for that game.
5. **EQ** — Your bands, presets, headphone correction and the engine’s config.
6. **Audio signal** — What is playing, as it plays, with its peak level; the graph’s View menu can hide it.

### The header, after the signal

![The header, after the signal](help/header-right.png)

1. **DSP** — The effects rack: presets, the Room and every stage of the chain.
2. **Library** — Your music files, albums and play queue.
3. **Karaoke** — Sing along, and make karaoke out of your own songs.
4. **Online Media** — YouTube, YouTube Music, Bandcamp, Twitch and Suno, played inside FluidEQ with your EQ on them.
5. **Support the work** — Fluid, FluidEQ’s pet. A press opens the maker’s note, with the ways to support the work. Each way has a QR code a phone can scan, and Share FluidEQ makes a card that carries a code to the support page.
6. **FluidEQ actions** — Three columns. Commands and behaviour: the engine, Fix audio problems, Restart Windows audio, the On/off key (a shortcut that turns all FluidEQ processing off and on while another app is in front; none at first, and a card above your other windows confirms each switch), importing EQ settings or an impulse response, Processes, Reset all settings, animations, Start with Windows and the language. Look: every part the window wears, each with its picture, to choose another in Plus or take it off; Brightness, Tint and its second colour, Tint app icon and Zoom. Features: the parts of FluidEQ that run.
7. **Share a picture of FluidEQ** — Takes a picture of FluidEQ’s window and puts it on your clipboard, ready to paste in the forum.
8. **Help** — This guide, What’s new, Full release notes, Forum, the audio troubleshooter, Report a problem, Support the work and About FluidEQ. Full release notes opens all the notes directly. About has links to its sections and, where the support link is available, a Buy Me a Coffee card with a QR code.

### The left rail

![The left rail](help/rail-left.png)

1. **System EQ** — FluidEQ’s power key: turns its processing on or off for everything the PC plays. The line under it names the engine; it turns red when the engine is not reaching the output you are listening to, and a press then asks about the engine.
2. **Preamp** — Lowers the level before the EQ so boosts have room. While Auto normalize holds it, it reads AUTO; with it off, turn the dial or press its number to type a level. Ctrl+click returns it to 0 dB.
3. **Auto normalize** — Keeps the preamp just low enough that nothing you boost can clip.
4. **Response graph** — Shows or hides the response graph on this page. Under any page but EQ, the tabs along the graph’s top open Your EQ, Preset and Tone in its place.
5. **Level meter** — The output level, left and right, in real decibels, with two numbers under it: the peak, and the RMS, which is how loud it is heard. The bar is solid up to the RMS and lighter up to the peak. Press it for its next style; Ctrl+press goes back one.

### Features, in the ≡ menu

![Features, in the ≡ menu](help/menu-features.png)

1. **Ways to start** — Everything, Sound and player, Audio processing only or Headphone EQ only sets every switch at once. Your own choice lights up when the switches match none of them.
2. **A part** — Switches one part on or off, at once and with no restart. Off, its tab leaves the header, nothing of it runs, and its settings wait for it. Point at it to read what stops.
3. **EQ and audio engine** — The EQ and the audio engine never go off, and neither does Plus.

### Try it

1. Open a page from the header: Plus, Share Audio, Mic, Gaming Lab, EQ, DSP, Library, Karaoke, Online Media.
2. Press the power key at the top of the left rail to turn FluidEQ on, and leave Auto normalize on, so no boost can clip.
3. Press the level meter for its next style; Ctrl+press goes back one.
4. In the ≡ menu, slide Brightness anywhere from fully dark to fully white, and give Tint a second colour to draw the bands, the title and the lit controls in a gradient between the two.
5. To switch processing from another app, open the ≡ menu → On/off key and choose your own key combination. No key is assigned at first; the confirmation above other windows says whether FluidEQ is on or off.
6. Right-click any text field for Cut, Copy, Paste and Select all. Searches ignore case, accents, spaces and punctuation: typing kpop matches K-pop.
7. Press the preset’s name over the audio signal to pick another; Last used also lists the sound a song or an album put on.
8. Zoom, in the ≡ menu’s Look column, sizes everything to 75%, 100%, 125% or 150%, and Ctrl with +, − or 0 steps through the same four. On a screen narrower than 2K FluidEQ already draws its controls smaller, so as much fits at 100%.
9. In the ≡ menu’s Features column, switch off the parts of FluidEQ you do not use: DSP, Mic, Gaming Lab, Library, Karaoke, Online Media or Share Audio. Off, a part leaves the header and runs nothing, at once and with no restart, and its settings wait for you. Everything, Sound and player, Audio processing only and Headphone EQ only switch several at once; the EQ, the audio engine and Plus are always on.
10. Put FluidEQ away and the sound goes on: minimised or in the tray, its window gives its memory back while system sound and the Library play. For a video or a Karaoke song it asks on the desktop whether to keep it playing; ≡ menu → Out of sight keeps your answer, or has it ask each time.

> **Good to know:** Help opens this guide, What’s new, the audio troubleshooter and Report a problem. The ≡ menu beside it has three columns. On the left: the engine card, Fix audio problems, Restart Windows audio, the On/off key, importing EQ settings or an impulse response, Processes, which shows what each part of FluidEQ is using, Reset all settings, animations, Start with Windows (FluidEQ then starts in the tray, shaping your sound with no window open) and the language. Then Look, what the window wears, each part with its picture: the window theme with Brightness and Tint under it (Tint’s two swatches are the window’s colour and a second one for a gradient), the DSP skin, the graph style, the top wave, the meter, the sliders with their size, and the knobs. Press a part to choose another in Plus, or its × to take it off. Under them, Tint app icon (off at first; it puts the taskbar, tray and tray-menu icons in the window’s colours) and Zoom. FluidEQ starts wearing Blued Steel, a theme that comes with it: its × gives you the plain window for good, and Reset all settings puts it on again. Last, Features, the parts of FluidEQ that run. Notices stack at the bottom right of the window. The switch after the menus turns the window into the Compact player. At the largest zoom, tabs that no longer fit move into the top of the ≡ menu, the least used first. From 1 December to 6 January Blued Steel hangs lights on the graph and the pet wears a hat; Seasonal decorations, in the ≡ menu, takes them off.

<a id="player"></a>

## The Compact player

One switch turns FluidEQ’s window into the Compact player, a single narrow column: a scene or style at the top with the song over it and the play controls under it, then Sound, your equaliser, then Up next and your playlists. Whatever is playing keeps playing, and the same switch brings the full app back on the page you left.

### The top: the song, and how it plays

![The top: the song, and how it plays](help/player-top.png)

1. **Player menu** — Back to the full app or to one of its pages; the player’s own Brightness, Transparency or Tint, over a scene its Blur and Daylight, and Tint app icon; Always on top, Fold to one line and Show the pet.
2. **Always on top** — Keeps the player above every other window.
3. **Compact player** — Back to the full app, on the page you left.
4. **Source** — Where the song is coming from: the Library, Online Media, Karaoke, another computer or another program on this PC. Pressing it opens that page in the full app.
5. **Output level** — The level of the sound leaving FluidEQ, in decibels.
6. **Add to Favourites** — Adds a song from the Library to your Favourites, or takes it out.
7. **Position in the song** — Where the song is, over its own wave when the Library plays it. Drag to jump.
8. **Play controls** — Previous, back five seconds, play or pause, forward five seconds, next and stop.
9. **System volume** — Your computer’s volume, the same as in Windows: it sets the level of everything the computer plays.
10. **Shuffle and repeat** — Shuffles Up Next, and repeats nothing, everything or this song.
11. **Look** — The style or scene on the player. Press it to choose from all of them.

### Sound, your equaliser

![Sound, your equaliser](help/player-sound.png)

1. **System EQ** — FluidEQ’s power key: turns its processing on or off for everything the PC plays. The line under it names the engine; it turns red when the engine is not reaching the output you are listening to, and a press then asks about the engine.
2. **Your EQ** — Your EQ shows every band; Tone, the Bass, Mid, Treble and Tilt dials. Each says what it holds now.
3. **Presets** — A ready-made chain for the sound, such as Music or a genre. None leaves only your own bands.
4. **Sound** — Folds the sound controls down to this row, which keeps Your EQ, Tone, the preset and the switch at hand, and opens them again.
5. **Preamp** — Lowers the level before the EQ so boosts have room. While Auto normalize holds it, it reads AUTO; with it off, turn the dial or press its number to type a level. Ctrl+click returns it to 0 dB.
6. **Bands** — Drag a band up or down to boost or cut it. Its frequency is written under it.
7. **Punch** — How hard the music is pushed into the limiter: fuller between the hits, never over the ceiling. At 0 it is Auto normalize alone.
8. **Quick layouts** — How many bands: band counts that start every band at one Q, the band designs you saved, and Reset layout.
9. **Clear EQ** — Sets every gain to 0 dB and keeps your bands. Asks first.
10. **EQ mode** — Opens EQ mode: how strongly your EQ and the curves apply, their band Q, phase and treble.
11. **Auto EQ** — Auto EQ: each song’s saved sound, its album’s sound from the Library, and Smart correction on top.

### Up next

![Up next](help/player-queue.png)

1. **Up next** — Up next and Playlists, each with how many it holds, and the time left in the queue.
2. **Save as playlist** — Keeps Up next as a playlist of its own.
3. **Fold the queue** — Folds Up next and Playlists down to their tabs, and the picture takes the room.
4. **The songs** — What plays next. Click a song to play it, drag it to move it, or drop music files here to add them where you let go.
5. **Remove from the queue** — Takes a song that has not played yet out of Up next.
6. **Output** — Where the sound is going: the output Windows plays through.
7. **Engine** — Which engine is shaping the sound, lit while FluidEQ is on.

### The player’s menu

![The player’s menu](help/player-menu.png)

1. **Back to the full app** — Back to the full app, on the page you left.
2. **Open in the full app** — Opens the full app on one of its pages.
3. **Brightness** — The player’s own Brightness, apart from the full app’s; Transparency over a scene, or the window’s Tint over a standard style; a scene’s Blur and Daylight; and Tint app icon, off at first, for the taskbar icon, the tray icon and the icon in the tray’s menu in the window’s colours.
4. **Always on top** — Keeps the player above every other window.
5. **Fold to one line** — Folds the player to one line.

### Folded to one line

![Folded to one line](help/player-folded.png)

1. **Unfold** — Unfolds the player. The arrow at the other end does too.
2. **Play** — Play or pause.
3. **Time played or time left** — Time played. Click it for the time left.
4. **Position in the song** — Where the song is, over its own wave when the Library plays it. Drag to jump.

### Try it

1. Press the Compact player switch in the title bar, beside Help. On the player, the same switch brings the full app back.
2. Fold Sound, or Up next and Playlists, down to its header, and the picture takes the room; press the header to open it again. Drag the player’s top or bottom edge to make it taller or shorter.
3. Press the look’s name beside shuffle and repeat to choose from every style and scene.
4. Choose Fold to one line in the FluidEQ mark’s menu to fold the player down to one line; the mark unfolds it.
5. In the same menu, set the player’s own Brightness, the Transparency over a scene or the window’s Tint over a standard style, and a scene’s Daylight. Always on top, there or in the header, keeps it above other windows.
6. Drop music files anywhere on the player: they join the Library and the end of Up next or, over the list, the place where you let go.
7. In Sound, the power key turns your EQ on or off, and beside it Your EQ, the preset and Tone sit on one line, as on the EQ page: Your EQ and Tone open the bands or the Bass, Mid, Treble and Tilt dials. The row under them holds the EQ page’s own tools as icons, then the curves, EQ mode and, at the right end, Auto EQ; their menus open over the player, and they change the same output as the full app. A press that leads to a page, such as the preset Auto EQ names, opens the full window on it. Explore scenes opens the gallery in the full window, and Auto, in the look picker’s bar, switches scenes by itself in the Compact player too.
8. Right-click a song in Up next for its menu, and a playlist to play it, add it to Up next, rename it or delete it.
9. Over a scene, the grid key or Ctrl+G shows the graph’s grid on the picture, and Blur in the mark’s menu softens what is behind the keys.

> **Good to know:** The player’s volume is your computer’s own, the same as in Windows, so it sets the level of everything the computer plays. If the player ends up off the screen, right-click FluidEQ in the taskbar’s tray and choose Recover the window. While a game’s sound is on, the game button shows just the game’s name so it fits the Compact player.

<a id="requirements"></a>

## What your PC needs

FluidEQ runs on any Windows PC of the last ten years. Two parts ask for more than the rest: the scenes draw on the graphics card, and the karaoke AI downloads its models the first time you use it.

### Try it

1. Check your Windows: Windows 10 version 1803 or later, or Windows 11, 64-bit, 4 GB of memory and about 600 MB of disk. Processing everything the PC plays needs the FluidEQ Engine or Equalizer APO, and Windows asks for permission once while it installs.
2. Play scenes: any graphics card or built-in graphics from 2013 onwards. At 1080p built-in graphics are enough; 4K is happier with a dedicated card. On a PC with two graphics cards scenes draw on the fast one, and on a busy card FluidEQ draws the scene smaller and lets go of the ones you cannot see.
3. Try the karaoke AI: separating a voice downloads a 713 MB model the first time, the pitch model adds about 360 MB, and noise removal 11 MB. With a DirectX 12 graphics card a four-minute song separates in around half a minute; on the processor alone it takes about four minutes. Keep 2 GB of memory free while it works.
4. Aim for this if you can: Windows 11, 8 GB of memory, graphics from 2018 onwards, and 3 GB of disk free if you use the AI features.

> **Good to know:** Everything but the AI models is in the installer, and those download only when you first use the feature. Processes, in the actions menu, shows what each part of FluidEQ is using on your machine right now. Drag the line at the end of a column’s heading to size it; a double-click puts it back.

<a id="engine"></a>

## The FluidEQ Engine

FluidEQ processes your sound with its own engine or with Equalizer APO. The FluidEQ Engine runs inside Windows' audio service after your sound card's effects, brings your EQ and the DSP rack to everything the PC plays, and steps aside the moment FluidEQ closes.

![The FluidEQ Engine](help/engine-dialog.png)

1. **FluidEQ Engine** — Recommended. Your sound card's effects keep working, and the EQ and DSP rack reach every app.
2. **Equalizer APO** — Runs custom APO commands, Peace and VST plugins. The DSP rack stays with Library playback.
3. **The engine now** — Which engine plays your sound now; Apply stays off until you choose the other.
4. **Apply** — Switches the engine. Windows asks once, and audio restarts for a few seconds.

### Try it

1. Open the actions menu (≡) and press the engine card at the top.
2. Choose FluidEQ Engine and press Apply. Windows asks for permission, and audio pauses for a few seconds while it restarts.
3. If an output shows OFF, press Enable on its notice. If a notice says the engine is not running, press Restart Windows audio.

> **Good to know:** Equalizer APO remains available for custom APO commands, Peace and VST plugins. When an update brings a newer engine, a notice offers Update audio engine. Quitting FluidEQ from the tray turns the EQ off on every output.

<a id="eq"></a>

## Shape your sound with EQ

Your EQ is the bands you shape yourself. Frequency chooses where a band acts, Gain sets the boost or cut, and Q sets its width: higher Q is narrower. Under the graph three tabs share the page: Your EQ, Preset and Tone, each a layer of its own. Begin with small, broad changes and compare often. A small light beside a tab’s name says that layer is shaping your sound now.

### The tabs under the graph, on Your EQ

![The tabs under the graph, on Your EQ](help/eq-tab-row.png)

1. **Your EQ** — Your own bands, and how many there are.
2. **Preset** — The preset under your bands, and the presets to pick from: by genre, by use, and your own.
3. **Tone** — Low cut, High cut, Bass, Mid, Treble and Tilt: quick tone that leaves your bands as they are.
4. **Quick layouts** — How many bands: band counts that start every band at one Q, the band designs you saved, and Reset layout.
5. **Add EQ band** — Adds a band beside the selected one, at the Q of the bands already there.
6. **Clear EQ** — Sets every gain to 0 dB and keeps your bands. Asks first.
7. **Load a saved EQ** — The saved EQ that is on, by name. Opens your saved EQs to load one, takes the one on back to how it was saved, or opens them all to manage.
8. **Save EQ** — Saves your changes to the saved EQ that is on, with Undo until you change something, or saves what plays as a new EQ.
9. **Curves** — What else shapes this output — a preset, a headphone correction, Smart correction, a convolution — each with its strength, its switch and ×.
10. **EQ mode** — How strongly your EQ and the curves apply, band Q, phase, treble and smoothing; it says Normal until you change something. With the EQ mode card pinned, it brings the card into view.
11. **Auto EQ** — Auto EQ: each song’s saved sound, its album’s sound from the Library, and Smart correction on top.

### Your bands

![Your bands](help/eq-bands.png)

1. **A band** — Drag its slider to boost or cut, or step it with the arrow keys. Ctrl+scroll over it changes its Q.
2. **Frequency** — Click it to select the band. Ctrl+click or double-click puts it back on the layout’s frequency.
3. **Gain** — The band’s gain, in dB.
4. **dB scale** — From +20 to −20 dB beside the sliders, with 0 dB marked, as a console prints it beside its faders.

### A band’s popover, while Shift is held

![A band’s popover, while Shift is held](help/eq-band-popover.png)

1. **Band before and after** (`Shift+Tab`) — ‹ and › move the popover to the band below or above, as Shift+Tab and Tab do inside it.
2. **Filter** — Its shape: a peak, a shelf, a notch or a pass filter.
3. **Close the band settings** (`Esc`) — Puts the popover away and keeps the band selected. Letting go of Shift does the same.
4. **Frequency** — Where the band acts, from 1 Hz to 20 kHz.
5. **Gain** — How much it boosts or cuts. Ctrl+click returns it to 0 dB.
6. **Quality (Q)** — How wide it is: higher is narrower. Ctrl+click returns it to the layout’s Q.
7. **Active** — Takes the band out of the sound and keeps its settings.
8. **Delete band** — Press once to arm it, again to delete the band; the × beside it changes your mind.

### A band's right-click menu

![A band's right-click menu](help/eq-band-menu.png)

1. **Reset band** — Gain back to 0 dB and Q back to 2.
2. **Disable band** — Takes the band out of the sound and keeps its settings.
3. **Delete band** — Turns red and asks for a second press before it deletes the band.
4. **Left + right** — One band for each ear at the same frequency, to move apart; Both ears joins them again.
5. **Add band to the left** — Adds a band halfway to its lower neighbour.
6. **Add band to the right** — Adds a band halfway to its higher neighbour.

### The Preset tab, on Genre

![The Preset tab, on Genre](help/eq-preset-tab.png)

1. **Preset groups** — Yours, where New preset is, your Favourites, the classic presets and every genre, each with how many it holds.
2. **From people** — Presets members share on the forum: Featured, the ones FluidEQ’s maker picks, and Community, all of them, by Top, New or This week. Try one before you keep it.
3. **A preset** — Press it to play it; the one playing is lit. Its curve runs along its foot, its star keeps it in Favourites, and its menu has Edit a copy.
4. **What it does** — The preset under the pointer, or the one playing: its curve, what its rack does stage by stage and, for a genre, its notes and records to hear it in.
5. **Search presets** — Finds a preset by its name in every group at once, Featured and Community included.
6. **New preset** — Makes a preset of your own, starting from one of these or from flat.

### The Tone tab

![The Tone tab](help/eq-tone-tab.png)

1. **Low cut** — Low cut at 20 Hz. At 0 it is off; turn it up for a steeper cut, 12 or 24 dB per octave.
2. **Bass, Mid and Treble** — The bottom, the middle and the top, as a hi-fi amplifier’s dials: shelves at 100 Hz and 10 kHz and a broad bell at 1 kHz, up to 16 dB either way. Ctrl+click puts a dial back at 0.
3. **Tilt** — Turns the whole balance around 700 Hz at once: right is brighter, more treble and less bass; left is warmer. Up to 6 dB at each end.
4. **High cut** — High cut at 20 kHz. At 0 it is off; turn it up for a steeper cut, 12 or 24 dB per octave.
5. **The Tone line** — Bass, Mid, Treble and Tilt are a layer of their own, drawn as the Tone line on the graph. Your bands stay as you set them.
6. **Curves** — Where the Tone’s own line is switched off and on, without touching the dials.
7. **Reset Tone** — Puts every dial and both cuts back to 0. Clear, on Your EQ, leaves the Tone as it is.

### Try it

1. Open EQ → Bands. Your EQ holds your bands; Preset puts a ready-made sound under them, and New preset makes one of your own; Tone has Low cut, High cut, Bass, Mid, Treble and Tilt, drawn as a line of their own.
2. Drag a band’s slider, or its point on the graph, to boost or cut; the curve follows as you move. Click a band’s frequency, or its point, to select it. Ctrl+scroll over a band changes its Q. Two handles beside the point in hand set how wide its band is, its Q, and a double-click puts it back: they are there with no theme, in Blued Steel and in the themes that draw them.
3. Hold Shift with a band selected to bring up its popover beside it: its filter, the Frequency, Gain and Q dials, Active and the bin. Shift+Tab and Shift+← → step to the band before or after; Esc or × puts it away.
4. Everything works from the keyboard too: Tab to a slider, a dial or a point on the graph, and the arrow keys step it; Page Up and Page Down take bigger steps.
5. Right-click a band to reset it, switch it off, delete it (it asks for a second press), add a band beside it, or choose Left + right: one band for each ear at the same frequency, the left ear’s curve drawn solid and the right’s dashed. Both ears joins the two again.
6. Select several bands with Ctrl or Shift, or drag a box round them, to move them together; Ctrl+A on the graph selects every band.
7. Save EQ keeps what plays as a saved EQ you can put on again, update or manage. Clear sets every gain to 0 dB and keeps your bands; it asks first.
8. A preset of your own (Preset → New preset) starts its curve from a preset or flat; you shape its curve and its rack on the DSP page, where it opens on the Curve under a violet bar with Save preset and Discard; with DSP switched off, the curve opens right on the Preset tab under the same bar. Pick another preset or open another page and the unsaved curve is kept, on a bar with Back to it, Save preset and Discard, and it is still there after FluidEQ closes. Its card’s Share menu posts it with Share with the community…, makes a short link that opens it on fluideq.com and in FluidEQ with Copy share link, and writes it as a file or an Equalizer APO curve with Export…; Import on the Preset tab reads a pasted post, a link or a file. A shared preset shows its ratings in its notes on the Preset tab: Rate gives it one to five stars and a few words, and Report sends one that breaks the rules to FluidEQ’s maker.

> **Good to know:** Curves lists what shapes this output besides your bands, each with its own strength and ×. Game mode, beside the engine’s name over the graph, cuts the delay FluidEQ adds, for games and calls; Gaming presets turn it on. While the EQ is switched off from its chip, its bands are dimmed and cannot be changed by accident; the Tone tab still works.

<a id="eqmode"></a>

## EQ mode and band designs

EQ mode changes how your sound is shaped, without editing anything. It is a button in Your EQ’s tools under the graph, and pinned it is the first card of the sound panel, beside the curves it changes. It has two tabs: Your EQ covers your bands, the Tone, presets, Driver type and Smart correction; Corrections covers headphone corrections and imported or custom curves. Band designs keep the frequencies and Q of a layout you like, ready for any output.

### The EQ mode card

![The EQ mode card](help/eqmode-card.png)

1. **Put back in the menu** — Puts these settings back in a menu over the graph. The menu’s pin brings the card back.
2. **Your EQ and Corrections** — Two tabs, each with its own settings.
3. **Strength** — Normal, Studio ×1.5 or ×2. Each tab keeps its own.
4. **Band Q** — Constant keeps each Q; Proportional and Asymmetric narrow bands as they grow. On Your EQ it shapes your own bands alone, never a preset or a correction.
5. **Treble** — Precise plays treble as drawn; Classic as Equalizer APO does. With the FluidEQ Engine only.
6. **Reset** — Everything back to Normal, and Curve smoothing back to Off.

### Band designs

![Band designs](help/eqmode-designs.png)

1. **Built-in layouts** — Standard layouts of 6, 10, 15, 20 or 31 bands.
2. **Reset frequencies and Q** — Puts every band back at its layout’s frequency and Q; gains stay as they are.
3. **My designs** — A design you saved: press it to load its frequencies and Q, every band at 0 dB. The bin beside it deletes it, after asking.
4. **Save design…** — Names the current frequencies and Q as a design, listed under My designs.

### Try it

1. Press EQ mode in Your EQ’s tools under the graph. Pinned, the card comes into view in the sound panel; otherwise it opens as a menu over the graph.
2. Pick the Your EQ or Corrections tab, then try a Strength or Band Q choice while music plays. Under the FluidEQ Engine choose Precise or Classic treble for each tab, and Minimum or Linear phase where a tab offers it.
3. On Corrections, Curve smoothing can soften sampled curves at 1/12 or 1/3 octave; it is Off until you choose. Reset puts everything back to Normal, and smoothing back to Off.
4. Would you rather have a menu? Press the pin on the card: EQ mode then opens as a menu over the graph, and the pin in that menu brings the card back.
5. Open the band count button in Your EQ’s tools. Pick 6, 10, 15, 20 or 31 bands, or press Save design… to name the current layout.

> **Good to know:** A new layout starts every band at one Q, and a band you add takes the Q of the others. A design stores only frequencies and Q: loading one starts every band at 0 dB. Linear phase adds delay and can ring before sharp hits. Picking a built-in layout starts it fresh: its own frequencies and Q, every band at 0 dB and on both ears.

<a id="games"></a>

## Gaming Lab

Give each game its own sound. A game starts from a Gaming profile made for it and gets its own copy: you tune the copy in the Gaming Lab, and the profile never changes. When the game comes to the front, FluidEQ puts its sound on and keeps it until you close the game, whatever you alt-tab to in between. Then your music sound comes back.

![Gaming Lab](help/gaming-lab.png)

1. **Collapse the sidebar** — Your games run down the left and scroll on their own. Drag the rail’s edge to change its width. The pin folds it to the games’ icons, which open it over the page while the pointer is on them; press the pin again to keep it open. Its width and fold are remembered.
2. **Switch when a game is in front** — Lets a game in front put its own sound on. Off, your games keep your music sound.
3. **Add a game** — Adds a game from Steam, Epic, EA, GOG, Ubisoft, Battle.net or Xbox, or any program that is open now. FluidEQ, Windows Explorer, known system and launcher processes, and shared runtime installers are left out.
4. **A game** — A game. The one open is marked, and a dot at its end means it is in front now. Its tooltip says the profile its sound started from and whether you tuned it.
5. **Gaming profile** — The Gaming profile this game’s copy starts from. Picking another gives the game a fresh copy of it.
6. **Save as profile** — Saves the copy as a new profile or updates one of yours; edits one of yours, or a copy of a ready-made one, under the violet bar; renames, shares, resets or deletes. A ready-made profile never changes.
7. **Try it now** — Puts the game’s sound on now, so you hear what you tune. While it is on, Unload stands here and brings your music sound back.
8. **What was tuned** — Which parts of this copy are different from its profile.

![Gaming Lab](help/gaming-parts.png)

1. **Its parts** — Every part of the game’s sound, each tuned in its own editor beside the list. Tuned marks what moved away from the profile.

### Gaming profiles

![Gaming profiles](help/gaming-profiles.png)

1. **Gaming profiles** — Open Gaming profiles to search by profile, game, curve or chain. FluidEQ’s own, Featured and Community each have their place, and each kind of game its colour. Your saved profiles show their curve, Game filter levels and chain, and Share. Use for a game starts a new copy.

### Try it

1. Open the Gaming Lab in the title bar and press Add a game. Pick one from your launchers, a program that is open now, or browse for its program. It starts from the Gaming profile suggested for it; pick another in its Gaming profile list any time. The list has 32 title-specific profiles, including Counter-Strike 2, Valorant and Fortnite, plus 9 kinds of game.
2. Press Try it now to put the game’s sound on. Pick a part on the left — the Game filter, the Curve or any other stage, grouped as on the DSP page — and tune it right there. Every change stays in this game’s copy. While the game’s sound is off no part is marked, and pressing one puts the sound on and opens it.
3. Save as profile keeps the copy as one of your own Gaming profiles for other games, or updates yours. Edit opens one of yours, or a copy of a ready-made profile, under the same violet bar as a preset copy, with Save profile and Discard. Rename on one of yours renames the profile itself, Share shares it, and the menu also resets the copy to its profile or deletes it.
4. Open Gaming profiles for FluidEQ’s own, Featured (the ones FluidEQ picks) and Community (what members share). Try on puts a shared profile on the game being played, with a bar over the Lab: Use keeps it as one of yours, Stop trying puts the game back as it was. Share, on each of yours, shows it in Community, posts it on the forum, copies a link or exports a file; Import takes a pasted code or a file, and a link opens in the Gaming Lab.
5. Start the game. A card on the desktop says its sound is on, and another says your music sound is back when you close it. The card shows the loaded profile’s name, and names the music profile when it returns.

> **Good to know:** While a game’s sound is on, the DSP page shows your music rack paused with a button to tune the game, and the profile list rests, so nothing done there can overwrite your music profile with the game’s sound. The Game filter brings up quiet steps and reloads as they happen and puts voices forward.

<a id="gamefilter"></a>

## The Game filter: steps, surroundings and voices

The Game filter gives each game separate control over quiet cues, its background and dialogue. Start from that game’s profile, then tune its own copy while listening.

![The Game filter: steps, surroundings and voices](help/dsp-gamefilter.png)

1. **Isolate** — Plays only what the filter changes.
2. **What it did** — The last eight seconds: the quiet sounds it lifted and the blasts it held.
3. **Footsteps** — Lift brings up quiet steps, reloads and doors; Calm holds loud blasts.
4. **Dialogue** — Brings a centred voice forward; Make room lowers the rest while it speaks.
5. **Environment** — Turns the game’s background down or up.

### Try it

1. Open Gaming Lab, select a game and press Try it now if its sound is not already on. Choose Game in that game’s parts.
2. Raise the footsteps lift for quiet steps, reloads and doors. Calm holds distracting loud events; compare before pushing both controls.
3. Hooves and heavy steps brings more of the low weight forward for boots, horses and vehicles. Leave it off when it makes cues too heavy.
4. Environment turns the game’s bed down or up. The stage lets go when a step or another distinct sound stands out, so the cue is not lowered with the background.
5. Dialogue brings a centred voice forward. Make room lowers the rest a little while somebody speaks.
6. Use Isolate to hear what Game changes, then return to the full game. Save as profile keeps your tuning for other games; resetting the game returns it to its starting profile.

> **Good to know:** A profile for a game with its own 3D audio can keep the Room off to avoid processing its positioning twice. Room profiles are for headphones. Your music sound returns when the game’s sound is unloaded.

<a id="headphones"></a>

## Headphone correction & imports

A headphone correction compensates for a measured model. It is a starting point you can combine with your own bands and presets. Check the exact model and the measurement author before applying a result.

![Headphone correction & imports](help/headphones-page.png)

1. **My curves and OPRA** — Your own curves, with how many you keep, and OPRA’s library of measured headphone corrections.
2. **OPRA updates** — Whether OPRA’s library is up to date, with how many models it holds; when a newer one is out, Update database fetches it.
3. **Add curve** — A Squiglink export, a .txt file, your EQ as it is now or an OPRA pick, for both ears or one. Import from Squiglink beside it pastes straight from Squiglink; Import list and Export list carry the whole list.
4. **Search and order** — Finds a curve by its name; Recent and A–Z beside it order the list.
5. **Apply as EQ** — Apply as curve plays it as a correction layer and keeps your bands; Apply as EQ puts it in your bands instead (only the ears it was saved for), after asking.
6. **A curve’s menu** — Rename, edit its bands, duplicate, copy as text or delete.

### Try it

1. Open EQ → Headphone corrections. It opens on My curves, your own list; the OPRA library tab beside it holds measured corrections for thousands of headphone models. Search for your exact model and choose the matching entry.
2. For EQ text from another tool, use Import EQ settings in the actions menu. Review the parsed bands and curve before applying.
3. For Squiglink, press Import from Squiglink on My curves, paste its export and review the live curve preview, then use it as a curve or as editable EQ.
4. Add curve takes a Squiglink export, a .txt file, your EQ as it is now or an OPRA pick, and asks which ears it is for: both, the left or the right. Each curve has Apply as curve and Apply as EQ; Apply as EQ replaces only those ears’ bands, after asking.
5. A curve’s menu (≡) renames it, edits its bands, duplicates it, copies it as text or deletes it. Export list and Import list carry the whole list to another computer.

> **Good to know:** A preview marked not applied is not changing your sound. Avoid stacking two full corrections for the same headphones unless that is deliberate; compare with the headphone layer switched off.

<a id="mycurves"></a>

## My curves: import, edit and share

My curves is your own library beside the headphone measurement library. Keep a curve once, inspect its response and choose whether it becomes a correction layer or editable EQ bands.

### Try it

1. Open the Headphone corrections page; it opens on My curves. Search or sort the list to find a saved curve.
2. Use Add curve for your current EQ, a text file, a measurement-library pick or pasted data, and say which ears it is for. Import from Squiglink accepts its exported EQ text. Review the preview before saving.
3. Apply as curve adds a correction layer and leaves your editable bands in place. Apply as EQ replaces the bands of the ears the curve was saved for, after confirmation.
4. A curve’s menu can rename it, edit its bands, duplicate it, copy it as text or delete it. Editing a saved curve does not require starting the import again.
5. Export list and Import list carry the whole collection between computers. Keep the measurement author and model clear when you share a correction.

> **Good to know:** A curve and a full sound profile are different: a curve describes a frequency response; an output profile also keeps the rest of that output’s sound. Check the model and source before applying a correction.

<a id="convolution"></a>

## Use an impulse response

Convolution applies a WAV impulse response as another correction layer. FluidEQ includes a searchable AutoEq catalogue and can import your own WAV. It remains separate from the editable parametric bands.

![Use an impulse response](help/convolution-page.png)

1. **Import a WAV…** — Applies a WAV you already have, at any rate under the FluidEQ Engine.
2. **Applied to this output** — The impulse this output plays now. Clear takes it off.
3. **Search headphone models** — Searches AutoEq’s catalogue by model or measurement author.
4. **A result** — The model, who measured it, and the impulse’s phase and rate. Source opens where it was published.
5. **Download & apply** — Downloads the impulse at your output’s rate and applies it. Applied marks the one playing.

### Try it

1. Open EQ → Convolution. Search by model or measurement author.
2. Check the source, then use Download & apply; the download matches your output’s rate. Use Import a WAV for a file you already have.
3. Listen with the convolution layer on and off in Curves.

> **Good to know:** The FluidEQ Engine converts any impulse rate itself. Equalizer APO needs an imported WAV at the output’s own rate. Catalogue downloads need a connection; the guide does not.

<a id="profiles"></a>

## Devices, profiles & second output

Every output keeps its own sound: the EQ, the preset, the Tone, the cuts, the DSP rack, the Room and the leveling are saved with it and come back the moment you switch to it. Profiles keep other sounds for the same output. Second output plays on another device at the same time, with a sound and a level of its own.

![Devices, profiles & second output](help/sound-panel.png)

1. **Output device** — The output you are listening on, with the profile it plays and the battery of Bluetooth headphones. OFF means your EQ does not reach it; ACTIVE, that Windows is playing through it.
2. **Profiles** — Sounds you saved. ON marks the one this output uses; press another to switch. A profile’s pencil renames it and its bin deletes it, after asking.
3. **New profile** — Starts a new profile from the EQ you have now.
4. **Update** — Saves your changes into the profile you are on. Restore, beside it, brings the profile back as you last saved it.
5. **This output’s own effects** — What the output’s maker and Windows run on it beside the FluidEQ Engine, each by its name. The switch takes them all off or puts them back exactly, with Windows’ permission each way.
6. **Windows spatial sound** — Windows’ spatial sound on this output, by its name. It plays beside FluidEQ, and only Windows’ Sound page turns it off.
7. **One player at a time** — Starting something in FluidEQ pauses what plays elsewhere on the PC, and the other way round. It starts switched off.
8. **Second output** — Your other outputs. Switch one on to play there too, with its own sound, level and delay in milliseconds. Edit sound changes its sound on the EQ page without switching the main output.
9. **Driver type** — A gentle starting point for what you listen on — headphones, earphones, a driver size or material. Leave it at No compensation if the sound is already right.

### Try it

1. Check the output at the top of the Output card before editing; Bluetooth headphones show their battery beside it. Use New profile for a sound you want to keep; Update saves changes to that profile, and Restore brings its saved settings back.
2. Each song’s own sound is in Auto EQ on the EQ page now: a song keeps its preset, Tone and EQ on every output, and the Library sets one for an album.
3. Open Second output, switch on a device and set its level. Choose its profile beneath it, or press Edit sound to change its sound on the EQ page without switching the main output; Done or Edit main takes you back.
4. Each second output keeps itself in time and shows its delay in milliseconds; with Share Audio, another computer’s sound shows its own delay, the network included.
5. Under the FluidEQ Engine, This output’s own effects lists what the headset’s or sound card’s maker runs on it beside FluidEQ. Switch it off to hear FluidEQ alone and on again to put everything back exactly; Windows asks for permission each way. What plays inside the device or its maker’s app is past any switch in Windows: turn it off in that app. Windows’ spatial sound, when it is on, is named under it, and only Windows’ Sound page turns it off.
6. A second output’s profile is renamed with the pencil beside it, where it is picked.

> **Good to know:** Under the FluidEQ Engine a second output plays straight from the engine, and the main output never waits for it. Auto EQ starts switched off. On the EQ page, the pin in the EQ mode menu keeps its card at the top of this panel, beside the graph. A second output plays from the moment FluidEQ starts, with its window open or not.

<a id="songs"></a>

## Auto EQ: each song’s sound

Auto EQ, on the EQ page, decides each song’s sound: the sound saved for the song, its album’s sound from the Library, or yours. Smart correction adds a measured correction on top. A song’s sound follows it to every output; the headphone correction stays the output’s.

![Auto EQ: each song’s sound](help/auto-eq.png)

1. **The song playing** — The song, and what decides its sound. Press the preset’s name to see it.
2. **Song sounds** — Save for this song keeps the sound you hear; it comes back when the song plays again.
3. **Album sounds** — The sound the Library keeps for the song’s album. A song’s own sound comes first.
4. **Smart correction** — A measured correction on top of whichever sound plays.
5. **Tune with Smart EQ** — Makes a whole preset for the song or its album, with no AI. Tune with AI opens the chat instead.
6. **Manage** — Every song and album with a saved sound, each with Forget.

### Try it

1. Open Auto EQ at the end of Your EQ’s tools (it fills while any of its parts is on) and switch on Song sounds, Album sounds and Smart correction as you like; each one turns off on its own.
2. While a song plays, press Save for this song to keep the sound you hear. When it plays again its sound comes back, and when a song with nothing saved follows, your own sound comes back.
3. Change the preset, the Tone or a band while a saved song plays and you hear it at once. Save changes keeps it for the song, and so does the Save beside Auto EQ without opening it; Restore, followed by the saved sound’s name, puts the saved sound on again. A change you leave unsaved is not kept: next time the song plays its saved sound. A change on a song with nothing saved becomes your sound instead.
4. In the Library, right-click a song, a selection or an album, or use an album’s Album sound, to choose a preset or keep what is playing now. A song’s own sound beats its album’s; albums change only in the Library.
5. A preset you edit while a song’s or album’s sound plays it, so that it reads “Disco (modified)”, keeps playing as edited when the next song asks for the same preset, from that album or any other. Another preset, or None, still switches; when the loan ends your own sound comes back as it was, and nothing is saved by itself.
6. Manage lists every saved song and album, with Forget. Reset all settings turns Auto EQ off and keeps them.
7. Your saved EQs are in the Save EQ menu in Your EQ’s tools: keep what plays as a named EQ, update the one that is on, put another on, or open Manage saved EQs…. A song saved while a saved EQ is on follows it: update that EQ and the song plays the new version.
8. A song that arrives over Share Audio can bring its sound: Auto EQ plays it as Shared, with that computer’s name, only where you keep none of your own, and Save for this song keeps it.
9. A song or an album can have a preset of its own, made with Smart EQ or Tune with AI and kept in a small file beside the music. It comes first in that record’s Choose a sound and is in no other list. It plays while Song sounds or Album sounds is on.

> **Good to know:** Songs from Spotify, YouTube or the browser are known by the title and artist the player reports, and keep their sounds apart from the Library’s. Films and videos never get a song’s sound. Auto EQ steps aside while DSP is off, a Gaming chain is on or a game plays its own sound.

<a id="config"></a>

## Inspect & back up a chain

EQ → Config shows what the audio engine actually has on disk. The output cards and include tree help you see which device and layers are involved. Export a chain before a large experiment or when moving a setup.

![Inspect & back up a chain](help/config-page.png)

1. **Whether it is applied** — Whether the engine is reading this config at all, said before anything else.
2. **Outputs** — Each output in the config, with its profile and how many filters it applies; Playing now marks the one you hear. Press one to see its chain.
3. **Export and import** — Export chain saves this output’s chain as a .fluideq file; Import chain brings one back onto the output you are listening to.
4. **The chain’s files** — The output’s file and each layer’s file under it, in the order the engine reads them, with what each one says.
5. **Your own file** — The one file FluidEQ never rewrites: put lasting lines of your own here with Edit.
6. **Reload** — Reads the config from disk again.

### Try it

1. Open EQ → Config and choose the output you want to inspect. Read its status and active layers.
2. Use Export chain to save a .fluideq file. Keep a copy somewhere you can find again.
3. To bring a chain back, select the intended output first, then use Import chain and review the result.

> **Good to know:** Generated layer files are rewritten when their settings change; put lasting manual lines in the per-output custom file. The FluidEQ Engine reads its Filter, Preamp, GraphicEQ and Convolution lines; other APO commands and plugins need Equalizer APO.

<a id="dsp"></a>

## Explore the DSP rack

The DSP rack is a chain of studio stages. Under the FluidEQ Engine it processes everything the PC plays; under Equalizer APO it processes Library audio tracks. It is off while FluidEQ is switched off.

![Explore the DSP rack](help/dsp-overview.png)

1. **Normalizer** — Evens out the source’s level before every effect: Loudness, True Peak or off. Picking a chain never changes it.
2. **Denoise** — Repairs hiss, hum and clicks. The neural voice cleaner works on Library tracks.
3. **De-esser** — The De-esser reduces sharp S, T and SH sounds when they occur. Its four groups decide what it hears, what it turns down, how fast, and where in the stereo sound it acts.
4. **Dialogue** — Keeps a film’s voices above its explosions and music.
5. **Exciter** — Adds harmonics for body and air.
6. **Bass Forge** — Adds a real octave below the bass, or its harmonics for small speakers.
7. **Equaliser** — Fifteen parametric bands, with minimum or linear phase.
8. **Knob EQ** — Bass, mid and treble on knobs, with Texture for analogue colour.
9. **Bass Punch** — Shapes the attack, sustain and bloom of the bass.
10. **Dimension** — Widens the stereo picture without changing the mono sum.
11. **Room** — Surround on headphones: each channel becomes a speaker in a room around you.
12. **Dynamics** — Dynamics is a three-band compressor that lifts quiet passages and holds loud ones without adding delay. Use it on music, films, speech or a game’s own sound.
13. **Maximizer** — Raises the level without letting peaks pass the ceiling.
14. **Master** — Final level, loudness target and peak safety.
15. **Curve** — A preset’s or a game’s tone, played on top of Your EQ. Drag a dot to change it.
16. **Crossfade** — Blends one Library track into the next.
17. **Whole chain** — Ready-made chains for music, genres, devices and repairs. Picking one sets every stage at once.
18. **Tune with AI** — A chat that measures a reference you name and puts a draft of the rack on for you to hear. It has a chapter of its own.
19. **Chain actions** — Reset puts the chain back; Save keeps the rack as a chain of your own; Export and Import carry it to another computer. Update shows while one of your own presets plays changed, and puts the sound that is playing into it; FluidEQ’s own presets are never changed.
20. **Rack switches** — All channels runs the rack on every channel of a surround output, or on the front pair alone; On switches the whole rack.
21. **Stage preset** — The open stage’s own presets, with its arrows, Reset and Save, which keep this stage alone.

### Try it

1. Open DSP and pick a chain under Whole chain, at the top: it sets every stage at once. About opens a genre chain’s notes, with listening examples on YouTube.
2. Press a stage in the rail to open it, and switch it on with its own switch; switched off, it is out of the chain and adds no delay, and switching crosses over without a jump. Its preset picker sets that stage alone, and Save beside it keeps just that stage. Its row says how much delay it adds, if any.
3. The Normalizer stands apart from the chains: picking a chain never changes it.
4. Compare with a stage off at a similar volume. Isolate, where a stage has it, plays only what that stage changes. Ctrl-click a dial to put it back.
5. Save keeps the rack and the Curve as a chain of your own, without the Normalizer, Master or Crossfade; Export and Import carry it to another computer, and Reset puts the chain back as it was.
6. All channels runs the rack on every channel of a surround output; the switch beside it turns the whole rack on or off, and the preset’s Curve with it.
7. Dynamics, De-esser, Denoise, the Knob EQ, the Room and Crossfade have chapters of their own. The Game filter is on the Gaming Lab; while a game’s own sound is on, this page rests so nothing here can overwrite it.
8. The Curve, first of the filters, is the preset’s tone: drag its dots, Add band, Start from another curve, or set its Strength. A dot on the rail marks each stage changed since the chain was picked. The Normalizer, Crossfade and Master stay as you set them, even while a song or an album lends its own rack.

> **Good to know:** Louder often sounds better simply because it is louder, so compare at matched levels. Ctrl-click a dial to return it to its default.

<a id="smarteq"></a>

## Smart EQ: a preset with no AI

Smart EQ measures a song or an album of yours and makes a whole preset for it, the Curve and the filters, by FluidEQ’s own rules. No AI, no account and nothing to type.

![Smart EQ: a preset with no AI](help/smart-eq.png)

1. **The record** — The song or album being tuned. Measuring is silent, and your music plays on.
2. **Style** — The genre preset it starts from, read from the record’s tags. Pick another, or none.
3. **Retouches** — Warmer or brighter, less or more bass, gentler or stronger. Press one again to take it off.
4. **Draft** — What the preset changes, and why.
5. **Keep** — Compare with your sound from before, then keep it for the record or as a preset of your own.

### Try it

1. Right-click a song or an album in the Library and choose Smart EQ, or press Tune with Smart EQ in Auto EQ for the song playing; Its album, beside it, tunes the whole record. The pane opens beside the Library or the DSP page. With the graph on screen, points gather over it while the music is measured and close into the preset’s curve.
2. It starts from the style in the record’s tags. Pick another under Style, or No style to go by the measurement alone.
3. Read the draft’s card: every change says why. Before and Draft switch between the sound you had and the new one.
4. Retouch it with one press: Warmer or Brighter, Less bass or More bass, Gentler or Stronger. Each one makes the preset again and checks it; press it again to take it off.
5. Keep it for this song or this album, and it plays whenever the record does; your own sound comes back after. The small key beside it keeps it as a preset of your own.

> **Good to know:** An album’s preset is made from every song of it, the first twenty of a longer one; when its songs are far apart, the pane says it is a compromise. For words such as “less harsh”, use Tune with AI, the other side of the same pane.

<a id="tune"></a>

## Tune with AI

Tune with AI builds a sound profile from a reference you name, in a chat beside the DSP page or the Library. It runs on your own paid Claude plan, through Claude Code signed in on this computer, as the Studio’s chat does; FluidEQ charges nothing for it. The assistant gets what you write and any picture you add, names (songs, artists, albums, genres, playlists, folders, presets, devices), whether a song from outside your Library plays in the Karaoke or in another program, and numbers about your music and your sound, never the audio.

![Tune with AI](help/tune-chat.png)

1. **Who tunes** — The pane’s two sides: Smart EQ tunes by FluidEQ’s own rules, with no AI; Tune with AI is the chat.
2. **Chat options** — The size of the text, your Claude accounts, and Use your own AI.
3. **Draft playing** — Keep it for the song or the album, or as a preset. Bring back plays your sound from before the chat.
4. **Draft** — What it changed and why, with Before and Draft to compare. An earlier draft’s card has Play this one.
5. **Pin** — What the message is about: a song, an album, an artist, a genre, a preset or what is playing.
6. **Tune with AI chat** — Say what you want in your own words, or type @ to pin a reference. The ring beside Send says how full Claude’s context is; press it to see what fills it.

### Try it

1. Open DSP and press Tune with AI at the top, or in the Library right-click a song, an album or several selected songs, or open the ⋯ menu of a folder, a playlist or a genre, and choose Tune with AI: the chat opens beside the page, in the Library to the right of Up next, and starts on that record by itself. The sound panel folds away while it is open. Drag its edge to resize it; its × closes it. In the Library, the key beside Up next opens it again and turns a ring while the chat or Smart EQ is at work.
2. Name a reference: a song from your Library, an artist, a genre, what is playing now, or just words, like “metal, but less harsh”. Type @ in the box, or press Pin over it, to pin a Library song, what is playing, a preset, a genre, an artist or a sound you name to the message. A pinned song stays the reference even when the player moves on to the next one, and “The output, as it sounds now” tunes whatever is playing. Pin an album and FluidEQ measures every song of it, the first twenty of a longer one, so the assistant tunes one preset for all of it. From your words it tells whether to build a new preset or to change the one playing. Before the first message the pane lists every kind of reference: press one to open its list.
3. The assistant measures the songs it picks without playing them, listens for a few seconds to what is playing when it needs to, and reads FluidEQ’s genre notes and presets. Its cards show what it measured, and each draft says what it rests on: measured, heard, FluidEQ’s notes, or knowledge alone. If the music stops, or another song takes over, the listening pauses and asks you to play it again, then goes on.
4. A draft changes the Curve and the rack’s stages, never the Normalizer, the Room or Crossfade. Before it goes on it can be checked on one of your songs, and is refused if it would peak over −1 dBTP or move the loudness too far. If three in a row are refused, the assistant plays the closest it has and says what it does not meet.
5. While a draft plays, Before and Draft on its card let you compare. Keep for this song or Keep for this album makes it that record’s own sound: it plays whenever the record does, your own sound comes back after, and a small file beside the music takes it to another computer. As a preset keeps it among your own. Bring back plays your sound from before the chat, and every earlier draft keeps a Play this one. For a folder, a playlist, a genre or several songs, Keep for these songs saves the draft as a preset of your own and gives it to each of them.
6. Each record you tune has a tab of its own under the pane’s head, and they work side by side; a tab at rest can be closed, and its conversation stays in Past chats. One at a time plays on the output: a tuning that has to wait says who has it and goes on by itself once it is free, with Go to that tuning, Discard that draft and Stop waiting. In the Library, an album being tuned wears a mark on its cover.
7. A draft that changes a preset plays as that preset, named “Disco (modified)”, and stays on when the next song asks for the same preset. When it changes one of your own, Update, beside Save, puts the sound into the preset itself; FluidEQ’s own presets are never changed.
8. A conversation follows its record: tune the same song or album again and it comes back. The ⋯ menu at the top holds the size of the text, your Claude accounts, and Use your own AI, which lets an AI assistant you already use tune your sound with the same tools: its own chapter, Use your own AI, follows.
9. Under Equalizer APO only the Curve is heard across the system; the rest of the draft plays in the Library player.

> **Good to know:** After a draft, say what to change in your own words, “less bass” or “brighter voices”, or name another reference. A draft left playing when FluidEQ closes is still playing at the next start.

<a id="ownai"></a>

## Use your own AI

Let an AI assistant you already use – Codex, Claude Code, VS Code’s Copilot and others – tune your sound with the same tools as Tune with AI. It works on this computer only, behind your key, and the assistant gets names (songs, artists, albums, genres, playlists, folders, presets, devices), whether a song from outside your Library plays in the Karaoke or in another program, and numbers about your music and your sound, never the audio.

![Use your own AI](help/own-ai.png)

1. **Use your own AI** — Adds FluidEQ to every AI assistant on this computer; off takes it out again.
2. **AI assistants on this computer** — Where FluidEQ stands in each assistant: Connected, Updated, Not installed, or what went wrong, with Retry or Update.
3. **Open** — Starts that assistant on a new conversation.
4. **Other AI** — The address and key, for an assistant FluidEQ does not know.
5. **Your request** — Written for the song or album you pressed Tune with AI on. Press it to copy it, then paste it into your assistant.
6. **New key** — A new key stops every copy of the old one at once.

### Try it

1. In Tune with AI, open the ⋯ menu, choose Use your own AI and turn its switch on. FluidEQ adds itself to every AI assistant on this computer and lists where it stands in each.
2. Press Open beside an assistant to start it on a new conversation: the Codex app, Claude Code in a terminal, VS Code’s chat. A conversation that was already open does not see FluidEQ.
3. Under How to use it, the request is written for what you are tuning: press Tune with AI on a song or an album, or on the DSP bar, and it names that record. Press it to copy it, or ask in your own words. With music playing, “tune the current album” is enough: the assistant knows what is playing.
4. Watch it work in the pane: everything it reads, measures and tries, as it does it, but never its chat. The title says how many assistants are connected, and names one only while it works. Keep or Bring back over the pane, as in Tune with AI.
5. FluidEQ keeps every connection up to date by itself. An older one is rewritten, with a copy of the settings file kept beside it, and its line says Updated; one you changed by hand is left alone, with Update. New tools and instructions reach your assistant in its next new conversation.
6. Switched off, FluidEQ takes itself out of every assistant.

> **Good to know:** Start a new conversation in your assistant after switching on: one that was already open does not have FluidEQ’s tools.

<a id="normalizer"></a>

## Normalizer and live level control

The Normalizer changes the source level before the creative stages. Library files can be measured in full; other system audio is learned while it plays. It stands apart from the chains: picking one never changes it.

![Normalizer and live level control](help/dsp-normalizer.png)

1. **Normalization mode** — Off, True Peak, which only lowers, or Loudness, which lowers or raises.
2. **Peak ceiling** — The highest peak it lets through.
3. **Loudness target** — How loud the strongest passages are made.
4. **Source analysis** — What it measured in the song, and the gain it applies.
5. **Live before / after** — The level before and after, left and right.

### Try it

1. Open DSP → Normalizer and choose Off, True Peak or Loudness. For external audio, the same card is called Live level control, with Peak protection and Live leveling modes.
2. For True Peak, set Peak ceiling. This mode lowers a source when its peaks exceed that limit; it does not boost quieter sources.
3. For Loudness, set Loudness target and Peak ceiling. The target applies to the loudest three-second passages; clips shorter than three seconds use integrated loudness.
4. For Library playback, let Source analysis finish. Read Foreground loudness, Integrated loudness and Applied gain: the first describes the strongest passages, while the second measures the whole track.
5. For Live, play the source while Learning source is shown and watch for Holding gain. A louder passage may lower the gain; quiet passages keep their relative level.
6. Check Applied gain and any limiting reason before raising the target. Peak headroom and the boost limit can prevent reaching it. Compare at a similar listening volume; one foreground target does not make every track’s whole-song loudness identical.

> **Good to know:** This differs from Auto normalize in the left rail, which manages EQ headroom, and from Master, which trims the finished output. None can repair distortion already in a recording.

<a id="denoise"></a>

## Denoise & source analysis

Denoise reduces hiss, mains hum and clicks. Under the FluidEQ Engine it works live on anything the PC plays; the neural voice cleaner and the scanned noise floor are for Library tracks. Stronger reduction is not automatically better.

![Denoise & source analysis](help/dsp-denoise.png)

1. **Presets** — Starting points for a gentle or a strong clean-up, hiss, hum, clicks, vinyl, tape or a podcast. Save keeps your own.
2. **Isolate** — Plays only what Denoise takes away, so you can check it takes nothing you want to keep.
3. **Noise picture** — The sound against its noise floor, with the hiss reduction, the hum and the click repairs drawn as they happen.
4. **Source analysis** — On a Library track: the noise floor, the hum and the clicks a minute, measured from the file itself. Rescan measures again.
5. **Hiss** — Lowers the steady hiss under the music. Reduction limit leaves a little of it, so what remains does not warble.
6. **Hum** — Notches out mains hum and its harmonics. Auto takes 50 or 60 Hz from what the scan found.
7. **Clicks** — Finds and bridges short clicks and crackle; anything longer is left alone, so drums survive.
8. **Voice** — The neural voice cleaner, for Library playback. Its model downloads the first time you use it.
9. **What it is doing** — How much it is reducing right now, the clicks repaired, and any moment the voice cleaner fell behind.

### Try it

1. Play something with the noise you want to reduce and select Denoise in DSP.
2. Switch on Hiss, Hum or Clicks with a light setting, and listen to quiet passages and to musical detail.
3. Increase reduction gradually, then bypass the stage to check that the improvement is worth any loss of detail.
4. For a Library file, let its source analysis finish before comparing the measured noise floor or neural voice cleaner. Live system audio can use hiss, hum and click reduction, but the neural voice cleaner is for Library playback.

> **Good to know:** Listen for softened detail and watery or pumping textures. This is not a microphone cleanup. If you hear no change, confirm the rack and the stage are both on.

<a id="deesser"></a>

## De-esser: soften sharp voices

The De-esser reduces sharp S, T and SH sounds when they occur. Its four groups decide what it hears, what it turns down, how fast, and where in the stereo sound it acts.

![De-esser: soften sharp voices](help/dsp-deesser.png)

1. **Find** — Sensitivity is measured against the song’s own level, so a quiet track and a loud one are treated alike.
2. **Reduce** — Turns down only the frequencies the S is made of, and follows it as it moves.
3. **Timing** — Catch the start reacts just before each S, so its first edge is not missed. Let go sets how fast the treble comes back after it.
4. **Where** — Turns down the sharp S, T and SH of a voice only while they sound, and leaves cymbals and the rest of the treble alone.

### Try it

1. Open DSP → De-esser, switch it on and try a preset while a recording with a sharp voice plays.
2. In Find, set the lower and upper listening frequencies around the harsh sound, then raise Sensitivity until those sounds are caught without reacting to every bright note.
3. In Reduce, Spectral follows only the offending frequencies; Treble turns down the upper band. Whole voice lowers the entire sound and is intended for an isolated voice. Set how far it may reduce, and the width where available.
4. Use Timing to catch the beginning of the sound and set how quickly the treble returns. In Where, Centre only concentrates on a centred voice; Keep cymbals protects bright hits.
5. Turn Isolate on to hear only what is removed, then turn it off to judge the complete recording. The display follows the control you are adjusting and shows what the stage did.
6. Save a useful setting from the stage’s preset bar. Choosing a whole-rack chain later can replace the stage settings, so save the complete rack too if you want to keep it.

> **Good to know:** If a voice lisps or the music loses air, reduce Sensitivity or the maximum reduction. This is playback processing, not a microphone effect.

<a id="dialogue"></a>

## Dialogue: hear the voices in a film

Dialogue keeps a film’s voices above its explosions, music and effects. It measures the loud moments against the voices themselves, so you do not have to ride the volume.

![Dialogue: hear the voices in a film](help/dsp-dialogue.png)

1. **Preset** — Keeps a film’s voices above its explosions and music.
2. **Clarity** — Everything else steps back
3. **Guard** — Never more than this over the voices
4. **AI voices** — Finds the voices with the voice model, so music and explosions step back twice as far without taking the voices with them. Uses more processor and delays the sound about 90 ms.

### Try it

1. Open DSP → Dialogue, switch it on and pick a profile: Movie, Dubbed film, Night or Series. The Movie and Movie · Room presets switch it on for you.
2. Raise Clarity until every word is easy to follow: it sets how far everything else steps back while someone speaks.
3. Raise Guard if explosions still jump out: it sets how far above the voices a loud moment may go.
4. Turn Voices only on to hear what the filter takes for voices, then turn it off again.
5. For a cleaner separation, download the voice model and switch AI voices on. It uses more processor and delays the sound about 90 ms.

> **Good to know:** If the background sounds as if it breathes in and out, lower Clarity. Dialogue is made for films and series; leave it off for music.

<a id="knobeq"></a>

## Knob EQ: shape the sound by ear

The Knob EQ is an equaliser you play like an analogue console: bass, mid and treble on knobs, no curve to watch, and Texture for the colour of valves, tape or transformers. It plays right after the Equaliser in the rack and adds no delay.

![Knob EQ: shape the sound by ear](help/dsp-knob-eq.png)

1. **Preset** — Seven presets to start from, with the ones you saved listed first. The arrows step through them; turn any knob and it reads Custom.
2. **Reset** — Reset puts every range flat and Texture at none, leaving the switch as it is. Save keeps the knobs as a preset of your own.
3. **Isolate** — Plays only what the Knob EQ changes: what a boost and Texture add, and what a cut takes away. A way of listening, never kept in a preset.
4. **Output level, left and right** — The output’s level, left and right, as you hear it. The light behind the scales warms as Texture rises.
5. **Bass** — Gain lifts or cuts the bass by up to 12 dB, Freq sets where, from 30 to 300 Hz, and Focus goes from a shelf to a bell.
6. **Mid** — The same three knobs for the middle, from 200 Hz to 6 kHz. Here Focus goes from a wide bell to a narrow one.
7. **Treble** — The top, from 2 to 20 kHz. Focus goes from a shelf, which moves all the treble above Freq, to a bell.
8. **Texture** — How much analogue colour is added, from none to 100 %. At none, the sound passes untouched.
9. **Sound texture** — The colour’s kind: Valve is warm and round, Tape softens peaks, Iron gives the bass weight, Transistor adds edge and Silk adds air. The lit lamp is the one playing.

### Try it

1. Open DSP → Knob EQ and switch it on. Start from a preset such as Warm vinyl or Open air; the arrows beside it step through them.
2. Each range has three knobs. Gain lifts or cuts it by up to 12 dB. Freq sets where it acts: 30 to 300 Hz for the bass, 200 Hz to 6 kHz for the mid, 2 to 20 kHz for the treble.
3. Focus sets the shape. For the bass and the treble it goes from a shelf, which moves everything beyond Freq, to a bell around it; for the mid, from a wide bell to a narrow one. Whatever the Focus, Gain is what you hear at Freq.
4. Turn up Texture to add analogue colour, and pick its kind with the lamps beside it: Valve, Tape, Iron, Transistor or Silk. Point at a name to read what it does; the lit lamp glows brighter as Texture rises.
5. The two needles show the output’s level, left and right, as you hear it.
6. Reset puts every range flat and Texture at none; Save keeps the knobs as a preset of your own. Ctrl-click a knob to put it back.
7. With an older FluidEQ Engine the page says the Knob EQ needs the newest one, and offers the update once it is ready; the rest of the rack keeps playing meanwhile.

> **Good to know:** Compare at a similar volume: a boost often sounds better only because it is louder. A little Texture goes a long way; the presets use between 15 and 50 %.

<a id="dynamics"></a>

## Dynamics: quiet and loud passages

Dynamics is a three-band compressor that lifts quiet passages and holds loud ones without adding delay. Use it on music, films, speech or a game’s own sound.

![Dynamics: quiet and loud passages](help/dsp-dynamics.png)

1. **Lows** — Under 150 Hz: the boom of a blast, a kick, an engine.
2. **Middle** — 150 Hz to 4 kHz: voices, steps and most of the sound.
3. **Highs** — Over 4 kHz: detail, air, the edge of a step.
4. **Timing and level** — How fast a hold arrives and a lift comes back, and how loud the result is.

### Try it

1. Open DSP → Dynamics, switch it on and choose a preset as a starting point. Everyday presets are here; presets for games are in the Gaming Lab.
2. The three bands cover lows below 150 Hz, the middle from 150 Hz to 4 kHz, and highs above 4 kHz. Tune the band containing the sound you want to change.
3. Under Lift, Below sets when quiet sound is raised, Ratio sets how strongly, and Up to limits the added gain. A ratio of 1:1 leaves it alone.
4. Under Hold, Above sets where loud sound is reduced and Ratio sets how firmly. Lowering Above makes the hold act more often.
5. Set Attack and Release for the response, Mix to blend with the unprocessed signal, and Make-up to adjust the result’s level. Compare at a similar listening volume.
6. Each band has its own curve, level in across and level out up. Drag a hollow point to set where a lift or a hold starts and a filled one to set how strong it is, or type an exact value in the table under it. While sound plays, a dot rides each curve to show what the band is doing now. If a notice asks for an Engine update, sound processing may already work while the live display needs the update.

> **Good to know:** Keep the loudness similar when comparing. Strong lift also brings quiet background noise forward; less Mix can keep more of the original movement.

<a id="room"></a>

## The Room: surround on headphones

The Room turns headphones into a listening room. Every channel of the sound becomes a speaker standing around your head, rendered through a measured head and the reflections of a room you shape yourself, so a film sits in front of you and a game surrounds you. It needs the FluidEQ Engine and headphones; on speakers it does nothing useful.

![The Room: surround on headphones](help/dsp-room.png)

1. **Room preset** — The rooms to start from, grouped like every other stage's profiles; Custom once you shape one.
2. **Save** — Name the room as it stands; it comes back with a press.
3. **What the room is doing** — Read from the engine: which speakers the playing stream reaches, or why the room is idle.
4. **The room from above** — The room from above: walls that fade as they absorb, the speakers on their ring, the head in the middle. All of it is drawn to one scale, so a speaker standing further out than the room is wide is drawn outside its walls. Drag one and its pair moves with it; hold Shift to move it alone.
5. **The chosen speaker** — Press a speaker in the room and this pane becomes its own: its angle as a number, its own distance, its level, and Mute or Solo to hear it alone.
6. **Make it yours** — How much of the walls you hear, the soft tail after them, and how far the speakers stand. Size, Walls and the tail's own length and tone are in Room character below.
7. **Bass and centre** — Sends the speakers’ bass to the sub or keeps it full range, at a crossover you choose, and sets the centre and the sub’s levels.
8. **Stereo source** — For a stereo source only: keep it a front stage, or fill the room around you by the amount you choose.
9. **Your head** — The measured head the room renders through — small, medium or large — and the listening test that picks it for your ears.

### Try it

1. Open DSP, choose Room in the rail and switch it on. Stereo becomes two speakers in front of you; a 5.1 film five and the sub; a 7.1 game the whole ring. The line under the presets says which.
2. Pick a room under Room preset — the recorded rooms first, then the featured ones, the classic ones and your own — or turn Space, Ambience and Distance yourself and drag a speaker around the ring. Speakers the playing stream cannot reach are drawn asleep.
3. A recorded room is a real one, measured with a microphone in each ear: its size, its walls and the places of its speakers are the recording’s, and Space, Ambience, Tail length and Tail tone still shape it. At the foot of the list, Room library says where each one is and who recorded it, and My rooms opens yours: WAV files, a folder of them, a HeSuVi or Impulcifer file, or an Equalizer APO config.
4. Press a speaker: the pane beside the picture becomes its own, with its angle, its distance, its level, and Mute or Solo.
5. Under Your head, press Start the listening test and answer five short listening pairs: the room takes the head that puts sounds in front of you. Small, Medium and Large can be chosen by hand too.
6. Save a room you like under a name; a saved room comes back with a press and never changes your head.

> **Good to know:** Games and films only send their surround channels to an output Windows believes has that many speakers: when the driver takes it, the output panel offers one press to 7.1.

<a id="crossfade"></a>

## Crossfade and custom fade curves

Crossfade overlaps consecutive Library tracks. Its playback settings are separate from the DSP filters and do not crossfade other apps or Karaoke.

![Crossfade and custom fade curves](help/dsp-crossfade.png)

1. **Crossfade** — The song ending and the one starting, as they cross.
2. **Duration** — How long the two songs overlap.
3. **Fade curve** — Equal power, Smooth or Linear, or Custom to draw your own.

### Try it

1. Put at least two tracks in the Library queue. In DSP, choose Crossfade under Playback options and switch it on.
2. Set Duration, then choose Equal power, Smooth or Linear. Let the first track reach its ending to hear the overlap.
3. Choose Custom to shape the outgoing and incoming fades. Drag the handles, or focus a handle and use the arrow keys to adjust it.
4. Watch both curves and the combined level. Keeping both high together can make the overlap louder.
5. Save curve keeps a shape under its own name; choose it again from the saved list. Reset shape returns the editable shape to its starting form.

> **Good to know:** If the controls are unavailable, start a Library audio track. A fade shape changes the transition between songs, not the EQ curve of either song.

<a id="mic"></a>

## Your microphone’s sound

The Mic tab gives each microphone a voice rack of its own. The FluidEQ Engine runs it on the microphone itself, so Discord, OBS, a game or a call hears your voice as you shaped it. It needs the FluidEQ Engine.

![Your microphone’s sound](help/mic-page.png)

1. **Mic processing** — Turns the whole voice rack on or off for this mic.
2. **The stages** — In the order your voice meets them, each with its switch, a meter that moves with your voice and the delay it adds. Press one to open it.
3. **Mic’s own effects** — What the mic’s maker puts on your voice before FluidEQ, and what Windows does around the mic. Its switch asks Windows for permission each way.
4. **Microphone** — The microphone you are shaping, and the one Windows’ apps and calls record; each one keeps its own sound. The line under it says whether the engine is working on it now.
5. **Your voice** — Faint is what the mic picks up, bright is what others hear, and grey showing is what the filters took.
6. **Mic profile** — Ready-made voice sounds by use, by mic, for singing and as voice effects. A change marks the profile tuned; Reset brings it back.
7. **Delay** — How much the whole rack delays your voice, as the engine measures it.

### Try it

1. Open Mic in the header and choose your microphone at the top: it becomes the mic Windows’ apps and calls record, and a notice says when they record another, with one press to put yours back. If FluidEQ is not on it yet, press Set up on this mic; Windows asks for permission once.
2. Pick a Mic profile by use — Streaming, Podcast, Game chat, Meetings — by mic, for singing, or a voice effect. It sets every stage for a voice; a stage you change marks the profile tuned, and Reset brings it back.
3. Press a stage in the rail to open it. Each has its own switch, a meter that moves with your voice and the delay it adds; a stage switched off is gone from the sound completely.
4. Speak and watch the picture: faint is what the mic picks up, bright is what others hear, and grey showing is what the filters took. Hear the final result plays it back to you; wear headphones, or it howls.
5. Mic’s own effects shows what the mic’s maker puts on your voice before FluidEQ. Switching them off stops the voice being cleaned twice; Windows asks for permission, and switched on again they come back exactly as they were.
6. Under them, In Windows, around this mic shows what Windows itself does with the mic: whether it is the default and the default for calls, Bluetooth call mode, a boost or the driver’s automatic gain, Listen to this device, the apps recording it now, an app that can take it for itself, and calls turning other sounds down. FluidEQ only reads them: the ones that spoil your voice light up the rail’s last row, Look again reads them afresh, and Windows’ sound settings are where to change them.

> **Good to know:** A stage switched off leaves the voice untouched and adds no delay, so if Delay reads high, switch off what you do not need. Under Equalizer APO the Mic tab has nothing to run on.

<a id="graph"></a>

## The graph and its controls

The response graph draws your EQ curves over the live sound. Its options rest out of sight and come back under the pointer: the legend in one corner, and along the foot the gallery of looks, the one on the graph in the middle with its switches, View and full screen, the ones before and after it at the ends. What the gallery offers changes with the look: a standard style or a scene.

### With a standard style

![With a standard style](help/graph-style.png)

1. **Legend** — The name of every curve drawn, and Live output for the wave. Press one to hide or show its drawing; the sound stays the same.
2. **Previous style** (`Ctrl+Space`) — Steps back to the previous look.
3. **Styles and scenes** — Opens every style and scene.
4. **Place in the walk** — Where this look stands among the ones the arrows step through.
5. **Colouring** — Colours the style: Auto, Flat, Frequency, Level or Heat.
6. **Edit look** — Changes this style’s colours, motion and peaks. Save changes the style, Save as copy makes one of your own, and Restore original brings FluidEQ’s back.
7. **Grid** (`Ctrl+G`) — Shows or hides the grid and scales.
8. **View** — What the graph draws and how: every curve, the labels, the legend, the wave, the grid, the frequency range and the meter.
9. **Full screen** (`Ctrl+F`) — The graph fills the screen.
10. **How to edit on the graph** — Point at it for the moves: drag a point, Ctrl or Shift to select, Ctrl+scroll for Q, Ctrl+drag to move a group as a bell.
11. **Next style** (`Space`) — Steps forward to the next look.

### With a scene

![With a scene](help/graph-scene.png)

1. **The scene and its maker** — Which scene is playing and who made it. Press it to choose another style or scene.
2. **Like** — Likes the scene playing, which gives its maker points. On a scene of your own it shows how many likes it has.
3. **Edit look** — What this scene lets you change: its controls, its colours, how it answers the music and the window’s colours.
4. **Dynamic lighting** — Lights your RGB devices with this scene.

### The View menu

![The View menu](help/graph-view-menu.png)

1. **Full screen** (`Ctrl+F`) — The graph fills the screen.
2. **Curves** (`Ctrl+W`) — A switch for each curve the graph draws, in the order they are applied. Ctrl+W walks Wave only, Wave with curves and Curves only; Ctrl+S walks back.
3. **EQ labels** — Each band’s frequency, Q and gain over its point.
4. **Wave** — The live wave of what you hear, drawn in the look you chose.
5. **Frequency range** — How much of the spectrum the graph spans: 10 Hz–20 kHz to start with, 20 Hz–20 kHz, 10 Hz–30 kHz, or 20 Hz–16 kHz where records have sound. With the grid off it spans 20 Hz–16 kHz.
6. **Analyzer slope** — Tilts the analyzer, and the spectrum every scene hears, by up to 6 dB per octave, so music, which falls towards the treble, reads flatter. Off by default; standard styles that do not draw the analyzer ignore it.
7. **How it is drawn** — Frame rate and Quality, kept apart for standard styles and scenes.

### Try it

1. Click the look’s name to choose a style or scene. The arrows beside it, Space and Ctrl+Space step through them.
2. Open View for what the graph draws — every drawing has its switch, each curve its own — the frequency range, the wave’s height and position, and How it is drawn: the frame rate (every frame your display offers, or 60, 30 or 15, held at 60 on battery) and the Quality: Auto, Balanced or Full. Standard styles keep their own choices, apart from scenes.
3. A scene’s own controls — whatever its author left for you to set — its colours and the window’s are in Edit look, beside its name; Use its own wave, in View, puts the wave back to the height and position that author chose.
4. Double-click the plot to fill the screen with it, and double-click again to come back. In full screen the window’s top edge brings the header and its bottom edge the transport; a click puts them away.
5. Keys: Ctrl+F full screen, Esc back, Ctrl+G the grid, Ctrl+W and Ctrl+S walk Wave only, Wave with curves and Curves only, Ctrl+I which way the wave faces, Ctrl+A every band. On a band’s point, drag to move it, use the arrow keys to step it, and right-click for its menu; Ctrl+scroll changes the Q of a selected point.
6. Press a curve’s name in the graph legend to hide or show its drawing. This leaves the sound unchanged. Remove or change the layer under Curves when you want to change what you hear.
7. Under any page but EQ the graph shares one card with the page, with tabs along its top: Graph, then Your EQ, Preset and Tone, the EQ page’s own. Each opens in the graph’s place, so your bands, a preset or the Tone are at hand without leaving the page, and each page remembers its tab.

> **Good to know:** Everything here changes only the drawing, never your sound.

<a id="looks"></a>

## Styles and scenes

Standard styles are free drawings of the live sound that you can colour and design yourself: Spectrum wave for a clean trace, LED bars and Neon bars for punch, Skyline, Glass towers and Echo for whole scenes. Scenes are living pictures drawn on the graphics card, such as Alpine, Aurora, Bloom and Neon City, where the bass, the beat and the treble each move something different. The graph styles that come with Plus and with its window themes have a drawing of their own, made of a real thing, such as poker chips, stained glass or a cord of lights; they are under Illustrated.

![Styles and scenes](help/look-picker.png)

1. **Search** — Finds styles and scenes by name, maker or category.
2. **Places** — Everything, Favourites (every look you starred), New and updated, the kinds of style and every category of scene, each with how many it holds.
3. **From** — Who made it: FluidEQ, members, or you.
4. **Styles and scenes** — Each look as a picture. New or Updated marks what changed, and Playing marks the look on the graph.
5. **View and order** — Pictures or a detailed list, sorted by newest, recently updated, name or most used.
6. **Automatic scene switching** — Changes the look every 10 seconds to 2 minutes.

### Try it

1. Click the look’s name on the graph. Choose a place on the left, or search everything at once.
2. Use From to see only FluidEQ’s looks, members’ scenes or your own. A scene that is not yours yet is locked, and choosing it explains how to get it.
3. On a standard style, press Edit look to change its colours, motion and peaks. Save changes the style itself, Save as copy makes a look of your own under From: Yours, and Restore original brings FluidEQ’s back. Its colours are a gradient: pick a ready-made one, or press the bar to add a point, drag it and click it for its colour. Texture lays a pattern or a picture over it at the Tile size you choose, and Moves with the music lets it move. Body cuts the figure into Segments, Pixels, Lamps or Strata at the Cell size you choose, Light makes it Glass, Satin or a moving Sheen, Beat pulse flares it on every beat, and Particles throws Sparks, Motes or Flakes.
4. Point at a look and press its star to keep it in Favourites, under Everything; Favourites are kept on this computer, and New and updated wears a sparkle. A style’s editor shows only the settings that style uses, and the Spectrogram takes a texture or a picture too.

> **Good to know:** A scene brings its own colours: its controls, its colours and its attack and release are in Edit look, beside its name. Standard styles have graphics settings of their own in View, apart from scenes, both on Auto quality to start with, and scenes draw on the fast graphics card. If a scene cannot run on this computer, the graph draws a free style instead of a blank plot. On the Analyzer, Fine detail in Edit look draws every note and harmonic on its own and writes the frequency of the loudest ones.

<a id="plus"></a>

## Your account, Plus and credits

An account is optional: everything that was free runs on this computer without one. Signed in, Plus, on the title bar, holds Featured, the Gallery of scenes, where Create scene opens the Studio, a shelf for every kind of look for FluidEQ itself, and Dynamic lighting. The Plus subscription plays every scene in the Gallery for as long as you are a member, in FluidEQ and FluidWallpapers alike, and gives you each look from the day it joins Plus. A credit keeps one scene for good, with or without Plus; a confirmed account gets 1 credit free, and packs of credits are paid once.

![Your account, Plus and credits](help/visualizers-rail.png)

1. **Scenes** — Scenes by FluidEQ and members, ready for your music.
2. **DSP skins** — Looks for FluidEQ itself, got with credits, or with Plus from the day each joins it. The heart likes one, and Featured starts with the ones people like most.
3. **Dynamic lighting** — Your RGB devices follow the scene.
4. **Collapse the sidebar** — Folds the rail to its pictures; it opens again on hover.

### Plus, at the head of the gallery

![Plus, at the head of the gallery](help/plus-offer.png)

1. **Plus** — Every scene in the gallery, new ones too, for as long as you are a member, here and in FluidWallpapers.
2. **Get Plus** — Opens the plans, monthly or yearly; you pay on Stripe’s page in your browser.
3. **A credit** — Keeps one scene for good, with or without Plus.

### Try it

1. Open Plus and press Sign in, or Create your free account and type the six-digit code sent to your email. Once you are in, your account is the card at the foot of the tab’s left rail.
2. Choose Scenes. Open a scene, watch it, and press Get to keep it for good with a credit, or take Plus for every scene.
3. For Plus, press Get Plus at the head of the Gallery and choose monthly or yearly; it is paid on Stripe, in your browser. Manage Plus, in your account, changes or cancels it, and Renew Plus takes a cancelled one up again.
4. For more credits, open your account from that card and choose a pack. It is paid once on Stripe, in your browser.
5. Never had Plus? Try Plus free, on the same page, gives you a whole week of it with no card, with up to 40 scenes and 40 looks. It simply ends. Without Plus, Dress your FluidEQ at the top of the sound panel shows the themes, graphs, scenes and knobs large, and your free week starts with the one you pick.
6. Window themes, DSP skins, graph styles, knobs, sliders, top waves and meters are looks for FluidEQ itself, each kind on a shelf of its own; Featured opens on a parade of the newest. Wear one you have from its card, its page or Yours; Buy keeps one for good with credits, and one still on its way, under Coming soon, can be bought before its day and arrives on it. A look never changes the sound.
7. A window theme dresses the whole window, its keys, switches, sliders, menus and dialogs included, and puts on the graph style, knobs, sliders, top wave and meter it brings. The ≡ menu’s Look column lists what you wear: press a part to choose another, or its × to take it off. The filters of the DSP page, the Mic page and the Gaming Lab become devices of the theme, worked as always, and the Compact player wears it too.
8. The theme show changes your window by itself. Press Show on the cards of the themes you like, then Play in the title bar, in the ≡ menu’s Look column or in the compact player’s menu. Its panel sets how often it changes and in what order; press a theme in its list to go straight to it. A theme you put on yourself always wins, and Put mine back returns the window you had before. If that leaves the title bar full, Share a picture of FluidEQ is in the ≡ menu.

> **Good to know:** The app never sees your card. Packs of credits are paid once; Plus renews until you cancel it, and once cancelled every scene still plays until the date shown. When Plus ends, the scenes and looks it gave stop and leave this computer, and what you kept with credits stays yours. An account stays signed in on up to five computers.

<a id="gallery"></a>

## The Scenes gallery

The gallery brings together FluidEQ’s own scenes and scenes published by members. Anyone with an account can browse the gallery. If a scene has a published preview, its silent ten-second clip loops until you move on. Scenes without a clip show their cover. A scene you get with a credit plays with your music and stays in your looks. With Plus every scene in it plays; without it, the gallery opens on Plus.

![The Scenes gallery](help/visualizers-gallery.png)

1. **Search scenes or makers** — Finds scenes and makers.
2. **Sort** — Most liked, liked this week, or newest.
3. **Categories** — Opens a panel of every category, its mark and how many scenes it holds; pick one to show only that kind.
4. **Made for** — Shows the scenes made for FluidEQ, those made for FluidWallpapers, or both.
5. **A scene** — Its picture opens the scene. Get offers Plus, or keeps just this scene with a credit, and the heart likes it.
6. **Your scenes** — The scenes you published, with their likes.

### A scene's page

![A scene's page](help/gallery-scene.png)

1. **Play on the graph** — Plays the scene on the graph. A scene you do not have yet offers Plus first, and keeping just this one with a credit.
2. **Open in Studio** — Opens FluidEQ’s scene in the Studio to see how it is made.
3. **Back** — Back to the gallery, where you left it.

### Try it

1. Open Plus → Scenes. Search, sort by Most liked, This week or Newest, or press the categories key for a panel of every category and pick one.
2. Open a scene and press Get to keep it with a credit, then Play on the graph. The arrows, or ← and →, step between scenes.
3. Like the scenes you have with the heart, and report one that should not be there.

> **Good to know:** Scenes in your looks update themselves, and a scene’s page shows the version it is on and what is new in it; only the latest version plays. A scene you publish appears once FluidEQ’s maker has approved it. Open in Studio shows how FluidEQ’s own scenes are made. A 3D scene says so on its card and its page, with the keys that move its camera. While a scene plays, Edit look → Window colours chooses what the window wears: Original, Colours or Ambient.

<a id="studio"></a>

## Make scenes in the Studio

The Studio turns a description into a scene. Your own AI assistant writes the scene in a project folder, and FluidEQ plays each version on your music the moment it is saved. The Studio is free for every account.

![Make scenes in the Studio](help/studio-bench.png)

1. **Project** — Your projects, and FluidEQ scenes to look inside.
2. **Stage** — The scene, playing on your music. Double-click for full screen. Its plate opens the graph’s frequency range and slope, and Ctrl+G shows or hides its grid.
3. **Fullscreen** — Tries the scene full screen.
4. **Make with AI** — Ask Claude for a change in your own words. Each reply that changed the scene can bring that version back.
5. **Work on the scene** — Tune tries the wave and the scene’s own settings, Code shows its code as your AI saves it, Performance how it runs here, and What it hears now is open below.
6. **Preview audio** — Test signals that drive only this preview.
7. **What it hears now** — What the scene receives: level, beat, bass, mids, treble. The spectrum runs from 10 Hz up to the output’s limit, hatched where nothing was measured.

### Try it

1. Open Plus → Scenes, press Create scene, then New project…. Give it a name; FluidEQ makes its folder with a scene that already moves.
2. Describe your idea, open the folder in your AI assistant, and paste the prompt from Copy AI prompt.
3. Or type what should change in the chat beside the stage: Claude Code on this computer, signed in with your own plan, edits the scene and plays each version. Every reply keeps its version, with Bring back. An empty chat offers ideas to start from, mostly audio displays, and on an open scene, changes to try. The + in its message box adds a picture, shows four ideas that move with your music so you can pick or mix them, or picks a skill for that message, such as LED meters or glass. Ask for something open and it asks which way to go first.
4. Watch the stage as files are saved and try the test signals. Then Add to my looks, Publish… or Export….
5. In Publish…, write a line about the scene or press Write with AI, then Send for review: FluidEQ records the silent ten-second preview for the Gallery on the demo song as it sends.
6. The arrows beside the project’s name step through your projects, with where you are between them, such as 3 of 23. The stage’s plate opens the graph’s frequency range and slope, the same setting as the graph’s View menu, and Ctrl+G shows or hides the stage’s grid.
7. As Publish… opens, a graph scene is checked for Grid and scale: every frequency on its grid line and every level on the dB scale, in ten places at three levels, one of them with the slope on, and out to the graph’s ends past 20 Hz and 20 kHz. If something is off, Publish says what in your language, and Ask the chat to fix it hands it to the scene’s chat.
8. In Tune, right after a Reset, the same button reads Undo and puts back what was there, the AI’s work included.

> **Good to know:** Double-click the stage for full screen. Look inside a FluidEQ scene… opens one of FluidEQ’s own scenes to learn from; it cannot be published. Scenes that flash hard or run too heavy are held back. A scene you publish is read by FluidEQ’s maker first, and once it is approved it plays free for you everywhere. A scene can be published at up to 10 MB, and a chat opens again where you left it. The Studio’s AI specialises in visualizers for your music on the EQ grid, and still builds whatever you ask. A project’s chat is the same chat in FluidWallpapers’ Studio; while FluidWallpapers answers in it, what you send waits its turn.

<a id="desktop"></a>

## Desktop backgrounds

FluidEQ draws scenes in its graph, its players and the Studio. Desktop backgrounds, 3D wallpapers and scenes with words live in FluidWallpapers, its companion app, on one monitor or on all of them.

### Try it

1. Get FluidWallpapers from fluidwallpapers.com. While a scene is on the graph, Want a scene on your desktop? in the graph’s View menu opens that scene there; the foot of Plus’s rail goes there too.
2. Sign in to FluidWallpapers with the same account: Plus plays every scene there too.
3. Once FluidWallpapers is installed, those same buttons open it.

> **Good to know:** One Plus subscription and one balance of credits for FluidEQ and FluidWallpapers: with the same account they count in both apps.

<a id="lighting"></a>

## Dynamic lighting (beta)

Dynamic lighting lights your keyboard, mouse, mousepad, headset and stand with the scene on the graph, through Windows Dynamic Lighting and Razer Chroma. It is in beta, so tell us how your devices behave.

![Dynamic lighting (beta)](help/lighting-page.png)

1. **Light my devices while a scene plays** — Lights your devices while a scene plays.
2. **Browse scenes** — Opens the gallery to choose a scene.
3. **Live desk preview** — Your own desk, lit with the colours sent to it.

![Dynamic lighting (beta)](help/lighting-tuning.png)

1. **Your devices** — Every device found. Click one to tune it alone; All devices, above the list, tunes them all at once again.
2. **Lighting style** — Scene, Colour wave, Spectrum or Beat ripple, kept for each scene.

### Try it

1. Open Plus → Dynamic lighting and switch it on, or press the lighting button beside a scene on the graph.
2. Choose this scene’s lighting style — Scene, Colour wave, Spectrum or Beat ripple — and set its brightness and what it responds to.
3. Click a device under Your devices to tune it alone; All devices goes back to every device.

> **Good to know:** If Windows keeps a device for another app, the page names the setting to change and opens it for you. Razer devices need Razer Synapse running, with Chroma Apps allowed.

<a id="online"></a>

## Listen with Online Media

Online Media plays YouTube, YouTube Music, Bandcamp, Twitch and Suno inside FluidEQ, laid out like the Library: the sites and your recent searches down the rail, the bar over the page. What plays goes through your EQ like any other app; playback and sign-in are each site’s own.

![Listen with Online Media](help/online-page.png)

1. **Sites** — The sites. A dot beside one says it is playing. The pin above them folds the rail to its icons.
2. **Recent searches** — What you searched before. Press one to search the open site again; its × forgets it.
3. **Match FluidEQ’s colours** — Colours the site’s page to match FluidEQ, on your screen only. Videos, pictures and logos are never changed, and sites with light pages keep their own.
4. **Sign out of all sites** — Clears every login, cookie and cached page the player holds.
5. **Back, forward and reload** — Move through the pages you opened on the site, or load the page again.
6. **Search the current site** — Searches the site that is open, and keeps the search in Recent searches.

### Try it

1. Pick a site on the rail. Search it from the bar, or find something on its page and start it.
2. Press a recent search to run it again on the site that is open.
3. Go to another tab while it plays: the page keeps playing, and the bar at the foot of the window follows it.
4. Turn on One player at a time if FluidEQ and other players should pause each other instead of overlapping.

> **Good to know:** Under the FluidEQ Engine, Online Media goes through your EQ and the DSP rack like every other app. Under Equalizer APO the rack stays with Library tracks.

<a id="library"></a>

## Browse and tidy your Library

The Library gathers the music and videos on your drives in one page: the shelves down the rail, a bar to find and lay them out, and where you are under it. Covers and details come from the files’ tags, which the tag editor puts right.

![Browse and tidy your Library](help/library-page.png)

1. **Shelves** — What the Library holds, with how much is on each. Folders opens a tree of your folders under it.
2. **Playlists** — All your playlists, where a new one is made; Favourites and your own under it.
3. **Add folder** — Adds a folder of music or videos. Your folders, under it, lists them and removes one.
4. **Back and forward** — Steps back and forward through the places you opened.
5. **Search songs, artists, albums** — Finds songs, artists and albums in the whole Library.
6. **How the library is shown** — Details, Grid or Cover Flow, on every shelf.
7. **Sort** — Orders the shelf by title, artist, year, recently added, most played and more. The arrow turns the order round.
8. **Up next** — Opens and folds the right pane: the song playing, Up next, Details and Lyrics.
9. **Album** — Opens the record. Right-click it to play all of it, queue it, add it to a playlist or edit its tags.
10. **Rescan** — Says whether the Library is up to date. Rescan reads your folders again for changes; Force rescan, beside it, reads every file afresh.

### An album in the tag editor, after Fix tags

![An album in the tag editor, after Fix tags](help/library-tags.png)

1. **Fix tags automatically** — Fills in what is missing from the file names, the folder’s name, a .cue sheet and what most songs agree on, with the folder’s picture as the cover. Nothing is looked up online.
2. **Look up the album online** — Opens the album on MusicBrainz in your browser. FluidEQ downloads nothing.
3. **Change cover** — One cover for every song. Press it to choose a picture, paste one or search for one, or drop an image on it.
4. **Album** — Values typed once for every song. What changed is in colour, a replaced value struck through under it; the arrow puts the old one back.
5. **Find in titles** — Finds words in every title and replaces them at once.
6. **File names** — Renames the files from their tags by a pattern. Each new name shows under its song, the old one struck through.
7. **Songs** — Each song’s number, title and artist, edited like a spreadsheet. Drag a row by its grip, then press Renumber by order.
8. **Save** — Writes the changes; nothing on disk changes before. Discard drops them all.

### Changes: what Save will write

![Changes: what Save will write](help/library-tags-changes.png)

1. **Changes** — Everything Save will write, counted. It takes Up next’s place while the editor is open.
2. **For the whole album** — What changes on every song. A value filled where there was none is green; a replaced one shows the old value struck through.
3. **Song by song** — Each song’s own changes, then the files that get a new name.

### Try it

1. Press Add folder at the foot of the rail and choose the folder with your music. The status line under the page says when the Library is up to date.
2. Pick a shelf: Albums, Artists, Genres, Songs, Folders (your folders open as a tree under it), Videos, or a playlist. A video plays in the page, with a Subtitles tab for its captions.
3. Search from the bar, show the shelf in Details, Grid or Cover Flow, and order it with Sort. The arrows step back and forward through where you have been.
4. Open a record, an artist or a folder for its songs. An artist’s name, wherever it is shown, opens their page: their records and every song they are on.
5. To fix tags, right-click a song, several songs or a record and choose Edit tags (Ctrl+I) or Fix tags automatically (Ctrl+Shift+I). One song opens beside the page; an album, a folder or a selection opens as the page.
6. Look the changes over and press Save. The files are written in the background, and the card in the corner offers Undo, which puts the old tags back.
7. Drag the edge of a column’s heading to widen that column alone; the list scrolls sideways once it is wider than the page, and a double-click on an edge brings back the table that fits. Right-click a playlist, in the rail or among the playlists, to play it, add it to Up next, rename it or delete it.
8. The song playing takes new tags at once: it pauses for a moment and plays on. An album artist you type fills in the songs with no artist, and the cover’s menu gives any cover the album shows to every song.

> **Good to know:** Hover FluidEQ’s button on the Windows taskbar for Previous, Play and Next, even while it is minimized. Drop music on the Library to play it. The Library needs the files where it found them: plug a drive back in, or add a moved folder again. A song whose file will not open is passed over, and the bar says which. A song in 5.1 or 7.1 plays with all its channels, folded into the two you listen on. It plays as loud as the same music in stereo, and the meter under your outputs shows each of its channels.

<a id="queue"></a>

## Records, Up next and lyrics

A record opens under its cover without stopping what plays. Beside it, the right pane holds the song playing over three tabs: Up next, the song’s Details and its Lyrics.

### A record, open

![A record, open](help/library-record.png)

1. **Where you are in the library** — Where you are: the shelf, then the record. Press the shelf to go back to it.
2. **Artist** — Opens the artist’s page: their records, and every song they are on.
3. **Fix tags** — Opens the record in the tag editor with Fix tags’ proposals typed in.
4. **The record’s buttons** — Play, Shuffle, Add to up next, Show in Explorer, and the record’s menu: Favourites, playlists, Edit tags and more.
5. **Album sound** — A sound for this album, a saved EQ or a preset, that plays with any of its songs.
6. **Filter these songs** — Narrows this record’s songs as you type. The bar’s search looks through the whole Library.
7. **The songs** — Press a song to play it. The bars mark the one playing, the star your Favourites; right-click for its menu.

### The right pane, on Up next

![The right pane, on Up next](help/library-queue.png)

1. **Now playing** — The song playing. Its artist’s name opens their page.
2. **What the pane shows** — Up next, the song’s Details (its file, format and loudness), and its Lyrics. For a video the last tab is Subtitles.
3. **Keep playing** — When the list runs out, carries on with more of the same genre, then a surprise.
4. **What plays next** — The rest of what you were playing, headed by its record. Press a song to play it now, drag it to reorder, point at it for its ×.
5. **Your picks** — Songs you added, after the rest of the record, in the order you added them.
6. **Surprise me** — A random song from your Library now, then more of its style. The arrow beside it takes you back to what was playing.

### Lyrics, and Find other lyrics

![Lyrics, and Find other lyrics](help/library-lyrics.png)

1. **Lyrics** — The line being sung, lit word by word. Press any line to play from it.
2. **Where they came from** — The song’s tags, or the lyrics file beside it, by name. The bin deletes a lyrics file kept with the song; words inside the song’s own file are never changed.
3. **Open in Karaoke** — Starts a karaoke from these lyrics in the Karaoke Maker, where their timing can be fixed.
4. **Find other lyrics** — Opens the finder, shown on the right, to bring in other lyrics.
5. **Find them online** — Searches the song on LRCLIB (free, timed lyrics), Genius or Musixmatch, in your browser. FluidEQ fetches no lyrics itself.
6. **Keep them with the song** — Keeps the words with the song: a file you downloaded, pasted words, or a file dropped on the tab (.lrc, .srt, .vtt, .ttml, .json, .yaml or .txt).

### Try it

1. Open a record and press Play, or press a song to start there. A second press on a song starts it again from the top.
2. The line that shows where the song is stands over the song’s own wave: solid is how loud it is heard, pale how far its peaks reach. Point at it to read the time there, and press to jump.
3. Right-click a song for Add to up next, Add to Favourites or Add to playlist; pick several with Ctrl or Shift.
4. In Up next, press a song to play it now, drag it to change the order, or point at it and press × to take it out.
5. Turn on Keep playing to go on with more of the same genre when the list runs out. Surprise me, at Up next’s foot and on the playing bar, starts a random song from your Library and carries on in its style.
6. Lyrics shows the song’s words from its tags, or from a .lrc or .txt file of the same name beside it. Timed lines follow the song word by word.
7. No lyrics, or the wrong ones? Find other lyrics searches the song online in your browser. Import the file you download, paste the words, or drop the file on the tab; FluidEQ keeps them with the song.
8. Right-click a song in Up next to play it, star it, show it in Explorer or take it out.
9. A song’s or an album’s menu also chooses its sound: a preset, your saved EQ, Smart EQ or Tune with AI.

> **Good to know:** Open in Karaoke turns a song’s lyrics into a karaoke in the Karaoke Maker, where their timing can be fixed. On Windows, drop music files or folders on the Compact player to add them to the Library and queue them. A song with lyrics in other languages offers them in the Lyrics tab too, as one choice kept for the song.

<a id="karaoke"></a>

## Sing with Karaoke

Karaoke puts your own songs on a stage: the words as they are sung, the chords, and a pitch strip that draws your voice against the song's notes and scores every line. Your songs stand in a list beside it, as in the Library, and a song plays through the Library's player, with your sound settings.

### The stage: the words, the chords, your pitch and your score

![The stage: the words, the chords, your pitch and your score](help/karaoke-stage.png)

1. **What the stage shows** — Pitch shows the strip of notes, Chords the chord chips. Each turns on and off by itself; with both off the stage shows only the words.
2. **Background** — What stands behind the words: the scene, the song's cover art, its video, or nothing. Art and Video are there when the song brings them.
3. **Open in Maker** — Opens this song in the Karaoke Maker, to fix its timing, its words or its notes.
4. **Lyric text size** — Makes the words bigger or smaller for the distance you sing from.
5. **Microphone settings** — Which microphone to sing into, how loud it hears you and its volume. It lights up while the microphone is on.
6. **Enter full screen** — Gives the whole window to the stage; double-clicking the stage does the same. In full screen two more buttons here keep the header or the player bar on screen.
7. **Chords** — The chord just played, the one sounding now, lit, and the next two.
8. **Pitch lane** — The notes to sing as boxes, and your voice as a line through them: green in tune, yellow close, red off. Drag it to move through the song, and drag the handle above it to make it taller.
9. **Turn on mic** — Turns the microphone on or off. While it listens, the note you are singing shows beside it.
10. **Score** — Each line as a row of cells, one for each note, in its verdict's colour, with your running score and your streak. Press a line to sing it again.

### Your songs, beside the stage

![Your songs, beside the stage](help/karaoke-playlist.png)

1. **Search songs** — Finds a song in the list by its title or its file's name.
2. **Add songs** — Add files or a folder, group the list by folder, or clear it.
3. **Collapse playlist** — Folds the list away to give the stage the room. The Playlist button at the start of the stage's row brings it back.
4. **The song on the stage** — It wears moving bars while it is sung. Click a song to pick it and double-click it to sing; point at a row to move it up or down or take it out of the list.
5. **A folder** — With the list grouped by folder, press a folder to fold its songs away or open them again. The number is how many songs it holds.

### Mix settings, on the player bar at the foot of the window

![Mix settings, on the player bar at the foot of the window](help/karaoke-mix.png)

1. **Volume** — Your computer's volume, the same fader every tab's bar has. Its icon mutes the sound.
2. **Melody tone volume** — A tone that plays the song's notes, to sing along with. Its button turns it on or off.
3. **Backing track** — The music: the song itself, or its backing track once the Karaoke Maker has separated the voice from it.
4. **Guide vocal** — The singer's own voice, laid under the backing when the song has been separated. Down to zero for the music alone.
5. **Scene** — With the scene behind the words, how much of it shows through and how blurred it is. The Karaoke keeps its own, apart from the graph's.

### Microphone settings

![Microphone settings](help/karaoke-mic.png)

1. **Microphone input** — The microphone you sing into.
2. **Turn on mic** — Starts or stops listening. Whether it is on shows at the panel's top right.
3. **Microphone input level** — How loud the microphone hears you right now. Sing and watch it move.
4. **Mic volume** — Raises a microphone too quiet for your pitch to be heard, or lowers one that is too loud.

### The summary at the end of a song

![The summary at the end of a song](help/karaoke-score.png)

1. **Summary** — Your score out of 10,000, its word, and how it stands against your best on this song.
2. **In tune · On time · Notes** — How much of the time you sang inside the notes, how many notes you came in on time, and how many you hit, with every verdict counted under them.
3. **What was hardest** — The line that gave you the most trouble and why, with one thing to try next time under it.
4. **Practise that passage** — Takes you back to just before that line to sing it again.
5. **Sing it again** — The whole song again, from the start.
6. **Song map** — Every line with its rating and how many points it moved since your best. Press a line to practise it.
7. **Your last attempts** — Your last tries at this song, this one and your best among them.

### Try it

1. Open Karaoke and press + beside Songs to add files or a whole folder: each song with its lyric file. Double-click a song to sing it.
2. Use the row at the top of the stage: Pitch and Chords turn the pitch strip and the chord chips on and off, each on its own; Scene, Art, Video or None chooses what stands behind the words. With Scene on, the scene picker appears beside it.
3. Turn on the microphone in the pitch strip's corner and sing. Each note is a box and your voice is a line through it: green in tune, yellow close, red off. Every note gets its verdict as it ends.
4. Under the strip, each line of the song is a row of cells with its score. Press a line to sing it again from just before it. When the song ends, its summary shows your score out of 10,000, what was hardest, a tip and every line against your best; See results opens it again.
5. Open Mix settings on the player bar for the volume, the melody tone, the backing track and, once the Maker has separated the song, the Guide vocal: the singer's own voice under the music, as loud as you want it.
6. Full screen gives the window to the stage. The row and the player bar step away after a few still seconds: move the pointer to the top edge for the header or to the bottom edge for the bar, or pin them with the buttons beside full screen.

> **Good to know:** A lyric file with only the words has no notes, so there is nothing on the strip to sing to or score; UltraStar files carry them, and the Karaoke Maker can add them. Chords come from the song's own files when it has them, a chord sheet beside the song or chords in its lyric file, and are worked out from the music otherwise. The microphone is analysed on this computer for level and pitch; FluidEQ never records it or plays it through your speakers. Karaoke takes your microphone’s lag back, so each note is scored where you sang it. A song with lyrics in other languages offers them under Lyrics language in the stage’s row: the chosen language becomes the words, with the original small under them.

<a id="maker"></a>

## Create in Karaoke Maker

The Karaoke Maker turns a song into a karaoke you can sing: its words, when each one is sung, and the notes of the melody. It opens on the song on the stage, in one editor: the tools along the top, the song's sound with the words and notes under it, and a live preview of how the stage will show them.

### The editor: the song's sound, its words and its notes

![The editor: the song's sound, its words and its notes](help/maker-editor.png)

1. **The grid** — The song's sound across the top, its words in three lanes under it, and its notes as boxes on the pitch grid, as the stage draws them. Drag with the middle mouse button to move through it in time and pitch.
2. **Pitch range** — Where the grid stands in pitch, against the whole range. Drag its ends to zoom, its middle to scroll; double-click it to fit the notes.
3. **Song position** — The whole song, with the part shown in the grid framed. Drag the frame to move, its edges to zoom.
4. **Follow lyrics** — Keeps the playhead in view as the song plays, turning the page when it reaches the edge.
5. **Live preview** — The words as the stage will show them, as the song plays. Its A slider sizes the words; hide it for more room.
6. **Lyric timing work status** — How many words you have adjusted by hand, and how many are still as they were detected or imported, with the song's notes, words and checks beside them.

### The tools along the top of the Maker

![The tools along the top of the Maker](help/maker-bar.png)

1. **Import karaoke** — Opens a karaoke file or a saved project, and keeps the audio already loaded.
2. **Lyrics** — The words and their timing, in one window.
3. **Lyrics timing** — Moves the words and notes together, for a song that runs early or late from the first second.
4. **Lyrics language** — Which language the words are in, and a second one beside it so the song can be sung in either.
5. **Record line entries** — Play the song and press a key as each line starts and ends. The timing comes from your presses.
6. **Select notes** — Draw a box around notes to move or delete them as one.
7. **Paint notes** — Draw the melody straight onto the pitch grid.
8. **Repair tools** — Separates the voice from the music and listens again for the words or the melody, with the AI models they need.
9. **Export** — Writes the finished karaoke out as a FluidEQ project, UltraStar TXT, LRC or enhanced LRC.
10. **Use in player** — Hands the finished karaoke to the stage and closes the Maker.

### The words, and when each one is sung

![The words, and when each one is sung](help/maker-lyrics.png)

1. **Reference lyrics** — The whole song as text, one line per row. Paste it or load a file; FluidEQ finds the timing from it.
2. **Word timing** — Every word, in order, with how many are timed so far. Press one to work on it.
3. **Selected word** — Where the chosen word starts and how long it lasts. Moving its edge gives or takes time from the word beside it; the line keeps its length.

### Repair tools, and the AI models they need

![Repair tools, and the AI models they need](help/maker-tools.png)

1. **Separate voice from music** — Splits the recording into voice and music. The karaoke can then play without the singer, the Guide vocal fader can bring the voice back under it, and detection hears the words more clearly.
2. **Load vocal-only track** — Use a vocal-only file you already have, instead of separating one here.
3. **Re-detect lyric timing** — Listens to the separated voice again and re-times the words you already have. It waits until the voice is separated.
4. **Re-detect melody notes** — Listens to the separated voice again for the melody and rewrites the notes under the words. It waits until the voice is separated.
5. **AI model memory** — What each model needs and whether it is on this computer. They are downloaded the first time you use one.
6. **When it is idle** — Whether a model stays in memory between uses, and for how long. Releasing it frees memory; keeping it makes the next run start at once.

### Try it

1. On the Karaoke stage, press Open in Maker. Press Lyrics and paste the song's words or load a lyric file, one line per row, with every repeat written out.
2. Press Detect timing and melody to let FluidEQ listen for when each word is sung and which notes carry it, or Accept and record timing to tap each line in yourself as the song plays. The first time, the AI models it needs are downloaded.
3. Check the result in the grid: the words sit in lanes above the notes, and the notes are drawn as the stage draws them. Drag a word or a note to move it, or its edge to change its length. Select notes draws a box round several; Paint notes draws new ones.
4. Move through the song with the overview under the grid, or drag with the middle mouse button anywhere on the grid to move in time and pitch at once. The Pitch range against the grid's left edge zooms and scrolls the notes. Follow lyrics keeps the playhead in view, turning the page as it reaches the edge.
5. Press Use in player to sing it on the stage. Export saves it as a FluidEQ project, UltraStar TXT, LRC or enhanced LRC; a song from your Library can also be saved back to it with Save to Library.

> **Good to know:** Detection is a starting point: play short passages and correct the words and notes against the recording. Separating the voice from the music first lets detection hear the words more clearly, and gives the player its Guide vocal fader. Models need a connection and disk space the first time; use audio and lyrics you are allowed to work with. To sing a song in another language, choose Add a language and paste its words, one line per line of the song; each line says whether its syllables fit the notes. Copy numbered copies the song’s lines with their numbers to translate elsewhere, and Copy for AI adds a request for a singable translation for a chat AI; paste the answer back and its numbered lines line up.

<a id="share"></a>

## Share audio between computers

Share Audio links computers on the same private network into one group, and each one plays the others’ sound: whichever one you sit at, you hear the rest. Each computer sends its own sound straight to the others, untouched, and never sends back what it receives, so there is no echo; the computer you listen on applies its own EQ, curves and DSP. This is separate from mirroring to a second device on one computer.

![Share audio between computers](help/share-page.png)

1. **Your mix** — This PC’s volume, and a level for each computer you hear.
2. **Output** — Where this computer plays the group.
3. **Add computer** — Copy this computer’s code, or paste another’s and press Link.
4. **Share** — Share sends this computer’s sound to the whole group; Fluid beside it adds a small cushion for a connection that stalls.
5. **What it plays** — That computer’s song and its sound as it arrives, with the delay each way.
6. **Receive and Send** — Receive plays that computer here; Send plays this one there. Its ••• menu pauses, resumes, reconnects or unlinks it.

### Try it

1. On one computer, open Share Audio, press Add computer and then Copy code. Start at a low volume.
2. On the other computer, press Add computer, paste the code under The other computer’s code and press Link. Both computers play each other right away. Link more computers the same way: each one joins the whole group, and computers that join through another one appear with Receive off until you turn it on.
3. In The whole group, each computer has two switches, Receive and Send; Share turns this computer’s sound off for all of them. Your mix sets This PC’s volume and a level for each computer.
4. Pause, Resume and Unlink are in each computer’s menu. A computer that is away stays listed as Offline, and the group finds itself again after a restart, sleep, a network drop or an engine switch.
5. Turn Fluid on beside Share for music over a connection that stalls. It adds a small playback cushion; switch it off when lower delay matters more.
6. For a saved computer that stays Offline, open its ••• menu and choose Reconnect. It tries the saved code again without forgetting the link; if the other computer’s address changed, copy and paste its current code.
7. A song played over Share Audio brings the sound its Auto EQ plays for it, its song sound or its album sound. Here it plays only where you keep no sound of your own for that song or its album; otherwise yours plays, and Auto EQ says so. Each computer’s row says which sound went out or arrived.

> **Good to know:** Keep the connection code private: it authorizes linking. Under the FluidEQ Engine this computer keeps its DSP on while it shares, and the computer playing its sound applies its own. Playing and sending at once needs Windows on that computer; elsewhere a link runs one way.

<a id="trouble"></a>

## When something sounds wrong

Start with the source and output, then isolate the layer. A graph, a saved preset or an enabled switch alone cannot prove that sound reached the intended device. The Help menu also leads to audio troubleshooting, problem reporting and the Forum.

![When something sounds wrong](help/trouble-notice.png)

1. **The engine’s notice** — Says which output the engine is not reaching and why, at the top of the window over a dimmed page, once sound is heard there. The window waits for your answer; Esc puts the notice off.
2. **Use Equalizer APO…** — Switches to Equalizer APO instead, through the engine dialog.
3. **Restart Windows audio** — Restarts Windows audio, which usually brings the engine back. Windows asks for permission.

### Try it

1. No sound: confirm playback is running, the expected output is selected, volume is up, and the device is connected. Check whether One player at a time paused another source.
2. No EQ change: confirm the power key at the top of the left rail is on and the output shows no OFF badge; press Enable if it does. If the engine’s notice says it is not running, press Restart Windows audio.
3. Everything looks right and the EQ still does nothing: Windows may be playing the music past the engine. The notice says so and offers one press to move the engine somewhere Windows will use; it costs a permission prompt and a second of silence.
4. Distortion or excessive bass: leave Auto normalize on, reduce boosts and bypass layers one at a time. If it persists, use Report a problem and review the report before sending.

> **Good to know:** F1 opens this guide, and Ctrl + K the list of every key. Esc closes an enlarged capture, then the guide. If the interface is too large, Ctrl + 0 resets zoom. Processes in the actions menu shows what each part of FluidEQ is doing.

<a id="forum"></a>

## Ask in the Forum

The Forum brings FluidEQ’s GitHub Discussions into the app: announcements, ideas, questions and tunings people are proud of. Anyone can read; posting uses your GitHub account, not a FluidEQ one.

![Ask in the Forum](help/forum-page.png)

1. **Boards** — Every board with its count. New for you gathers what came in since you last looked, and Issues lists the problems reported on GitHub.
2. **Text size** — Makes the Forum’s text, and this guide’s, larger or smaller.
3. **Your GitHub account** — Who you post as. Sign out leaves the Forum readable and stops posting.
4. **New topic** — New topic starts a discussion; Mark all as read clears the counts, and the arrow fetches what is new.
5. **Search the forum** — Searches the topics and replies of every board.
6. **Topics** — Latest activity first, each with its board, its state, its replies and its votes. Open one to read it and reply.

### Try it

1. Open Help → Forum and pick a board: Announcements, General, Ideas, Polls, Q&A, Show and tell, Tips & tricks or Support FluidEQ. New for you gathers what came in since you last looked, and Issues lists the problems reported on GitHub.
2. Search the forum, or open a topic to read the replies.
3. Press Sign in with GitHub, finish in your browser, then post a New topic or a reply.
4. Presets and Gaming presets hold what members share: a post there shows its preset or Gaming profile as a card.

> **Good to know:** Everything posted is public on GitHub under your GitHub name. On Q&A, mark the answer that worked so the next person finds it. Each board’s yellow count shows topics with activity you have not seen; Issues counts open issues. Half-written topics and replies are kept when you leave. Press a post’s picture to enlarge it inside FluidEQ.
