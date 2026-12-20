# 3D worlds, look textures and model checks

Part of the project rules (`CLAUDE.md`, at the root). Read it before touching this area; a new rule about it goes here, in the same commit as the code.

- **A 3D world is a scene program like any shader, on the same context.**
  A pack's optional `world` (`common/sceneWorld.ts`, format in
  `docs/scene-worlds.md`) is drawn by three.js from `graph/world/`, a bundle
  of its own (`scene-world.js`) that a scene worker `importScripts` only when
  a world arrives, so shader scenes never parse it. `compileScene` builds the
  world or, failing that, the shader — which is also what every older FluidEQ
  plays from the same pack, and why a world pack keeps a real shader as its
  sky. `draw` renders into its own targets and composites into whatever
  framebuffer and scissor the worker left bound, then leaves the context
  reset: that is the whole contract, and it is why FSR, supersampling, FXAA
  and the brightness limiter work on worlds unchanged. Four things measured
  the hard way: the target wrapping the worker's framebuffer
  (`setRenderTargetFramebuffer`) must never be disposed, or three deletes the
  worker's framebuffer; three sizes points from the canvas it was made on,
  never the drawn size, so points read `uWorldPointScale` and never go under
  three pixels (smaller, a star field was invisible); the composite works in
  linear light and adds the world's light to the sky, because keeping only
  light where geometry covered the pixel threw away every glow over empty
  sky; and a still renders its world once, in strips each finished before
  the next (`prepareStill`, `worldDraw.ts`), and its bands only lay it down —
  rendered whole for the first band it was one job of the entire world at
  full size, the job the bands exist to forbid, and reused across the timing
  walks the member's AI was told a heavy world was cheap. A member's world
  GLSL answers to the scene rules (`checkMemberWorldHook`); a world that
  breaks one plays its shader, and the reasons travel as codes
  (`worldNotes.ts`) that the Studio says in the member's language and the
  agent door in English.

- **A look's texture is printed by the engine, so every scene look marks its
  body** (Ivan, 2026-11-26: "the picture background performance sucks",
  "the patterns are slow"). A texture used to take a look off the engine and
  draw it whole on the page — 26-33 ms a frame in software raster against 7
  plain. Now the measuring views texture their bodies where `paintSpectrum`
  and `barRows` do (`anTexturedBody`, `lookTextured`), and each scene look
  calls `lookBody(cover)` wherever it paints a piece its page drawing adds to
  `body`; `withTexture` (`engineLooks.ts`) prints over that once the look
  has painted. A new scene look, or a new solid piece in one, that does not
  mark it shows no texture on the engine and nothing fails. Only designed
  looks keep a texture on the page. A picture is decoded once and redrawn at
  the device pixels it covers (`texturePictures.ts`), and travels to the
  worker once per key (`textureOnce.ts`) — never a bitmap in every frame.
  A pattern has a size of its own (`patternSize`, 16 before 2026-11-27),
  apart from a picture's 192 (`textureSize`): every painter, page or engine,
  takes the size from `lookTexturePaint`, and a new one that reads
  `textureSize` itself draws a pattern twelve times too large. Engine and
  page were measured pixel-identical at 8-128 px on 1x to 2x displays, the
  engine's own look shader compiled on the page's WebGL beside the page's
  painter: the scene worker refuses software GL (no non-blocking compile),
  so a headless harness never shows the engine itself.

- **A model is checked the way three's `GLTFLoader` reads it, never the way
  the format says a file is written** (`worldModelCheck.ts` and its two
  parts, vendored to the server). The loader keeps the LAST JSON chunk and
  runs a plugin on any object's `extensions` whether or not `extensionsUsed`
  names it; a check that read the first chunk and the declared list let a
  harmless-looking file make every viewer fetch a URL, and
  `EXT_mesh_gpu_instancing` multiply a mesh by a million. Every accessor
  must lie inside the file (one with no buffer view is allocated from its
  count alone), every image is held to the size its own header decodes to,
  and a model brings no lights. What the check reads is also what the model
  costs: every placement is charged the whole model in the frame's budget
  (`sceneWorldCost.ts`), shadows once per light pass (six for a point light,
  shed from the last casters before any part is dropped), glass and the
  mirror each once more. Change what three's loader does — a new plugin, a
  new three — and this check changes with it, or the check approves files
  the engine reads differently.
