// What's New for 2.7 (`renderer/components/featureTour/release27.tsx` and
// `release27Visuals.tsx`), in 2.6's look A. Every line says only what the
// 2.7.0 notes say (CHANGELOG.md), in the same words where it can. The graph
// frequency zoom and the upright 3D camera of 12-06 and 12-07 were taken
// back out before the release, so nothing here names them.
const tour27 = {
  'tour.v27.tune.name': 'Tune with AI',
  'tour.v27.tune.subtitle': 'Name a sound, hear a profile for it',
  'tour.v27.tune.kicker': 'DSP · TUNE WITH AI',
  'tour.v27.tune.title': 'Name a sound, and hear a profile made for it',
  'tour.v27.tune.lead':
    'On the DSP page, name a song, an artist, a genre or just how it should sound. Your songs are measured without playing them, and a draft goes on that you hear beside your sound from before. Free, on your own Claude Code. A pinned song stays the reference while the player moves on, and “The output, as it sounds now” tunes whatever plays.',
  'tour.v27.tune.point1':
    'The draft playing, beside your sound from before: Keep saves it as a preset of your own, Bring back plays your sound again.',
  'tour.v27.tune.point2':
    'What the draft changed, band by band, and its check on the song itself: the peak and the loudness against before.',
  'tour.v27.tune.point3':
    'Every draft in the chat can be played again from its card, so you choose between them.',
  'tour.v27.tune.open': 'Open DSP',
  'tour.v27.tune.ask': 'Make it sound like {song}, but less harsh up top.',
  'tour.v27.tune.reply':
    'Your draft is on, checked on the song itself: warmer under 150 Hz, less bite at 3 kHz.',
  'tour.v27.tune.why1': 'The song is warmer down here',
  'tour.v27.tune.why2': 'Less bite where the song is soft',

  'tour.v27.record.name': 'A song’s own preset',
  'tour.v27.record.subtitle': 'Kept with the song or the album',
  'tour.v27.record.kicker': 'LIBRARY · A RECORD’S OWN PRESET',
  'tour.v27.record.title': 'A preset made for one song stays with it',
  'tour.v27.record.lead':
    'Once Tune with AI or Smart EQ has made a preset, keep it for that song or for its whole album. It plays whenever that record does, your own sound comes back after, and your preset lists stay as short as they were.',
  'tour.v27.record.point1':
    'Keep it for this song, for this album, or as a preset of yours for any music.',
  'tour.v27.record.point2':
    'In the song’s or the album’s Choose a sound, its own preset comes first.',
  'tour.v27.record.point3':
    'It is saved in a small file beside the music, so it goes wherever the music goes: another computer, or a reinstall.',
  'tour.v27.record.open': 'Open the Library',

  'tour.v27.smart.name': 'Smart EQ',
  'tour.v27.smart.subtitle': 'A whole preset, with no AI',
  'tour.v27.smart.kicker': 'DSP · SMART EQ',
  'tour.v27.smart.title': 'A whole preset for your music, with no AI',
  'tour.v27.smart.lead':
    'Right-click a song or an album in the Library and choose Smart EQ, or press Tune with Smart EQ in Auto EQ. FluidEQ measures the music, starts from its style and sets the curve and the filters by its own rules. An album’s preset is made from all its songs.',
  'tour.v27.smart.point1':
    'Watch it being made: points gather over the graph while it measures, and close into the preset’s curve.',
  'tour.v27.smart.point2':
    'Change the style, or retouch the tone, the bass or the strength with one press.',
  'tour.v27.smart.point3':
    'Every change says why. Compare it with your sound from before, and keep it for the song, the album or as a preset.',
  'tour.v27.smart.open': 'Open DSP',

  'tour.v27.pages.name': 'Your EQ on every page',
  'tour.v27.pages.subtitle': 'Graph, Your EQ, Preset and Tone',
  'tour.v27.pages.kicker': 'EVERY PAGE · THE GRAPH',
  'tour.v27.pages.title': 'Your EQ, on every page',
  'tour.v27.pages.lead':
    'The graph under a page is now a card with tabs. Move a band, pick a preset or turn the Tone without leaving the DSP page, the Library or any other, and each page remembers its tab.',
  'tour.v27.pages.point1':
    'Graph, Your EQ, Preset and Tone, along the top of the card.',
  'tour.v27.pages.point2':
    'Every way to the presets opens this tab on the DSP page: a preset’s list and its filters on one screen.',
  'tour.v27.pages.point3':
    'The DSP switch turns off the whole preset, its Curve with its filters, and turns both back on.',
  'tour.v27.pages.open': 'Open DSP',

  'tour.v27.gaming.name': 'Share Gaming profiles',
  'tour.v27.gaming.subtitle': 'Featured, Community and a Share menu',
  'tour.v27.gaming.kicker': 'GAMING LAB · SHARING',
  'tour.v27.gaming.title': 'Gaming profiles, shared like presets',
  'tour.v27.gaming.lead':
    'The Gaming Lab gathers the profiles FluidEQ picks and the ones members share. Try one on your game before you keep it, and share yours with a link, a forum post or a file.',
  'tour.v27.gaming.point1':
    'Trying a profile on the game you play: Use keeps it, Stop puts the game back as it was.',
  'tour.v27.gaming.point2':
    'Featured: profiles FluidEQ picks, each with its curve, its Game filter and the games it was made for.',
  'tour.v27.gaming.point3':
    'Share on each of yours: Show in Community, Post on the forum, Copy link or Export to a file.',
  'tour.v27.gaming.open': 'Open the Gaming Lab',

  'tour.v27.output.name': 'An output’s own effects',
  'tour.v27.output.subtitle': 'Turn off a headset maker’s effects',
  'tour.v27.output.kicker': 'OUTPUT · OWN EFFECTS',
  'tour.v27.output.title': 'Only FluidEQ on your headset, if you like',
  'tour.v27.output.lead':
    'Many headsets and sound cards run their maker’s effects beside FluidEQ. The Output card names them, turns them off with one switch, and names Windows’ spatial sound too.',
  'tour.v27.output.point1':
    'One switch turns the maker’s effects off, with one Windows permission, and puts them back exactly as they were.',
  'tour.v27.output.point2':
    'What plays inside the device or its maker’s app is said too, because no switch in Windows reaches it.',
  'tour.v27.output.point3':
    'Windows’ spatial sound on this output, by its name, with the way to Windows’ Sound page.',
  'tour.v27.output.open': 'Open the EQ',

  'tour.v27.mic.name': 'Mic: in Windows',
  'tour.v27.mic.subtitle': 'What Windows does with your mic',
  'tour.v27.mic.kicker': 'MIC · IN WINDOWS',
  'tour.v27.mic.title': 'See what Windows does with your mic',
  'tour.v27.mic.lead':
    'The Mic tab now reads what Windows itself does around your microphone, from a boost in the driver to the apps recording it, and says what to look at.',
  'tour.v27.mic.point1':
    'The rail’s last row lights up when something in Windows spoils your voice.',
  'tour.v27.mic.point2':
    'One row for each thing Windows does: the default mic for calls, a boost, the apps recording it, calls turning other sounds down.',
  'tour.v27.mic.point3':
    'Read, never changed: Windows’ sound settings are one press away, and Look again reads them afresh.',
  'tour.v27.mic.open': 'Open Mic',

  'tour.v27.library.name': 'Library menus',
  'tour.v27.library.subtitle': 'Right-click menus, columns you size',
  'tour.v27.library.kicker': 'LIBRARY',
  'tour.v27.library.title': 'Right-click a playlist, drag a column',
  'tour.v27.library.lead':
    'Up next and every playlist have a right-click menu, in the full window and the Compact player, and every column of the list can be made wider or narrower.',
  'tour.v27.library.point1':
    'A playlist’s menu: play it, add it to Up next, rename it or delete it.',
  'tour.v27.library.point2':
    'Drag a heading’s edge and that column alone widens; the table scrolls sideways when it needs to.',
  'tour.v27.library.point3':
    'The songs in Up next have a menu too: play, star, show in Explorer or take out.',
  'tour.v27.library.open': 'Open the Library',

  'tour.v27.more.name': 'And much more',
  'tour.v27.more.subtitle': 'Everything else in 2.7',
  'tour.v27.more.title': 'Everything else that is new',

  'tour.v27.also': 'Also in 2.7',
  'tour.v27.also.presetVolume':
    'A preset switch lands at its own volume: with Auto normalize on, the level moves once, to where it belongs.',
  'tour.v27.also.ownAi':
    '“Use your own AI” in Tune with AI opens its tools to an assistant of your own, any that speaks MCP.',
  'tour.v27.also.screen':
    'On a laptop or any smaller screen FluidEQ fits more, and its words stay as large.',
  'tour.v27.also.songEnd':
    'A song that ends always moves the list on, and Crossfade no longer skips every second song of an album.',
  'tour.v27.also.surprise':
    'The arrow beside Surprise me takes you back to the list you were playing, on the same song at the same second.',
  'tour.v27.also.camera':
    'The camera at the top of the window takes a picture of FluidEQ, ready to paste on the forum.',
  'tour.v27.also.curve':
    'One Curve filter: a preset’s or a game’s tone has a card of its own on the DSP page and in the Gaming Lab, ready to reshape.',
  'tour.v27.also.denoise':
    'Denoise removes the hiss each profile promises, and the click repairer no longer adds clicks.',
  'tour.v27.also.normalizer':
    'The Normalizer, Crossfade and Master stay on when a song lends its own rack.',
  'tour.v27.also.library':
    'The Library comes back where you left it, the song playing takes new tags at once, and the seek bar never freezes.',
  'tour.v27.also.shareSound':
    'A song played over Share Audio brings its sound; yours plays if you keep one, and Auto EQ says whose plays.',
  'tour.v27.also.presetKept':
    'A preset you edit while a song’s sound lends it keeps playing as edited when the next song asks for the same preset.',

  'tour.v27.grid.name': 'Graph scenes on the grid',
  'tour.v27.grid.subtitle': 'Every frequency on its line',
  'tour.v27.grid.kicker': 'SCENES · ON THE GRID',
  'tour.v27.grid.title': 'Visualizers for your music, on the EQ grid',
  'tour.v27.grid.lead':
    'Scenes now lean towards visualizers for your music: waves, spectrums, bars and lines, each frequency on its own grid line and each level on the dB scale. Publish checks it before a scene goes out.',
  'tour.v27.grid.point1':
    'The scene on the graph, every frequency on the grid line the graph has for it.',
  'tour.v27.grid.point2':
    'Grid and scale: eight tones and three levels, each marked where the scene drew it.',
  'tour.v27.grid.point3':
    'What the check found, said in your language, before the scene can be published.',
  'tour.v27.grid.open': 'Open Scenes',

  'tour.v27.ideas.name': 'Ideas you can see',
  'tour.v27.ideas.subtitle': 'Four analyzers, moving in the chat',
  'tour.v27.ideas.kicker': 'STUDIO · IDEAS',
  'tour.v27.ideas.title': 'See an idea move before you choose it',
  'tour.v27.ideas.lead':
    'Ask the Studio’s chat for ideas and it shows four analyzers, each in its own material and colours. Point at one and it moves with your music. Make it, ask for more like it, or mix two.',
  'tour.v27.ideas.point1':
    'Four ideas drawn in the chat, none like the scenes you already have.',
  'tour.v27.ideas.point2':
    'Ask for something open and it asks which way to go, with the answers to press.',
  'tour.v27.ideas.point3':
    'Behind the + in the box: a picture, ideas, or a skill for that message, such as LED meters, glass or every beat.',
  'tour.v27.ideas.open': 'Open Scenes',
  'tour.v27.ideas.question': 'What should it look like?',

  'tour.v27.favourites.name': 'Favourites',
  'tour.v27.favourites.subtitle': 'A star on every style and scene',
  'tour.v27.favourites.kicker': 'SCENES · LOOKS',
  'tour.v27.favourites.title': 'Keep the looks you love in Favourites',
  'tour.v27.favourites.lead':
    'Every style and scene in the look picker, your own included, has a star. Starred, it waits in Favourites, kept on this computer.',
  'tour.v27.favourites.point1':
    'Favourites, under Everything, holds every look you starred.',
  'tour.v27.favourites.point2':
    'A look’s star, which stays lit once the look is starred.',
  'tour.v27.favourites.point3':
    'New and updated now wears a sparkle, so the star means one thing only.',
  'tour.v27.favourites.open': 'Open the graph',

  'tour.v27.studio.name': 'A simpler Studio',
  'tour.v27.studio.subtitle': 'Made for graph scenes',
  'tour.v27.studio.kicker': 'STUDIO',
  'tour.v27.studio.title': 'A simpler Studio, made for the graph',
  'tour.v27.studio.lead':
    'Edit mode is gone: the AI, the Code tab and Tune do the work. The Studio’s AI specialises in visualizers for your music, and still builds whatever you ask.',
  'tour.v27.studio.point1':
    'Your projects, and where you are among them: “3 of 23”.',
  'tour.v27.studio.point2':
    'The stage’s plate, where the scale opens; Ctrl+G shows and hides the stage’s grid.',
  'tour.v27.studio.point3':
    'The graph’s frequency range and slope, one setting with the graph’s View menu.',
  'tour.v27.studio.open': 'Open Scenes',

  'tour.v27.alsoScenes': 'Also in 2.7',
  'tour.v27.alsoScenes.city':
    'Neon City is a whole city again, edge to edge, each tower moving with its band on the dB scale.',
  'tour.v27.alsoScenes.colours':
    'A wave or bar scene made in the Studio lets you choose how its colours run: bass to treble, bottom to top, or quiet to loud.',
  'tour.v27.alsoScenes.projects':
    'The projects you worked on last lead the Studio’s list, each with its picture, and a new one can start blank.',
  'tour.v27.alsoScenes.slope':
    'Scenes hear the whole spectrum the graph draws, from 10 Hz up to the output’s limit, and its slope: the Analyzer slope in the View menu tips what every scene hears.',
  'tour.v27.alsoScenes.edges':
    'Graph scenes reach the graph’s ends past 20 Hz and 20 kHz and keep their lines with the slope on, and an empty Studio chat suggests audio displays to start from.',
  'tour.v27.alsoScenes.editor':
    'The style editor shows only what a style uses, and the Spectrogram takes textures and pictures.',
  'tour.v27.alsoScenes.undo':
    'Right after a Reset in Tune, Undo puts back what was there, the AI’s work included.',
  'tour.v27.alsoScenes.wallpapers':
    'Desktop backgrounds, 3D wallpapers and scenes with words live in FluidWallpapers, a new app: “Want a scene on your desktop?” opens the scene there.',
  'tour.v27.alsoScenes.plus':
    'One Plus subscription and one balance of credits work in FluidEQ and FluidWallpapers alike.',
} as const;

export default tour27;
