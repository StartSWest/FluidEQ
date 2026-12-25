/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * What a line says on a Mac where its own names Windows' things: the Finder
 * for Explorer, the menu bar for the tray, Activity Monitor for Task Manager.
 * `translate` reads these first there (`macWording.ts`); nothing asks for one
 * by name, and a line with no Mac wording here is said as it is everywhere.
 */
const mac = {
  'app.processes.cpuHelp.mac':
    'Share of all the Mac’s processors over the last two seconds.',
  'app.processes.gpuHelp.mac':
    'Share of the Mac’s graphics over the last two seconds, as in Activity Monitor’s % GPU column.',
  'app.processes.hint.mac':
    'macOS names every one of these after the app, because they are all the same program. This is what each one actually does for FluidEQ.',
  'app.processes.ioHelp.mac':
    'What each process reads from the disk and writes to it each second, over the last two seconds.',
  'app.processes.ioNote.mac':
    'I/O counts what each process reads from the disk and writes to it, as Activity Monitor’s Disk tab does.',
  'app.processes.memoryHelp.mac':
    'What each process alone holds in RAM, shared pages counted once: Activity Monitor’s Memory column.',
  'app.processes.name.systemEngine.mac': 'FluidEQ Engine (your Mac’s sound)',
  'app.processes.totalWhat.mac':
    'Every row above. A program FluidEQ only opens for you, like your browser, is not FluidEQ and is not listed.',
  'app.processes.what.devices.mac':
    'Started by Chromium when the app asks macOS which audio devices there are; the same request also lists video devices. It opens no camera and records nothing.',
  'app.processes.what.engine.mac':
    "FluidEQ's own engine. Decodes what you play and applies the equalizer as it goes. A separate program from the rest, which is why macOS files it away from them.",
  'app.processes.what.meter.mac':
    'Measures the figures in this list the way Activity Monitor does, so they add up. It runs only while this list is open.',
  'app.processes.what.sharePlayback.mac':
    'Plays the sound another FluidEQ shares with this Mac, and starts the audio captures, so what this Mac sends never carries that sound back. Runs only while one of them is in use.',
  'app.processes.what.systemEngine.mac':
    'The equalizer, applied to everything your Mac plays. It is a program of FluidEQ’s own, so its memory and CPU are part of the total.',
  'app.processes.what.volume.mac':
    'Follows macOS’s volume and mute for FluidEQ’s volume sliders, and sets it when you move one. Runs only while a slider is on screen.',
  'convolution.notice.fluid.mac':
    'AutoEq provides the downloadable catalogue. Each download matches the rate macOS runs your output at, and the FluidEQ Engine converts any other rate itself.',
  'dsp.latency.hint.mac':
    'The engine’s added processing delay. macOS, device and network latency are not included.',
  'dsp.latency.note.mac':
    'Engine-reported processing buffers at the current sample rate. macOS, device and network latency are not included.',
  'dsp.normalizer.liveGuidance.mac':
    'Live leveling follows the song macOS reports. A loud passage lowers the gain for the rest of the song; the next song keeps that level unless it is much quieter. Songs heard before are leveled from the first second. Gain rises at most 6 dB, within peak headroom; the target is not guaranteed. Switch Off and on to relearn. It cannot repair existing distortion.',
  'dsp.surround.onHint.mac':
    'Runs the rack on every channel of a 5.1 or 7.1 output, following what macOS is set to, with one level decision for all of them.',
  'eq.smart.error.noAudioTrack.mac':
    'macOS did not provide a system-audio stream.',
  'extraOutput.ambiguous.mac':
    'Two outputs share this name, so FluidEQ cannot tell which one you mean. Rename one in Audio MIDI Setup.',
  'extraOutput.unmatched.mac':
    'macOS lists this output but FluidEQ cannot reach it, so it cannot be mirrored to.',
  'features.presetFor.audio.mac':
    'For tuning every program’s sound: EQ, DSP and Gaming Lab',
  'gaming.addDialog.installed.mac': 'Found on this Mac',
  'graph.sceneTint.appIconHint.mac':
    'The Dock icon in the window’s colours. Off keeps FluidEQ’s own icon.',
  'help.denoise.intro.mac':
    'Denoise reduces hiss, mains hum and clicks. Under the FluidEQ Engine it works live on anything the Mac plays; the neural voice cleaner and the scanned noise floor are for Library tracks. Stronger reduction is not automatically better.',
  'help.dsp.intro.mac':
    'The DSP rack is a chain of studio stages. Under the FluidEQ Engine it processes everything the Mac plays; under Equalizer APO it processes Library audio tracks. It is off while FluidEQ is switched off.',
  'help.games.add.mac':
    'Adds a game from Steam, Epic or your Applications folder, or any program that is open now. FluidEQ, the Finder, the system’s own apps and the launchers themselves are left out.',
  'help.library.tip.mac':
    'Drop music on the Library to play it. The Library needs the files where it found them: plug a drive back in, or add a moved folder again. A song whose file will not open is passed over, and the bar says which.',
  'help.player.output.mac':
    'Where the sound is going: the output macOS plays through.',
  'help.player.source.mac':
    'Where the song is coming from: the Library, Online Media, Karaoke, another computer or another program on this Mac. Pressing it opens that page in the full app.',
  'help.player.theme.mac':
    'The player’s own Brightness, apart from the full app’s; Transparency over a scene, or the window’s Tint over a standard style; a scene’s Blur and Daylight; and Tint app icon, off at first, for the Dock icon in the window’s colours.',
  'help.player.tip.mac':
    'The player’s volume is your computer’s own, the same as in the menu bar, so it sets the level of everything the computer plays. If the player ends up off the screen, right-click FluidEQ in the menu bar and choose Recover the window. While a game’s sound is on, the game button shows just the game’s name so it fits the Compact player.',
  'help.player.volume.mac':
    'Your computer’s volume, the same as in macOS: it sets the level of everything the computer plays.',
  'help.profiles.onePlayer.mac':
    'Starting something in FluidEQ pauses what plays elsewhere on the Mac, and the other way round.',
  'help.profiles.output.mac':
    'The output you are listening on, with the profile it plays and the battery of Bluetooth headphones. OFF means your EQ does not reach it; ACTIVE, that macOS is playing through it.',
  'help.profiles.steps.mac':
    'Check the output at the top of the Output card before editing; Bluetooth headphones show their battery beside it. Use New profile for a sound you want to keep; Update saves changes to that profile, and Restore brings its saved settings back.\nEach song’s own sound is in Auto EQ on the EQ page now: a song keeps its preset, Tone and EQ on every output, and the Library sets one for an album.\nOpen Second output, switch on a device and set its level. Choose its profile beneath it, or press Edit sound to change its sound on the EQ page without switching the main output; Done or Edit main takes you back.\nEach second output keeps itself in time and shows its delay in milliseconds; with Share Audio, another computer’s sound shows its own delay, the network included.\nA second output’s profile is renamed with the pencil beside it, where it is picked.',
  'help.queue.actions.mac':
    'Play, Shuffle, Add to up next, Show in Finder, and the record’s menu: Favourites, playlists, Edit tags and more.',
  'help.room.tip.mac':
    'On a Mac, films and games send their surround channels only to an output set up with that many speakers: open Audio MIDI Setup, choose the output and press Configure Speakers. Headphones, AirPods and the Mac’s own speakers are stereo, which the Room plays in front of you or spreads around you.',
  'help.share.mix.mac':
    'This Mac’s volume, and a level for each computer you hear.',
  'help.share.steps.mac':
    'On one computer, open Share Audio, press Add computer and then Copy code. Start at a low volume.\nOn the other computer, press Add computer, paste the code under The other computer’s code and press Link. Both computers play each other right away. Link more computers the same way: each one joins the whole group, and computers that join through another one appear with Receive off until you turn it on.\nIn The whole group, each computer has two switches, Receive and Send; Share turns this computer’s sound off for all of them. Your mix sets This Mac’s volume and a level for each computer.\nPause, Resume and Unlink are in each computer’s menu. A computer that is away stays listed as Offline, and the group finds itself again after a restart, sleep, a network drop or an engine switch.\nTurn Fluid on beside Share for music over a connection that stalls. It adds a small playback cushion; switch it off when lower delay matters more.\nFor a saved computer that stays Offline, open its ••• menu and choose Reconnect. It tries the saved code again without forgetting the link; if the other computer’s address changed, copy and paste its current code.\nA song played over Share Audio brings the sound its Auto EQ plays for it, its song sound or its album sound. Here it plays only where you keep no sound of your own for that song or its album; otherwise yours plays, and Auto EQ says so. Each computer’s row says which sound went out or arrived.',
  'help.share.tip.mac':
    'Keep the connection code private: it authorizes linking. Under the FluidEQ Engine this computer keeps its DSP on while it shares, and the computer playing its sound applies its own. Playing and sending at once needs Windows or macOS on that computer; elsewhere a link runs one way.',
  'help.start.steps.mac':
    'Install FluidEQ and open it. The first time it reaches your sound, macOS asks whether FluidEQ may record what your Mac plays: allow it.\nChoose your listening device in the sound panel’s Output card. Press the power key at the top of the left rail and leave Auto normalize on.\nPlay a song, open EQ → Bands, drag one band’s slider a little, and compare with the power key off and on.',
  'help.start.tip.mac':
    'On a Mac the FluidEQ Engine comes with the app and works while FluidEQ is open: quit it and your sound goes straight to the speakers. It needs macOS 14.4 or later, and FluidEQ allowed under Privacy & Security › Screen & System Audio Recording.',
  'help.trouble.steps.mac':
    'No sound: confirm playback is running, the expected output is selected, volume is up, and the device is connected. Check whether One player at a time paused another source.\nNo EQ change: confirm the power key at the top of the left rail is on. If a notice says FluidEQ can’t hear your Mac’s sound, press Open System Settings and allow FluidEQ under Screen & System Audio Recording.\nStill no change: quit FluidEQ and open it again. Your sound goes straight to the speakers while it is closed, and the engine starts afresh with it.\nDistortion or excessive bass: leave Auto normalize on, reduce boosts and bypass layers one at a time. If it persists, use Report a problem and review the report before sending.',
  'help.tune.steps.mac':
    'Open DSP and press Tune with AI at the top, or in the Library right-click a song, an album or several selected songs, or open the ⋯ menu of a folder, a playlist or a genre, and choose Tune with AI: the chat opens beside the page, in the Library to the right of Up next, and starts on that record by itself. The sound panel folds away while it is open. Drag its edge to resize it; its × closes it. In the Library, the key beside Up next opens it again and turns a ring while the chat or Smart EQ is at work.\nName a reference: a song from your Library, an artist, a genre, what is playing now, or just words, like “metal, but less harsh”. Type @ in the box, or press Pin over it, to pin a Library song, what is playing, a preset, a genre, an artist or a sound you name to the message. A pinned song stays the reference even when the player moves on to the next one, and “The output, as it sounds now” tunes whatever is playing. Pin an album and FluidEQ measures every song of it, the first twenty of a longer one, so the assistant tunes one preset for all of it. From your words it tells whether to build a new preset or to change the one playing. Before the first message the pane lists every kind of reference: press one to open its list.\nThe assistant measures the songs it picks without playing them, listens for a few seconds to what is playing when it needs to, and reads FluidEQ’s genre notes and presets. Its cards show what it measured, and each draft says what it rests on: measured, heard, FluidEQ’s notes, or knowledge alone. If the music stops, or another song takes over, the listening pauses and asks you to play it again, then goes on.\nA draft changes the Curve and the rack’s stages, never the Normalizer, the Room or Crossfade. Before it goes on it can be checked on one of your songs, and is refused if it would peak over −1 dBTP or move the loudness too far. If three in a row are refused, the assistant plays the closest it has and says what it does not meet.\nWhile a draft plays, Before and Draft on its card let you compare. Keep for this song or Keep for this album makes it that record’s own sound: it plays whenever the record does, your own sound comes back after, and a small file beside the music takes it to another computer. As a preset keeps it among your own. Bring back plays your sound from before the chat, and every earlier draft keeps a Play this one. For a folder, a playlist, a genre or several songs, Keep for these songs saves the draft as a preset of your own and gives it to each of them.\nEach record you tune has a tab of its own under the pane’s head, and they work side by side; a tab at rest can be closed, and its conversation stays in Past chats. One at a time plays on the output: a tuning that has to wait says who has it and goes on by itself once it is free, with Go to that tuning, Discard that draft and Stop waiting. In the Library, an album being tuned wears a mark on its cover.\nA draft that changes a preset plays as that preset, named “Disco (modified)”, and stays on when the next song asks for the same preset. When it changes one of your own, Update, beside Save, puts the sound into the preset itself; FluidEQ’s own presets are never changed.\nA conversation follows its record: tune the same song or album again and it comes back. The ⋯ menu at the top holds the size of the text, your Claude accounts, and Use your own AI, which lets an AI assistant you already use tune your sound with the same tools: its own chapter, Use your own AI, follows.',
  'help.window.actions.mac':
    'Three columns. Commands and behaviour: the engine, the On/off key (a shortcut that turns all FluidEQ processing off and on while another app is in front; none at first, and a card above your other windows confirms each switch), importing EQ settings or an impulse response, Processes, Reset all settings, animations, Open at login and the language. Look: every part the window wears, each with its picture, to choose another in Plus or take it off; Brightness, Tint and its second colour, Tint app icon and Zoom. Features: the parts of FluidEQ that run.',
  'help.window.steps.mac':
    'Open a page from the header: Plus, Share Audio, Gaming Lab, EQ, DSP, Library, Karaoke, Online Media.\nPress the power key at the top of the left rail to turn FluidEQ on, and leave Auto normalize on, so no boost can clip.\nPress the level meter for its next style; ⌘+press goes back one.\nIn the ≡ menu, slide Brightness anywhere from fully dark to fully white, and give Tint a second colour to draw the bands, the title and the lit controls in a gradient between the two.\nTo switch processing from another app, open the ≡ menu → On/off key and choose your own key combination. No key is assigned at first; the confirmation above other windows says whether FluidEQ is on or off.\nRight-click any text field for Cut, Copy, Paste and Select all. Searches ignore case, accents, spaces and punctuation: typing kpop matches K-pop.\nPress the preset’s name over the audio signal to pick another; Last used also lists the sound a song or an album put on.\nZoom, in the ≡ menu’s Look column, sizes everything to 75%, 100%, 125% or 150%, and Ctrl with +, − or 0 steps through the same four. On a screen narrower than 2K FluidEQ already draws its controls smaller, so as much fits at 100%.\nIn the ≡ menu’s Features column, switch off the parts of FluidEQ you do not use: DSP, Gaming Lab, Library, Karaoke, Online Media or Share Audio. Off, a part leaves the header and runs nothing, at once and with no restart, and its settings wait for you. Everything, Sound and player, Audio processing only and Headphone EQ only switch several at once; the EQ, the audio engine and Plus are always on.',
  'help.window.systemEq.mac':
    'FluidEQ’s power key: turns its processing on or off for everything the Mac plays. The line under it names the engine; it turns red when the engine is not reaching the output you are listening to, and a press then asks about the engine.',
  'help.window.tip.mac':
    'Help opens this guide, What’s new and Report a problem. The ≡ menu beside it has three columns. On the left: the engine card, the On/off key, importing EQ settings or an impulse response, Processes, which shows what each part of FluidEQ is using, Reset all settings, animations, Open at login (FluidEQ then starts in the menu bar, shaping your sound with no window open) and the language. Then Look, what the window wears, each part with its picture: the window theme with Brightness and Tint under it (Tint’s two swatches are the window’s colour and a second one for a gradient), the DSP skin, the graph style, the top wave, the meter, the sliders with their size, and the knobs. Press a part to choose another in Plus, or its × to take it off. Under them, Tint app icon (off at first; it puts the Dock icon in the window’s colours) and Zoom. FluidEQ starts wearing Blued Steel, a theme that comes with it: its × gives you the plain window for good, and Reset all settings puts it on again. Last, Features, the parts of FluidEQ that run. Notices stack at the bottom right of the window. The switch after the menus turns the window into the Compact player. At the largest zoom, tabs that no longer fit move into the top of the ≡ menu, the least used first.',
  'karaoke.maker.transcriptionBody.mac':
    'FluidEQ will download the MIT-licensed {model} model from Hugging Face and cache it on this Mac — one time, about 570 MB with graphics acceleration and about 1.1 GB without it. Your audio never leaves this computer. The first run takes a few minutes and uses significant memory.',
  'library.reveal.mac': 'Show in Finder',
  'library.tags.problems.reveal.mac': 'Show in Finder',
  'output.hint.mac':
    'Edits save to the profile that is on and follow this output whenever macOS selects it.',
  'remoteAudio.group.mute.mac': 'Mute this Mac',
  'remoteAudio.group.thisPC.mac': 'This Mac',
  'remoteAudio.group.unmute.mac': 'Unmute this Mac',
  'settingsReset.body.mac':
    'The graph and its scenes, Window colours, the player, the Library, where each page was left, Animations, Open at login and Dynamic lighting go back to how a new install of FluidEQ starts.',
  'startup.label.mac': 'Open at login',
  'tour.film.games.add.mac':
    'Press Add a game and pick it from the games on this Mac.',
  'tour.level.point3.mac':
    'Auto normalize on the EQ’s preamp keeps its level when macOS reopens an output, instead of starting over.',
  'tour.tray.imageAlt.mac':
    'The Mac’s menu bar with the FluidEQ icon, and under it a card saying FluidEQ is shaping the sound.',
  'tour.tray.lead.mac':
    'With {startup} on, FluidEQ starts in the menu bar when you log in to your Mac, shaping your sound from the first second with no window in the way.',
  'tour.tray.point2.mac':
    'The menu bar icon opens the window, and the window’s close button puts it back in the menu bar.',
  'tour.tray.title.mac': 'FluidEQ starts in the menu bar',
  'tour.v27.also.tray.mac':
    'Click FluidEQ’s icon in the menu bar for a menu of its own, in its colours: on and off, Auto normalize, what plays and Plus.',
  'update.mandatory.failedInstall.mac':
    'The update was downloaded, but the installer did not start. macOS may have refused it, or the downloaded file may be damaged.',
};

export default mac;
