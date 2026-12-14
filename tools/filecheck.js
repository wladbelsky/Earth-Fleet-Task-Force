// Does the wallpaper get its maps when it is opened from a file (file://, as Wallpaper Engine opens it: no web server)?
//   node tools/filecheck.js            (in Docker: powershell -ExecutionPolicy Bypass -File tools/filecheck.ps1)
// Runs the page from the disk in Chromium under a browser's strict rules for files (no --allow-file-access-from-files:
// whether Wallpaper Engine's own browser is that strict is not known, so the wallpaper must not need more) and reports
// what maps came, whether their pictures are the page's own (readable: such a picture may go into a texture), and what
// the console said: WebGL 2 on the low and the high preset (the 8k maps), WebGPU, and the showroom.
const path = require('path'),
  { chromium } = require('@playwright/test');
const url = 'file://' + path.join(__dirname, '..', 'index.html').split(path.sep).join('/');
const GL = [
  '--use-angle=swiftshader',
  '--enable-unsafe-swiftshader',
  '--ignore-gpu-blocklist',
  '--enable-unsafe-webgpu',
  '--use-webgpu-adapter=swiftshader'
];
(async () => {
  let bad = 0;
  for (const [name, args, query] of [
    ['file://, strict, WebGL 2, low', [], '?gl=webgl2&loc=earth&maps=full&q=low'],
    ['file://, strict, WebGL 2, high (8k)', [], '?gl=webgl2&loc=earth&maps=full&q=high'],
    ['file://, strict, WebGPU, low', [], '?loc=earth&maps=full&q=low'],
    ['file://, strict, the showroom', [], null]
  ]) {
    const b = await chromium.launch({ args: [...GL, ...args] }),
      page = await b.newPage({ viewport: { width: 640, height: 360 } }),
      log = [];
    page.on('console', m => {
      if (m.type() === 'error' || m.type() === 'warning') log.push(m.type() + ': ' + m.text().slice(0, 160));
    });
    page.on('pageerror', e => log.push('pageerror: ' + String(e).slice(0, 160)));
    if (query === null) {
      // the showroom has no maps: it must simply come up
      await page.goto(url.replace('index.html', 'showroom.html') + '?gl=webgl2');
      let ok = true;
      try {
        await page.waitForFunction(() => typeof shadersAll !== 'undefined' && shadersAll, null, { timeout: 120000 });
      } catch (e) {
        ok = false;
      }
      const errs = log.filter(l => !/GPU stall|Automatic fallback|GroupMarkerNotSet/.test(l));
      console.log(
        `\n== ${name}\n${ok ? 'came up' : 'DID NOT COME UP'}, ${errs.length} console messages` +
          (errs.length ? ':\n  ' + errs.slice(0, 6).join('\n  ') : '')
      );
      if (!ok || errs.length) bad++;
      await b.close();
      continue;
    }
    await page.goto(url + query);
    let r;
    try {
      await page.waitForFunction(() => typeof shadersAll !== 'undefined' && shadersAll, null, { timeout: 120000 });
      await page.evaluate(() => {
        for (let i = 0; i < 40; i++) step(0.05);
        renderFrame();
      }); // a frame drawn: the textures go to the card here
      await page.waitForTimeout(1500);
      r = await page.evaluate(() => ({
        backend: renderer.backend.isWebGPUBackend ? 'WebGPU' : 'WebGL 2',
        bodies: Object.keys(MAPS).length,
        earth: MAPS.earth ? Object.keys(MAPS.earth).filter(k => MAPS.earth[k] && MAPS.earth[k].isTexture) : [],
        fine: MAPS.earth && MAPS.earth.fine ? Object.values(MAPS.earth.fine).map(t => t.userData.file) : [],
        glErr: renderer.backend.gl ? renderer.backend.gl.getError() : null,
        own: (() => {
          try {
            const c = document.createElement('canvas');
            c.width = c.height = 4;
            const g = c.getContext('2d');
            g.drawImage(MAPS.earth.day.image, 0, 0, 4, 4);
            const d = g.getImageData(0, 0, 4, 4).data;
            return d[0] + d[1] + d[2] > 0 ? 'readable' : 'black';
          } catch (e) {
            return 'tainted: ' + e.name;
          }
        })()
      }));
    } catch (e) {
      r = { failed: String(e).slice(0, 200) };
    }
    // headless Chromium loses the WebGPU device once a WebGPU canvas is shown (the tests' harness says the same): not the maps' doing
    const errs = log.filter(
      l =>
        !/GPU stall|Automatic fallback|GroupMarkerNotSet/.test(l) &&
        !(r.backend === 'WebGPU' && /external Instance|popErrorScope|Device Lost|device is lost|Uncaptured/i.test(l))
    );
    console.log(
      `\n== ${name}\n${JSON.stringify(r)}\n${errs.length} console messages` +
        (errs.length ? ':\n  ' + [...new Set(errs)].slice(0, 6).join('\n  ') : '')
    );
    if (r.failed || !r.bodies || r.own !== 'readable' || !r.fine.length || errs.length) bad++;
    await b.close();
  }
  process.exit(bad ? 1 : 0);
})();
