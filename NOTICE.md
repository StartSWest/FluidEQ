# FluidEQ derivative-work notice

FluidEQ is a modified version of AQUA, a system-wide parametric audio equalizer
interface originally developed by the AQUA Dev Team.

- Upstream project: https://github.com/h39s/AQUA
- Upstream copyright: Copyright © 2023 AQUA Dev Team
- License: GNU General Public License, version 3 or later
- FluidEQ repository: https://github.com/StartSWest/FluidEQ
- FluidEQ modifications: Copyright © 2026 Ivan Carmenates Garcia

GPL-3.0 section 5(a) requires a modified work to carry prominent notice that it
has been modified. It has been, substantially. Original to FluidEQ and not
present in upstream AQUA:

- automatic per-output profiles keyed to the stable Windows endpoint GUID,
  with attach-on-edit and a restorable manual snapshot;
- a per-layer Equalizer APO config: a root file, a file for each output and a
  file for each layer within it, so that a layer is switched off by omitting an
  include, and one file per output that FluidEQ creates and never rewrites;
- driver-type compensation, twelve transducer profiles written as their own
  Equalizer APO layer;
- headphone correction as a layer of its own rather than as the user's bands;
- voicing, thirteen curated target curves written as a further layer;
- convolution, from the AutoEq catalogue or a user's own WAV;
- Smart EQ, closed-loop correction from a live measurement of the output, one
  shot or continuously maintained in three modes;
- a strength control and a bypass on every layer;
- a single preamp computed from the combined response of every layer, in both
  directions;
- reading the Equalizer APO config back as the source of truth on startup,
  attributed to the layer that wrote each part;
- an inspector for the Equalizer APO config as it stands on disk;
- import of Equalizer APO ParametricEQ and GraphicEQ files and WAV impulse
  responses, with a reader covering the full APO filter grammar;
- export and import of a whole chain as a single file;
- the GadgetryTech / Squiglink measurement source, fitted locally;
- a rebuilt interface: design-token layer, scrolling workspace, editable
  response graph with a live output curve, live spectrum and level meter,
  shared motion vocabulary;
- an embedded player for a fixed list of media sites, in a session of its own;
- media transport controls for whatever is playing on the machine;
- mirroring the output to further audio devices;
- an out-of-process native DSP host and a DSP rack (exciter, bass, compressor,
  dimension, denoise, maximizer and master stages) with its own presets;
- a local media library with a scanner, playlists and visualizers;
- Karaoke playback and a Karaoke Maker with vocal separation, pitch guides and
  translated lyrics;
- Share Audio, streaming the output to other machines on the local network;
- ten-language localisation;
- in-app updates and release notes;
- the FluidEQ name and visual identity.

Existing source-file notices and the repository's Git history are intentionally
preserved. FluidEQ is not presented as an official continuation endorsed by the
original AQUA maintainers.

