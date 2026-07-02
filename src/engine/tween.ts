export type Ease = (t: number) => number;

export const linear: Ease = (t) => t;
export const easeOutCubic: Ease = (t) => 1 - Math.pow(1 - t, 3);
export const easeInOutSine: Ease = (t) => -(Math.cos(Math.PI * t) - 1) / 2;
export const easeOutBack: Ease = (t) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};
export const easeOutBounce: Ease = (t) => {
  const n1 = 7.5625;
  const d1 = 2.75;
  if (t < 1 / d1) return n1 * t * t;
  if (t < 2 / d1) return n1 * (t -= 1.5 / d1) * t + 0.75;
  if (t < 2.5 / d1) return n1 * (t -= 2.25 / d1) * t + 0.9375;
  return n1 * (t -= 2.625 / d1) * t + 0.984375;
};

export interface TweenOpts {
  /** duration in ms */
  dur: number;
  delay?: number;
  ease?: Ease;
  /** receives eased progress in [0, 1]; guaranteed a final call with 1 */
  update?: (t: number) => void;
  done?: () => void;
}

interface Item extends TweenOpts {
  elapsed: number;
}

class TweenSystem {
  private items: Item[] = [];
  /** >1 speeds everything up (used by tests' fast mode) */
  timeScale = 1;

  add(opts: TweenOpts): void {
    this.items.push({ ...opts, elapsed: 0 });
  }

  /** convenience: fire a callback after ms (respects timeScale) */
  delay(ms: number, done: () => void): void {
    this.add({ dur: ms, done });
  }

  update(dtMs: number): void {
    const dt = dtMs * this.timeScale;
    // iterate over a snapshot so callbacks can add new tweens safely
    const active = this.items;
    this.items = [];
    const survivors: Item[] = [];
    for (const it of active) {
      it.elapsed += dt;
      const start = it.delay ?? 0;
      if (it.elapsed < start) {
        survivors.push(it);
        continue;
      }
      const t = Math.min(1, (it.elapsed - start) / it.dur);
      it.update?.((it.ease ?? linear)(t));
      if (t >= 1) {
        it.done?.();
      } else {
        survivors.push(it);
      }
    }
    this.items = survivors.concat(this.items);
  }

  clear(): void {
    this.items = [];
  }
}

export const tweens = new TweenSystem();
