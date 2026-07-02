import type { EntryState } from '../level/levelController';
import { PROPS } from '../props/props';
import type { LevelDef } from '../types';

function colorHex(c: number): string {
  return `#${c.toString(16).padStart(6, '0')}`;
}

export interface LevelHudCallbacks {
  onSelect(num: number): void;
  onBack(): void;
}

/**
 * DOM overlay: top bar (back / title / mute) + bottom palette bar.
 * The overlay root ignores pointer events; buttons re-enable them, so
 * canvas taps pass through everywhere else.
 */
export class Hud {
  private root: HTMLElement;
  private buttons = new Map<number, HTMLButtonElement>();

  constructor(
    root: HTMLElement,
    private onMuteToggle: () => boolean,
  ) {
    this.root = root;
  }

  showMap(muted: boolean): void {
    this.root.innerHTML = '';
    this.buttons.clear();
    const top = document.createElement('div');
    top.className = 'hud-top';
    top.innerHTML = `<div class="spacer"></div><div class="title-card"><h1>Color Garden</h1><p>tap a garden to play</p></div>`;
    top.appendChild(this.makeMuteButton(muted));
    this.root.appendChild(top);
  }

  showLevel(def: LevelDef, muted: boolean, cb: LevelHudCallbacks): void {
    this.root.innerHTML = '';
    this.buttons.clear();

    const top = document.createElement('div');
    top.className = 'hud-top';
    const back = document.createElement('button');
    back.className = 'icon-btn';
    back.id = 'btn-back';
    back.textContent = '←';
    back.addEventListener('click', cb.onBack);
    const title = document.createElement('div');
    title.className = 'title-card';
    title.innerHTML = `<h1>${def.name}</h1>`;
    top.append(back, title, this.makeMuteButton(muted));
    this.root.appendChild(top);

    const bar = document.createElement('div');
    bar.className = 'palette';
    bar.id = 'palette';
    for (const entry of def.palette) {
      const spec = PROPS[entry.prop];
      const btn = document.createElement('button');
      btn.className = 'swatch';
      btn.dataset.num = String(entry.num);
      btn.style.setProperty('--swatch', colorHex(spec.color));
      btn.innerHTML = `
        <span class="num">${entry.num}</span>
        <span class="count"></span>
        <span class="check">✓</span>
      `;
      btn.title = spec.label;
      btn.addEventListener('click', () => cb.onSelect(entry.num));
      bar.appendChild(btn);
      this.buttons.set(entry.num, btn);
    }
    this.root.appendChild(bar);
  }

  updatePalette(entries: EntryState[], selected: number | null): void {
    for (const e of entries) {
      const btn = this.buttons.get(e.num);
      if (!btn) continue;
      btn.classList.toggle('selected', e.num === selected);
      btn.classList.toggle('done', e.done);
      btn.classList.toggle('waiting', !e.done && e.remaining === 0);
      const count = btn.querySelector<HTMLElement>('.count')!;
      count.textContent = e.done ? '' : String(e.remaining);
    }
  }

  showCelebration(levelName: string, onContinue: () => void): void {
    const panel = document.createElement('div');
    panel.className = 'celebrate';
    panel.innerHTML = `
      <div class="celebrate-card">
        <h2>Garden Complete!</h2>
        <p>${levelName} is in full bloom</p>
        <button id="btn-continue">Continue</button>
      </div>
    `;
    panel.querySelector('#btn-continue')!.addEventListener('click', onContinue);
    this.root.appendChild(panel);
  }

  private makeMuteButton(muted: boolean): HTMLButtonElement {
    const btn = document.createElement('button');
    btn.className = 'icon-btn';
    btn.id = 'btn-mute';
    btn.textContent = muted ? '🔇' : '🔊';
    btn.addEventListener('click', () => {
      btn.textContent = this.onMuteToggle() ? '🔇' : '🔊';
    });
    return btn;
  }
}
