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
  'help.knobeq.title': 'Knob EQ: shape the sound by ear',
  'help.knobeq.intro':
    'The Knob EQ is an equaliser you play like an analogue console: bass, mid and treble on knobs, no curve to watch, and Texture for the colour of valves, tape or transformers. It plays right after the Equaliser in the rack and adds no delay.',
  'help.knobeq.steps':
    'Open DSP → Knob EQ and switch it on. Start from a preset such as Warm vinyl or Open air; the arrows beside it step through them.\nEach range has three knobs. Gain lifts or cuts it by up to 12 dB. Freq sets where it acts: 30 to 300 Hz for the bass, 200 Hz to 6 kHz for the mid, 2 to 20 kHz for the treble.\nFocus sets the shape. For the bass and the treble it goes from a shelf, which moves everything beyond Freq, to a bell around it; for the mid, from a wide bell to a narrow one. Whatever the Focus, Gain is what you hear at Freq.\nTurn up Texture to add analogue colour, and pick its kind with the lamps beside it: Valve, Tape, Iron, Transistor or Silk. Point at a name to read what it does; the lit lamp glows brighter as Texture rises.\nThe two needles show the output’s level, left and right, as you hear it.\nReset puts every range flat and Texture at none; Save keeps the knobs as a preset of your own. Ctrl-click a knob to put it back.\nWith an older FluidEQ Engine the page says the Knob EQ needs the newest one, and offers the update once it is ready; the rest of the rack keeps playing meanwhile.',
  'help.knobeq.tip':
    'Compare at a similar volume: a boost often sounds better only because it is louder. A little Texture goes a long way; the presets use between 15 and 50 %.',
  'help.knobeq.keywords':
    'knob eq, knobs, tone controls, bass, mid, treble, gain, freq, frequency, focus, shelf, bell, q, analogue, analog, console, vintage, warm, warmth, texture, colour, color, saturation, harmonics, valve, tube, tape, iron, transformer, transistor, silk, needles, vu meter, presets, profiles',
  'help.knobeq.presets':
    'Seven presets to start from, with the ones you saved listed first. The arrows step through them; turn any knob and it reads Custom.',
  'help.knobeq.reset':
    'Reset puts every range flat and Texture at none, leaving the switch as it is. Save keeps the knobs as a preset of your own.',
  'help.knobeq.isolate':
    'Plays only what the Knob EQ changes: what a boost and Texture add, and what a cut takes away. A way of listening, never kept in a preset.',
  'help.knobeq.needles':
    'The output’s level, left and right, as you hear it. The light behind the scales warms as Texture rises.',
  'help.knobeq.bass':
    'Gain lifts or cuts the bass by up to 12 dB, Freq sets where, from 30 to 300 Hz, and Focus goes from a shelf to a bell.',
  'help.knobeq.mid':
    'The same three knobs for the middle, from 200 Hz to 6 kHz. Here Focus goes from a wide bell to a narrow one.',
  'help.knobeq.treble':
    'The top, from 2 to 20 kHz. Focus goes from a shelf, which moves all the treble above Freq, to a bell.',
  'help.knobeq.texture':
    'How much analogue colour is added, from none to 100 %. At none, the sound passes untouched.',
  'help.knobeq.voices':
    'The colour’s kind: Valve is warm and round, Tape softens peaks, Iron gives the bass weight, Transistor adds edge and Silk adds air. The lit lamp is the one playing.',
  'help.tune.title': 'Tune with AI',
  'help.tune.intro':
    'Tune with AI builds a sound profile from a reference you name, in a chat beside the DSP page or the Library. It runs on your own paid Claude plan, through Claude Code signed in on this computer, as the Studio’s chat does; FluidEQ charges nothing for it. The assistant gets what you write and any picture you add, names (songs, artists, albums, genres, playlists, folders, presets, devices), whether a song from outside your Library plays in the Karaoke or in another program, and numbers about your music and your sound, never the audio.',
  'help.tune.steps':
    'Open DSP and press Tune with AI at the top, or in the Library right-click a song, an album or several selected songs, or open the ⋯ menu of a folder, a playlist or a genre, and choose Tune with AI: the chat opens beside the page, in the Library to the right of Up next, and starts on that record by itself. The sound panel folds away while it is open. Drag its edge to resize it; its × closes it. In the Library, the key beside Up next opens it again and turns a ring while the chat or Smart EQ is at work.\nName a reference: a song from your Library, an artist, a genre, what is playing now, or just words, like “metal, but less harsh”. Type @ in the box, or press Pin over it, to pin a Library song, what is playing, a preset, a genre, an artist or a sound you name to the message. A pinned song stays the reference even when the player moves on to the next one, and “The output, as it sounds now” tunes whatever is playing. Pin an album and FluidEQ measures every song of it, the first twenty of a longer one, so the assistant tunes one preset for all of it. From your words it tells whether to build a new preset or to change the one playing. Before the first message the pane lists every kind of reference: press one to open its list.\nThe assistant measures the songs it picks without playing them, listens for a few seconds to what is playing when it needs to, and reads FluidEQ’s genre notes and presets. Its cards show what it measured, and each draft says what it rests on: measured, heard, FluidEQ’s notes, or knowledge alone. If the music stops, or another song takes over, the listening pauses and asks you to play it again, then goes on.\nA draft changes the Curve and the rack’s stages, never the Normalizer, the Room or Crossfade. Before it goes on it can be checked on one of your songs, and is refused if it would peak over −1 dBTP or move the loudness too far. If three in a row are refused, the assistant plays the closest it has and says what it does not meet.\nWhile a draft plays, Before and Draft on its card let you compare. Keep for this song or Keep for this album makes it that record’s own sound: it plays whenever the record does, your own sound comes back after, and a small file beside the music takes it to another computer. As a preset keeps it among your own. Bring back plays your sound from before the chat, and every earlier draft keeps a Play this one. For a folder, a playlist, a genre or several songs, Keep for these songs saves the draft as a preset of your own and gives it to each of them.\nEach record you tune has a tab of its own under the pane’s head, and they work side by side; a tab at rest can be closed, and its conversation stays in Past chats. One at a time plays on the output: a tuning that has to wait says who has it and goes on by itself once it is free, with Go to that tuning, Discard that draft and Stop waiting. In the Library, an album being tuned wears a mark on its cover.\nA draft that changes a preset plays as that preset, named “Disco (modified)”, and stays on when the next song asks for the same preset. When it changes one of your own, Update, beside Save, puts the sound into the preset itself; FluidEQ’s own presets are never changed.\nA conversation follows its record: tune the same song or album again and it comes back. The ⋯ menu at the top holds the size of the text, your Claude accounts, and Use your own AI, which lets an AI assistant you already use tune your sound with the same tools: its own chapter, Use your own AI, follows.\nUnder Equalizer APO only the Curve is heard across the system; the rest of the draft plays in the Library player.',
  'help.tune.tip':
    'After a draft, say what to change in your own words, “less bass” or “brighter voices”, or name another reference. A draft left playing when FluidEQ closes is still playing at the next start.',
  'help.tune.keywords':
    'smart eq, ai, assistant, chat, tune with ai, tuning, sound profile, sound like a song, match, reference, artist, genre, measure, analyse, analyze, draft, compare, claude, claude code, @, pin, new preset, album, play this one, update, folder, playlist, these songs, several songs, tabs, waiting for the output',
  'help.ownai.title': 'Use your own AI',
  'help.ownai.intro':
    'Let an AI assistant you already use – Codex, Claude Code, VS Code’s Copilot and others – tune your sound with the same tools as Tune with AI. It works on this computer only, behind your key, and the assistant gets names (songs, artists, albums, genres, playlists, folders, presets, devices), whether a song from outside your Library plays in the Karaoke or in another program, and numbers about your music and your sound, never the audio.',
  'help.ownai.steps':
    'In Tune with AI, open the ⋯ menu, choose Use your own AI and turn its switch on. FluidEQ adds itself to every AI assistant on this computer and lists where it stands in each.\nPress Open beside an assistant to start it on a new conversation: the Codex app, Claude Code in a terminal, VS Code’s chat. A conversation that was already open does not see FluidEQ.\nUnder How to use it, the request is written for what you are tuning: press Tune with AI on a song or an album, or on the DSP bar, and it names that record. Press it to copy it, or ask in your own words. With music playing, “tune the current album” is enough: the assistant knows what is playing.\nWatch it work in the pane: everything it reads, measures and tries, as it does it, but never its chat. The title says how many assistants are connected, and names one only while it works. Keep or Bring back over the pane, as in Tune with AI.\nFluidEQ keeps every connection up to date by itself. An older one is rewritten, with a copy of the settings file kept beside it, and its line says Updated; one you changed by hand is left alone, with Update. New tools and instructions reach your assistant in its next new conversation.\nSwitched off, FluidEQ takes itself out of every assistant.',
  'help.ownai.tip':
    'Start a new conversation in your assistant after switching on: one that was already open does not have FluidEQ’s tools.',
  'help.ownai.keywords':
    'own ai, your ai, codex, claude code, copilot, vs code, cursor, antigravity, agy, windsurf, mcp, assistant, agent, open, copy for your ai, prompt, connected, update, key, current album',
  'help.ownai.switch':
    'Adds FluidEQ to every AI assistant on this computer; off takes it out again.',
  'help.ownai.list':
    'Where FluidEQ stands in each assistant: Connected, Updated, Not installed, or what went wrong, with Retry or Update.',
  'help.ownai.open': 'Starts that assistant on a new conversation.',
  'help.ownai.other':
    'The address and key, for an assistant FluidEQ does not know.',
  'help.ownai.examplesName': 'Your request',
  'help.ownai.examples':
    'Written for the song or album you pressed Tune with AI on. Press it to copy it, then paste it into your assistant.',
  'help.ownai.key': 'A new key stops every copy of the old one at once.',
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
    'Open Auto EQ at the end of Your EQ’s tools (it fills while any of its parts is on) and switch on Song sounds, Album sounds and Smart correction as you like; each one turns off on its own.\nWhile a song plays, press Save for this song to keep the sound you hear. When it plays again its sound comes back, and when a song with nothing saved follows, your own sound comes back.\nChange the preset, the Tone or a band while a saved song plays and you hear it at once. Save changes keeps it for the song, and so does the Save beside Auto EQ without opening it; Restore, followed by the saved sound’s name, puts the saved sound on again. A change you leave unsaved is not kept: next time the song plays its saved sound. A change on a song with nothing saved becomes your sound instead.\nIn the Library, right-click a song, a selection or an album, or use an album’s Album sound, to choose a preset or keep what is playing now. A song’s own sound beats its album’s; albums change only in the Library.\nA preset you edit while a song’s or album’s sound plays it, so that it reads “Disco (modified)”, keeps playing as edited when the next song asks for the same preset, from that album or any other. Another preset, or None, still switches; when the loan ends your own sound comes back as it was, and nothing is saved by itself.\nManage lists every saved song and album, with Forget. Reset all settings turns Auto EQ off and keeps them.\nYour saved EQs are in the Save EQ menu in Your EQ’s tools: keep what plays as a named EQ, update the one that is on, put another on, or open Manage saved EQs…. A song saved while a saved EQ is on follows it: update that EQ and the song plays the new version.\nA song that arrives over Share Audio can bring its sound: Auto EQ plays it as Shared, with that computer’s name, only where you keep none of your own, and Save for this song keeps it.\nA song or an album can have a preset of its own, made with Smart EQ or Tune with AI and kept in a small file beside the music. It comes first in that record’s Choose a sound and is in no other list. It plays while Song sounds or Album sounds is on.',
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
  'help.smarteq.title': 'Smart EQ: a preset with no AI',
  'help.smarteq.intro':
    'Smart EQ measures a song or an album of yours and makes a whole preset for it, the Curve and the filters, by FluidEQ’s own rules. No AI, no account and nothing to type.',
  'help.smarteq.steps':
    'Right-click a song or an album in the Library and choose Smart EQ, or press Tune with Smart EQ in Auto EQ for the song playing; Its album, beside it, tunes the whole record. The pane opens beside the Library or the DSP page. With the graph on screen, points gather over it while the music is measured and close into the preset’s curve.\nIt starts from the style in the record’s tags. Pick another under Style, or No style to go by the measurement alone.\nRead the draft’s card: every change says why. Before and Draft switch between the sound you had and the new one.\nRetouch it with one press: Warmer or Brighter, Less bass or More bass, Gentler or Stronger. Each one makes the preset again and checks it; press it again to take it off.\nKeep it for this song or this album, and it plays whenever the record does; your own sound comes back after. The small key beside it keeps it as a preset of your own.',
  'help.smarteq.tip':
    'An album’s preset is made from every song of it, the first twenty of a longer one; when its songs are far apart, the pane says it is a compromise. For words such as “less harsh”, use Tune with AI, the other side of the same pane.',
  'help.smarteq.keywords':
    'smart eq, no ai, automatic preset, auto preset, make a preset, measure, album preset, song preset, genre, style, warmer, brighter, more bass, less bass, gentler, stronger',
  'help.smarteq.recordName': 'The record',
  'help.smarteq.record':
    'The song or album being tuned. Measuring is silent, and your music plays on.',
  'help.smarteq.style':
    'The genre preset it starts from, read from the record’s tags. Pick another, or none.',
  'help.smarteq.retouchName': 'Retouches',
  'help.smarteq.retouch':
    'Warmer or brighter, less or more bass, gentler or stronger. Press one again to take it off.',
  'help.smarteq.draft': 'What the preset changes, and why.',
  'help.smarteq.keep':
    'Compare with your sound from before, then keep it for the record or as a preset of your own.',
  'help.tune.sides':
    'The pane’s two sides: Smart EQ tunes by FluidEQ’s own rules, with no AI; Tune with AI is the chat.',
  'help.tune.menu':
    'The size of the text, your Claude accounts, and Use your own AI.',
  'help.tune.draft':
    'Keep it for the song or the album, or as a preset. Bring back plays your sound from before the chat.',
  'help.tune.card':
    'What it changed and why, with Before and Draft to compare. An earlier draft’s card has Play this one.',
  'help.tune.pin':
    'What the message is about: a song, an album, an artist, a genre, a preset or what is playing.',
  'help.tune.box':
    'Say what you want in your own words, or type @ to pin a reference. The ring beside Send says how full Claude’s context is; press it to see what fills it.',
  'help.normalizer.mode':
    'Off, True Peak, which only lowers, or Loudness, which lowers or raises.',
  'help.normalizer.ceiling': 'The highest peak it lets through.',
  'help.normalizer.target': 'How loud the strongest passages are made.',
  'help.normalizer.analysis':
    'What it measured in the song, and the gain it applies.',
  'help.normalizer.meter': 'The level before and after, left and right.',
  'help.crossfade.picture':
    'The song ending and the one starting, as they cross.',
  'help.crossfade.duration': 'How long the two songs overlap.',
  'help.crossfade.curve':
    'Equal power, Smooth or Linear, or Custom to draw your own.',
  'help.gamefilter.isolate': 'Plays only what the filter changes.',
  'help.gamefilter.graphName': 'What it did',
  'help.gamefilter.graph':
    'The last eight seconds: the quiet sounds it lifted and the blasts it held.',
  'help.gamefilter.footsteps':
    'Lift brings up quiet steps, reloads and doors; Calm holds loud blasts.',
  'help.gamefilter.dialogue':
    'Brings a centred voice forward; Make room lowers the rest while it speaks.',
  'help.gamefilter.environment': 'Turns the game’s background down or up.',
  'help.songs.nowName': 'The song playing',
  'help.songs.now':
    'The song, and what decides its sound. Press the preset’s name to see it.',
  'help.songs.songs':
    'Save for this song keeps the sound you hear; it comes back when the song plays again.',
  'help.songs.albums':
    'The sound the Library keeps for the song’s album. A song’s own sound comes first.',
  'help.songs.smart': 'A measured correction on top of whichever sound plays.',
  'help.songs.make':
    'Makes a whole preset for the song or its album, with no AI. Tune with AI opens the chat instead.',
  'help.songs.manage':
    'Every song and album with a saved sound, each with Forget.',
} as const;

export default helpDetails;
