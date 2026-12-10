---
name: strings
description: "User-facing text in the 12 languages."
---

# Text in twelve languages

Every user-facing string goes through i18n, every supported locale in the same
commit: `de en es fr hi it ja ko pt ru zh zh-Hant`, one folder each under
`src/common/i18n/<locale>/`, one file per area (`eq.ts`, `dsp.ts`, `studio.ts`,
`tour27.ts`...), wired in `src/common/i18n/index.ts`. English is the reference;
the coverage test compares every locale's keys with English.

## Register: one form of address per language

pt = Brazilian Portuguese with "você"; de = "Sie"; fr = "vous"; es = "tú";
it = "tu"; ru = "вы"; zh = 你 (never 您); hi = आप. The 2026-09-21 pass fixed
about 340 German Help strings that said "du". A du search must not stop at
sentence-initial verbs ("Hilf", ", klicke auf"; "dein" also matches
"Deinstallation"). Exceptions are quotes of another program's words: the NSIS
page (`installer.*`, still "du") and Apple's own German.

## Names

- The on-screen label wins: a sentence naming a feature uses that feature's
  label, translated, never the English one. Presets: es/pt/de "Presets", it
  "Preset" (es "Ajustes" read as Settings). Themes are the picker's Dark/Light.
  A preset's curve and its Also-applied chip say "Preset". Russian writes дБ.
- **Scene is the word**: what plays on the graph, the lights, the gallery and
  the Studio is a scene in every locale's own word (Szenen, escenas, scènes,
  scene, cenas, сцены, 场景, 場景, シーン, 장면, सीन). The tab is Scenes. The free
  built-in ones are "standard looks". Never "visualizer" as a product word (key
  names, identifiers and the server keep it). The desktop feature moved to
  FluidWallpapers.
- Kept in English on purpose: brands, Equalizer APO's "Device Selector" and its
  config syntax, genre preset names, "Windows Dynamic Lighting" as a
  technology. Windows settings are named as Windows names them in that language
  (zh 动态照明, per Microsoft's zh-CN page).
- Plus vs credits are always labelled for what they are; Plus covers scenes
  only, never sound.

## Keys built at run time

`src/__tests__/unit_tests/common/i18nKeysInUse.test.ts` parses the sources and
fails on any key nothing references. A key built at run time
(``t(`x.${id}`)``) needs its builder in the test's `BUILDERS` map in the same
commit (file, key pattern with `*` or `{a,b}`, template shape); a builder whose
template is gone from its file fails too. Before calling a key dead, check its
English text is not hard-coded in a component (that is a missing wire-up).

## Editing many locale files

- One file at a time with the Edit tool is safe. A script that rewrites locale
  files writes each to a temp file beside it and renames: a locale caught
  half-written as NUL bytes killed the app with an error naming nothing.
- Write other locales before `en`, so no instant has `en` missing a key the
  others still hold.
- A unicode escape (backslash, u, four digits) typed in Edit lands as two
  backslashes; build escapes with `String.fromCharCode(92)` in a script file.
- `src/common/i18n` is under `src/common`: each save restarts a running app's
  main. Do it in a worktree and land once.
- Translation by agents per locale: read every report and recheck with scripts
  (dump every dictionary to JSON with ts-node from the repo, compare keys,
  placeholders, spacing around placeholders and "·", line-break counts, and use
  Unicode-aware word boundaries: `\b` breaks on é and ü). Three of twelve
  misread an instruction once.

## On screen

A long language widens a max-content panel past its box: look at the change in
the widest languages (de, ru, fr, ja, pt) with `look-at-ui`, and probe spills
with the `help` skill's `overflow-probe.cjs`.

## Elsewhere

- The NSIS installer's strings live in `assets/nsis/engine-strings.nsh`,
  included with `!include /CHARSET=UTF8` (electron-builder passes the UTF-8 flag
  for the main script only); no BOM (`pnpm typecheck:encoding` rejects one).
- A narrated guide line changed means that language's clip re-recorded.
