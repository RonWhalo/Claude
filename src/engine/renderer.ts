import * as THREE from 'three';

const CAM_DIST = 60;
/** vertical component of the iso view direction (before normalize) */
const CAM_LIFT = 0.92;
const FIT_MARGIN = 1.14;

/**
 * Owns the WebGL renderer and a fixed orthographic isometric camera rig.
 * `frame()` points the rig at a bounding sphere and zooms to fit it;
 * `setOrbit()` swings the camera around the target (celebration orbit).
 */
export class Rig {
  readonly renderer: THREE.WebGLRenderer;
  readonly camera: THREE.OrthographicCamera;

  private center = new THREE.Vector3();
  private radius = 6;
  private theta = Math.PI / 4;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 300);
    window.addEventListener('resize', () => this.apply());
    this.apply();
  }

  frame(center: THREE.Vector3, radius: number): void {
    this.center.copy(center);
    this.radius = Math.max(radius, 0.1);
    this.theta = Math.PI / 4;
    this.apply();
  }

  /** rotate the view around the framed center; angle is added to the default */
  setOrbit(angle: number): void {
    this.theta = Math.PI / 4 + angle;
    this.placeCamera();
  }

  private placeCamera(): void {
    const dir = new THREE.Vector3(Math.cos(this.theta), CAM_LIFT, Math.sin(this.theta)).normalize();
    this.camera.position.copy(this.center).addScaledVector(dir, CAM_DIST);
    this.camera.lookAt(this.center);
  }

  private apply(): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer.setSize(w, h, false);
    const aspect = w / h;
    const r = this.radius * FIT_MARGIN;
    const halfH = Math.max(r, r / aspect);
    const halfW = halfH * aspect;
    this.camera.left = -halfW;
    this.camera.right = halfW;
    this.camera.top = halfH;
    this.camera.bottom = -halfH;
    this.camera.updateProjectionMatrix();
    this.placeCamera();
  }
}

/** soft two-source lighting shared by all scenes (no shadow maps) */
export function addDefaultLights(scene: THREE.Scene): void {
  const hemi = new THREE.HemisphereLight(0xffffff, 0xb9c79a, 1.15);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff3dd, 1.4);
  sun.position.set(6, 12, 4);
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0xdfeaff, 0.35);
  fill.position.set(-5, 6, -6);
  scene.add(fill);
}
