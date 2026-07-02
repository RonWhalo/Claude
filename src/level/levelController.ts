import type * as THREE from 'three';
import { tweens } from '../engine/tween';
import type { ParsedLevel } from '../types';
import { cellKey } from '../types';
import type { LevelScene } from './levelScene';

export interface EntryState {
  num: number;
  /** unpainted tiles of this number in the active layer */
  remaining: number;
  /** unpainted tiles of this number in layers not yet revealed */
  upcoming: number;
  /** true once every tile of this number across all layers is painted */
  done: boolean;
}

export interface ControllerEvents {
  onEntries(entries: EntryState[], selected: number | null): void;
  onPaint(): void;
  onWrongTap(): void;
  onEntryDone(): void;
  onLayerDone(revealDurationMs: number): void;
  onLevelDone(): void;
  onProgress(paintedKeys: string[]): void;
  /** raycast target list changed */
  onTargets(targets: THREE.Object3D[]): void;
}

/**
 * All gameplay rules for one level: palette selection, painting, layer
 * progression, completion. Pure logic + calls into LevelScene for visuals.
 */
export class LevelController {
  selected: number | null = null;
  activeLayer = 0;
  locked = false;
  private painted = new Set<string>();

  constructor(
    private parsed: ParsedLevel,
    private scene: LevelScene,
    private events: ControllerEvents,
  ) {
    this.autoSelect();
    this.publish();
  }

  /** replay previously painted cells without animation (save resume) */
  restore(paintedKeys: string[]): void {
    const keys = new Set(paintedKeys);
    for (let layer = 0; layer < this.parsed.layers.length; layer++) {
      if (layer > 0 && this.layerComplete(layer - 1)) {
        this.activeLayer = layer;
        this.scene.buildLayer(layer, false);
      }
      for (const cell of this.parsed.layers[layer].cells) {
        const key = cellKey(cell.layer, cell.row, cell.col);
        if (!keys.has(key)) continue;
        const tile = this.scene.tile(cell.layer, cell.row, cell.col);
        if (tile && !tile.painted) {
          this.painted.add(key);
          this.scene.paintTile(tile, false);
        }
      }
    }
    this.autoSelect();
    this.publish();
  }

  select(num: number): void {
    const entry = this.entries().find((e) => e.num === num);
    if (!entry || entry.done || entry.remaining === 0) return;
    this.selected = num;
    this.publish();
  }

  /** called by InputManager with the hit clay tile */
  tap(obj: THREE.Object3D, drag: boolean): void {
    if (this.locked) return;
    const { layer, row, col, num } = obj.userData as {
      layer: number;
      row: number;
      col: number;
      num: number;
    };
    if (layer !== this.activeLayer) return;
    const tile = this.scene.tile(layer, row, col);
    if (!tile || tile.painted) return;

    if (num !== this.selected) {
      if (!drag) {
        this.scene.wiggle(tile);
        this.events.onWrongTap();
      }
      return;
    }

    this.painted.add(cellKey(layer, row, col));
    this.scene.paintTile(tile, true);
    this.events.onPaint();
    this.events.onProgress([...this.painted]);

    const entry = this.entries().find((e) => e.num === num)!;
    if (entry.remaining === 0) {
      if (entry.done) this.events.onEntryDone();
      this.autoSelect();
    }
    this.publish();

    if (this.layerComplete(this.activeLayer)) this.advanceLayer();
  }

  private advanceLayer(): void {
    if (this.activeLayer + 1 >= this.parsed.layers.length) {
      this.locked = true;
      this.events.onTargets([]);
      this.events.onLevelDone();
      return;
    }
    this.activeLayer += 1;
    this.locked = true;
    this.events.onTargets([]);
    const dur = this.scene.buildLayer(this.activeLayer, true);
    this.events.onLayerDone(dur);
    tweens.add({
      dur: Math.max(dur, 1),
      done: () => {
        this.locked = false;
        this.autoSelect();
        this.publish();
      },
    });
  }

  private layerComplete(layer: number): boolean {
    return this.parsed.layers[layer].cells.every((c) =>
      this.painted.has(cellKey(c.layer, c.row, c.col)),
    );
  }

  entries(): EntryState[] {
    return this.parsed.def.palette.map((p) => {
      let remaining = 0;
      let upcoming = 0;
      let unpaintedTotal = 0;
      for (let layer = 0; layer < this.parsed.layers.length; layer++) {
        for (const c of this.parsed.layers[layer].cells) {
          if (c.num !== p.num) continue;
          if (this.painted.has(cellKey(c.layer, c.row, c.col))) continue;
          unpaintedTotal += 1;
          if (layer === this.activeLayer) remaining += 1;
          else if (layer > this.activeLayer) upcoming += 1;
        }
      }
      return { num: p.num, remaining, upcoming, done: unpaintedTotal === 0 };
    });
  }

  paintedKeys(): string[] {
    return [...this.painted];
  }

  isComplete(): boolean {
    return this.parsed.layers.every((_, i) => this.layerComplete(i));
  }

  private autoSelect(): void {
    const entries = this.entries();
    const current = entries.find((e) => e.num === this.selected);
    if (current && current.remaining > 0) return;
    const next = entries.find((e) => e.remaining > 0);
    this.selected = next ? next.num : null;
  }

  private publish(): void {
    this.scene.setSelectedNumber(this.selected);
    this.events.onEntries(this.entries(), this.selected);
    if (!this.locked) this.events.onTargets(this.scene.activeTargets(this.activeLayer));
  }
}
