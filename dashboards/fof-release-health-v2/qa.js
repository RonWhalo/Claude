const { chromium } = require('playwright');
const path = require('path');

(async () => {
  const dir = __dirname;
  const url = 'file://' + path.join(dir, 'index.html');
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome' });
  const errors = [];

  async function shot(name, opts = {}) {
    const ctx = await browser.newContext({
      viewport: opts.viewport || { width: 1280, height: 900 },
      colorScheme: opts.colorScheme || 'light',
    });
    const page = await ctx.newPage();
    page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(`[${name}] console.${m.type()}: ${m.text()}`); });
    page.on('pageerror', e => errors.push(`[${name}] pageerror: ${e.message}`));
    await page.goto(url);
    await page.waitForTimeout(300);
    if (opts.act) await opts.act(page);
    await page.waitForTimeout(200);
    await page.screenshot({ path: path.join(dir, name + '.png'), fullPage: true });
    await ctx.close();
    console.log('shot:', name);
  }

  await shot('light-30d');
  await shot('dark-30d', { colorScheme: 'dark' });
  await shot('light-7d-ios', { act: async p => {
    await p.click('button.seg[data-days="7"]');
    await p.selectOption('#platformSel', 'ios');
    await p.locator('details.tblview').first().click();
  }});
  await shot('mobile', { viewport: { width: 390, height: 844 } });
  await shot('tooltip', { act: async p => {
    const box = await p.locator('[data-metric-id="adoption_by_version"] [data-chart] svg').boundingBox();
    await p.mouse.move(box.x + box.width * 0.6, box.y + box.height * 0.5);
    await p.waitForTimeout(150);
  }});

  console.log(errors.length ? 'ERRORS:\n' + errors.join('\n') : 'NO console/page errors');
  await browser.close();
})();
