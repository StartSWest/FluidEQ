/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import hyperdrive from '../../../assets/plus/hyperdrive.jpg';
import lanternLake from '../../../assets/plus/lantern-lake.jpg';
import nebulaHeart from '../../../assets/plus/nebula-heart.jpg';
import neonHorizon from '../../../assets/plus/neon-horizon.jpg';
import prismBloom from '../../../assets/plus/prism-bloom.jpg';
import reefLight from '../../../assets/plus/reef-light.jpg';

/**
 * Stills of real scenes, shipped with the app, for Plus's offer: every scene
 * is the thing on sale, so the offer shows scenes. Each is the scene as
 * FluidEQ's own engine draws it today, on the GPU at full screen (1280 by
 * 720) under the Studio's test music, taken with the Studio's
 * `look_at_scene` on the scene's project (2026-12-16: the old ones were
 * drawn before Neon Horizon became a 3D world and no longer looked like the
 * scenes). Neon Horizon at Daylight 50, Reef Light at 60, Hyperdrive in the
 * graph's shape cut to 16:9 (full screen it costs more than the check allows);
 * the rest as they open. Take them again when a scene is retuned.
 *
 * Shipped rather than read from the gallery, so the offer is whole from its
 * first frame and offline, and never waits on a picture to arrive (the UI
 * never shifts).
 */
const PLUS_STILLS: readonly { id: string; src: string }[] = [
  { id: 'neon-horizon', src: neonHorizon },
  { id: 'nebula-heart', src: nebulaHeart },
  { id: 'prism-bloom', src: prismBloom },
  { id: 'reef-light', src: reefLight },
  { id: 'lantern-lake', src: lanternLake },
  { id: 'hyperdrive', src: hyperdrive },
];

export default PLUS_STILLS;
