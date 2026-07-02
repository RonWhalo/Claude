import * as THREE from 'three';

/**
 * Procedural low-poly garden props. Each builder returns a Group whose
 * origin sits at the bottom-center, sized to fit one tile footprint.
 * Geometry/material caches keep repeated props cheap.
 */

const matCache = new Map<string, THREE.MeshLambertMaterial>();
export function mat(color: number, flat = false): THREE.MeshLambertMaterial {
  const key = `${color}:${flat}`;
  let m = matCache.get(key);
  if (!m) {
    m = new THREE.MeshLambertMaterial({ color, flatShading: flat });
    matCache.set(key, m);
  }
  return m;
}

function mesh(geo: THREE.BufferGeometry, color: number, flat = false): THREE.Mesh {
  return new THREE.Mesh(geo, mat(color, flat));
}

const WOOD = 0x8d6748;
const WOOD_DARK = 0x6e4f36;
const LEAF = 0x5da33c;
const LEAF_DARK = 0x4c8c31;

export function makeTree(): THREE.Group {
  const g = new THREE.Group();
  const trunk = mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.34, 7), WOOD);
  trunk.position.y = 0.17;
  const lo = mesh(new THREE.SphereGeometry(0.3, 10, 8), LEAF);
  lo.position.y = 0.5;
  const hi = mesh(new THREE.SphereGeometry(0.2, 10, 8), LEAF_DARK);
  hi.position.y = 0.72;
  g.add(trunk, lo, hi);
  return g;
}

export function makePine(): THREE.Group {
  const g = new THREE.Group();
  const trunk = mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.26, 7), WOOD_DARK);
  trunk.position.y = 0.13;
  const tiers: Array<[number, number, number]> = [
    [0.3, 0.34, 0.36],
    [0.24, 0.3, 0.62],
    [0.16, 0.26, 0.86],
  ];
  for (const [r, h, y] of tiers) {
    const cone = mesh(new THREE.ConeGeometry(r, h, 8), 0x3f7d3a);
    cone.position.y = y;
    g.add(cone);
  }
  g.add(trunk);
  return g;
}

export function makeFlower(): THREE.Group {
  const g = new THREE.Group();
  const spots: Array<[number, number, number]> = [
    [0, 0xe86a92, 0],
    [-0.22, 0xf2a3bd, 0.18],
    [0.2, 0xd9527e, -0.2],
  ];
  for (const [dx, color, dz] of spots) {
    const stem = mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.22, 6), 0x4c8c31);
    stem.position.set(dx, 0.11, dz);
    const head = mesh(new THREE.SphereGeometry(0.09, 8, 7), color);
    head.position.set(dx, 0.27, dz);
    const core = mesh(new THREE.SphereGeometry(0.045, 8, 6), 0xffdf6b);
    core.position.set(dx, 0.34, dz);
    g.add(stem, head, core);
  }
  return g;
}

export function makeSunflower(): THREE.Group {
  const g = new THREE.Group();
  const stem = mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.5, 6), 0x4c8c31);
  stem.position.y = 0.25;
  const petals = mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.05, 12), 0xffc93c);
  petals.rotation.x = Math.PI / 2.4;
  petals.position.y = 0.55;
  const core = mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.07, 10), 0x7a4d1e);
  core.rotation.x = Math.PI / 2.4;
  core.position.set(0, 0.56, 0.015);
  const leaf = mesh(new THREE.SphereGeometry(0.07, 7, 6), LEAF);
  leaf.scale.set(1.4, 0.5, 0.8);
  leaf.position.set(0.08, 0.22, 0);
  g.add(stem, petals, core, leaf);
  return g;
}

export function makeBush(): THREE.Group {
  const g = new THREE.Group();
  const blobs: Array<[number, number, number, number]> = [
    [0, 0.18, 0, 0.24],
    [-0.18, 0.14, 0.1, 0.17],
    [0.17, 0.15, -0.06, 0.18],
    [0.02, 0.14, 0.18, 0.15],
  ];
  for (const [x, y, z, r] of blobs) {
    const b = mesh(new THREE.SphereGeometry(r, 9, 7), LEAF_DARK);
    b.position.set(x, y, z);
    g.add(b);
  }
  const berry = mesh(new THREE.SphereGeometry(0.035, 6, 5), 0xe85d5d);
  berry.position.set(0.1, 0.3, 0.08);
  g.add(berry);
  return g;
}

export function makeRock(): THREE.Group {
  const g = new THREE.Group();
  const big = mesh(new THREE.IcosahedronGeometry(0.2, 0), 0x9aa0a6, true);
  big.position.set(-0.05, 0.14, 0);
  big.scale.y = 0.8;
  const small = mesh(new THREE.IcosahedronGeometry(0.11, 0), 0xb2b8bd, true);
  small.position.set(0.18, 0.08, 0.12);
  g.add(big, small);
  return g;
}

