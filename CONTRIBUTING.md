# Contributing to FluidEQ

Thanks for helping build a better open-source audio experience.

## Before you start

1. Search existing issues before opening a duplicate.
2. For a significant feature or architecture change, open an issue first so the
   approach can be discussed.
3. Keep changes focused and preserve all applicable copyright and license
   notices inherited from AQUA and other upstream sources.

## Local workflow

```powershell
pnpm install
pnpm dev
```

Before submitting a pull request, run:

```powershell
pnpm typecheck
pnpm typecheck:styles
pnpm typecheck:encoding
pnpm lint
pnpm build
pnpm test
```

`pnpm build` compiles the native host first and needs Visual Studio 2022 with
the C++ workload on Windows; `pnpm test` runs the unit tests and then the
native smoke tests. If a check cannot run on your platform, say so clearly in
the pull request.

## With Claude Code

`devtoolbox/` holds skills for every recurring job here: where each feature
lives, how to build and test without disturbing your own audio, how to look at a
change. Claude asks to install them the first time, or run
`node devtoolbox/install.cjs`. See [its README](devtoolbox/README.md).

## Pull requests

- Explain what changed and why.
- Include manual test steps for behavior that touches Windows audio endpoints or
  Equalizer APO.
- Add or update tests when practical.
- Include screenshots for visible UI changes.
- Do not include proprietary presets, Dolby assets, private data, secrets, or
  generated build output.

## Licence and contributor agreement

FluidEQ is published under GPL-3.0-or-later, and what you contribute is
published here under that licence.

Before a first pull request can be merged, its author signs the
[FluidEQ Contributor License Agreement](CLA.md). You keep the copyright in
your work; the agreement lets the maintainer distribute it under the project's
licence and under other licences as well. A bot asks for it on the pull
request and you sign by posting one sentence as a comment, once. It does not
cover code that is not yours: say where such code comes from and under which
licence, as the agreement describes.
