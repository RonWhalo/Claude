import * as THREE from 'three';
import { SoundManager } from './audio/sound';
import { InputManager } from './engine/input';
import { addDefaultLights, Rig } from './engine/renderer';
import { easeInOutSine, tweens } from './engine/tween';
import { LevelController } from './level/levelController';
import { LevelScene } from './level/levelScene';
import { LEVELS } from './level/levels';
import { MapScene } from './map/mapScene';
import { PROPS } from './props/props';
import { clearSave, loadSave, writeSave } from './save/save';
import type { GameState, ParsedLevel } from './types';
import { Confetti } from './ui/celebration';
import { Hud } from './ui/hud';

const ORBIT_MS = 4200;

export class Game {
  state: GameState = 'boot';
  readonly levels: ParsedLevel[] = LEVELS;
  readonly rig: Rig;
  readonly input: InputManager;
  readonly hud: Hud;
  readonly sound: SoundManager;

  save = loadSave();

  levelScene: LevelScene | null = null;
  controller: LevelController | null = null;
  mapScene: MapScene | null = null;
  private activeLevel: ParsedLevel | null = null;
  private confetti: Confetti | null = null;
  private scene: THREE.Scene;
  private lastTime = 0;
  private saveTimer: number | null = null;

  constructor(canvas: HTMLCanvasElement, uiRoot: HTMLElement) {
    this.rig = new Rig(canvas);
    this.input = new InputManager(canvas, () => this.rig.camera);
    this.sound = new SoundManager(this.save.settings.muted);
    this.hud = new Hud(uiRoot, () => {
      const muted = !this.sound.isMuted();
      this.sound.setMuted(muted);
      this.save.settings.muted = muted;
      writeSave(this.save);
      return muted;
    });

    // placeholder scene until the first screen mounts
    this.scene = new THREE.Scene();
    addDefaultLights(this.scene);

    this.toMap();
    requestAnimationFrame((t) => this.loop(t));
  }

  private loop(time: number): void {
    const dt = this.lastTime === 0 ? 16 : Math.min(time - this.lastTime, 100);
    this.lastTime = time;
    tweens.update(dt);
    this.mapScene?.update(dt);
    if (this.confetti) {
      this.confetti.update(dt * tweens.timeScale);
      if (this.confetti.done) {
        this.confetti.dispose();
        this.confetti = null;
      }
    }
    this.rig.renderer.render(this.scene, this.rig.camera);
    requestAnimationFrame((t) => this.loop(t));
  }

  toMap(): void {
    this.disposeLevel();
    this.state = 'map';
    this.mapScene = new MapScene(this.levels, new Set(this.save.completedLevels));
    this.scene = this.mapScene.scene;
    this.rig.frame(this.mapScene.center(), this.mapScene.radius());
    this.hud.showMap(this.sound.isMuted());
    this.input.enabled = true;
    this.input.targets = this.mapScene.targets();
    this.input.onHit = (obj, drag) => {
      if (drag || this.state !== 'map') return;
      const { levelId, state } = obj.userData as { levelId: string; state: string };
      if (state === 'locked') {
        this.sound.wrong();
        return;
      }
      this.sound.pop();
      this.toLevel(levelId);
    };
  }

  toLevel(levelId: string): void {
    const parsed = this.levels.find((l) => l.def.id === levelId);
    if (!parsed) return;
    this.disposeLevel();
    this.mapScene = null;
    this.state = 'level';
    this.activeLevel = parsed;

    const scene = new LevelScene(parsed);
    this.levelScene = scene;
    this.scene = scene.scene;
    this.rig.frame(scene.center(), scene.radius());

    this.hud.showLevel(parsed.def, this.sound.isMuted(), {
      onSelect: (num) => {
        this.sound.resetCombo();
        this.controller?.select(num);
      },
      onBack: () => {
        this.persistProgress(true);
        this.toMap();
      },
    });

    this.controller = new LevelController(parsed, scene, {
      onEntries: (entries, selected) => this.hud.updatePalette(entries, selected),
      onPaint: () => this.sound.pop(),
      onWrongTap: () => this.sound.wrong(),
      onEntryDone: () => this.sound.entryDone(),
      onLayerDone: () => this.sound.layerDone(),
      onLevelDone: () => this.celebrate(),
      onProgress: () => this.persistProgress(false),
      onTargets: (targets) => {
        this.input.targets = targets;
      },
    });
    this.input.enabled = true;
    this.input.onHit = (obj, drag) => this.controller?.tap(obj, drag);

    const resume = this.save.inProgress;
    if (resume && resume.levelId === levelId && resume.painted.length > 0) {
      this.controller.restore(resume.painted);
    }
  }

  private celebrate(): void {
    if (!this.activeLevel || !this.levelScene) return;
    this.state = 'celebration';
    this.input.enabled = false;

    const id = this.activeLevel.def.id;
    if (!this.save.completedLevels.includes(id)) this.save.completedLevels.push(id);
    this.save.inProgress = undefined;
    writeSave(this.save);

    this.sound.fanfare();
    const colors = this.activeLevel.def.palette.map((p) => PROPS[p.prop].color);
    this.confetti = new Confetti(colors, this.levelScene.center());
    this.scene.add(this.confetti.group);

    tweens.add({
      dur: ORBIT_MS,
      ease: easeInOutSine,
      update: (t) => this.rig.setOrbit(t * Math.PI * 2),
    });
    this.hud.showCelebration(this.activeLevel.def.name, () => this.toMap());
  }

  /** debounced mid-level progress save */
  private persistProgress(immediate: boolean): void {
    const write = () => {
      if (!this.controller || !this.activeLevel || this.state !== 'level') return;
      const painted = this.controller.paintedKeys();
      this.save.inProgress =
        painted.length > 0 ? { levelId: this.activeLevel.def.id, painted } : undefined;
      writeSave(this.save);
      this.saveTimer = null;
    };
    if (this.saveTimer !== null) window.clearTimeout(this.saveTimer);
    if (immediate) {
      write();
    } else {
      this.saveTimer = window.setTimeout(write, 400);
    }
  }

  private disposeLevel(): void {
    if (this.saveTimer !== null) {
      window.clearTimeout(this.saveTimer);
      this.saveTimer = null;
    }
    tweens.clear();
    this.confetti?.dispose();
    this.confetti = null;
    this.levelScene?.dispose();
    this.levelScene = null;
    this.controller = null;
    this.activeLevel = null;
    this.rig.setOrbit(0);
  }

  get currentLevel(): ParsedLevel | null {
    return this.activeLevel;
  }

  resetSave(): void {
    clearSave();
    this.save = loadSave();
    this.toMap();
  }
}
