/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * What the Cover Flow scene stands its covers in: the light behind the row,
 * the glossy floor, and the cover meshes themselves, each a sleeve over its
 * own reflection — wearing the theme's colours, read off the stage once as
 * the scene is built. `coverFlowScene.ts` places and lights them per frame.
 */
import * as THREE from 'three';
import cssColourChannels from '../../utils/cssColour';
import type { ICoverFlowArtColours } from './coverFlowArt';
import type { ICoverFlowSquare } from './coverFlowTile';
import { COVER_EDGE, FLOOR_Y } from './coverFlowGeometry';
import {
  COVER_FRAGMENT,
  COVER_VERTEX,
  EDGE_FRAGMENT,
  FLOOR_FRAGMENT,
  FLOOR_VERTEX,
  HALO_FRAGMENT,
  HALO_VERTEX,
  REFLECTION_FRAGMENT,
} from './coverFlowShaders';

/** The sleeve's corner, as a share of its edge (`.library-cover-art--cover`'s
 * 0.035). */
const CORNER = 0.035;
/** After every cover, the nearest of which is drawn at 100. */
const EDGE_ORDER = 1000;

export interface ICard {
  group: THREE.Group;
  mesh: THREE.Mesh;
  cover: THREE.ShaderMaterial;
  reflection: THREE.ShaderMaterial;
}

const themeColour = (
  host: HTMLElement,
  property: string,
  fallback: string,
): string =>
  getComputedStyle(host).getPropertyValue(property).trim() || fallback;

/** A theme's panel under the stage says what its squares are made of; no other window does. */
const squareOn = (host: HTMLElement): ICoverFlowSquare | undefined => {
  const [from, to, a, b] = ['from', 'to', 'a', 'b'].map((part) =>
    Number.parseFloat(themeColour(host, `--cover-${part}`, '')),
  );
  return [from, to, a, b].every(Number.isFinite)
    ? { face: { from, to, a, b }, ink: getComputedStyle(host).color }
    : undefined;
};

const toColour = (css: string, fallback: string): THREE.Color => {
  const channels = cssColourChannels(css);
  return channels
    ? new THREE.Color().setRGB(...channels, THREE.SRGBColorSpace)
    : new THREE.Color(fallback);
};

