/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Tune with AI: the chat on the DSP page that measures a reference and
 * drafts a sound profile for it (soundChat/SoundChat.tsx).
 */
const soundChat = {
  'soundChat.title': 'Tune with AI',
  'soundChat.label': 'Tune with AI chat',
  'soundChat.key.working': 'At work',
  'soundChat.key.waiting': 'Waiting for your answer',
  'soundChat.key.ready': 'Something to hear',
  'soundChat.key.hint':
    'Name a song, an artist or a genre: your music is measured and a sound profile is built for it',
  'soundChat.empty.title':
    'Name a sound. Claude measures it and builds your profile.',
  'soundChat.empty.body':
    'A song, an artist, a genre, or just words: “metal, but less harsh”.',
  'soundChat.placeholderFirst': 'Name a reference…',
  'soundChat.placeholder': 'Ask for a change, or name another reference',
  'soundChat.missingTitle': 'Tune your sound by chatting with your AI',
  'soundChat.missingBody':
    "Tune with AI chats through the Claude Code on this computer, with your own Claude plan. Claude Code isn't installed yet.",
  'soundChat.fine':
    'The assistant gets what you write and any picture you add, names (songs, artists, albums, genres, playlists, folders, presets, devices), whether a song from outside your Library plays in the Karaoke or in another program, and numbers (levels, loudness, your sound settings). Never the audio.',
  'soundChat.draft.playing': 'Draft playing',
  'soundChat.draft.before': 'Hearing your sound from before',
  'soundChat.draft.note':
    'Not saved. Your sound from before the chat is one press away.',
  'soundChat.draft.keep': 'Keep',
  'soundChat.draft.keepHint': 'Save this draft as a preset of your own',
  'soundChat.draft.bringBackHint': 'Play your sound as it was before the chat',
  'soundChat.draft.hearBefore': 'Before',
  'soundChat.draft.hearDraft': 'Draft',
  'soundChat.draft.hearAgain': 'Hear it',
  'soundChat.draft.onNow': 'Playing now',
  'soundChat.draft.unsaved': 'Draft not saved',
  'soundChat.draft.unsavedNote':
    'Another sound is playing now. Hear the draft again, or keep it.',
  'soundChat.draft.compare': 'Compare',
  'soundChat.draft.kept': 'Saved as {name}',
  'soundChat.draft.keptWhere': 'In your presets',
  'soundChat.draft.from': 'from {name}',
  'soundChat.draft.curveOnly':
    'With Equalizer APO only the curve is heard across the system. The filters play in the Library player.',
  'soundChat.draft.checked': 'Checked on {title}',
  'soundChat.draft.peak': '{value} dBTP peak',
  'soundChat.draft.crest': '{value} dB crest',
  'soundChat.draft.level': '{value} LU vs before',
  'soundChat.draft.unchecked': 'Not checked on a song',
  'soundChat.basis.measured': 'Measured · your file',
  'soundChat.basis.heard': 'Heard live',
  'soundChat.basis.notes': 'From FluidEQ’s notes',
  'soundChat.basis.knowledge': 'From knowledge · not measured',
  'soundChat.measure.loudness': 'Loudness',
  'soundChat.measure.truePeak': 'True peak',
  'soundChat.measure.crest': 'Crest',
  'soundChat.measure.range': 'Range',
  'soundChat.measure.through': 'through your profile {value}',
  'soundChat.measure.spectrum': 'Spectrum of {title}',
  'soundChat.measure.legendSong': 'The song',
  'soundChat.measure.legendThrough': 'Through your profile',
  'soundChat.live.title': 'What is playing',
  'soundChat.playingNow': 'the profile playing',
  'soundChat.progress.measuring': 'Measuring {title}',
  'soundChat.progress.listening': 'Listening to what is playing',
  'soundChat.progress.note':
    'Measured in silence. Your music goes on, and changes nothing.',
  'soundChat.progress.cancel': 'Cancel',
  'soundChat.row.on': 'On',
  'soundChat.row.off': 'Off',
  'soundChat.row.none': '—',
  'soundChat.row.band': 'Band {index}',
  'soundChat.row.type.peak': 'Peak',
  'soundChat.row.type.low_shelf': 'Low shelf',
  'soundChat.row.type.high_shelf': 'High shelf',
  'soundChat.step.read_sound': 'Read the sound playing',
  'soundChat.step.read_soundNow': 'Reading the sound playing',
  'soundChat.step.list_presets': 'Looked through the presets',
  'soundChat.step.list_presetsNow': 'Looking through the presets',
  'soundChat.step.read_preset': 'Read a preset',
  'soundChat.step.read_presetNow': 'Reading a preset',
  'soundChat.step.read_genre_notes': 'Read a genre’s notes',
  'soundChat.step.read_genre_notesNow': 'Reading a genre’s notes',
  'soundChat.step.find_tracks': 'Searched your Library',
  'soundChat.step.find_tracksNow': 'Searching your Library',
  'soundChat.step.measure_track': 'Measured a song',
  'soundChat.step.measure_trackNow': 'Measuring a song',
  'soundChat.step.listen_live': 'Listened to what is playing',
  'soundChat.step.listen_liveNow': 'Listening to what is playing',
  'soundChat.step.check_draft': 'Checked the profile on a song',
  'soundChat.step.check_draftNow': 'Checking the profile on a song',
  'soundChat.step.try_draft': 'Put a draft on',
  'soundChat.step.try_draftNow': 'Putting a draft on',
  'soundChat.step.try_draftAgain': 'A draft needed adjusting: trying again',
  'soundChat.step.try_draftAgainHint':
    'FluidEQ checks every draft on your music before you hear it. One that peaks too high or changes the volume goes back to be adjusted. Nothing went wrong.',
  'soundChat.step.keep_as_preset': 'Saved the draft',
  'soundChat.step.keep_as_presetNow': 'Saving the draft',
  'soundChat.step.bring_back': 'Brought your sound back',
  'soundChat.step.bring_backNow': 'Bringing your sound back',
  'soundChat.step.other': 'Worked on the sound',
  'soundChat.step.otherNow': 'Working on the sound',
  'soundChat.ask.web':
    'To read about a record or an artist on the web. What it finds is marked as not measured.',
  'soundChat.curve.draft':
    '{name}, a draft from Tune with AI. Your curve from before the chat is drawn behind it.',
  'soundChat.pin.add': 'Pin',
  'soundChat.pin.addHint':
    'Pin a reference to this message. Typing @ in the box opens the same list',
  'soundChat.pin.remove': 'Unpin {name}',
  'soundChat.pin.use': 'Pin “{name}”',
  'soundChat.pin.none': 'Nothing in your Library matches',
  'soundChat.pin.nothingPlaying': 'Nothing is playing',
  'soundChat.pin.library': 'A song from your Library',
  'soundChat.pin.libraryHint': 'Search it; what is playing is on top',
  'soundChat.pin.playing': 'What is playing now',
  'soundChat.pin.playingHint': 'Any program, pinned as it plays',
  'soundChat.pin.preset': 'A preset',
  'soundChat.pin.presetHint': 'One of FluidEQ’s or your own',
  'soundChat.pin.genre': 'A genre',
  'soundChat.pin.genreHint': 'One FluidEQ has notes for, or any you name',
  'soundChat.pin.artist': 'An artist',
  'soundChat.pin.artistHint': 'Any name: your Library first, then the web',
  'soundChat.pin.sound': 'A sound',
  'soundChat.pin.soundHint': 'A name of your own for what you are after',
  'soundChat.pin.searchLibrary': 'Search your Library…',
  'soundChat.pin.searchPreset': 'Search the presets…',
  'soundChat.pin.searchGenre': 'Name a genre…',
  'soundChat.pin.searchArtist': 'Name an artist…',
  'soundChat.pin.searchSound': 'Name the sound…',
  'soundChat.mode.new': 'New preset',
  'soundChat.pin.output': 'The output, as it sounds now',
  'soundChat.pin.outputHint': 'Whatever plays, not one song',
  'soundChat.draft.listed': 'Made here, not kept yet',
  'soundChat.pin.album': 'An album from your Library',
  'soundChat.pin.albumHint': 'One preset for the whole album',
  'soundChat.pin.searchAlbum': 'Search your albums…',
  'soundChat.pin.albumSongs': '{count} songs',
  'soundChat.step.measure_album': 'Measured an album',
  'soundChat.step.measure_albumNow': 'Measuring an album',
  'soundChat.draft.playThis': 'Play this one',
  'soundChat.draft.playThisHint':
    'Puts this version on again; Before, Draft and Keep then act on it',
  'soundChat.progress.waitingSilent':
    'Paused: nothing is playing. Play it again and the listening goes on',
  'soundChat.progress.waitingOther':
    'Paused: another song is playing. Play “{title}” again and the listening goes on',
  'soundChat.own.title': 'Use your own AI',
  'soundChat.own.body':
    'Open FluidEQ’s sound tools to an AI assistant of your own: it reads your sound, measures your songs, puts drafts on and keeps presets, as this chat does. On this computer only, behind your key; it gets names and numbers about your music and sound, and whether a song plays in the Karaoke or in another program, but never the audio.',
  'soundChat.own.bodyOn':
    'FluidEQ has added itself to the AI assistants on this computer:',
  'soundChat.own.connected': '{name} is connected',
  'soundChat.own.connectedAnyone': 'Your AI is connected',
  'soundChat.own.since': 'since {time}',
  'soundChat.own.connection': 'Connection',
  'soundChat.own.providers': 'AI assistants on this computer',
  'soundChat.own.state.connected': 'Connected',
  'soundChat.own.state.working': 'Connecting…',
  'soundChat.own.state.missing': 'Not installed',
  'soundChat.own.state.off': 'Not connected',
  'soundChat.own.why.busy': 'Could not: its settings file was busy',
  'soundChat.own.why.format':
    'Could not: its settings file has comments or a form FluidEQ will not rewrite',
  'soundChat.own.why.unreadable':
    'Its settings file could not be read or written',
  'soundChat.own.why.command': 'Could not: its own command did not do it',
  'soundChat.own.retry': 'Retry',
  'soundChat.own.other': 'Other AI',
  'soundChat.own.otherHint': 'Address and key, to add it by hand',
  'soundChat.own.copyOther': 'Copy details',
  'soundChat.own.oldKey':
    'A session of your AI opened before the new key still has the old one: start a new session in it.',
  'soundChat.own.keyHint': 'The key opens these tools only, on this computer.',
  'soundChat.own.yourAi': 'Your AI',
  'soundChat.own.watch': 'Watch',
  'soundChat.own.howTitle': 'How to use it',
  'soundChat.own.step.open':
    'Open your AI in a new conversation. One that was already open does not see FluidEQ.',
  'soundChat.own.step.openWith':
    'Open your AI in a new conversation with its {open} button. One that was already open does not see FluidEQ.',
  'soundChat.own.step.ask': 'Paste this into it, or ask in your own words:',
  'soundChat.own.step.watch':
    'Watch it work here and listen. Then press {keep}, or {back} for your sound from before.',
  'soundChat.own.copyExample': 'Copy',
  'soundChat.own.quoted': '“{text}”',
  'soundChat.own.open': 'Open',
  'soundChat.own.openName': 'Open {name}',
  'soundChat.own.openHint': 'Starts {name} on a new conversation',
  'soundChat.own.openFailed': '{name} could not be started. Open it yourself.',
  'soundChat.own.connectedCount': 'AIs connected: {count}',
  'soundChat.own.tuning': '{name} is tuning…',
  'soundChat.own.lastSeen': 'Last to say hello: {name}, at {time}',
  'soundChat.own.state.updated': 'Updated',
  'soundChat.own.why.edited': 'Changed by hand: FluidEQ leaves it as it is',
  'soundChat.own.allow.yes': 'Runs FluidEQ’s tools without asking',
  'soundChat.own.allow.cli':
    'Its command line runs them without asking; its editor follows its own setting',
  'soundChat.own.allow.asks': 'Asks before each step: that’s {name}’s own rule',
  'soundChat.own.allow.not-set':
    'Asks before each step. You can allow FluidEQ in {name}’s settings',
  'soundChat.own.update': 'Update',
  'soundChat.own.live':
    "Nothing to update by hand: FluidEQ keeps every connection up to date, and your AI gets FluidEQ's newest tools and instructions in its next new conversation.",
  'soundChat.own.prompt.tools':
    "Use FluidEQ's sound tools (fluideq-sound) for it.",
  'soundChat.own.prompt.sound':
    "Use FluidEQ's sound tools (fluideq-sound) to tune my sound: read it first, then ask me what I want.",
  'soundChat.feed.title': 'What your AI does',
  'soundChat.feed.note':
    'What your AI writes to you stays in its own window. Here is what it asked of FluidEQ, and what came out.',
  'soundChat.feed.now': 'now',
  'soundChat.feed.someSong': 'a song',
  'soundChat.feed.someAlbum': 'an album',
  'soundChat.feed.somePreset': 'a preset',
  'soundChat.feed.curveBands': 'Curve bands: {count}',
  'soundChat.feed.curveEmpty': 'Curve empty',
  'soundChat.feed.rackOff': 'Filters off',
  'soundChat.feed.found': 'Songs found: {count}',
  'soundChat.feed.presetsListed': 'Presets: {count}',
  'soundChat.feed.curve': 'The draft’s Curve (bands: {count})',
  'soundChat.feed.why.refused':
    'FluidEQ’s own check refused it: louder, or over the peak. Your AI corrects it.',
  'soundChat.feed.why.cancelled': 'You cancelled it.',
  'soundChat.feed.why.unreadable': 'The song’s file could not be opened.',
  'soundChat.feed.why.other': 'FluidEQ could not do it.',
  'soundChat.feed.read_sound.done': 'Read the sound playing',
  'soundChat.feed.read_sound.doing': 'Reading the sound playing',
  'soundChat.feed.list_presets.done': 'Read the list of presets',
  'soundChat.feed.list_presets.doing': 'Reading the list of presets',
  'soundChat.feed.read_preset.done': 'Read the preset {subject}',
  'soundChat.feed.read_preset.doing': 'Reading the preset {subject}',
  'soundChat.feed.read_genre_notes.done': 'Read the notes of {subject}',
  'soundChat.feed.read_genre_notes.doing': 'Reading the notes of {subject}',
  'soundChat.feed.find_tracks.done': 'Searched your Library for “{subject}”',
  'soundChat.feed.find_tracks.doing': 'Searching your Library for “{subject}”',
  'soundChat.feed.measure_track.done': 'Measured {subject}',
  'soundChat.feed.measure_track.doing': 'Measuring {subject}',
  'soundChat.feed.measure_album.done': 'Measured the album {subject}',
  'soundChat.feed.measure_album.doing': 'Measuring the album {subject}',
  'soundChat.feed.listen_live.done': 'Listened to what plays',
  'soundChat.feed.listen_live.doing': 'Listening to what plays',
  'soundChat.feed.check_draft.done': 'Checked the draft on {subject}',
  'soundChat.feed.check_draft.doing': 'Checking the draft on {subject}',
  'soundChat.feed.try_draft.done': 'Put a draft on: {subject}',
  'soundChat.feed.try_draft.doing': 'Putting a draft on: {subject}',
  'soundChat.feed.keep_as_preset.done': 'Saved the preset {subject}',
  'soundChat.feed.keep_as_preset.doing': 'Saving the preset {subject}',
  'soundChat.feed.bring_back.done': 'Put your sound from before back',
  'soundChat.feed.bring_back.doing': 'Putting your sound from before back',
  // The first message, sent by itself when Tune with AI is pressed on a
  // record in the Library.
  'soundChat.start.album':
    'Tune a preset for this album. Measure it, take its style into account, put a draft on for me to hear and tell me what you changed.',
  'soundChat.start.song':
    'Tune a preset for this song. Measure it, take its style into account, put a draft on for me to hear and tell me what you changed.',
  // Keep, for the song or the album the conversation tunes.
  'soundChat.draft.keepSong': 'Keep for this song',
  'soundChat.draft.keepAlbum': 'Keep for this album',
  'soundChat.draft.keepSongHint':
    'Save this draft as this song’s own sound: it plays whenever the song does, and your own sound comes back after',
  'soundChat.draft.keepAlbumHint':
    'Save this draft as this album’s own sound: every song of the album plays it, and your own sound comes back after',
  'soundChat.draft.asPreset': 'As a preset',
  'soundChat.draft.keptSong': '{name} now plays with this song',
  'soundChat.draft.keptAlbum': '{name} now plays with this album',
  'soundChat.draft.keptElsewhereAlbum':
    'Another album is playing now, so you hear your own sound. This one plays as soon as a song from this album does.',
  'soundChat.draft.keptElsewhereSong':
    'Another song is playing now, so you hear your own sound. This one plays as soon as that song does.',
  'soundChat.draft.yours':
    'With your own changes. Keep saves it as you hear it; the chat’s version plays again from its card.',
  'soundChat.start.any':
    'Tune my sound for this. Measure or read what you need, put a draft on for me to hear and tell me what you changed.',
  'soundChat.start.again':
    'Tune this again. Read the sound as it is now, measure what you need, put a new draft on and tell me what you changed.',
  'soundChat.tabs.label': 'Tunings',
  'soundChat.tabs.general': 'General',
  'soundChat.tabs.close': 'Close {name}',
  'soundChat.tabs.onOutput': 'Has the output',
  'soundChat.tabs.queued': 'Waiting for the output',
  'soundChat.tabs.another': 'Another tuning',
  'soundChat.output.waitListen':
    'Waiting for the output: “{name}” is listening to what plays.',
  'soundChat.output.waitDraft':
    'Another tuning’s draft is playing: {what}. Keep it there or discard it, and this tuning goes on by itself.',
  'soundChat.output.note':
    'This tuning goes on by itself as soon as the output is free.',
  'soundChat.output.show': 'Go to that tuning',
  'soundChat.output.stop': 'Stop waiting',
  'soundChat.output.discard': 'Discard that draft',
  'soundChat.output.discardHint':
    'Plays your sound from before, and this tuning goes on. The draft stays in its own tuning, where Play this one puts it back on.',
  'soundChat.output.whatAlbum': 'the album “{name}”',
  'soundChat.output.whatSongs': 'the songs of “{name}”',
  'soundChat.output.whatSong': 'the song “{name}”',
  'soundChat.output.whatOther': '“{name}”',
  'soundChat.start.songs':
    'Tune a preset for these songs. Measure them as one, take their styles into account, put a draft on for me to hear and tell me what you changed.',
  'soundChat.draft.keepSongs': 'Keep for these songs',
  'soundChat.draft.keepSongsHint':
    'Save this draft as a preset and give it to each of these songs: it plays whenever one of them does, and your own sound comes back after',
  'soundChat.draft.keptSongs': '{name} now plays with these songs',
  'soundChat.draft.keptElsewhereSongs':
    'None of these songs is playing now, so you hear your own sound. This one plays as soon as one of them does.',
} as const;

export default soundChat;
