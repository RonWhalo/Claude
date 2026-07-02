import * as THREE from 'three';
import {
  BG_LEVEL,
  MINI_GAP,
  MINI_SCALE,
  POP_MS,
  REVEAL_DROP_MS,
  REVEAL_STAGGER_MS,
  SLAB_H,
  TILE,
  TILE_H,
  WIGGLE_MS,
} from '../constants';
import { addDefaultLights } from '../engine/renderer';
import { NumberMaterials } from '../engine/numberTexture';
import { easeOutBack, easeOutBounce, easeOutCubic, tweens } from '../engine/tween';
import { mat } from '../props/builders';
import { propFor } from '../props/props';
import type { ParsedCell, ParsedLevel, PropId } from '../types';
import { cellKey } from '../types';

export interface Tile {
  cell: ParsedCell;
  clay: THREE.Mesh;
  painted: boolean;
}

const cubeGeo = new THREE.BoxGeometry(TILE * 0.98, TILE_H, TILE * 0.98);
const slabGeo = new THREE.BoxGeometry(TILE * 0.96, SLAB_H, TILE * 0.96);

/**
 * Builds and owns the 3D representation of one level: numbered clay tiles,
 * painted cubes/slabs/props, pop-in and reveal animations. Game logic lives
 * in LevelController; this class only knows how things look.
 */
export class LevelScene {
  readonly scene = new THREE.Scene();
  readonly mats = new NumberMaterials();
  readonly tilesByLayer: Tile[][] = [];
  private tileByKey = new Map<string, Tile>();
  private propByNum: Map<number, PropId>;

  constructor(private parsed: ParsedLevel) {
    this.scene.background = new THREE.Color(BG_LEVEL);
    addDefaultLights(this.scene);
    this.propByNum = new Map(parsed.def.palette.map((p) => [p.num, p.prop]));

    // pedestal under the garden
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(parsed.width * TILE + 0.7, 0.34, parsed.height * TILE + 0.7),
      mat(0xe7dfcc),
    );
    base.position.y = -0.17;
    this.scene.add(base);

