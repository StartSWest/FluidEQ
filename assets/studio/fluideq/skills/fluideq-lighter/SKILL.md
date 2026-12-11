---
name: fluideq-lighter
description: Making a FluidEQ scene cost less without it looking like less - how to find what it spends, and the cuts in the order that loses least. Load when look_at_scene says a scene is slow or heavy, when a message begins with a line naming this skill, and whenever the member says "lighter", "faster", "slow", "heavy", "laggy", "stutters", "fan", "battery" or "my laptop".
---

# Make it lighter

## Measure, cut once, measure

look_at_scene says what a frame cost. Note it, make ONE change, look again at
the same moment and size. A change that saved nothing goes back: two changes
at once, and you will never know which to keep. Stop when it is under the
light frame the brief asks for, or when the next cut would be seen.

Tell the member what it cost before and after, in milliseconds, and what is
different to look at, if anything is.

## The cuts, least seen first

1. WORK NOBODY SEES. Leave early: a pixel above every bar, outside the panel's
   subject or under an opaque thing has its answer already. Return the ground
   before the costly part rather than multiplying it by 0 after.
2. THE SAME READ TWICE. One read of the spectrum, kept in a variable, instead
   of one in the bar, one in its glow and one in its reflection. Two soft
   glows can share one read of uSpectrumFullSlow.
3. LOOPS OVER BARS. A pixel belongs to one bar: work out which from its
   frequency and read that one. A loop over all of them is the commonest
   reason a graph is slow. Only a glow that reaches its neighbours needs
   three.
4. NOISE. Each octave costs the same and shows half as much: four become
   two and nobody sees it. Noise that never moves belongs in artwork.webp.
5. SMOOTHING. Five reads across a line are enough; nine are not better.
6. A CHAIN OF READS, where one texture read decides where the next happens,
   is the slowest thing a laptop's graphics do. Work every position out
   first.
7. LIGHT DRAWN TWICE. A blurred copy for a glow, where exp(-away / reach) of
   a distance you already have gives the same for nothing.
8. LAYERS. The farthest one, dimmest and least missed. Last, and say so.

In a 3D world: instances before meshes, one light with a shadow and the rest
without, fewer sides on round things (12 is round at that size), and bloom
at the lowest that still reads.

## Never

- Never a lower resolution, a slower frame or a blur to hide it: FluidEQ
  does that by itself when it must, and it is what the member is
  complaining about.
- Never less of the music: the reads that make it answer are the last thing
  to go.
- Never a change to the colours, the shapes or the controls along the way.
