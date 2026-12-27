# UI work

Part of the project rules (`CLAUDE.md`, at the root). Read it before touching this area; a new rule about it goes here, in the same commit as the code.

## UI work — the rules the tests cannot enforce

Every UI defect that shipped this project passed the whole test suite: an
unsized SVG that filled the tab, buttons with no class, a panel buried in a
closed popover, three waveforms crushed into a 27px strip, the loud style on
the decline button. Tests query by role; they cannot see size, colour,
placement or taste. Therefore:

- **Verify visually before claiming done.** In dev the app exposes DevTools on
  `127.0.0.1:9222`; probe the DOM, computed styles and canvas pixels of the
  running window. "Compiles and tests pass" is not a UI verdict.
- **Every UI change gets reviewed on screen, however small.** A fifth pill
  added to a row of four overflowed the look editor and squeezed the other
  four into unreadable stubs; one line of markup, and nothing in the suite
  could see it. Before claiming any UI change done — a new control, a new
  option in a list, a label, a spacing tweak — look at it in the running
  window at the normal size AND at the extremes it can reach (fullscreen,
  the narrowest panel, the longest translation), and confirm it wraps or
  scrolls rather than clipping, keeps the design's spacing and emphasis, and
  breaks nothing around it. If it cannot be looked at, say so; do not report
  it done.
- **Impressive, never basic.** The first version of a visualizer, a scene
  or a control is never the one to show: a row of rhombi, a straight cable,
  a grey wedge for a headlight beam, a hairline for a firework tail — every
  one of those shipped to the window and every one was sent back as "sucks".
  Before showing anything visual, look at it as the harshest critic in the
  room would: does it read as the real thing (a bridge with foundations,
  cables that drape, a road with markings and a dashed centre line), does it
  move with the music in more than one way (level, beat, bass and treble
  separately), does it keep its shape at every size and in the mirror, does
  it have depth and light. If the honest answer to any of these is no, it is
  not ready — fix it before the screenshot, not after the complaint.
- **Reuse the app's existing classes; never invent a style.** `button small` is
  the filled accent, `button small subtle` the quiet outline — measured, not
  assumed: when a style misbehaves, read `getComputedStyle` in the live window
  instead of reasoning about the cascade.
- **Results and controls live on the surface where the work happens.** A stems
  panel inside a closed popover, a fader hidden behind a menu — each read as
  "the feature did nothing". If it is the product of a long-running action, it
  must be visible when the action completes.
- **Any long-running action shows progress from its first second**, is
  cancellable, and can be sent to the background; a click that visibly does
  nothing is a bug regardless of what runs underneath.
- **Emphasis follows recommendation**: the suggested action wears the loud
  style, the decline wears the quiet one.
- **Ink is chosen from the ground the words really stand on, never from the
  setting that usually decides it.** The Compact player took its ink from the
  Brightness alone: a white window with see-through panes over a night scene
  wrote dark words on dark grey glass, 2.5:1, and its lit keys and chips sank
  with them. Wherever a surface can let something else through (glass over a
  scene, a scrim over a picture), work the ground out from its layers - the
  pane's colour, its share, what is behind it, any shade - for each place
  words stand, and decide by the worst of them, not their mean: a sky over a
  dark ground, averaged, chose white for keys standing on the sky
  (`player/ampGround.ts`). Keep the setting's own ink while it reads; turn
  across a band and on a smoothed reading, so a beat or one bright frame
  never flips it; and have it right in the commit that changes the ground,
  not a frame later.
- **A turn of ink changes colours and nothing else.** The two sides of the
  window must lay out identically wherever one window can wear both: the
  white window's raised tab keys were a few pixels off the dark window's
  underlined tabs, so the Compact player's sound row would have jumped
  whenever the scene behind it changed. Read every element's box on each
  side of a turn, both ways, and accept only none moved.

## A window theme dresses the window; a DSP skin is the device