    for (let i = 0; i < parsed.layers.length; i++) this.tilesByLayer.push([]);
    this.buildLayer(0, false);
  }

  center(): THREE.Vector3 {
    return new THREE.Vector3(0, TILE_H, 0);
  }

  radius(): number {
    const { width, height } = this.parsed;
    return (Math.hypot(width, height) * TILE) / 2 + 1;
  }

  tile(layer: number, row: number, col: number): Tile | undefined {
    return this.tileByKey.get(cellKey(layer, row, col));
  }

  /** world x/z of a cell center */
  private cellPos(row: number, col: number): { x: number; z: number } {
    return {
      x: (col - (this.parsed.width - 1) / 2) * TILE,
      z: (row - (this.parsed.height - 1) / 2) * TILE,
    };
  }

  /** rest height (center y) of a clay tile on the given layer */
  private clayY(layer: number): number {
    if (layer === 0) return TILE_H / 2;
    return TILE_H + 0.3 + (layer - 1) * MINI_GAP;
  }

  /** top-face world position of a tile (for projecting to screen in tests) */
  tileWorldPos(layer: number, row: number, col: number): THREE.Vector3 {
    const { x, z } = this.cellPos(row, col);
    const y = this.clayY(layer) + (layer === 0 ? TILE_H / 2 : (TILE_H / 2) * MINI_SCALE);
    return new THREE.Vector3(x, y, z);
  }

  /** create the clay tiles of a layer; optionally drop them in with a cascade */
  buildLayer(layer: number, animate: boolean): number {
    const cells = this.parsed.layers[layer].cells;
    let maxDelay = 0;
    for (const cell of cells) {
      const clay = new THREE.Mesh(cubeGeo, this.mats.materialsFor(cell.num));
      const { x, z } = this.cellPos(cell.row, cell.col);
      const y = this.clayY(layer);
      clay.position.set(x, y, z);
      if (layer > 0) clay.scale.setScalar(MINI_SCALE);
      clay.userData = { layer: cell.layer, row: cell.row, col: cell.col, num: cell.num };
      this.scene.add(clay);
      const tile: Tile = { cell, clay, painted: false };
      this.tilesByLayer[layer].push(tile);
      this.tileByKey.set(cellKey(cell.layer, cell.row, cell.col), tile);

      if (animate) {
        const dist = Math.hypot(cell.row - this.parsed.height / 2, cell.col - this.parsed.width / 2);
        const delay = dist * REVEAL_STAGGER_MS;
        maxDelay = Math.max(maxDelay, delay);
        clay.position.y = y + 3;
        clay.visible = false;
        tweens.add({
          dur: REVEAL_DROP_MS,
          delay,
          ease: easeOutBounce,
          update: (t) => {
            clay.visible = true;
            clay.position.y = y + 3 * (1 - t);
          },
        });
      }
    }
    return animate ? maxDelay + REVEAL_DROP_MS : 0;
  }

  /** swap a tile to its painted form; returns nothing, purely visual */
  paintTile(tile: Tile, animate: boolean): void {
    tile.painted = true;
    const { cell, clay } = tile;
    const spec = propFor(this.propByNum.get(cell.num)!);
    const { x, z } = this.cellPos(cell.row, cell.col);

    if (cell.layer === 0) {
      // ground: cube becomes terrain-colored (plus a prop on top if any)
      clay.material = mat(spec.base ?? spec.color);
      if (animate) pop(clay, 1);
    } else {
      this.scene.remove(clay);
      if (spec.build) {
        const prop = spec.build();
        if (spec.randomYaw) prop.rotation.y = (Math.PI / 2) * Math.floor(rand01(cell) * 4);
        this.orientFence(cell, prop);
        prop.position.set(x, this.groundTop(cell), z);
        this.scene.add(prop);
        if (animate) popGroup(prop);
      } else {
        // flat terrain on an upper layer -> thin slab
        const slab = new THREE.Mesh(slabGeo, mat(spec.color));
        slab.position.set(x, this.groundTop(cell) + SLAB_H / 2, z);
        this.scene.add(slab);
        if (animate) pop(slab, 1);
      }
    }
  }

  /** height of whatever surface this upper-layer cell's prop stands on */
  private groundTop(cell: ParsedCell): number {
    let y = TILE_H;
    for (let l = 1; l < cell.layer; l++) {
      const below = this.parsed.layers[l].cells.find((c) => c.row === cell.row && c.col === cell.col);
      if (below && !propFor(this.propByNum.get(below.num)!).build) y += SLAB_H;
    }
    return y;
  }

  /** align fences with same-numbered neighbors so rows connect */
  private orientFence(cell: ParsedCell, prop: THREE.Group): void {
    if (this.propByNum.get(cell.num) !== 'fence') return;
    const cells = this.parsed.layers[cell.layer].cells;
    const vertical = cells.some(
      (c) => c.col === cell.col && Math.abs(c.row - cell.row) === 1 && c.num === cell.num,
    );
    prop.rotation.y = vertical ? Math.PI / 2 : 0;
  }

  /** gentle "not this one" shake */
  wiggle(tile: Tile): void {
    const clay = tile.clay;
    const baseX = clay.rotation.x;
    tweens.add({
      dur: WIGGLE_MS,
      update: (t) => {
        clay.rotation.x = baseX + Math.sin(t * Math.PI * 4) * 0.09 * (1 - t);
      },
      done: () => {
        clay.rotation.x = baseX;
      },
    });
  }

  setSelectedNumber(num: number | null): void {
    this.mats.setSelected(num);
  }

  /** raycast targets: unpainted clay tiles of the active layer */
  activeTargets(layer: number): THREE.Object3D[] {
    return this.tilesByLayer[layer].filter((t) => !t.painted).map((t) => t.clay);
  }

  dispose(): void {
    this.mats.dispose();
  }
}

/** deterministic pseudo-random in [0,1) from a cell (stable across resume) */
function rand01(cell: ParsedCell): number {
  const n = Math.sin(cell.row * 127.1 + cell.col * 311.7 + cell.layer * 74.7) * 43758.5453;
  return n - Math.floor(n);
}

function pop(mesh: THREE.Object3D, to: number): void {
  const sx = mesh.scale.x;
  mesh.scale.setScalar(0.01);
  tweens.add({
    dur: POP_MS,
    ease: easeOutBack,
    update: (t) => mesh.scale.setScalar(0.01 + (sx * to - 0.01) * t),
  });
}

function popGroup(g: THREE.Group): void {
  g.scale.setScalar(0.01);
  tweens.add({
    dur: POP_MS + 80,
    ease: easeOutBack,
    update: (t) => g.scale.setScalar(0.01 + 0.99 * t),
  });
  const y = g.position.y;
  tweens.add({
    dur: POP_MS,
    ease: easeOutCubic,
    update: (t) => {
      g.position.y = y + Math.sin(t * Math.PI) * 0.12;
    },
  });
}
