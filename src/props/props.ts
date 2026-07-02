import type * as THREE from 'three';
import type { PropId } from '../types';
import {
  makeBench,
  makeBush,
  makeDuck,
  makeFence,
  makeFlower,
  makeHouse,
  makeLily,
  makeMushroom,
  makePine,
  makeRock,
  makeSunflower,
  makeTree,
} from './builders';

export interface PropSpec {
  label: string;
  /** palette swatch color; also the cube/slab color for flat terrain */
  color: number;
  /** ground-cube color when this prop is painted on layer 0 */
  base?: number;
  /** 3D object builder; absent for flat terrain */
  build?: () => THREE.Group;
  /** random 4-way yaw when placed (trees yes, fences no) */
  randomYaw?: boolean;
}

const GRASS = 0x7cc24e;
const WATER = 0x54b8e8;

export const PROPS: Record<PropId, PropSpec> = {
  grass: { label: 'Grass', color: GRASS },
  water: { label: 'Water', color: WATER },
  path: { label: 'Path', color: 0xe0bd85 },
  dirt: { label: 'Dirt', color: 0xa06a42 },
  sand: { label: 'Sand', color: 0xf0dfa8 },
  stone: { label: 'Stone', color: 0xb7bcc2 },

  tree: { label: 'Tree', color: 0x4c8c31, base: GRASS, build: makeTree, randomYaw: true },
  pine: { label: 'Pine', color: 0x3f7d3a, base: GRASS, build: makePine, randomYaw: true },
  flower: { label: 'Flowers', color: 0xe86a92, base: GRASS, build: makeFlower, randomYaw: true },
  sunflower: { label: 'Sunflower', color: 0xffc93c, base: GRASS, build: makeSunflower, randomYaw: true },
  bush: { label: 'Bush', color: 0x55964a, base: GRASS, build: makeBush, randomYaw: true },
  rock: { label: 'Rocks', color: 0x9aa0a6, base: GRASS, build: makeRock, randomYaw: true },
  duck: { label: 'Duck', color: 0xffd23e, base: WATER, build: makeDuck, randomYaw: true },
  house: { label: 'House', color: 0xd95f43, base: GRASS, build: makeHouse },
  fence: { label: 'Fence', color: 0x8d6748, base: GRASS, build: makeFence },
  lily: { label: 'Lily', color: 0x63b345, base: WATER, build: makeLily, randomYaw: true },
  mushroom: { label: 'Mushroom', color: 0xd94f41, base: GRASS, build: makeMushroom, randomYaw: true },
  bench: { label: 'Bench', color: 0x8d6748, base: GRASS, build: makeBench },
};

export function propFor(id: PropId): PropSpec {
  return PROPS[id];
}
