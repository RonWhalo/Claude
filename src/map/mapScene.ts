import * as THREE from 'three';
import { BG_MAP } from '../constants';
import { makeLabelTexture } from '../engine/numberTexture';
import { addDefaultLights } from '../engine/renderer';
import {
  makeBush,
  makeDuck,
  makeFlower,
  makeHouse,
  makeLily,
  makePine,
  makeRock,
  makeSunflower,
  makeTree,
  mat,
} from '../props/builders';
import type { ParsedLevel } from '../types';

export type PlotState = 'completed' | 'unlocked' | 'locked';

interface Plot {
  levelId: string;
  state: PlotState;
  hit: THREE.Mesh;
  pulse?: THREE.Object3D;
}

const PLOT_POS: Array<[number, number]> = [
  [-4.4, 2.6],
  [-1.6, 1.1],
  [1.2, 2.4],
  [3.9, 0.9],
  [1.6, -1.6],
];

/** mini diorama recipes per level index (reuses the prop builders) */
const DIORAMAS: Array<Array<() => THREE.Group>> = [
  [makeTree, makeFlower],
  [makeSunflower, makeBush, makeFlower],
  [makeDuck, makeLily],
  [makeHouse, makePine],
  [makeHouse, makeTree, makeRock],
];

/**
 * The garden-city progression screen: five plots along a winding path.
 * Completed plots show a mini garden, the next level shows a pulsing sign,
 * locked plots are gray mounds.
 */
export class MapScene {
  readonly scene = new THREE.Scene();
  private plots: Plot[] = [];
  private clouds: THREE.Group[] = [];
  private time = 0;