- **The window theme dresses the whole window, a DSP skin only the stage.**
  The theme's material is one plate under the EQ page: head, graph as its
  screen, tabs, sliders (`styles/DevicePlate.scss`, the `--plate-*`
  variables). A DSP skin dresses the stage alone, a device of its own with
  its own format: name plate, screen, where its dials sit, the rules between
  them (`styles/_dspStageCard.scss`, the `--rack-*` variables). Never dress
  the page from a DSP skin: the first build did, the skin was then only a
  second window theme ("otherwise there is no point in having dsp skin"),
  and it was rebuilt.
- **The skin is inside the stage's card and nowhere else.** Under a theme
  the rack's page is drawn as the Mic page is: the chain's bar and the list
  of stages on the pane's calm face, the stage a card in its skin, whoever
  brought the skin, the worn theme too (`styles/ThemeFrame.scss`). The page
  wore the theme's whole picture under bar, list and stage at once, the
  stage lying flush in the same material, and it was sent back beside the
  Mic page: "it should be like in the mic one, with the card inside only".
  Only with no skin at all does a stage lie flush, a card of the ground's
  own colour being just a border. The graph's card under a page keeps the
  theme's material from side to side, and a Store slider's face fills that
  card's panel on every page, never a tinted card inside it ("in mic it is
  a card inside, only tinted, which is not what I want").
- **A face lies only under what was drawn for it.** A slider's face brings
  inks for the sliders' scale and readouts and none for anything else. Laid
  on the whole section it also lay under the Preset and Tone tabs, whose
  words are the plate's: pale on pale gold in one theme, 1:1 measured,
  "some themes don't look good, text vs bg". Before a ground is moved or
  widened, list everything that will stand on it and whose ink each thing
  wears.
- **A worn theme frames the window as two rails and three panes.** The
  titlebar and the transport bar are the rails, in the theme's bars; the
  side bar, the centre and the sound panel are three floating panes with
  one gap, one radius, one edge and the theme's seam, ending at the same
  height on every tab (`styles/ThemeFrame.scss`). Never a surface from edge
  to edge beside a floating pane: the centre was a plate with a margin and
  the side columns tints that butt against it, so their corners did not
  meet, the window's ground showed in strips between them, and it was sent
  back as "the side panes ... with the bg under the centre part", "I hate
  this". A pane is drawn behind what scrolls or slides, never on it, so it
  neither moves with the column nor moves the column. With no theme none of
  it applies: prove that with the same shots before and after, boxes
  compared, not by eye.
