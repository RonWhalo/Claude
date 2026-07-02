import { expect, test, type Page } from '@playwright/test';
import { LEVELS } from '../src/level/levels';

/**
 * The game is raycast-driven, so tests click real canvas coordinates
 * computed by the window.__game hook (projecting tile world positions
 * through the live camera) — exercising the actual input path.
 * (The Window.__game typing comes from src/main.ts's global declaration.)
 */

const pageErrors: string[] = [];

async function boot(page: Page): Promise<void> {
  pageErrors.length = 0;
  page.on('pageerror', (err) => pageErrors.push(String(err)));
  page.on('console', (msg) => {
    if (msg.type() === 'error') pageErrors.push(msg.text());
  });
  await page.goto('/');
  await page.waitForFunction(() => window.__game?.state === 'map');
}

async function snapshot(page: Page) {
  return page.evaluate(() => window.__game.snapshot());
}

/** paint every remaining tile of the current level (fast mode, synthetic taps) */
async function completeLevel(page: Page): Promise<void> {
  await page.evaluate(() => window.__game.setFastMode(true));
  for (let guard = 0; guard < 60; guard++) {
    const snap = await snapshot(page);
    if (snap.state !== 'level') break;
    const todo = snap.cells.filter(
      (c) => c.layer === snap.activeLayer && !c.painted && c.revealed,
    );
    if (todo.length === 0) {
      // waiting on a reveal cascade
      await page.waitForTimeout(100);
      continue;
    }
    const nums = [...new Set(todo.map((c) => c.num))];
    for (const num of nums) {
      await page.evaluate((n) => window.__game.selectPalette(n), num);
      await page.evaluate(
        (cells) => {
          for (const [l, r, c] of cells) window.__game.tapTile(l, r, c);
        },
        todo.filter((c) => c.num === num).map((c) => [c.layer, c.row, c.col] as const),
      );
    }
    await page.waitForTimeout(80);
  }
}