/** An empty sleeve, for a cover whose page or picture has not come yet. */
const emptySleeve = (): THREE.Texture => {
  const canvas = document.createElement('canvas');
  canvas.width = 4;
  canvas.height = 64;
  const context = canvas.getContext('2d');
  if (context) {
    const gradient = context.createLinearGradient(0, 0, 0, 64);
    gradient.addColorStop(0, 'rgba(255, 255, 255, 0.05)');
    gradient.addColorStop(1, 'rgba(255, 255, 255, 0.11)');
    context.fillStyle = gradient;
    context.fillRect(0, 0, 4, 64);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.flipY = false;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
};

export interface ICoverFlowWorld {
  world: THREE.Scene;
  /** The light the halo and the floor wear; blended by the scene. */
  glow: THREE.Color;
  /** The theme's accent: the light before any cover has lent its own. */
  accent: THREE.Color;
  artColours: ICoverFlowArtColours;
  halo: THREE.ShaderMaterial;
  /** How much of their reflections the covers show; eased by the scene. */
  reflectionStrength: { value: number };
  /** 1 on a white window, 0 on a dark one: set by the scene each frame. */
  light: { value: number };
  /** An empty sleeve, for a cover whose picture has not come yet. */
  sleeve: THREE.Texture;
  makeCard: () => ICard;
  dispose: () => void;
}

export const createCoverFlowWorld = (host: HTMLElement): ICoverFlowWorld => {
  const ringColour = toColour(
    themeColour(host, '--cover-flow-ring', ''),
    '#5eead4',
  );
  const accent = toColour(
    themeColour(host, '--cover-flow-glow', ''),
    '#2dd4bf',
  );
  const artColours: ICoverFlowArtColours = {
    folderTop: themeColour(host, '--cover-flow-folder-top', '#2b3a44'),
    folderBottom: themeColour(host, '--cover-flow-folder-bottom', '#141c22'),
    square: squareOn(host),
  };

  const world = new THREE.Scene();
  const glow = accent.clone();
  const light = { value: 0 };

  const halo = new THREE.ShaderMaterial({
    vertexShader: HALO_VERTEX,
    fragmentShader: HALO_FRAGMENT,
    uniforms: {
      uGlow: { value: glow },
      uAspect: { value: 1 },
      uAnchor: { value: 0.58 },
      uLight: light,
    },
    transparent: true,
    premultipliedAlpha: true,
    depthTest: false,
    depthWrite: false,
  });
  const quad = new THREE.PlaneGeometry(2, 2);
  const haloMesh = new THREE.Mesh(quad, halo);
  haloMesh.frustumCulled = false;
  haloMesh.renderOrder = -400;
  world.add(haloMesh);

  const floor = new THREE.ShaderMaterial({
    vertexShader: FLOOR_VERTEX,
    fragmentShader: FLOOR_FRAGMENT,
    uniforms: { uGlow: { value: glow }, uLight: light },
    transparent: true,
    premultipliedAlpha: true,
    depthWrite: false,
  });
  const floorGeometry = new THREE.PlaneGeometry(40, 20);
  const floorMesh = new THREE.Mesh(floorGeometry, floor);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.y = FLOOR_Y - 0.001;
  floorMesh.renderOrder = -300;
  world.add(floorMesh);

  // With no box round the stage, the light behind and under the row would end
  // in a hard rectangle at the stage's sides and foot, so the picture goes to
  // nothing there and the row stands on the page itself. Drawn here, as a
  // multiplier over what the row left, and not as a mask on the page: a mask
  // had the compositor draw the whole stage again, twice, on every frame of
  // a turn.
  const edge = new THREE.ShaderMaterial({
    vertexShader: HALO_VERTEX,
    fragmentShader: EDGE_FRAGMENT,
    transparent: true,
    blending: THREE.CustomBlending,
    blendSrc: THREE.ZeroFactor,
    blendDst: THREE.SrcAlphaFactor,
    blendSrcAlpha: THREE.ZeroFactor,
    blendDstAlpha: THREE.SrcAlphaFactor,
    depthTest: false,
    depthWrite: false,
  });
  const edgeMesh = new THREE.Mesh(quad, edge);
  edgeMesh.frustumCulled = false;
  edgeMesh.renderOrder = EDGE_ORDER;
  world.add(edgeMesh);

  const sleeve = emptySleeve();
  const geometry = new THREE.PlaneGeometry(COVER_EDGE, COVER_EDGE);
  const reflectionStrength = { value: 1 };

  const makeCard = (): ICard => {
    const cover = new THREE.ShaderMaterial({
      vertexShader: COVER_VERTEX,
      fragmentShader: COVER_FRAGMENT,
      uniforms: {
        uMap: { value: sleeve },
        uShade: { value: 1 },
        uSaturation: { value: 1 },
        uSheen: { value: 0 },
        uRing: { value: 0 },
        uRingColour: { value: ringColour },
        uRadius: { value: CORNER },
        uLight: light,
      },
      transparent: true,
      premultipliedAlpha: true,
    });
    const reflection = new THREE.ShaderMaterial({
      vertexShader: COVER_VERTEX,
      fragmentShader: REFLECTION_FRAGMENT,
      uniforms: {
        uMap: cover.uniforms.uMap,
        uShade: { value: 1 },
        uRadius: { value: CORNER },
        uStrength: reflectionStrength,
        uLight: light,
      },
      transparent: true,
      premultipliedAlpha: true,
      depthWrite: false,
    });
    const group = new THREE.Group();
    const mesh = new THREE.Mesh(geometry, cover);
    const mirror = new THREE.Mesh(geometry, reflection);
    // Mirrored about the floor: the cover's foot touches its reflection's.
    mirror.scale.y = -1;
    mirror.position.y = 2 * FLOOR_Y;
    group.add(mesh, mirror);
    world.add(group);
    return { group, mesh, cover, reflection };
  };

  return {
    world,
    glow,
    accent,
    artColours,
    halo,
    reflectionStrength,
    light,
    sleeve,
    makeCard,
    dispose: () => {
      geometry.dispose();
      floorGeometry.dispose();
      quad.dispose();
      halo.dispose();
      floor.dispose();
      edge.dispose();
      sleeve.dispose();
    },
  };
};
