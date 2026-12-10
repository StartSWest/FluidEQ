---
name: scenes-studio
description: "Scenes, 3D worlds, looks, the gallery and the Studio."
---

# Scenes, worlds and the Studio

A scene is what plays on the graph, the lights, the gallery and the Studio
(never "visualizer" to a user). Scene packs are shaders or 3D worlds with a
contract version (`src/common/sceneWorld.ts`, `memberSceneRules.ts`,
`graphScenes.ts`); standard looks are the free built-in ones
(`src/common/graphStyles.ts`). The Studio makes scenes with a Claude chat whose
skills ship in `assets/studio/fluideq/skills/` (that is the in-app agent, not
this plugin). FluidWallpapers, a separate app, shares the contract.
`docs/rules/scene-engine.md` holds the engine's rules: 3D worlds as scene programs, look textures printed by the
engine, models checked the way three's loader reads them.

## Contracts and versions

- **Reading is forward-compatible**: an unknown field is ignored, an unusable
  part dropped, what is left is still a pack. `contract` says what a scene was
  WRITTEN against, never what it needs; a scene that really is too new fails to
  compile and draws its own `fallbackStyle`. Only `schema` may refuse a
  document, bumped only when an older reader would get it WRONG.
  `checkMemberScene` is the author's check (Studio); `readMemberScene` the
  listener's (repairs, never refuses); the source rules are never repaired.
- **One contract numbering for both apps**, each number adds one thing (10 =
  FluidWallpapers' overlays, 11 = the full spectrum `uSpectrumFull`);
  `SCENE_CONTRACT_VERSION` says what FluidEQ draws in FULL. Agree a new number
  and its names with the maintainer before adding one.
- **Every publish raises the version** (`src/common/sceneVersionNote.ts`, no
  imports on purpose: the server vendors it byte for byte).

## Security and drawing

- **A scene's only input is the user's mouse in its own surface** (clicks,
  presses, drags through the hand): no keys, files, folders, desktop,
  clipboard or app commands.
- **No limiter, blend or calming pass on any scene's picture**, and no draw
  path that branches on who made a scene (`sceneGuardedSurfaces.test.tsx`).
  Flashing is judged in review (`measureSceneFlashing`); the desk lamps keep
  their guard (real lights at arm's length).
- **Never swap a scene for a lesser look on a slow PC.** Heavy scenes may be
  refused on integrated GPUs by measurement, never silently degraded.
- **One animated tile at a time** in any grid (`house-style`).
- Look textures: every scene look marks its body (`lookBody(cover)`) or shows no
  texture on the engine; a pattern's size is `patternSize`, a picture's
  `textureSize`, both through `lookTexturePaint`.

## Never

- **Never write a brief or a skill into a scene folder**: the brief and skills
  live in FluidEQ's source, loaded each time (`studio-notes.json` keeps only
  `description`, `whatsNew`, `earlierIdea`).
- **Never write values from earlier in the conversation into somebody's project
  files** (`Documents\FluidEQ Studio\`): they edit them in the app constantly.
  Read the current file first and back it up. That folder is often in OneDrive,
  where every file is a reparse point: detect links by link type.
- **Never publish, republish or export a scene on the user's behalf** unless
  they ask.
- **No Plus lock on anything that sounds**; Plus is scenes and the Studio.

## Checking a scene change

- Graph scenes stand on the grid: the Studio agent's `fluideq-graph-check`
  skill and `check_grid` measure a tone at 1 kHz over the 1 kHz line and the
  plot filled to its ends.
- Look stills must be regenerated when a look's drawing changes (`pictures`).
- Scenes draw only in a harness that builds the scene workers; SwiftShader
  cannot play them (`look-at-ui`).
- When somebody reports blur, first ask what the stage's plate says (100% or "Drawn at
  NN% size"): the engine's size ladder steps down when frames run over budget.