The bundled preset data remains attributable to its respective authors and
source projects. The headphone correction library is the OPRA dataset
(https://github.com/opra-project/OPRA), licensed under Creative Commons
Attribution-ShareAlike 4.0 International. What ships here is adapted material
under those terms — the published dataset reshaped for the application to read,
with no curve altered — and it is licensed under CC BY-SA 4.0 in turn. Each
curve carries the name of its author, and FluidEQ credits both OPRA and that
author in the application. See assets/licenses/OPRA-ATTRIBUTION.txt and
assets/licenses/CC-BY-SA-4.0-LICENSE.txt.

The convolution catalogue is AutoEq, Copyright (c) 2018-2022 Jaakko Pasanen and
distributed under the MIT License; its full license text is included in
assets/licenses. AutoEq is also the origin of much of the data OPRA
redistributes.

The Room's heads — the head-related impulse responses both of its renderers use
to fold a surround mix into headphone sound — are derived from the compact
set of _HRTF Measurements of a KEMAR Dummy-Head Microphone_, Bill Gardner and
Keith Martin, MIT Media Laboratory, 1994
(https://sound.media.mit.edu/resources/KEMAR.html). What that data carries is a
citation requirement rather than a licence:

> This data is Copyright 1994 by the MIT Media Laboratory. It is provided free
> with no restrictions on use, provided the authors are cited when the data is
> used in any research or commercial application.

This application is sold, so that citation is owed rather than offered. It is
given here, in README.md, in the third-party notices that install beside the
application, and in the application's own About panel next to the other bundled
data. What ships is adapted: the 24 directions of the horizontal ring, the left
half mirrored from the measured right as the set itself states it may be,
diffuse-field equalised and resampled by `.erb/scripts/build-room-heads.ts`.
The terms and the list of what was changed travel with the files themselves as
assets/room/heads/LICENSES.md. HeSuVi's virtualisation files are recordings of
other companies' products and are used here in no form.

Words in a scene's 3D world are drawn in six fonts the application ships:
Montserrat, Open Sans, EB Garamond, Rokkitt, JetBrains Mono and Oswald, as
Google Fonts' own woff2 subsets, each under the SIL Open Font License 1.1 with
no Reserved Font Name. Each family's copyright line is in
`assets/licenses/THIRD-PARTY-NOTICES.txt` and the licence is
`assets/licenses/OFL-1.1-LICENSE.txt`, both installed beside the application;
each family's own `OFL.txt` sits beside its files in the source.

A theme may write the window's numbers and titles in one of sixteen more faces
the application ships (`src/renderer/themeHand/faces`), each under the SIL Open
Font License 1.1. Ten are Google Fonts' own woff2 subsets: VT323, Zen Antique,
Jost, Oswald, Oxanium, Chakra Petch, Philosopher, Libre Caslon Text, DM Serif
Display and Patrick Hand. The others, and the digits of six of those ten, are
files cut from their authors' with `scripts/theme-faces/cut-face.mjs`, which
gives every digit one width. Each carries a name of its own, because Caudex,
Josefin Sans, Limelight, Graduate, Comfortaa and Righteous are Reserved Font
Names of their authors': which file came from which face is in
`assets/licenses/THIRD-PARTY-NOTICES.txt`. The licence is the same file and each
family's own `OFL.txt` is beside its files, as above.

The Karaoke Maker's melody detector falls back to **SwiftF0** by Lars
Nieradzik, and its weights are the one machine-learning model FluidEQ
redistributes: 398 KB of ONNX in `assets/models/swift-f0.onnx`, installed with
the application. What ships is the model committed in the author's own
repository — `swift_f0/model.onnx` at commit `64700fce`, byte for byte, SHA-256
`7e2390db8379cd9e1e2b22828e55b45b57c8559e4c8335678c717dc245c18176` — and that
repository places a single licence over everything in it:

> MIT License
>
> Copyright (c) 2025-2026 Lars Nieradzik

There is no separate licence for the weights and no model card carving them
out, so the licence covering the code they sit beside is the licence they come
under. That was read at https://github.com/lars76/swift-f0 on 2026-09-20 — the
author's own repository, not a mirror's tag — and the same file read
`Copyright (c) 2025 Lars Nieradzik` at the commit those bytes come from; the
line reproduced is the project's current and wider one. MIT asks that its
copyright line and permission notice accompany every copy, and this application
is sold, so both travel in `assets/licenses/THIRD-PARTY-NOTICES.txt`, which
installs beside it.

Every other model is downloaded on request rather than shipped — RMVPE and
Mel-Band RoFormer for the Karaoke Maker, Whisper for its lyrics, DPDFNet for
the Denoise stage's Voice module — and none of them is fetched until the
control that needs it is pressed.

## The FluidEQ name and logo

The name **FluidEQ** and the FluidEQ logo — the teal S-curve wave glyph on a
dark rounded square, as in `assets/icon.svg` and the in-app brand mark — are
unregistered marks of Ivan Carmenates Garcia.

They are distributed with one additional term, of the kind GPL-3.0 section 7(e)
expressly allows a licensor to add:

> Rights under trademark law to use the name FluidEQ or the FluidEQ logo are
> not granted. This term declines to grant those rights. It does not restrict
> any right the GPL grants, and it does not apply to the source code.

This is an additional term under section 7, not a further restriction on the
licence. The code stays GPL-3.0-or-later in full. Redistributing FluidEQ
unchanged under its own name is fine; naming it truthfully as the thing your
work is based on is fine; a modified version distributed to others should carry
a name and an icon of its own, which `src/common/branding.ts` makes a one-file
change. Section 7 also permits removing this term from material you convey.
The full policy is in `TRADEMARK.md`.

AQUA is the name of the upstream project and is used here only to say
truthfully where FluidEQ came from. No claim is made to it.

## Equalizer APO

FluidEQ is an interface to Equalizer APO and distributes its installer. It is a
separate program, not a part of FluidEQ and not proprietary FluidEQ technology.

- Upstream project: https://sourceforge.net/projects/equalizerapo/
- Copyright © Jonas Thedering and contributors
- License: GNU General Public License, version 2 or later
- License text: `assets/licenses/EqualizerAPO-LICENSE.txt`, and in the
  Equalizer APO installation itself

Because the installer is distributed with FluidEQ, the corresponding source is
distributed with it: `EqualizerAPO-src-<version>.zip` is published as an asset
of the same release and matches the exact version bundled. Bumping the bundled
version moves that archive with it.

The two programs are never combined into one work. FluidEQ does not link
against Equalizer APO, does not load it into its own process, and includes no
part of its code; they are separate programs that exchange text configuration
files. Where FluidEQ's source describes how Equalizer APO parses those files,
that is a statement of fact about the interface, established by reading the
published source. No part of it has been copied.

## Libraries FluidEQ is built with

FluidEQ ships Electron and eighteen npm packages of its own choosing. Most are
permissively licensed — MIT, except d3, which is ISC, and
`@huggingface/transformers`, which is Apache-2.0 — and each of those licences
requires its copyright notice to accompany the software rather than stay in a
repository. What they are for is explained in
`assets/licenses/THIRD-PARTY-NOTICES.txt`, which is installed alongside the
application, together with the notices for Chromium and Node.js that Electron
brings with it.

Those eighteen bring about a hundred and thirty more with them, and their
licences ask the same — among them BSD-3-Clause, Python-2.0 and the Blue Oak
Model License, none of which a hand-kept list had ever named. So the complete
list is generated from the lock: `assets/licenses/THIRD-PARTY-LICENSES.txt`
carries every package installed for production with the licence text its own
package ships, is written by `pnpm licenses:notices`, and `pnpm package`
refuses to build an installer while it is out of date. It lists a little more
than the application runs — a package can be installed without its code ever
being loaded — because under-listing is a breach and over-listing is not.

One of the eighteen is copyleft. `@breezystack/lamejs`, the LAME MP3 encoder the
Karaoke Maker writes MP3 stems with, is LGPL-3.0. It is used unmodified as
published, its own licence text ships as `assets/licenses/LGPL-3.0-LICENSE.txt`,
and the combined work is conveyed under GPL-3.0-or-later as LGPL-3.0 section 2
permits. The third-party notices acknowledge LAME and link to its project, which
is what the LAME authors ask of anyone shipping it.

The native audio engine compiles three more in, as source rather than as
packages: `dr_mp3.h` and `dr_flac.h` by David Reid, and `stb_vorbis.c` by Sean
Barrett. They decode MP3, FLAC and Ogg Vorbis for the native player. Each is
offered under a choice of public domain dedication or a permissive licence —
Unlicense or MIT-0 for the first two, public domain or MIT for the third — and
`dr_mp3` derives from `minimp3` by lieff, which is CC0 1.0. Every one of those
was read at its author's own repository rather than at a mirror or a package
index, and each file carries its licence in its own text where it sits in the
tree.

None of the three requires attribution. They are named here anyway: this
application is sold, "no attribution required" is a permission rather than an
instruction to stay quiet, and somebody auditing what is inside a binary they
paid for is entitled to a straight answer.

The remaining containers — the MPEG-4 family, WMA and Opus — are decoded by
Windows itself, through Media Foundation. Nothing is bundled for them and
nothing is licensed for them: those codecs belong to the operating system, and
Microsoft licenses them for it.

The Denoise stage's Voice module compiles in one more header as source:
`onnxruntime_c_api.h` and its companion `onnxruntime_ep_c_api.h`, from the ONNX
Runtime project by Microsoft, under the MIT Licence. Only the declarations are
used — nothing is linked against them. The runtime itself is loaded by path at
the moment the module is switched on, from the copy `onnxruntime-node` already
installs for karaoke separation, so there is no second copy in the build and a
machine without it simply has no Voice module.

That module's network, **DPDFNet** by Ceva, is licensed **Apache-2.0** and is
not shipped at all: it is downloaded on request, to the user's own profile,
and verified against a pinned SHA-256 before it is loaded. Apache-2.0 requires
attribution, so it is given here rather than only in a source comment, and it
is one-way compatible with this project's GPL-3.0-or-later — a combination
GPLv2 would not have permitted, which is why it was checked at the author's own
repository rather than assumed from the badge on a mirror. The weights are
republished by the `sherpa-onnx` project because Ceva's repository ships the
export scripts rather than built artefacts; the licence comes from the author,
the bytes come from the mirror, and the hash is what makes that split safe.

That is deliberate rather than convenient. The only AAC decoders that could be
vendored are either GPL-incompatible or a library rather than a header, and AAC
is patented — shipping a decoder inside a binary that is sold is a different
question from compiling one at home. Asking the operating system, which already
holds a licence for the machine it is running on, avoids both.

On a platform whose own decoder has not been written yet, those formats fall
back to the browser engine that has always played them.

## Third-party websites reached from the Online Media tab

FluidEQ includes an Online Media tab, which opens a small fixed set of music and video
websites in an embedded Chromium window so that something can be playing while
the equaliser is adjusted.

Those websites, their content, their trade marks and their names belong to their
respective owners. FluidEQ is not affiliated with, endorsed by, sponsored by or
connected to any of them, and no such relationship should be inferred from a
site being reachable from the app.

FluidEQ does not host, store, cache, copy, proxy or redistribute any content
from those sites, and provides no means of downloading from them. Each site is
loaded directly from its own servers, over HTTPS, into an ordinary browser
engine, and is rendered as that site serves it.

The session used is kept between runs, so that a site you have signed in to
remembers you the next time the tab is opened. It is a browser profile and
nothing more: cookies and site storage written by those sites, held in a
partition of their own, separate from anything else the application stores, and
encrypted at rest by the operating system in the same way any browser profile on
the machine is. FluidEQ does not read it. No credential, token or cookie is
inspected, transmitted, or sent anywhere by this application, and none is shared
with any other part of it. The Online Media tab's toolbar carries a control that
deletes the whole of it — every cookie, sign-in and cached page — in one press.

Use of each site remains subject to that site's own terms of service and to the
rights of the copyright holders in the material it carries. Signing in to an
account brings that account's terms with it. Responsibility for observing those
terms rests with the person using the application, not with this project.

No part of this notice changes or restricts the rights granted by the GPL. If
this repository and the license text conflict, the license text controls.
