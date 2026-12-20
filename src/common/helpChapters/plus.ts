/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { type IHelpChapter } from './model';

/** FluidEQ Plus: the account, the gallery, the Studio, where desktop backgrounds went, and lighting. */
// The Plus pictures come from the running window at 2560 x 1392 on
// 2026-09-29, signed in as FluidEQ's maker. The Admin channel only an
// administrator sees is hidden for them.
const PLUS_CHAPTERS = [
  {
    id: 'plus',
    group: 'plus',
    figures: [
      {
        // The tab drawn by its own parts (`help/live/plusFigures`) for a
        // made-up member; this figure is its rail and the gallery's first
        // row.
        live: 'visualizers-rail',
        width: 1400,
        height: 440,
        still: 'help/visualizers-rail.png',
        controls: [
          // The Store's rows (2.7): Featured, Scenes, Graph styles, Knobs,
          // Sliders, DSP skins, Window themes, then Yours and Dynamic
          // lighting under a rule. The Studio,
          // Scenes' Create scene, is named in the chapter's intro: its line
          // from the margin ran through the gallery's categories.
          {
            target: '.community__channel:nth-of-type(2)',
            name: 'lookStore.place.scenes',
            text: 'help.plus.visualizers',
          },
          {
            target: '.community__channel:nth-of-type(6)',
            name: 'lookStore.place.rack',
            text: 'help.plus.looks',
          },
          {
            target: '.community__channel:nth-of-type(9)',
            name: 'lighting.title',
            text: 'help.plus.lighting',
          },
          {
            // The shared rail's pin (`StudioRail`) since Scenes moved onto it.
            target: '.community .studio-rail__pin',
            name: 'plus.rail.collapse',
            text: 'help.plus.fold',
          },
        ],
      },
      {
        // Plus at the head of the gallery, for an account without it
        // (2.6): drawn by the block itself (`PlusOffer`), with no price,
        // because every price is Stripe's own.
        live: 'plus-offer',
        width: 1400,
        height: 390,
        frame: '.community__main',
        caption: 'help.plus.offerCaption',
        still: 'help/plus-offer.png',
        controls: [
          {
            target: '.plus-offer__title',
            name: 'subscription.name',
            text: 'help.plus.offer',
          },
          {
            target: '.plus-offer__get',
            name: 'subscription.get',
            text: 'help.plus.get',
          },
          {
            target: '.plus-offer__extra',
            name: 'help.plus.creditName',
            text: 'help.plus.credit',
          },
        ],
      },
    ],
    // The Plus tour film (approved for 2.0) is not played here any more: it
    // walks through upgrading and paying monthly, and Plus is not sold now.
  },
  {
    id: 'gallery',
    group: 'plus',
    figures: [
      {
        // The same tab, the gallery framed without the rail.
        live: 'visualizers-gallery',
        width: 1400,
        height: 440,
        frame: '.community__main',
        still: 'help/visualizers-gallery.png',
        controls: [
          {
            target: '.gallery-search',
            name: 'plus.gallery.search',
            text: 'help.gallery.search',
          },
          {
            target: '.gallery-sorts',
            name: 'help.gallery.sortName',
            text: 'help.gallery.sort',
          },
          {
            // The key that opens the categories' panel (Ivan, 2026-12-16:
            // "B boton y panel").
            target: '.gallery-category',
            name: 'help.gallery.categoriesName',
            text: 'help.gallery.categories',
          },
          {
            // One key with its menu since 2026-12-17 (the bar on one line).
            target: '.gallery-app',
            name: 'plus.gallery.app',
            text: 'help.gallery.app',
          },
          {
            target: '.gallery-card:first-child',
            name: 'help.gallery.cardName',
            text: 'help.gallery.card',
          },
          {
            // Create scene's arrow, which opens the scenes the member made
            // (Ivan, 2026-12-17: they left the bar for that menu).
            target: '.gallery-create__more',
            name: 'plus.gallery.mine',
            text: 'help.gallery.mine',
          },
        ],
      },
      {
        // A scene's page in the same tab, Neon City owned and playing; the
        // rail is the figure above's, so this one frames the page alone.
        live: 'gallery-scene',
        width: 1400,
        height: 1020,
        frame: '.community__main',
        caption: 'help.gallery.sceneCaption',
        still: 'help/gallery-scene.png',
        controls: [
          {
            target: '.gallery-scene__actions > .button:first-child',
            name: 'plus.scene.play',
            text: 'help.gallery.play',
          },
          {
            target: '.gallery-scene__inspect .button',
            name: 'plus.inspect.open',
            text: 'help.gallery.inspect',
          },
          {
            target: '.gallery-back',
            name: 'plus.scene.back',
            text: 'help.gallery.back',
          },
        ],
      },
    ],
  },
  {
    id: 'studio',
    group: 'plus',
    figures: [
      {
        // The bench drawn by its own parts (`help/live/studioFigures`) for a
        // made-up project, the work tabs open on What it hears and the chat
        // beside the stage; the rail is the Visualizers figures'.
        live: 'studio-bench',
        width: 1400,
        height: 834,
        frame: '.community__main',
        still: 'help/studio-bench.png',
        controls: [
          {
            target: '.studio-projects',
            name: 'studio.project.label',
            text: 'help.studio.project',
          },
          {
            target: '.studio-stage',
            name: 'help.studio.stageName',
            text: 'help.studio.stage',
          },
          {
            target: '.studio-stage-controls__button:first-child',
            name: 'studio.size.full',
            text: 'help.studio.size',
          },
          {
            target: '.studio-chat',
            name: 'studioChat.title',
            text: 'help.studio.chat',
          },
          {
            // The tab row, not two of its tabs: side by side under the stage,
            // a second line had to run down through the stage to reach one.
            target: '.studio-work__tabs',
            name: 'studio.work.label',
            text: 'help.studio.tabs',
          },
          {
            target: '.studio-tiles',
            name: 'studio.signals.title',
            text: 'help.studio.signals',
          },
          {
            target: '.studio-meters',
            name: 'studio.meters.title',
            text: 'help.studio.hears',
          },
        ],
      },
    ],
  },
  {
    // Desktop backgrounds left FluidEQ for FluidWallpapers (Ivan,
    // 2026-12-04). The chapter stays, with no figure, so a reader who looks
    // for a wallpaper in the guide is told where it went.
    id: 'desktop',
    group: 'plus',
    figures: [],
  },
  {
    id: 'lighting',
    group: 'plus',
    figures: [
      {
        // The page drawn by its own stage, rows and editor
        // (`help/live/lightingFigures`) for a made-up desk lit by the Aurora
        // still, in two figures: the page whole is nearly as tall as it is
        // wide, and drawn whole on a 1280 x 800 window it came out a third
        // of the column wide. This one is the switch, the scene and the desk.
        live: 'lighting-page',
        width: 1400,
        height: 560,
        frame: '.lighting-hero',
        still: 'help/lighting-page.png',
        controls: [
          {
            target: '.lighting-switch',
            name: 'lighting.switch',
            text: 'help.lighting.switch',
          },
          {
            target: '.lighting-scene-bar .button',
            name: 'lighting.pickScene',
            text: 'help.lighting.browse',
          },
          {
            target: '.lighting-stage',
            name: 'help.lighting.previewName',
            text: 'help.lighting.preview',
          },
        ],
      },
      {
        // The same page's devices and style, under the desk.
        live: 'lighting-tuning',
        width: 1400,
        height: 740,
        frame: '.lighting-columns',
        still: 'help/lighting-tuning.png',
        controls: [
          {
            // The device rows, not the whole card. Their line tells of the
            // All devices button over them too: on a line of its own, that
            // button's ran out to the right through the style card's Reset.
            target: '.lighting-device',
            name: 'lighting.devices.title',
            text: 'help.lighting.devices',
          },
          {
            // The four style buttons, not the card's header row — that box
            // put the line on the card's Reset button.
            target: '.lighting-effects',
            name: 'lighting.tuning.title',
            text: 'help.lighting.style',
          },
        ],
      },
    ],
  },
] as const satisfies readonly IHelpChapter[];

export default PLUS_CHAPTERS;
