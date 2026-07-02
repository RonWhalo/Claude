import * as THREE from 'three';
import { CLAY_TOP, CLAY_SELECTED_TOP, CLAY_SIDE } from '../constants';

function drawTop(num: number, selected: boolean): THREE.CanvasTexture {
  const S = 256;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = selected ? CLAY_SELECTED_TOP : CLAY_TOP;
  ctx.fillRect(0, 0, S, S);

  // soft inner bevel
  ctx.strokeStyle = 'rgba(0,0,0,0.07)';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, S - 10, S - 10);

  // number badge
  ctx.beginPath();
  ctx.arc(S / 2, S / 2, 86, 0, Math.PI * 2);
  ctx.fillStyle = selected ? '#ffd54f' : '#ffffff';
  ctx.fill();
  if (selected) {
    ctx.strokeStyle = '#f4a832';
    ctx.lineWidth = 8;
    ctx.stroke();
  }

  ctx.fillStyle = selected ? '#5b431a' : '#7a7264';
  ctx.font = 'bold 120px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(num), S / 2, S / 2 + 8);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

interface Entry {
  topMat: THREE.MeshLambertMaterial;
  normal: THREE.CanvasTexture;
  selected: THREE.CanvasTexture;
}

/**
 * One shared top material per palette number (all clay tiles showing "3"
 * share it), so highlighting the selected number is a single texture swap.
 */
export class NumberMaterials {
  readonly sideMat = new THREE.MeshLambertMaterial({ color: CLAY_SIDE });
  private entries = new Map<number, Entry>();

  private entry(num: number): Entry {
    let e = this.entries.get(num);
    if (!e) {
      const normal = drawTop(num, false);
      const selected = drawTop(num, true);
      e = { topMat: new THREE.MeshLambertMaterial({ map: normal }), normal, selected };
      this.entries.set(num, e);
    }
    return e;
  }

  /** box material array [+x, -x, +y (top), -y, +z, -z] for a clay tile */
  materialsFor(num: number): THREE.Material[] {
    const top = this.entry(num).topMat;
    const s = this.sideMat;
    return [s, s, top, s, s, s];
  }

  setSelected(num: number | null): void {
    for (const [n, e] of this.entries) {
      const tex = n === num ? e.selected : e.normal;
      if (e.topMat.map !== tex) {
        e.topMat.map = tex;
        e.topMat.needsUpdate = true;
      }
    }
  }

  dispose(): void {
    for (const e of this.entries.values()) {
      e.normal.dispose();
      e.selected.dispose();
      e.topMat.dispose();
    }
    this.entries.clear();
    this.sideMat.dispose();
  }
}

/** simple text texture used for map plot number signs */
export function makeLabelTexture(text: string, bg: string, fg: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = fg;
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 64, 70);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
