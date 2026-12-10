/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/** Detailed guides for the current sound and playback tools. */
const helpDetails = {
  'help.dynamics.title': 'Dynamics: quiet and loud passages',
  'help.dynamics.intro':
    'Dynamics is a three-band compressor that lifts quiet passages and holds loud ones without adding delay. Use it on music, films, speech or a game’s own sound.',
  'help.dynamics.steps':
    'Open DSP → Dynamics, switch it on and choose a preset as a starting point. Everyday presets are here; presets for games are in the Gaming Lab.\nThe three bands cover lows below 150 Hz, the middle from 150 Hz to 4 kHz, and highs above 4 kHz. Tune the band containing the sound you want to change.\nUnder Lift, Below sets when quiet sound is raised, Ratio sets how strongly, and Up to limits the added gain. A ratio of 1:1 leaves it alone.\nUnder Hold, Above sets where loud sound is reduced and Ratio sets how firmly. Lowering Above makes the hold act more often.\nSet Attack and Release for the response, Mix to blend with the unprocessed signal, and Make-up to adjust the result’s level. Compare at a similar listening volume.\nEach band has its own curve, level in across and level out up. Drag a hollow point to set where a lift or a hold starts and a filled one to set how strong it is, or type an exact value in the table under it. While sound plays, a dot rides each curve to show what the band is doing now. If a notice asks for an Engine update, sound processing may already work while the live display needs the update.',
  'help.dynamics.tip':
    'Keep the loudness similar when comparing. Strong lift also brings quiet background noise forward; less Mix can keep more of the original movement.',
  'help.dynamics.keywords':
    'dynamics, compressor, compression, upward compression, downward compression, lift, hold, attack, release, mix, makeup, quiet passages, loud passages',
  'help.deesser.title': 'De-esser: soften sharp voices',
  'help.deesser.intro':
    'The De-esser reduces sharp S, T and SH sounds when they occur. Its four groups decide what it hears, what it turns down, how fast, and where in the stereo sound it acts.',
  'help.deesser.steps':
    'Open DSP → De-esser, switch it on and try a preset while a recording with a sharp voice plays.\nIn Find, set the lower and upper listening frequencies around the harsh sound, then raise Sensitivity until those sounds are caught without reacting to every bright note.\nIn Reduce, Spectral follows only the offending frequencies; Treble turns down the upper band. Whole voice lowers the entire sound and is intended for an isolated voice. Set how far it may reduce, and the width where available.\nUse Timing to catch the beginning of the sound and set how quickly the treble returns. In Where, Centre only concentrates on a centred voice; Keep cymbals protects bright hits.\nTurn Isolate on to hear only what is removed, then turn it off to judge the complete recording. The display follows the control you are adjusting and shows what the stage did.\nSave a useful setting from the stage’s preset bar. Choosing a whole-rack chain later can replace the stage settings, so save the complete rack too if you want to keep it.',
  'help.deesser.tip':
    'If a voice lisps or the music loses air, reduce Sensitivity or the maximum reduction. This is playback processing, not a microphone effect.',
  'help.deesser.keywords':
    'de-esser, deesser, de essing, sibilance, sharp voice, harsh voice, spectral, centre only, center only, cymbals, isolate',
  'help.tune.title': 'Tune with AI',
  'help.tune.intro':
    'Tune with AI builds a sound profile from a reference you name, in a chat beside the DSP page. It is free, and runs on your own Claude Code, signed in on this computer, as the Studio’s chat does. Only numbers about your music reach the assistant, never the audio.',
  'help.tune.steps':
    'Open DSP and press Tune with AI in the bar at the top: the chat opens in a pane of its own beside the page, and the sound panel folds away while it is open. Drag the pane’s edge to make it wider or narrower; press Tune with AI again, or the pane’s ×, to close it.\nName a reference: a song from your Library, an artist, a genre, what is playing now, or just words, like “metal, but less harsh”. Type @ in the box, or press Pin over it, to pin a Library song, what is playing, a preset, a genre, an artist or a sound you name to the message. A pinned song stays the reference even when the player moves on to the next one, and “The output, as it sounds now” tunes whatever is playing. Pin an album and FluidEQ picks a few of its songs, from the quietest to the loudest, so the assistant tunes one preset for all of it. From your words it tells whether to build a new preset or to change the one playing.\nThe assistant measures the songs it picks without playing them, listens for a few seconds to what is playing when it needs to, and reads FluidEQ’s genre notes and presets. Its cards show what it measured, and each draft says what it rests on: measured, heard, FluidEQ’s notes, or knowledge alone. If the music stops, or another song takes over, the listening pauses and asks you to play it again, then goes on.\nA draft changes the Curve and the rack’s stages, never the Normalizer, the Room or Crossfade. Before it goes on it can be checked on one of your songs: a draft that would peak over −1 dBTP or change the loudness by more than 1 LU is refused.\nWhile a draft plays, Before and Draft on its card let you compare. Keep saves it as a preset of your own; Bring back plays your sound from before the chat. Every earlier draft keeps a Play this one on its card, so you can go from one to another, and the draft is listed in the DSP page’s picker under Tune with AI until you keep it.\nA draft that changes a preset plays as that preset, named “Disco (modified)”, and stays on when the next song asks for the same preset. When it changes one of your own, Update, beside Save, puts the sound into the preset itself; FluidEQ’s own presets are never changed.\nUnder Equalizer APO only the Curve is heard across the system; the rest of the draft plays in the Library player.',
  'help.tune.tip':
    'After a draft, say what to change in your own words, “less bass” or “brighter voices”, or name another reference. A draft left playing when FluidEQ closes is still playing at the next start.',
  'help.tune.keywords':
    'ai, assistant, chat, tune with ai, tuning, sound profile, sound like a song, match, reference, artist, genre, measure, analyse, analyze, draft, compare, claude, claude code, @, pin, new preset, album, play this one, update',
  'help.normalizer.title': 'Normalizer and live level control',
  'help.normalizer.intro':
    'The Normalizer changes the source level before the creative stages. Library files can be measured in full; other system audio is learned while it plays. It stands apart from the chains: picking one never changes it.',
  'help.normalizer.steps':
    'Open DSP → Normalizer and choose Off, True Peak or Loudness. For external audio, the same card is called Live level control, with Peak protection and Live leveling modes.\nFor True Peak, set Peak ceiling. This mode lowers a source when its peaks exceed that limit; it does not boost quieter sources.\nFor Loudness, set Loudness target and Peak ceiling. The target applies to the loudest three-second passages; clips shorter than three seconds use integrated loudness.\nFor Library playback, let Source analysis finish. Read Foreground loudness, Integrated loudness and Applied gain: the first describes the strongest passages, while the second measures the whole track.\nFor Live, play the source while Learning source is shown and watch for Holding gain. A louder passage may lower the gain; quiet passages keep their relative level.\nCheck Applied gain and any limiting reason before raising the target. Peak headroom and the boost limit can prevent reaching it. Compare at a similar listening volume; one foreground target does not make every track’s whole-song loudness identical.',
  'help.normalizer.tip':
    'This differs from Auto normalize in the left rail, which manages EQ headroom, and from Master, which trims the finished output. None can repair distortion already in a recording.',
  'help.normalizer.keywords':
    'normalizer, normalisation, normalization, lufs, loudness target, true peak, peak ceiling, applied gain, leveling, live level control, learning source, holding gain',
  'help.crossfade.title': 'Crossfade and custom fade curves',
  'help.crossfade.intro':
    'Crossfade overlaps consecutive Library tracks. Its playback settings are separate from the DSP filters and do not crossfade other apps or Karaoke.',
  'help.crossfade.steps':
    'Put at least two tracks in the Library queue. In DSP, choose Crossfade under Playback options and switch it on.\nSet Duration, then choose Equal power, Smooth or Linear. Let the first track reach its ending to hear the overlap.\nChoose Custom to shape the outgoing and incoming fades. Drag the handles, or focus a handle and use the arrow keys to adjust it.\nWatch both curves and the combined level. Keeping both high together can make the overlap louder.\nSave curve keeps a shape under its own name; choose it again from the saved list. Reset shape returns the editable shape to its starting form.',
  'help.crossfade.tip':
    'If the controls are unavailable, start a Library audio track. A fade shape changes the transition between songs, not the EQ curve of either song.',
  'help.crossfade.keywords':
    'crossfade, fade, transition, overlap, dj, equal power, custom curve, save curve, outgoing, incoming',
  'help.gamefilter.title': 'The Game filter: steps, surroundings and voices',
  'help.gamefilter.intro':
    'The Game filter gives each game separate control over quiet cues, its background and dialogue. Start from that game’s profile, then tune its own copy while listening.',
  'help.gamefilter.steps':
    'Open Gaming Lab, select a game and press Try it now if its sound is not already on. Choose Game in that game’s parts.\nRaise the footsteps lift for quiet steps, reloads and doors. Calm holds distracting loud events; compare before pushing both controls.\nHooves and heavy steps brings more of the low weight forward for boots, horses and vehicles. Leave it off when it makes cues too heavy.\nEnvironment turns the game’s bed down or up. The stage lets go when a step or another distinct sound stands out, so the cue is not lowered with the background.\nDialogue brings a centred voice forward. Make room lowers the rest a little while somebody speaks.\nUse Isolate to hear what Game changes, then return to the full game. Save as profile keeps your tuning for other games; resetting the game returns it to its starting profile.',
  'help.gamefilter.tip':
    'A profile for a game with its own 3D audio can keep the Room off to avoid processing its positioning twice. Room profiles are for headphones. Your music sound returns when the game’s sound is unloaded.',
  'help.gamefilter.keywords':
    'game filter, footsteps, lift, calm, environment, ambience, dialogue, voices, make room, hooves, heavy steps, isolate, hrtf, spatial audio',
  'help.songs.title': 'Auto EQ: each song’s sound',
  'help.songs.intro':
    'Auto EQ, on the EQ page, decides each song’s sound: the sound saved for the song, its album’s sound from the Library, or yours. Smart correction adds a measured correction on top. A song’s sound follows it to every output; the headphone correction stays the output’s.',
  'help.songs.steps':
    'Open Auto EQ at the end of Your EQ’s tools (it fills while any of its parts is on) and switch on Song sounds, Album sounds and Smart correction as you like; each one turns off on its own. Measure once, at the panel’s foot beside Manage, measures what plays one time and applies it at once.\nWhile a song plays, press Save for this song to keep the sound you hear. When it plays again its sound comes back, and when a song with nothing saved follows, your own sound comes back.\nChange the preset, the Tone or a band while a saved song plays and you hear it at once. Save changes keeps it for the song, and so does the Save beside Auto EQ without opening it; Restore, followed by the saved sound’s name, puts the saved sound on again. A change you leave unsaved is not kept: next time the song plays its saved sound. A change on a song with nothing saved becomes your sound instead.\nIn the Library, right-click a song, a selection or an album, or use an album’s Album sound, to choose a preset or keep what is playing now. A song’s own sound beats its album’s; albums change only in the Library.\nA preset you edit while a song’s or album’s sound plays it, so that it reads “Disco (modified)”, keeps playing as edited when the next song asks for the same preset, from that album or any other. Another preset, or None, still switches; when the loan ends your own sound comes back as it was, and nothing is saved by itself.\nManage lists every saved song and album, with Forget. Reset all settings turns Auto EQ off and keeps them.\nYour saved EQs are in the Save EQ menu in Your EQ’s tools: keep what plays as a named EQ, update the one that is on, put another on, or open Manage saved EQs…. A song saved while a saved EQ is on follows it: update that EQ and the song plays the new version.\nA song that arrives over Share Audio can bring its sound: Auto EQ plays it as Shared, with that computer’s name, only where you keep none of your own, and Save for this song keeps it.',
  'help.songs.tip':
    'Songs from Spotify, YouTube or the browser are known by the title and artist the player reports, and keep their sounds apart from the Library’s. Films and videos never get a song’s sound. Auto EQ steps aside while DSP is off, a Gaming chain is on or a game plays its own sound.',
  'help.songs.keywords':
    'auto eq, per song, song sound, album sound, remember song, save for this song, smart correction, smart eq, preset per song, preset per album, forget, manage, saved eq, saved eqs, save eq, named eq',
  'help.mycurves.title': 'My curves: import, edit and share',
  'help.mycurves.intro':
    'My curves is your own library beside the headphone measurement library. Keep a curve once, inspect its response and choose whether it becomes a correction layer or editable EQ bands.',
  'help.mycurves.steps':
    'Open the Headphone corrections page; it opens on My curves. Search or sort the list to find a saved curve.\nUse Add curve for your current EQ, a text file, a measurement-library pick or pasted data, and say which ears it is for. Import from Squiglink accepts its exported EQ text. Review the preview before saving.\nApply as curve adds a correction layer and leaves your editable bands in place. Apply as EQ replaces the bands of the ears the curve was saved for, after confirmation.\nA curve’s menu can rename it, edit its bands, duplicate it, copy it as text or delete it. Editing a saved curve does not require starting the import again.\nExport list and Import list carry the whole collection between computers. Keep the measurement author and model clear when you share a correction.',
  'help.mycurves.tip':
    'A curve and a full sound profile are different: a curve describes a frequency response; an output profile also keeps the rest of that output’s sound. Check the model and source before applying a correction.',
  'help.mycurves.keywords':
    'my curves, custom curve, squiglink, import list, export list, apply as curve, apply as eq, left ear, right ear, curve editor, measurements',
} as const;

export default helpDetails;