export function makeDuck(): THREE.Group {
  const g = new THREE.Group();
  const body = mesh(new THREE.SphereGeometry(0.2, 10, 8), 0xffd23e);
  body.scale.set(1.2, 0.9, 1);
  body.position.y = 0.18;
  const head = mesh(new THREE.SphereGeometry(0.12, 10, 8), 0xffdd66);
  head.position.set(0.18, 0.4, 0);
  const beak = mesh(new THREE.ConeGeometry(0.05, 0.12, 8), 0xf28c28);
  beak.rotation.z = -Math.PI / 2;
  beak.position.set(0.33, 0.38, 0);
  const eyeL = mesh(new THREE.SphereGeometry(0.02, 6, 5), 0x333333);
  eyeL.position.set(0.24, 0.45, 0.08);
  const eyeR = eyeL.clone();
  eyeR.position.z = -0.08;
  const wing = mesh(new THREE.SphereGeometry(0.09, 8, 6), 0xf2b93c);
  wing.scale.set(1.2, 0.7, 0.5);
  wing.position.set(-0.06, 0.2, 0.16);
  const wing2 = wing.clone();
  wing2.position.z = -0.16;
  g.add(body, head, beak, eyeL, eyeR, wing, wing2);
  return g;
}

export function makeHouse(): THREE.Group {
  const g = new THREE.Group();
  const base = mesh(new THREE.BoxGeometry(0.62, 0.4, 0.52), 0xf2e2c4);
  base.position.y = 0.2;
  const roof = mesh(new THREE.ConeGeometry(0.52, 0.34, 4), 0xd95f43);
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 0.57;
  const chimney = mesh(new THREE.BoxGeometry(0.09, 0.2, 0.09), 0xb0563c);
  chimney.position.set(0.16, 0.66, 0.12);
  const door = mesh(new THREE.BoxGeometry(0.14, 0.22, 0.03), WOOD_DARK);
  door.position.set(0.06, 0.11, 0.27);
  const win = mesh(new THREE.BoxGeometry(0.12, 0.12, 0.03), 0x9fd8f0);
  win.position.set(-0.17, 0.24, 0.27);
  g.add(base, roof, chimney, door, win);
  return g;
}

export function makeFence(): THREE.Group {
  const g = new THREE.Group();
  for (const x of [-0.36, 0, 0.36]) {
    const post = mesh(new THREE.BoxGeometry(0.07, 0.34, 0.07), WOOD);
    post.position.set(x, 0.17, 0);
    g.add(post);
  }
  for (const y of [0.12, 0.26]) {
    const rail = mesh(new THREE.BoxGeometry(0.94, 0.05, 0.05), WOOD_DARK);
    rail.position.y = y;
    g.add(rail);
  }
  return g;
}

export function makeLily(): THREE.Group {
  const g = new THREE.Group();
  const pad = mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.05, 12), 0x63b345);
  pad.position.y = 0.03;
  const bloom = mesh(new THREE.SphereGeometry(0.08, 8, 6), 0xf7a8c4);
  bloom.scale.y = 0.9;
  bloom.position.set(0.08, 0.1, 0.05);
  const core = mesh(new THREE.SphereGeometry(0.035, 6, 5), 0xffdf6b);
  core.position.set(0.08, 0.16, 0.05);
  g.add(pad, bloom, core);
  return g;
}

export function makeMushroom(): THREE.Group {
  const g = new THREE.Group();
  const stem = mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.18, 8), 0xf5efdf);
  stem.position.y = 0.09;
  const cap = mesh(new THREE.SphereGeometry(0.16, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0xd94f41);
  cap.position.y = 0.16;
  for (const [x, z] of [
    [0.07, 0.06],
    [-0.08, 0.03],
    [0.0, -0.09],
  ]) {
    const dot = mesh(new THREE.SphereGeometry(0.025, 6, 5), 0xffffff);
    dot.position.set(x, 0.27, z);
    g.add(dot);
  }
  g.add(stem, cap);
  return g;
}

export function makeBench(): THREE.Group {
  const g = new THREE.Group();
  const seat = mesh(new THREE.BoxGeometry(0.6, 0.05, 0.22), WOOD);
  seat.position.y = 0.2;
  const back = mesh(new THREE.BoxGeometry(0.6, 0.18, 0.04), WOOD);
  back.position.set(0, 0.36, -0.1);
  for (const x of [-0.24, 0.24]) {
    const leg = mesh(new THREE.BoxGeometry(0.05, 0.2, 0.2), WOOD_DARK);
    leg.position.set(x, 0.1, 0);
    g.add(leg);
  }
  g.add(seat, back);
  return g;
}