test.describe('Color Garden', () => {
  test('level data lint: all levels parse with sane palettes', () => {
    // importing LEVELS already throws on malformed data; verify counts too
    expect(LEVELS).toHaveLength(5);
    for (const lv of LEVELS) {
      expect(lv.width).toBeGreaterThan(0);
      for (const p of lv.def.palette) {
        expect(lv.counts.get(p.num) ?? 0).toBeGreaterThan(0);
      }
      for (const layer of lv.layers) {
        for (const c of layer.cells) {
          expect(c.row).toBeLessThan(lv.height);
          expect(c.col).toBeLessThan(lv.width);
        }
      }
    }
  });

  test('boots to map with no console errors', async ({ page }) => {
    await boot(page);
    await expect(page.locator('.title-card h1')).toHaveText('Color Garden');
    expect(pageErrors).toEqual([]);
  });

  test('locked plots refuse entry; plot 1 opens level 1', async ({ page }) => {
    await boot(page);
    await page.evaluate(() => window.__game.resetSave());
    await page.waitForFunction(() => window.__game.state === 'map');

    // plot 3 is locked
    const locked = await page.evaluate(() => window.__game.getPlotScreenPos(2));
    await page.mouse.click(locked!.x, locked!.y);
    expect(await page.evaluate(() => window.__game.state)).toBe('map');

    // plot 1 is unlocked
    const plot = await page.evaluate(() => window.__game.getPlotScreenPos(0));
    await page.mouse.click(plot!.x, plot!.y);
    await page.waitForFunction(() => window.__game.state === 'level');
    const snap = await snapshot(page);
    expect(snap.levelId).toBe('level1');

    // palette count for the selected entry matches the layer-0 tile data
    const layer0Grass = snap.cells.filter((c) => c.layer === 0 && c.num === 1).length;
    expect(snap.entries.find((e) => e.num === 1)!.remaining).toBe(layer0Grass);
    expect(pageErrors).toEqual([]);
  });

  test('correct tap paints and decrements; wrong tap does not', async ({ page }) => {
    await boot(page);
    await page.evaluate(() => {
      window.__game.resetSave();
      window.__game.loadLevel('level1');
    });
    await page.waitForFunction(() => window.__game.state === 'level');

    let snap = await snapshot(page);
    expect(snap.selected).toBe(1);
    const grassBefore = snap.entries.find((e) => e.num === 1)!.remaining;
    const waterBefore = snap.entries.find((e) => e.num === 2)!.remaining;

    // tap a grass tile via a real mouse click ((0,0) is grass in level1)
    const grassPos = await page.evaluate(() => window.__game.getTileScreenPos(0, 0, 0));
    await page.mouse.click(grassPos!.x, grassPos!.y);
    snap = await snapshot(page);
    expect(snap.entries.find((e) => e.num === 1)!.remaining).toBe(grassBefore - 1);
    expect(snap.cells.find((c) => c.layer === 0 && c.row === 0 && c.col === 0)!.painted).toBe(true);

    // tap a water tile while grass is selected: nothing paints
    const waterPos = await page.evaluate(() => window.__game.getTileScreenPos(0, 1, 2));
    await page.mouse.click(waterPos!.x, waterPos!.y);
    snap = await snapshot(page);
    expect(snap.cells.find((c) => c.layer === 0 && c.row === 1 && c.col === 2)!.painted).toBe(false);
    expect(snap.entries.find((e) => e.num === 2)!.remaining).toBe(waterBefore);
    expect(pageErrors).toEqual([]);
  });

  test('mid-level progress survives reload', async ({ page }) => {
    await boot(page);
    await page.evaluate(() => {
      window.__game.resetSave();
      window.__game.loadLevel('level1');
    });
    await page.waitForFunction(() => window.__game.state === 'level');

    for (const [r, c] of [
      [0, 0],
      [0, 1],
      [0, 2],
    ]) {
      const pos = await page.evaluate(
        ([rr, cc]) => window.__game.getTileScreenPos(0, rr, cc),
        [r, c] as const,
      );
      await page.mouse.click(pos!.x, pos!.y);
    }
    // wait out the debounced save
    await page.waitForTimeout(700);

    await page.reload();
    await page.waitForFunction(() => window.__game?.state === 'map');
    await page.evaluate(() => window.__game.loadLevel('level1'));
    await page.waitForFunction(() => window.__game.state === 'level');
    const snap = await snapshot(page);
    expect(snap.cells.filter((c) => c.painted)).toHaveLength(3);
    expect(pageErrors).toEqual([]);
  });

  test('full level completion: celebration, map unlock, persistence', async ({ page }) => {
    test.setTimeout(180_000);
    await boot(page);
    await page.evaluate(() => {
      window.__game.resetSave();
      window.__game.loadLevel('level1');
    });
    await page.waitForFunction(() => window.__game.state === 'level');

    await completeLevel(page);
    await page.waitForFunction(() => window.__game.state === 'celebration');
    await page.screenshot({ path: 'test-results/celebration.png' });

    await page.locator('#btn-continue').click();
    await page.waitForFunction(() => window.__game.state === 'map');
    const snap = await snapshot(page);
    expect(snap.completedLevels).toContain('level1');

    // level 2 now opens from its plot
    const plot2 = await page.evaluate(() => window.__game.getPlotScreenPos(1));
    await page.mouse.click(plot2!.x, plot2!.y);
    await page.waitForFunction(() => window.__game.state === 'level');
    expect((await snapshot(page)).levelId).toBe('level2');

    // completion persisted across reload
    await page.reload();
    await page.waitForFunction(() => window.__game?.state === 'map');
    expect((await snapshot(page)).completedLevels).toContain('level1');
    expect(pageErrors).toEqual([]);
  });

  test('every level is completable end-to-end', async ({ page }) => {
    test.setTimeout(300_000);
    await boot(page);
    await page.evaluate(() => window.__game.resetSave());
    for (const lv of LEVELS) {
      await page.evaluate((id) => window.__game.loadLevel(id), lv.def.id);
      await page.waitForFunction(() => window.__game.state === 'level');
      await completeLevel(page);
      await page.waitForFunction(() => window.__game.state === 'celebration');
      await page.locator('#btn-continue').click();
      await page.waitForFunction(() => window.__game.state === 'map');
    }
    const snap = await snapshot(page);
    expect(snap.completedLevels).toEqual(LEVELS.map((l) => l.def.id));
    await page.screenshot({ path: 'test-results/map-complete.png' });
    expect(pageErrors).toEqual([]);
  });

  test('screenshots: map and mid-level', async ({ page }) => {
    await boot(page);
    await page.evaluate(() => window.__game.resetSave());
    await page.waitForTimeout(400);
    await page.screenshot({ path: 'test-results/map.png' });

    await page.evaluate(() => window.__game.loadLevel('level1'));
    await page.waitForFunction(() => window.__game.state === 'level');
    for (const [r, c] of [
      [0, 1],
      [0, 2],
      [1, 0],
      [2, 0],
      [7, 6],
    ]) {
      const pos = await page.evaluate(
        ([rr, cc]) => window.__game.getTileScreenPos(0, rr, cc),
        [r, c] as const,
      );
      if (pos) await page.mouse.click(pos.x, pos.y);
    }
    await page.waitForTimeout(500);
    await page.screenshot({ path: 'test-results/level.png' });
    expect(pageErrors).toEqual([]);
  });
});
