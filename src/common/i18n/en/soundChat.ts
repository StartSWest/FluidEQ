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
  'soundChat.key.hint':
    'Name a song, an artist or a genre: your music is measured and a sound profile is built for it',
  'soundChat.tab.sound': 'Sound',
  'soundChat.empty.title':
    'Name a sound. Claude measures it and builds your profile.',
  'soundChat.empty.body':
    'A song, an artist, a genre, or just words: “metal, but less harsh”.',
  'soundChat.empty.song': 'A song',
  'soundChat.empty.songHint': 'From your Library, measured whole',
  'soundChat.empty.songSay': 'Make it sound like the song ',
  'soundChat.empty.artist': 'An artist',
  'soundChat.empty.artistHint':
    'Their records in your Library, or what is known of them',
  'soundChat.empty.artistSay': 'In the style of the artist ',
  'soundChat.empty.genre': 'A genre',
  'soundChat.empty.genreHint': 'From FluidEQ’s research notes',
  'soundChat.empty.genreSay': 'A profile for the genre ',
  'soundChat.empty.live': 'What is playing now',
  'soundChat.empty.liveHint': 'Any program. Listens for a few seconds',
  'soundChat.empty.liveSay': 'Listen to what is playing now and tune for it.',
  'soundChat.placeholderFirst': 'Name a reference…',
  'soundChat.placeholder': 'Ask for a change, or name another reference',
  'soundChat.missingTitle': 'Tune your sound by chatting with your AI',
  'soundChat.fine':
    'Only numbers about your music reach the assistant: levels per band and loudness. Never the audio.',
  'soundChat.draft.playing': 'Draft playing',
  'soundChat.draft.before': 'Hearing your sound from before',
  'soundChat.draft.note':
    'Not saved. Your sound from before the chat is one press away.',
  'soundChat.draft.keep': 'Keep',
  'soundChat.draft.keepHint': 'Save this draft as a preset of your own',
  'soundChat.draft.bringBackHint': 'Play your sound as it was before the chat',
  'soundChat.draft.hearBefore': 'Before',
  'soundChat.draft.hearDraft': 'Draft',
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
  'soundChat.progress.note': 'Nothing plays while a song is measured.',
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
} as const;

export default soundChat;
