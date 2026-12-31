// What's New for 2.7 (`renderer/components/featureTour/release27.tsx` and
// `release27Visuals.tsx`), in 2.6's look A. Every line says only what the
// 2.7.0 notes say (CHANGELOG.md), in the same words where it can. The graph
// frequency zoom and the upright 3D camera of 12-06 and 12-07 were taken
// back out before the release, so nothing here names them.
const tour27 = {
  'tour.v27.autoNormalize.name': 'Auto normalize and Punch',
  'tour.v27.autoNormalize.subtitle': 'A steady volume, and more punch',
  'tour.v27.autoNormalize.kicker': 'SIDE BAR · AUTO NORMALIZE',
  'tour.v27.autoNormalize.title':
    'Punch, and a volume that moves once and stays',
  'tour.v27.autoNormalize.lead':
    'With Auto normalize on under the FluidEQ Engine, Punch pushes the music harder into the limiter: fuller between the hits, never over the ceiling.',
  'tour.v27.autoNormalize.point1':
    'Under Auto normalize in the side bar, turn Punch up, as far as 9 dB.',
  'tour.v27.autoNormalize.point2':
    'Pick how it comes back after each hit: Tight, at once, or Breathe, over the beat.',
  'tour.v27.autoNormalize.point3':
    'The volume moves once and stays: a preset lands at its own level, an edit moves it as you make it, and a song is turned down only once.',
  'tour.v27.autoNormalize.open': 'Open the EQ',

  'tour.v27.tune.name': 'Tune with AI',
  'tour.v27.tune.subtitle': 'Name a sound, hear a profile for it',
  'tour.v27.tune.kicker': 'DSP · TUNE WITH AI',
  'tour.v27.tune.title': 'Name a sound, and hear a profile made for it',
  'tour.v27.tune.lead':
    'Name a song, an album, an artist, or say how it should sound. The assistant sets the curve and the filters for it, on your own paid Claude plan or from the AI you already use, such as Codex or Copilot. FluidEQ charges nothing.',
  'tour.v27.tune.point1':
    'On the DSP page, press Tune with AI. Its chat opens beside the page.',
  'tour.v27.tune.point2':
    'Pin a song with @, or just write what you want. It measures your music in silence.',
  'tour.v27.tune.point3':
    'A draft starts playing. Press Before and Draft to compare, and Keep the one you like.',
  'tour.v27.tune.open': 'Open DSP',
  'tour.v27.tune.ask': 'Make it sound like {song}, but less harsh up top.',
  'tour.v27.tune.why1': 'The song is warmer down here',
  'tour.v27.tune.why2': 'Less bite where the song is soft',

  'tour.v27.record.name': 'A song’s own preset',
  'tour.v27.record.subtitle': 'Kept with the song or the album',
  'tour.v27.record.kicker': 'LIBRARY · A RECORD’S OWN PRESET',
  'tour.v27.record.title': 'A preset made for one song stays with it',
  'tour.v27.record.lead':
    'Keep it for the song or for its whole album. It is saved in a small file beside the music, so it goes wherever the music goes.',
  'tour.v27.record.point1':
    'On what Tune with AI or Smart EQ made, press Keep for this song, or for its album.',
  'tour.v27.record.point2':
    'It goes on by itself when that song plays, and your own sound comes back with the next.',
  'tour.v27.record.point3':
    'To find it, right-click the song, then Sound and Choose a sound: it is the first one.',
  'tour.v27.record.open': 'Open the Library',

  'tour.v27.smart.name': 'Smart EQ',
  'tour.v27.smart.subtitle': 'A whole preset, with no AI',
  'tour.v27.smart.kicker': 'LIBRARY · SMART EQ',
  'tour.v27.smart.title': 'A whole preset for your music, with no AI',
  'tour.v27.smart.lead':
    'FluidEQ measures the song or the whole album, starts from its style, and sets the curve and the filters by its own rules.',
  'tour.v27.smart.point1':
    'In the Library, right-click a song or an album and press Smart EQ.',
  'tour.v27.smart.point2':
    'It measures the music: on the graph, points gather and close into the preset’s curve.',
  'tour.v27.smart.point3':
    'Retouch it with one press, read what changed and why, and keep it for the song or the album.',
  'tour.v27.smart.open': 'Open the Library',

  'tour.v27.pages.name': 'Your EQ on every page',
  'tour.v27.pages.subtitle': 'Graph, Your EQ, Preset and Tone',
  'tour.v27.pages.kicker': 'EVERY PAGE · THE GRAPH',
  'tour.v27.pages.title': 'Your EQ, on every page',
  'tour.v27.pages.lead':
    'The graph under a page is now a card with tabs: move a band, pick a preset or turn the Tone without leaving the page you are on.',
  'tour.v27.pages.point1':
    'Under the DSP page, press Your EQ on the graph’s card, and move your bands right there.',
  'tour.v27.pages.point2':
    'Press Preset to play another one, or Tone for bass, mid and treble.',
  'tour.v27.pages.point3':
    'Go to any other page: the card is there too, and each page remembers its own tab.',
  'tour.v27.pages.open': 'Open DSP',

  'tour.v27.knobEq.name': 'Knob EQ',
  'tour.v27.knobEq.subtitle': 'An equaliser played by ear',
  'tour.v27.knobEq.kicker': 'DSP · KNOB EQ',
  'tour.v27.knobEq.title': 'An equaliser on knobs',
  'tour.v27.knobEq.lead':
    'Bass, mid and treble on knobs, with no curve to watch: two needles, and Texture for analogue colour.',
  'tour.v27.knobEq.point1':
    'On the DSP page, open Knob EQ. Each range has Gain, Freq and Focus.',
  'tour.v27.knobEq.point2':
    'Turn Texture up and pick its character: Valve, Tape, Iron, Transistor or Silk.',
  'tour.v27.knobEq.point3':
    'Switch Isolate on to hear only what the Knob EQ changes: what a boost or Texture adds, and what a cut takes away.',
  'tour.v27.knobEq.open': 'Open DSP',
  'tour.v27.saturation.name': 'Saturation',
  'tour.v27.saturation.subtitle': 'A drive on every band',
  'tour.v27.saturation.kicker': 'DSP · EQUALISER',
  'tour.v27.saturation.title': 'Saturation, on every band of the Equaliser',
  'tour.v27.saturation.lead':
    'Drive one band alone, the kick, a voice or the air, or the whole mix. The Fuzz is now Saturation: richer harmonics, far less fizz, at the same loudness.',
  'tour.v27.saturation.point1':
    'On the DSP page, open the Equaliser and pick a band.',
  'tour.v27.saturation.point2':
    'Turn its Saturation: only what that band shapes is driven, and the curve roughens where it works.',
  'tour.v27.saturation.point3':
    'The Saturation among the Equaliser’s own dials drives the whole mix.',
  'tour.v27.saturation.open': 'Open DSP',

  'tour.v27.gaming.name': 'Share Gaming profiles',
  'tour.v27.gaming.subtitle': 'Featured, Community and a Share menu',
  'tour.v27.gaming.kicker': 'GAMING LAB · SHARING',
  'tour.v27.gaming.title': 'Gaming profiles, shared like presets',
  'tour.v27.gaming.lead':
    'The Gaming Lab gathers the profiles FluidEQ picks and the ones members share, and yours goes out with a link, a forum post or a file.',
  'tour.v27.gaming.point1':
    'In the Gaming Lab, press Gaming profiles: yours, the featured ones and the Community’s.',
  'tour.v27.gaming.point2':
    'While you play, press Try on your game and hear it there. Use keeps it, Stop trying puts your game back.',
  'tour.v27.gaming.point3':
    'On one of yours, press Share: Show in Community, Post on the forum, Copy link or Export to a file.',
  'tour.v27.gaming.open': 'Open the Gaming Lab',

  'tour.v27.output.name': 'An output’s own effects',
  'tour.v27.output.subtitle': 'Turn off a headset maker’s effects',
  'tour.v27.output.kicker': 'OUTPUT · OWN EFFECTS',
  'tour.v27.output.title': 'Only FluidEQ on your headset, if you like',
  'tour.v27.output.lead':
    'Many headsets and sound cards run their maker’s effects beside FluidEQ. Now the Output card names them and turns them off.',
  'tour.v27.output.point1':
    'Open the panel at the right of the window: the Output card is there, under your output’s profiles.',
  'tour.v27.output.point2':
    'Open This output’s own effects to see them by name, and turn them off with the switch. Windows asks once.',
  'tour.v27.output.point3':
    'Windows’ spatial sound is named under it. Turn the switch on again and all is as it was.',
  'tour.v27.output.open': 'Open the EQ',

  'tour.v27.mic.name': 'Mic: in Windows',
  'tour.v27.mic.subtitle': 'Your mic is Windows’ mic',
  'tour.v27.mic.kicker': 'MIC · IN WINDOWS',
  'tour.v27.mic.title': 'See what Windows does with your mic',
  'tour.v27.mic.lead':
    'The mic you pick on the Mic tab is now Windows’ mic for apps and calls, and the tab reads what Windows does around it, from a boost in the driver to the apps recording it.',
  'tour.v27.mic.point1':
    'On the Mic tab, the rail’s last row lights up when something in Windows spoils your voice. Press it.',
  'tour.v27.mic.point2':
    'One row for each thing Windows does with your mic, the ones to look at first.',
  'tour.v27.mic.point3':
    'Put it right in Windows’ sound settings, one press away, and Look again reads it afresh.',
  'tour.v27.mic.open': 'Open Mic',

  'tour.v27.library.name': 'Library menus',
  'tour.v27.library.subtitle': 'Right-click menus, columns you size',
  'tour.v27.library.kicker': 'LIBRARY',
  'tour.v27.library.title': 'Right-click a playlist, drag a column',
  'tour.v27.library.lead':
    'Up next and every playlist have a right-click menu, in the full window and the Compact player, and every column of the list can be made wider or narrower.',
  'tour.v27.library.point1':
    'Right-click a playlist: play it, add it to Up next, rename it or delete it.',
  'tour.v27.library.point2':
    'Drag the edge of a column’s heading: that column alone gets wider or narrower.',
  'tour.v27.library.point3':
    'Right-click a song in Up next for its whole menu: its sound, its tags, your playlists and more.',
  'tour.v27.library.open': 'Open the Library',
  'tour.v27.features.name': 'Switch off what you don’t use',
  'tour.v27.features.subtitle': 'Parts of FluidEQ, off at no cost',
  'tour.v27.features.kicker': 'MENU · FEATURES',
  'tour.v27.features.title': 'Keep only the parts of FluidEQ you use',
  'tour.v27.features.lead':
    'The Gaming Lab, Karaoke, Online Media and the rest can be switched off. Off, a part takes no tab, no memory and no processor time, and its settings wait for you.',
  'tour.v27.features.point1':
    'Open the menu at the top of the window: Features is the column beside Look.',
  'tour.v27.features.point2':
    'Pick what you use it for: Everything, Sound and player, Audio processing only or Headphone EQ only.',
  'tour.v27.features.point3':
    'Or switch each part on or off, at once and with no restart. The EQ, the audio engine and Plus are always on.',
  'tour.v27.features.open': 'Open the EQ',

  'tour.v27.more.name': 'And much more',
  'tour.v27.more.subtitle': 'Everything else in 3.0',
  'tour.v27.more.title': 'Everything else that is new',

  'tour.v27.also': 'Also in 3.0',
  'tour.v27.also.screen':
    'On a laptop or any smaller screen FluidEQ fits more, and its words stay as large.',
  'tour.v27.also.songEnd':
    'A song that ends always moves the list on, and Crossfade no longer skips every second song of an album.',
  'tour.v27.also.surprise':
    'The arrow beside Surprise me takes you back to the list you were playing, on the same song at the same second.',
  'tour.v27.also.camera':
    'The camera at the top of the window takes a picture of FluidEQ, ready to paste on the forum.',
  'tour.v27.also.albumFolder':
    'An album can take its folder’s name: Album name in the album editor, or Name albums by their folder… on a folder.',
  'tour.v27.also.meter':
    'The output meter reads the final output, after the preamp and every stage, also while you share your sound.',
  'tour.v27.also.tray':
    'Right-click FluidEQ’s icon by the clock for a menu of its own, in its colours: on and off, Auto normalize, what plays and Plus.',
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
  'tour.v27.also.tuneSongs':
    'Tune with AI tunes a folder, a playlist, a genre or a few songs as one, with Keep for these songs, and several records at once, each in a tab of its own.',
  'tour.v27.also.filterOff':
    'A filter switched off leaves the chain and adds no delay, and the delay’s menu lists every filter that is on with the delay it adds.',
  'tour.v27.also.zoom':
    'Zoom, in the main menu’s Look column, sizes the window to 75%, 100%, 125% or 150%, as Ctrl and +, − or 0 do.',
  'tour.v27.also.punchPlayer':
    'Punch is in the Compact player too, on a line of its own under the faders and the Tone dials.',
  'tour.v27.also.shapingLamp':
    'A small light on Your EQ, Tone, Headphone corrections and Convolution shows when each is shaping your sound.',
  'tour.v27.also.karaokeBar':
    'Karaoke’s options float at the top of the stage, as the graph’s do.',
  'tour.v27.also.waitDraft':
    'A tuning that waits for the output says whose draft is playing, and can discard it.',

  'tour.v27.store.name': 'Plus',
  'tour.v27.store.subtitle': 'Scenes and looks, in one tab',
  'tour.v27.store.kicker': 'PLUS',
  'tour.v27.store.title': 'Plus: scenes and looks',
  'tour.v27.store.lead':
    'Plus holds the scenes and the looks for FluidEQ itself: window themes, DSP skins, graph styles, knobs, sliders, top waves and meters. A look changes how FluidEQ is drawn, never what you hear.',
  'tour.v27.store.point1':
    'Press Plus on the title bar: Featured opens on a parade of what is new of every kind, and each kind has its own shelf.',
  'tour.v27.store.point2':
    'Wear a look you have, or buy one you do not, from its card: got with credits it is yours for good, and each look joins the Plus subscription on its own date.',
  'tour.v27.store.point3':
    'Create scene, at the top right of the gallery, opens the Studio.',
  'tour.v27.store.open': 'Open Plus',
  'tour.v27.themes.name': 'Window themes',
  'tour.v27.themes.subtitle': 'The whole window, dressed',
  'tour.v27.themes.kicker': 'PLUS · WINDOW THEMES',
  'tour.v27.themes.title': 'A window theme dresses the whole window',
  'tour.v27.themes.lead':
    'FluidEQ now opens wearing Blued Steel, a theme of its own, and every theme in Plus dresses the window the same way, from the title bar to every control. Its × under Look, in the main menu, brings back the plain window.',
  'tour.v27.themes.point1':
    'The title bar and the bar at the foot wear the theme: the mark under the open tab, the window’s own keys and the play keys too.',
  'tour.v27.themes.point2':
    'The name FluidEQ takes the theme’s colours, texture and relief.',
  'tour.v27.themes.point3':
    'Every page stands in the theme’s rim, and its switches, sliders, menus and dialogs wear it too. Brightness and Tint come with the theme; an arrow under Look puts them back.',
  'tour.v27.themes.open': 'Open Plus',
  'tour.v27.grid.name': 'Graph scenes on the grid',
  'tour.v27.grid.subtitle': 'Every frequency on its line',
  'tour.v27.grid.kicker': 'SCENES · ON THE GRID',
  'tour.v27.grid.title': 'Visualizers for your music, on the EQ grid',
  'tour.v27.grid.lead':
    'Scenes now lean towards visualizers for your music: waves, spectrums, bars and lines, drawn where the EQ has each frequency and each dB.',
  'tour.v27.grid.point1':
    'Put a graph scene on the graph: each frequency stands on its own grid line, each level on the dB scale.',
  'tour.v27.grid.point2':
    'Making one? Press Publish in the Studio and it checks the frequencies and the levels by itself.',
  'tour.v27.grid.point3':
    'If something is off it says what, in your language, and the chat can fix it before the scene goes out.',
  'tour.v27.grid.open': 'Open Plus',

  'tour.v27.editLook.name': 'Edit look',
  'tour.v27.editLook.subtitle': 'Change any scene or style as it plays',
  'tour.v27.editLook.kicker': 'SCENES · EDIT LOOK',
  'tour.v27.editLook.title': 'Edit look, beside the look’s name',
  'tour.v27.editLook.lead':
    'Every scene and every style now opens its own settings from its bar, and the graph changes while you move them.',
  'tour.v27.editLook.point1':
    'On the bar at the foot of the graph, press Edit look, beside the look’s name.',
  'tour.v27.editLook.point2':
    'On a scene it opens the scene’s own panel: its controls, its colours, how it answers the music and the window’s colours.',
  'tour.v27.editLook.point3':
    'On a style, Save changes that style itself, Save as copy makes one of your own, and Restore original puts it back.',
  'tour.v27.editLook.open': 'Open the graph',

  'tour.v27.ideas.name': 'Ideas you can see',
  'tour.v27.ideas.subtitle': 'Four analyzers, moving in the chat',
  'tour.v27.ideas.kicker': 'STUDIO · IDEAS',
  'tour.v27.ideas.title': 'See an idea move before you choose it',
  'tour.v27.ideas.lead':
    'The Studio’s chat writes four new ideas: your music’s spectrum, made of something else each time, moving with it, and never one you have seen.',
  'tour.v27.ideas.point1':
    'In the Studio’s chat, press + in the box: four ideas, a picture, or a skill such as LED meters or glass.',
  'tour.v27.ideas.point2':
    'Point at an idea and it moves with your music. Make it, ask for more like it, or mix two.',
  'tour.v27.ideas.point3':
    'Ask for something open and it asks which way to go, with the answers to press.',
  'tour.v27.ideas.open': 'Open Plus',
  'tour.v27.ideas.ask': 'Make me something for my music.',
  'tour.v27.ideas.question': 'What should it look like?',
  'tour.v27.ideas.string': 'Plucked string',
  'tour.v27.ideas.aurora': 'Aurora',
  'tour.v27.ideas.organ': 'Light organ',
  'tour.v27.ideas.ferro': 'Ferrofluid',

  'tour.v27.favourites.name': 'Favourites',
  'tour.v27.favourites.subtitle': 'A star on every style and scene',
  'tour.v27.favourites.kicker': 'SCENES · LOOKS',
  'tour.v27.favourites.title': 'Keep the looks you love in Favourites',
  'tour.v27.favourites.lead':
    'Every style and scene in the look picker has a star, your own included. What you star is kept on this computer.',
  'tour.v27.favourites.point1':
    'On the bar at the foot of the graph, press the look’s name to open the picker.',
  'tour.v27.favourites.point2':
    'Point at a style or a scene and press its star. It stays lit.',
  'tour.v27.favourites.point3':
    'Everything you starred is in Favourites, under Everything.',
  'tour.v27.favourites.open': 'Open the graph',

  'tour.v27.studio.name': 'A simpler Studio',
  'tour.v27.studio.subtitle': 'Made for graph scenes',
  'tour.v27.studio.kicker': 'STUDIO',
  'tour.v27.studio.title': 'A simpler Studio, made for the graph',
  'tour.v27.studio.lead':
    'Edit mode is gone. The Studio’s AI specialises in visualizers for your music, and still builds whatever you ask.',
  'tour.v27.studio.point1':
    'Walk your projects with the arrows: it says where you are, “3 of 23”.',
  'tour.v27.studio.point2':
    'On the plate at the foot of the stage, open the scale: the frequency range and the slope, the same as the graph’s.',
  'tour.v27.studio.point3':
    'Ask the chat beside the stage, or work by hand in Tune and Code under it.',
  'tour.v27.studio.open': 'Open Plus',

  'tour.v27.alsoScenes': 'Also in 3.0',
  'tour.v27.alsoScenes.city':
    'Neon City is a whole city again, edge to edge, each tower moving with its band on the dB scale.',
  'tour.v27.alsoScenes.colours':
    'A wave or bar scene made in the Studio lets you choose how its colours run: bass to treble, bottom to top, or quiet to loud.',
  'tour.v27.alsoScenes.projects':
    'The projects you worked on last lead the Studio’s list, each with its picture, and a new one can start blank.',
  'tour.v27.alsoScenes.slope':
    'Scenes hear the whole spectrum the graph draws, from the deepest bass up to the output’s limit, and its slope: the Analyzer slope in the View menu tips what every scene hears.',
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
  'tour.v27.alsoScenes.lookMenu':
    'Look, in the main menu, lists every part you wear, each with its picture: press one to choose another in Plus. Under Sliders, their size from S to XL.',
  'tour.v27.alsoScenes.notice':
    'A new look in Plus is announced with its picture, and several come in one notice.',
  'tour.v27.alsoScenes.finish':
    'In a style’s Edit look, its body can be cut into segments, pixels or lamps, lit as glass or a moving sheen, and throw sparks on the beat.',
  'tour.v27.getPlus.name': 'Get Plus',
  'tour.v27.getPlus.subtitle': 'Scenes and looks, one subscription',
  'tour.v27.getPlus.kicker': 'PLUS',
  'tour.v27.getPlus.title': 'Get Plus, get amazing things',
  'tour.v27.getPlus.lead':
    'Plus is one subscription for scenes and looks. The more it grows, the more you get, for as long as you are a member.',
  'tour.v27.getPlus.scenes': 'Every scene',
  'tour.v27.getPlus.scenesLine':
    'FluidEQ’s own and the members’, each new one as it comes: on the graph, your lights and your desktop.',
  'tour.v27.getPlus.looks': 'Looks join it',
  'tour.v27.getPlus.looksLine':
    'Window themes, DSP skins, knobs, sliders, graph styles, top waves and meters join Plus, each on its own date.',
  'tour.v27.getPlus.apps': 'One Plus, two apps',
  'tour.v27.getPlus.appsLine':
    'The same Plus plays in FluidEQ and FluidWallpapers, on every computer you sign in to.',
  'tour.v27.getPlus.joins': 'Joins Plus on its date',
  'tour.v27.getPlus.trial':
    'New to Plus? Try it free for {days} days: no card, and nothing is charged when they end.',
  'tour.v27.getPlus.credits': 'Credits keep one scene or look for good.',
} as const;

export default tour27;
