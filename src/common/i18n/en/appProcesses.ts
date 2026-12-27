/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The Processes list (`ProcessesDialog`): its own file by size, like the
 * genre notes, since `app.ts` had reached five hundred lines.
 */
const appProcesses = {
  'app.processes.menu': 'Processes…',
  'app.processes.eyebrow': 'Processes',
  'app.processes.hint':
    'Windows names every one of these after the app, because they are all the same program. This is what each one actually does for FluidEQ.',
  'app.processes.hintSplit':
    'The split is deliberate: the interface, the drawing and the sound each run on their own, so a busy window cannot stall the music and a fault in one part does not take the rest with it.',
  'app.processes.process': 'Process',
  'app.processes.pid': 'PID',
  'app.processes.memory': 'Memory',
  'app.processes.cpu': 'CPU',
  'app.processes.thisWindow': 'this window',
  'app.processes.unmeasured': 'A dash is a figure nothing has measured yet.',
  'app.processes.scene':
    '{place}: {name}, {ms} ms a frame at {fps} fps, drawn at {drawn} for {shown}',
  'app.processes.sceneRate':
    '{place}: {name} at {fps} fps, drawn at {drawn} for {shown}',
  'app.processes.place.graph': 'Graph scene',
  'app.processes.place.studio': 'Studio stage',
  'app.processes.name.window': 'Interface',
  'app.processes.what.window':
    'The window you are looking at: the curve, the library, the player, every control. One process per window, so a heavy redraw cannot stall the sound. The scenes run inside it on a thread of their own, so a heavy scene does not hold up the controls.',
  'app.processes.name.core': 'App core',
  'app.processes.what.core':
    'The part with no window. Keeps your settings, talks to the audio devices and the system equalizer, checks for updates, and starts everything else in this list.',
  'app.processes.name.engine': 'Audio engine (C++)',
  'app.processes.what.engine':
    "FluidEQ's own engine. Decodes what you play and applies the equalizer as it goes. A separate program from the rest, which is why Windows files it away from them.",
  'app.processes.name.graphics': 'Graphics',
  'app.processes.what.graphics':
    'Draws everything on screen on the graphics card: the spectrum, the curve, every animation and the scenes. Busy whenever anything moves; it runs no models.',
  'app.processes.name.shareCapture': 'Audio capture',
  'app.processes.what.shareCapture':
    'Captures what this PC plays, before the equalizer, for the Share Audio tab, a second output and Smart correction. Runs only while one of them is in use.',
  'app.processes.name.sharePlayback': 'Shared audio playback',
  'app.processes.what.sharePlayback':
    'Plays the sound another FluidEQ shares with this PC, and starts the audio captures, so what this PC sends never carries that sound back. Runs only while one of them is in use.',
  'app.processes.name.volume': 'System volume',
  'app.processes.what.volume':
    'Follows Windows’ volume and mute for FluidEQ’s volume sliders, and sets it when you move one. Runs only while a slider is on screen.',
  'app.processes.name.games': 'Game detection',
  'app.processes.what.games':
    'Tells FluidEQ which program is in front, so a game gets its own sound the moment you switch to it. Runs only while a game has a sound of its own or the Game presets page is open.',
  'app.processes.name.gameCard': 'Game card',
  'app.processes.what.gameCard':
    'The card on the desktop that says a game’s sound is on when it starts, and that your music sound is back when it closes. It shows for a few seconds and closes by itself.',
  'app.processes.name.awayCard': 'Out-of-sight question',
  'app.processes.what.awayCard':
    'The card on the desktop that asks, when a video or a karaoke song is playing and FluidEQ is out of sight, whether it keeps playing or stops to free its memory. It is there until you answer it or bring the window back.',
  'app.processes.name.ornaments': 'Window ornaments',
  'app.processes.what.ornaments':
    'The lights and pictures your window theme hangs outside the window.',
  'app.processes.name.trayMenu': 'Tray menu',
  'app.processes.what.trayMenu':
    'The menu on FluidEQ’s icon in the taskbar’s tray. It is there while the pointer is on the icon or the menu is open, and gone after.',
  'app.processes.name.outputs': 'Output watcher',
  'app.processes.what.outputs':
    'Hears Windows say an output was plugged in, unplugged or changed, so FluidEQ moves to that output’s profile even while its window is hidden. Runs for as long as FluidEQ does.',
  'app.processes.name.soundCore': 'Sound core',
  'app.processes.what.soundCore':
    'Keeps the audio engine applying your sound for as long as FluidEQ runs, whatever its window is doing, and takes the sound off every output if FluidEQ ends without doing so itself. Runs for as long as FluidEQ does.',
  'app.processes.name.mediaWatch': 'Other apps’ media',
  'app.processes.what.mediaWatch':
    'Reads what Spotify, a browser or another player is playing, so the player bar can show and control it. It stops when FluidEQ no longer needs it.',
  'app.processes.name.models': 'Karaoke models',
  'app.processes.what.models':
    "Separates the voice from the music and follows the singer's pitch when a song is prepared for karaoke. Starts the first time it is needed and runs apart, so a model that fails cannot take the app down with it.",
  'app.processes.name.libraryScan': 'Library scan',
  'app.processes.what.libraryScan':
    'Reads your music folders while the library scans them: tags, lengths and cover art. Starts for a scan and closes when it ends.',
  'app.processes.name.sound': 'Browser sound',
  'app.processes.what.sound':
    "Chromium's own audio, for the Online Media tab and for sounds a page plays. Your music does not go through it.",
  'app.processes.name.network': 'Network',
  'app.processes.what.network':
    'Update checks, cover art, and everything the Online Media tab loads. Nothing else here reaches the network.',
  'app.processes.name.devices': 'Device list',
  'app.processes.what.devices':
    'Started by Chromium when the app asks Windows which audio devices there are; the same request also lists video devices. It opens no camera and records nothing.',
  'app.processes.name.page': 'Web page',
  'app.processes.what.page':
    'A page open in the Online Media tab. It runs in its own process, apart from the interface.',
  'app.processes.name.systemEngine': 'FluidEQ Engine (Windows audio)',
  'app.processes.what.systemEngine':
    "The equalizer running inside Windows' own audio service, which applies it to everything you hear. Windows shares that service with your sound card's effects, so its memory and CPU are shown but not added to the total.",
  'app.processes.name.meter': 'Process meter',
  'app.processes.what.meter':
    'Measures the figures in this list the way Task Manager does, so they add up. It runs only while this list is open.',
  'app.processes.name.lighting': 'Dynamic lighting',
  'app.processes.what.lighting':
    "Hands the scene's colours to devices that work with Windows Dynamic Lighting. Runs only while lighting is on or its page is open.",
  'app.processes.name.helper': 'Helper',
  'app.processes.what.helper':
    'A Chromium service started on demand. FluidEQ never asks for this one by name.',
  'app.processes.gpu': 'GPU',
  'app.processes.gpuMemory': 'GPU memory',
  'app.processes.io': 'I/O',
  'app.processes.memoryHelp':
    'What each process alone holds in RAM, as in Task Manager’s Memory column. Memory that several processes share is in none of the figures, there or here.',
  'app.processes.cpuHelp':
    'Share of all the PC’s processors over the last two seconds, as Task Manager’s Details tab counts it.',
  'app.processes.gpuHelp':
    'Share of the busiest graphics engine over the last two seconds, as Task Manager’s GPU column counts it. Under it, which engine. FluidEQ draws nothing while it is covered or minimized, so with Task Manager over it that column falls to 0%.',
  'app.processes.gpuMemoryHelp':
    'Memory on the graphics card itself. Under it, what the card uses of the PC’s own RAM.',
  'app.processes.ioHelp':
    'Everything read and written each second: files, and also FluidEQ’s processes passing work to each other, like the interface handing its drawing to Graphics, which counts once in each. The disk alone, as in Task Manager’s Disk column, is a figure Windows gives only to programs run as administrator.',
  'app.processes.megabytes': '{value} MB',
  'app.processes.megabytesPerSecond': '{value} MB/s',
  'app.processes.gpuShared': '+{value} MB shared',
  'app.processes.started':
    'Also counted here, started by this process: {names}',
  'app.processes.totalLabel': 'FluidEQ in total',
  'app.processes.totalWhat':
    'Every row above except Windows’ audio service, which other programs share. A program FluidEQ only opens for you, like your browser, is not FluidEQ and is not listed.',
  'app.processes.resize':
    'Drag to resize {column}. Double-click to put it back to its own width.',
  'app.processes.counted': 'What each figure counts',
  'app.processes.ended': 'ended',
  'app.processes.noScene': 'No scene is playing.',
  'app.processes.sharedTag': 'not in the total',
  'app.processes.name.crashReporter': 'Crash reporter',
  'app.processes.what.crashReporter':
    'Chromium’s crash reporter. It waits, using almost nothing, and only writes a report if one of these processes crashes.',
  'app.processes.name.chatRelay': 'Studio chat relay (development)',
  'app.processes.what.chatRelay':
    'Keeps the Studio’s chats running while a development build restarts. Installed copies of FluidEQ do not have it.',
  'app.processes.name.studioChat': 'Studio chat',
  'app.processes.what.studioChat':
    'Your own Claude Code working for a Studio chat, with every program it runs for that chat counted in this row.',
};

export default appProcesses;