- **One ground per section.** A face fills its section from side to side,
  or it is not there: a texture laid as a card on another texture is two
  grounds ("double bg, not good", "the slider pane needs to cover the full
  thing, not just the card"). It starts under a row of tabs, not behind it:
  a band made to stand on the plate went grey over a dark face on a light
  window.
- **What a theme stitches or bevels takes room, and says how much.** A seam
  drawn inside a pane's edge with nothing reserved had the graph's scale,
  the page bar and the side bar's names over it. The look writes the room
  as a variable (`--plate-seam-room`), the seam lies on a layer over every
  ground, and each box keeps its content inside. Written so that with no
  seam every rule is nothing: a border of no colour or a margin of the
  variable, never a new padding that replaces the one a box already has at
  each window size.
- **A rule between sections is a line with relief, or no line.** The line,
  and a second one a pixel under it with no blur: lighter reads as a groove,
  darker as a ridge, none as a clean line, and a see-through line is a look
  with no rules at all. Each look chooses; never a blurred shadow to fake
  depth.
- **A `:has()` inside another `:has()` is dropped without a word.** Inside
  `:is()` only that branch goes, so the rule keeps matching the other pages
  and looks right: the plate was on the EQ page and missing from the rack's,
  and neither the build nor the suite said so. Write one `:has()` per page,
  side by side, and read the computed style on every page the selector
  names.
- **What comes after a `:has()` names what it dresses.** `.box:has(.a) > .price`,
  never `> :not(.b)` or `> *`. Chromium keeps one list for the whole document
  of what any `:has()` can dress, and a subject with no class, tag, id or
  attribute puts "everything" on it: from then on, whatever enters or leaves a
  box any `:has()` looks into has everything under it dressed again. Two small
  rules, for a look's price and an output's name being typed, had the way back
  to the EQ page dress nearly the whole window eight times instead of four, and
  a DSP dial's drag lay out twice as much (measured 2026-12-23).
  `pnpm typecheck:styles` refuses such a rule and names it
  (`.erb/scripts/hasSubjects.ts`).
- **Cap a size; never replace it.** A rule that set the Equaliser picture's
  `height` to fit its pane also overrode the heights the smaller windows
  give it; `max-height` caps it and leaves those standing. A container unit
  (`cqb`) measures the container's content box, so its padding is not in
  the figure.
- **A new stylesheet gets its line in `styles/cascade.ts`**, which fixes the
  order the sheets load in, next to the sheets whose rules it answers: one
  reached only through a page arrives last and wins every tie it should
  lose, and `stylesheetCascade.test.ts` fails for a sheet not listed.
- **A shortcut is said in one table, `renderer/keys/keyTable.ts`.** A new key,
  a changed one or one taken away changes its row there in the same commit, in
  every language, and whatever names a key beside a control reads it from that
  table. The keys were answered in almost sixty files and most said nowhere
  on screen, so writing the list meant reading them all, and one of the keys it
  was asked to hold (Delete on a band) turned out to do nothing.
  `keyTable.test.ts` fails for a letter answered and not listed, for one
  listed and not answered, and for a file that starts reading Ctrl.
- **A dialog says its size through `dialog.size`, never in pixels of its
  own.** The mixin keeps the size in rem (`in-type`, `_dialog.scss`); the
  small frame and the notices ask the same function. On a screen the app is
  drawn smaller for, words keep their size and a box sized in pixels does
  not: the frame's rail is in rem, so the whole of the loss came out of the
  body, and Buy a look's packs stood cut off at the right with a scrollbar
  under them, Reset all settings on nine lines (Ivan, 2026-12-20: "make sure
  all those type of modals are also wider"). A screen with room is drawn
  exactly as before, so check a dialog at both: a 2K screen, and a
  1440-wide one.
- **A window that shows over fullscreen apps is a panel on a Mac**
  (`type: 'panel'`, and `skipTransformProcessType` on the call that puts it
  over them). Asked of an ordinary window, macOS grants it by making the
  whole app one that has no Dock icon, and it stays that way: after the
  first game's card FluidEQ was in the menu bar alone and Tint app icon had
  no icon to tint (`gameToast.ts`; measured with `lsappinfo`, Foreground to
  UIElement). A panel also takes the keys without bringing the app forward,
  which is what a menu opened from the menu bar needs (`trayMenu.ts`): an
  ordinary window shown and focused changes Space to wherever the app's
  window is.

## What nobody sees

- **What only stops goes by `document.hidden`; what is LET GO goes by "put
  away".** Chromium calls a window hidden as soon as another one covers it,
  and its listener is back at it with a click many times an hour. A loop
  stopped then costs nothing to take up again; a thread ended or a picture
  closed is work to make anew, on every return. Minimised or in the tray is
  main's to say (`main/windowAway.ts`, `renderer/shell/windowAway.ts`), and
  never the page's to guess: a window that starts in the tray calls itself
  visible until it has been shown once. The page is also never away while it
  is seen, whatever main last said, or a "back" that went missing would leave
  the window standing still in front of its listener.
- **A canvas is never let go while its page is out of sight.** The frame
  Windows shows as a window comes back is the last one the page painted,
  before a line of the page has run. A canvas whose thread had ended is a
  white hole in that frame: the scenes on every restore (2026-11-17, "the
  white bg that shows in the graph's canvas when I restore the app"). So a
  scene keeps its thread and its context through a hide, and a theme's device
  at rest keeps its player and ends only its design
  (`device/deviceClient.ts`). Let go of what a drawing is made WITH; the next
  drawing then takes the old one's place whole, in one paint.
- **Emptied, not forgotten.** A canvas or a picture dropped in a thread that
  has nothing to draw is held until that thread next clears up, and it does
  not. Close the picture, set the canvas to no size.
