import * as THREE from 'three';

/**
 * Unified pointer handling: taps paint on pointerdown (snappy), and while
 * the pointer stays down every move raycasts again so matching tiles can be
 * drag-painted. The `drag` flag lets the game stay quiet about mismatches
 * swept over during a drag.
 */
export class InputManager {
  enabled = true;
  targets: THREE.Object3D[] = [];
  onHit: ((obj: THREE.Object3D, drag: boolean) => void) | null = null;

  private raycaster = new THREE.Raycaster();
  private ndc = new THREE.Vector2();
  private down = false;

  constructor(
    private canvas: HTMLCanvasElement,
    private getCamera: () => THREE.Camera,
  ) {
    canvas.addEventListener('pointerdown', (e) => {
      this.down = true;
      this.cast(e, false);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (this.down) this.cast(e, true);
    });
    const release = () => {
      this.down = false;
    };
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);
  }

  private cast(e: PointerEvent, drag: boolean): void {
    if (!this.enabled || !this.onHit || this.targets.length === 0) return;
    const r = this.canvas.getBoundingClientRect();
    this.ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    this.raycaster.setFromCamera(this.ndc, this.getCamera());
    const hits = this.raycaster.intersectObjects(this.targets, false);
    if (hits.length > 0) this.onHit(hits[0].object, drag);
  }
}