  constructor(levels: ParsedLevel[], completed: Set<string>) {
    this.scene.background = new THREE.Color(BG_MAP);
    addDefaultLights(this.scene);

    const ground = new THREE.Mesh(new THREE.BoxGeometry(15, 0.4, 10.5), mat(0xa9d18b));
    ground.position.y = -0.2;
    this.scene.add(ground);

    // path dots between plots
    for (let i = 0; i < PLOT_POS.length - 1; i++) {
      const [x1, z1] = PLOT_POS[i];
      const [x2, z2] = PLOT_POS[i + 1];
      for (let s = 1; s <= 3; s++) {
        const t = s / 4;
        const dot = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.08, 10), mat(0xe0bd85));
        dot.position.set(x1 + (x2 - x1) * t, 0.04, z1 + (z2 - z1) * t);
        this.scene.add(dot);
      }
    }

    // decorative fringe
    const fringe: Array<[() => THREE.Group, number, number]> = [
      [makeTree, -6.6, -3.8],
      [makePine, 6.5, -4.0],
      [makeBush, -6.8, 4.0],
      [makeFlower, 6.4, 4.2],
      [makePine, -6.9, 0.2],
      [makeTree, 6.8, -1.4],
      [makeFlower, -3.9, -4.2],
      [makeBush, 3.4, 4.3],
    ];
    for (const [build, x, z] of fringe) {
      const g = build();
      g.position.set(x, 0, z);
      this.scene.add(g);
    }

    levels.forEach((lv, i) => {
      const unlockedIndex = levels.findIndex((l) => !completed.has(l.def.id));
      const state: PlotState = completed.has(lv.def.id)
        ? 'completed'
        : i === (unlockedIndex === -1 ? -1 : unlockedIndex)
          ? 'unlocked'
          : 'locked';
      this.plots.push(this.buildPlot(lv.def.id, i, state));
    });

    // drifting clouds
    for (let i = 0; i < 3; i++) {
      const cloud = new THREE.Group();
      for (const [dx, dz, r] of [
        [0, 0, 0.5],
        [0.5, 0.1, 0.36],
        [-0.5, -0.05, 0.4],
      ]) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 9, 7), mat(0xffffff));
        puff.scale.y = 0.55;
        puff.position.set(dx, 0, dz);
        cloud.add(puff);
      }
      cloud.position.set(-8 + i * 6, 4.4 + i * 0.5, -3 + i * 1.6);
      this.clouds.push(cloud);
      this.scene.add(cloud);
    }
  }

  private buildPlot(levelId: string, index: number, state: PlotState): Plot {
    const [x, z] = PLOT_POS[index];
    const group = new THREE.Group();
    group.position.set(x, 0, z);

    const pedestal = new THREE.Mesh(
      new THREE.BoxGeometry(1.9, 0.36, 1.9),
      mat(state === 'locked' ? 0xc4c4bc : 0xe9e1cd),
    );
    pedestal.position.y = 0.18;
    group.add(pedestal);

    // number sign on the front face
    const label = new THREE.Mesh(
      new THREE.PlaneGeometry(0.5, 0.5),
      new THREE.MeshBasicMaterial({
        map: makeLabelTexture(String(index + 1), state === 'locked' ? '#9c9c94' : '#f7f0de', '#5e5340'),
      }),
    );
    label.position.set(0, 0.19, 0.956);
    group.add(label);

    let pulse: THREE.Object3D | undefined;

    if (state === 'completed') {
      const top = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.12, 1.7), mat(0x8ccb60));
      top.position.y = 0.42;
      group.add(top);
      const recipe = DIORAMAS[index % DIORAMAS.length];
      recipe.forEach((build, i) => {
        const p = build();
        const a = (i / recipe.length) * Math.PI * 2 + 0.7;
        p.scale.setScalar(0.62);
        p.position.set(Math.cos(a) * 0.42, 0.48, Math.sin(a) * 0.42);
        group.add(p);
      });
    } else if (state === 'unlocked') {
      const top = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.12, 1.7), mat(0xd9c9a3));
      top.position.y = 0.42;
      group.add(top);
      const sign = new THREE.Group();
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.7, 0.09), mat(0x8d6748));
      post.position.y = 0.35;
      const panel = new THREE.Mesh(
        new THREE.BoxGeometry(0.62, 0.42, 0.07),
        new THREE.MeshBasicMaterial({ map: makeLabelTexture('!', '#ffd54f', '#7a5a12') }),
      );
      panel.position.y = 0.72;
      sign.add(post, panel);
      sign.position.y = 0.48;
      group.add(sign);
      pulse = sign;
    } else {
      const mound = new THREE.Mesh(new THREE.SphereGeometry(0.62, 12, 9), mat(0xb9b9b0));
      mound.scale.y = 0.62;
      mound.position.y = 0.4;
      group.add(mound);
      const lockBody = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.24, 0.14), mat(0x8b8b83));
      lockBody.position.y = 0.92;
      const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.035, 8, 14, Math.PI), mat(0x77776f));
      shackle.position.y = 1.05;
      group.add(lockBody, shackle);
    }

    // generous invisible hit box over the whole plot
    const hit = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 1.6, 2.1),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
    );
    hit.position.y = 0.8;
    hit.userData = { levelId, state, plotIndex: index };
    group.add(hit);

    this.scene.add(group);
    return { levelId, state, hit, pulse };
  }

  targets(): THREE.Object3D[] {
    return this.plots.map((p) => p.hit);
  }

  plotWorldPos(index: number): THREE.Vector3 {
    const [x, z] = PLOT_POS[index];
    return new THREE.Vector3(x, 0.5, z);
  }

  center(): THREE.Vector3 {
    return new THREE.Vector3(0, 0.6, 0);
  }

  radius(): number {
    return 6.4;
  }

  update(dtMs: number): void {
    this.time += dtMs / 1000;
    for (const p of this.plots) {
      if (p.pulse) {
        const s = 1 + Math.sin(this.time * 3.2) * 0.07;
        p.pulse.scale.setScalar(s);
      }
    }
    this.clouds.forEach((c, i) => {
      c.position.x += (0.12 + i * 0.05) * (dtMs / 1000);
      if (c.position.x > 9) c.position.x = -9;
    });
  }
}
