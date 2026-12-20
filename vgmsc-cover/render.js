// Renders every page x preset to PNG: node vgmsc-cover/render.js [cover|residents]
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const only = process.argv[2];
  const b = await chromium.launch();
  const dir = __dirname;
  const pages = { cover: 'cover.html', residents: 'residents.html' };
  const sizes = { x: [1500, 500], youtube: [2560, 1440], facebook: [1640, 624] };
  for (const [name, file] of Object.entries(pages)) {
    if (only && only !== name) continue;
    for (const [k, [w, h]] of Object.entries(sizes)) {
      const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
      p.on('pageerror', e => console.error(name, k, e.message));
      await p.goto('file://' + path.join(dir, file) + '?preset=' + k);
      await p.waitForSelector('body[data-ready="1"]', { timeout: 20000 });
      await p.locator('#c').screenshot({ path: `${dir}/vgmsc-${name}-${k}-${w}x${h}.png` });
      await p.close();
    }
  }
  await b.close();
})();
