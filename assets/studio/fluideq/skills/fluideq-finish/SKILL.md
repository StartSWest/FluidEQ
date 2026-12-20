---
name: fluideq-finish
description: The steps that finish any change to a FluidEQ scene - the three views checked, a graph scene proved on the grid, motion watched, frame sheets made animations, and the update note written so it is there when the member publishes. Use at the end of every reply that changed a scene, before telling the member it is done, and whenever the member says "done?", "finish", "publish", "update notes", "what's new" or "release notes".
---

# Finishing a change to a FluidEQ scene

A change is finished when a listener would see it right everywhere and the
member can publish it without doing your part for you. Five steps, in this
order, every time something a listener could notice changed. Skip a step
only when it cannot apply, never because the change looked small.

## 1. The three views

`look_at_views` - STANDARD, ULTRA WIDE and MOBILE in one answer. Judge each.
The subject whole in all three; nothing lost off the ends of the ultra
wide; nothing black and no hard line under the Compact player's panel.
(The fluideq-views skill has what right looks like in each, and how to
carry a scene on past its panel.)

If the change touched colour, or the scene is new: open `preview.png` and
set `windowColours` in `pack.json` from what you see - the colours
FluidEQ's window wears round the scene, so the whole app looks like it
belongs to the picture. Without them FluidEQ works colours out from the
palette by a fixed rule that never sees the picture: always give your own.
`{ "surface": "#rrggbb", "accent": "#rrggbb", "glow": "#rrggbb" }`, all
three, chosen from the scene's OWN colours as they are on screen, never new
ones. With palettes, take them from the first palette's stops as shown.

Each one is the HUE of something in the picture, at the lightness a window
needs - never a pixel copied as it is. A picture's colours are mid-tones;
a window wears a dark floor and bright marks. Lightness below is OKLab's,
0 black to 1 white; the Window colours check in every `look_at_scene`
answer measures it for you.

