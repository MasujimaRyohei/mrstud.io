const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch();
  const dir = __dirname;
  const sizes = { x: [1500, 500], youtube: [2560, 1440], facebook: [1640, 624] };
  for (const [k, [w, h]] of Object.entries(sizes)) {
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    await p.goto('file://' + path.join(dir, 'cover.html') + '?preset=' + k);
    await p.waitForSelector('body[data-ready="1"]', { timeout: 20000 });
    await p.locator('#c').screenshot({ path: `${dir}/vgmsc-cover-${k}-${w}x${h}.png` });
    await p.close();
  }
  await b.close();
})();
