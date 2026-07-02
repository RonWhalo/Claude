import type * as THREE from 'three';
import { Game } from './game';
import { tweens } from './engine/tween';
import { cellKey } from './types';
import './ui/styles.css';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const uiRoot = document.getElementById('ui') as HTMLElement;

const game = new Game(canvas, uiRoot);

/**
 * Test hook: raycast-driven games are untestable by CSS selector, so tests
 * project tile positions to screen coordinates and click the real canvas.
 */
const hook = {
  get state() {
    return game.state;
  },
  game,
  loadLevel(id: string) {
    game.toLevel(id);
  },
  toMap() {
    game.toMap();
  },
  selectPalette(num: number) {
    game.controller?.select(num);
  },
  /** client-pixel position of a tile's top face, or null if not built yet */
  getTileScreenPos(layer: number, row: number, col: number): { x: number; y: number } | null {
    if (!game.levelScene?.tile(layer, row, col)) return null;
    return project(game.levelScene.tileWorldPos(layer, row, col));
  },
  /**
   * Dispatch a real pointerdown on the canvas at the tile's projected
   * position (same raycast path as user input, but immune to the HUD
   * overlapping edge tiles — used by the bulk level-completion test).
   */
  tapTile(layer: number, row: number, col: number): boolean {
    const pos = this.getTileScreenPos(layer, row, col);
    if (!pos) return false;
    canvas.dispatchEvent(
      new PointerEvent('pointerdown', { clientX: pos.x, clientY: pos.y, bubbles: true }),
    );
    window.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
    return true;
  },
  getPlotScreenPos(index: number): { x: number; y: number } | null {
    if (!game.mapScene) return null;
    return project(game.mapScene.plotWorldPos(index));
  },
  snapshot() {
    const ctl = game.controller;
    const level = game.currentLevel;
    const painted = new Set(ctl?.paintedKeys() ?? []);
    const cells =
      level && game.levelScene
        ? level.layers.flatMap((layer) =>
            layer.cells.map((c) => ({
              layer: c.layer,
              row: c.row,
              col: c.col,
              num: c.num,
              painted: painted.has(cellKey(c.layer, c.row, c.col)),
              revealed: game.levelScene!.tile(c.layer, c.row, c.col) !== undefined,
            })),
          )
        : [];
    return {
      state: game.state,
      levelId: level?.def.id ?? null,
      activeLayer: ctl?.activeLayer ?? null,
      selected: ctl?.selected ?? null,
      entries: ctl?.entries() ?? [],
      cells,
      completedLevels: [...game.save.completedLevels],
    };
  },
  setFastMode(on: boolean) {
    tweens.timeScale = on ? 60 : 1;
  },
  resetSave() {
    game.resetSave();
  },
};

function project(world: THREE.Vector3): { x: number; y: number } {
  const v = world.clone().project(game.rig.camera);
  const r = canvas.getBoundingClientRect();
  return {
    x: r.left + ((v.x + 1) / 2) * r.width,
    y: r.top + ((-v.y + 1) / 2) * r.height,
  };
}

declare global {
  interface Window {
    __game: typeof hook;
  }
}

window.__game = hook;