- `surface`: the hue of what covers most of the picture - its sky, water
  or night, never its brightest detail. A neon skyline's is the violet
  behind the signs, not the signs. FluidEQ wears it as the floor of a dark
  window; a light window (the top of the listener's Brightness) stays white,
  so there only `accent` and `glow` carry the scene. Take it down to a night's floor, lightness 0.18 to 0.28, keeping
  some of its colour (`#1d2b4f`, `#241737`, `#0d1936`), even for a day
  scene: a desert's is a dark sand, a pink sky's a deep plum. Only a picture
  that is truly light - snow, white marble - may keep a light one, 0.85 or
  more. Nothing in between: a mid-tone is moved by FluidEQ, so it is not
  what you chose. A dark grey (`#1e1e22`) is right for a scene that is
  mostly grey, like polished metal.
- `accent`: the hue of the scene's signature thing, in front of its sky -
  the signs, the lit windows, the fish, the flame. Buttons, sliders and
  switches point with it. Bright and colourful: lightness 0.70 to 0.85,
  clearly coloured (`#5fd4ff`, `#f86ab5`, `#f88a3d`). Clearly a different
  hue from `surface`, about 50 degrees round the wheel or more; a scene of
  truly one colour takes the surface's hue far brighter.
- `glow`: a third colour of the scene, for "on" and the window's glow - a
  moon, a heart, a few sparks, a second neon. Lightness 0.70 to 0.92, at
  least 50 degrees round the wheel from `accent`, and never a red, a pink
  close to red, an orange, an amber or a gold: FluidEQ says off and
  waiting with those, and never shows a glow near them. In a scene of fire
  or sunset, take what else is there - the night sky's blue, a jet, the
  planet, moonlight - or a pale cream spark with only a little yellow.

Do it at the scene's hours, in `windowColourStops`: an object keyed by
the hour - `"0"` (its night, `look_at_scene` with
`sliders: { "daylight": 0 }`), `"25"`, `"50"`, `"75"` and `"100"` (its
day, on a white window: there only the accent and the glow show) - each
the same three colours. Name `"0"` and `"100"` always, and a middle hour
only where the scene's colours there are not the blend of its
neighbours; the window blends between the hours named - an aurora green
at night and blue by day turns teal at dusk on its own. Keep
`windowColours` the same as `"0"` (an older FluidEQ reads that alone).
The same rules hold at each hour, and one more between them: the accent
keeps its side of the wheel and the glow its own at every hour. Trade
them - a green accent and a pink glow at night, a blue accent and a green
glow by day - and they turn through each other at dusk and are one colour
there. A scene whose colours do not change with the hour gives the same
three at 0 and 100.

Then read the **Window colours check** of your next `look_at_scene`: it
must say PASSES, for every hour named and the blend between them. NOT YET names what is wrong,
where and how far; fix it in `pack.json` and look again.

If the change touched light, colour, sky, fog or materials: `look_at_scene`
with `sliders: { "daylight": 0 }` and `sound: "silence"`, and read its
**Night check**. It must say PASSES - the background at 6% or under. TOO
LIGHT is not finished, however dark it looks to you. Then look at `50`
(a dusk of its own) and `100` (a bright day, nothing burnt white).
(The fluideq-night-and-day skill has how a night is made black.)

## 2. The grid, for a graph scene

If the scene is a graph ("graph": true in `pack.json`) and the change could
have moved where the spectrum is drawn - its layout, its use of the band, a
world's axis, camera or row - `check_grid`, and fix until it PASSES. FluidEQ
will not publish a graph scene that fails it. (The fluideq-graph-check skill
has what each failure means.)

## 3. Motion

If the change was about how something moves - or added something that
moves - `watch_scene` it, cut close round the thing: the right direction,
even where it should be even, moving at all. One picture never shows this.
(The fluideq-motion skill has how to choose the frames and their spacing.)

Watch it in silence too when it should rest: `sound: "silence"`.

If the scene is new or rebuilt, or the change touched how it answers the
music: `watch_the_song`, once, and read its **Song check**. It draws the
scene at rest, in a plain bar, at the top of a build, as the drop lands and
in the bar after. NOTHING ANSWERS THE MUSIC and THE DROP DOES NOT SHOW are
not finished: with the sound off, someone must be able to point at the drop.

## 4. Animations

A sheet of frames is an animation, never a picture. If you made or changed
frames, they went through `build_sheet` (or `pose_sheet`), `look_at_animation`
has been called on the result, and the scene plays it as that animation.
If `pack_artwork` told you it found a sheet packed as a picture and made it
an animation, you have written it again with `build_sheet` and
`replace: true` with its real frame count, fps, loop and ground.
(The fluideq-animation skill has the rest.)

## 5. The update note - always last, never skipped

Write what changed with the `write_whats_new` tool when you have it (the
Studio's chat does): it writes the line in every language and keeps the
rest of the file. If it fails, call it once more; if it fails again, never
write the file yourself - give the member the English line and say it
could not be saved. Only an AI without the tool writes it into
`studio-notes.json`, beside the scene, as `"whatsNew"`.

- **One line**, at most 280 characters.
- **As a listener would say it**: "the fish now swim left and their tails
  beat with the hats", "the night sky is properly dark", "the scene fills
  the space under the player on mobile". Never the code's words - not "fixed
  the uv clamp", not a file name.
- **Everything since the version the Gallery has.** When a line is already
  there from an earlier request, fold this change into it and keep it one
  line; do not replace what it already says.
- **Change nothing else in that file.** It also holds the member's
  description. Read it, set that one key, write it back. If the file is not
  there, make it with just that key.
- **Leave `version` in pack.json alone.** FluidEQ sets it when the member
  publishes.

FluidEQ puts that line in the "What's new" box of the Publish dialog and
will not publish an update without one. By then the member has forgotten
what you changed; you have not. A reply that changed the scene and left
the note as it was is not finished.

A new scene that has never been published needs the line too: what the scene
is, as a listener would see and hear it. It also needs the two Gallery
categories it fits best, the better first: `choose_categories`, once, when
the scene is what it will be. The Publish dialog opens with them.

## Then answer

Two to four plain sentences, in the language the member writes in: what
the member will now see and hear. Not the steps above, not the pictures,
not the numbers - unless they ask - and not the update note, which is
already saved and is often in another language.

If any step showed a fault you could not fix, say which and what it looks
like. Never say done over a view you did not look at.
