import * as THREE from 'three';

interface Particle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  rotVel: THREE.Vector3;
}

const confettiGeo = new THREE.PlaneGeometry(0.1, 0.16);

/** in-scene confetti burst; call update(dt) each frame until `done` */
export class Confetti {
  readonly group = new THREE.Group();
  done = false;
  private particles: Particle[] = [];
  private elapsed = 0;

  constructor(colors: number[], center: THREE.Vector3, count = 180) {
    for (let i = 0; i < count; i++) {
      const material = new THREE.MeshBasicMaterial({
        color: colors[i % colors.length],
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(confettiGeo, material);
      mesh.position.copy(center);
      mesh.position.y += 2.5;
      mesh.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
      const a = Math.random() * Math.PI * 2;
      const r = 1.5 + Math.random() * 3;
      this.particles.push({
        mesh,
        vel: new THREE.Vector3(Math.cos(a) * r, 4 + Math.random() * 4.5, Math.sin(a) * r),
        rotVel: new THREE.Vector3(Math.random() * 8 - 4, Math.random() * 8 - 4, Math.random() * 8 - 4),
      });
      this.group.add(mesh);
    }
  }

  update(dtMs: number): void {
    const dt = Math.min(dtMs, 50) / 1000;
    this.elapsed += dt;
    let alive = 0;
    for (const p of this.particles) {
      if (!p.mesh.visible) continue;
      p.vel.y -= 8.5 * dt;
      p.vel.multiplyScalar(1 - 0.6 * dt);
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.rotation.x += p.rotVel.x * dt;
      p.mesh.rotation.y += p.rotVel.y * dt;
      p.mesh.rotation.z += p.rotVel.z * dt;
      if (p.mesh.position.y < -2) {
        p.mesh.visible = false;
      } else {
        alive += 1;
      }
    }
    if (alive === 0 || this.elapsed > 8) this.done = true;
  }

  dispose(): void {
    for (const p of this.particles) (p.mesh.material as THREE.Material).dispose();
    this.group.removeFromParent();
  }
}
