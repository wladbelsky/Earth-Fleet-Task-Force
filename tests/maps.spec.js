// The real maps (assets/planets): what is always loaded, the fine maps of the body nearby coming and going, and the picture without any
const fs = require('fs'),
  path = require('path');
const { test, expect } = require('./support/harness');

test('every map MAP_FILES names is in assets/planets as a packed script, and nothing there is unused', async ({
  wp
}) => {
  await wp.boot();
  const named = await wp.run(() => {
    const s = new Set();
    for (const k in MAP_FILES)
      for (const kind in MAP_FILES[k]) {
        const f = MAP_FILES[k][kind];
        if (typeof f === 'string') s.add(f);
        else for (const q in f) s.add(f[q]);
      }
    return [...s].sort();
  });
  const all = fs.readdirSync(path.join(__dirname, '..', 'assets', 'planets')),
    have = all
      .filter(f => /\.(jpg|png)\.js$/.test(f))
      .map(f => f.slice(0, -3))
      .sort(); // every map is packed as a script (tools/pack_maps)
  expect(
    all.filter(f => /\.(jpg|png)$/.test(f)),
    'pictures left unpacked'
  ).toEqual([]);
  expect(
    named.filter(f => !have.includes(f)),
    'named but missing'
  ).toEqual([]);
  expect(
    have.filter(f => !named.includes(f)),
    'in the folder but not named'
  ).toEqual([]);
});

test('the far maps are loaded and drawn; the tests load no fine ones', async ({ wp }) => {
  await wp.boot({ query: '?loc=earth&shotlen=600' });
  const r = await wp.run(() => ({
    maps: CFG.maps,
    earth: Object.keys(MAPS.earth)
      .filter(k => MAPS.earth[k].isTexture)
      .sort(),
    day: MAPS.earth.day.userData.file,
    node: MAPS.earth.nodes.day.value === MAPS.earth.day,
    fine: !!MAPS.earth.fine,
    ring: MAPS.saturn.ring.isTexture,
    sky: MAPS.sky.stars.isTexture,
    srgb: MAPS.earth.day.colorSpace === THREE.SRGBColorSpace,
    clouds: MAPS.earth.clouds.colorSpace === THREE.NoColorSpace
  }));
  expect(r).toEqual({
    maps: 'far',
    earth: ['clouds', 'day', 'night'],
    day: '2k_earth_daymap.jpg',
    node: true,
    fine: false,
    ring: true,
    sky: true,
    srgb: true,
    clouds: true
  });
});

test('without maps everything is procedural and still drawn', async ({ wp }) => {
  await wp.boot({ query: '?loc=earth&maps=off&shotlen=600' });
  await wp.run(() => {
    CAM.force = 'planet';
    CAM.shot = null;
  });
  await wp.sim(2);
  const r = await wp.run(() => ({ n: Object.keys(MAPS).length, st: __t.stats() }));
  expect(r.n).toBe(0);
  expect(r.st.spread).toBeGreaterThan(60);
});

test('the fine maps of the body nearby come with it and go when it is left; nothing piles up', async ({ wp }) => {
  await wp.boot({ query: '?loc=venus&maps=full&shotlen=600' });
  const a = await wp.run(() => ({
    fine: MAPS.venus.fine.day.userData.file,
    node: MAPS.venus.nodes.day.value === MAPS.venus.fine.day,
    far: MAPS.venus.day.userData.file
  }));
  expect(a).toEqual({ fine: '4k_venus_atmosphere.jpg', node: true, far: '2k_venus_atmosphere.jpg' });
  const go = loc =>
    wp.run(async l => {
      await jumpTo(l);
      __t.sim(1);
      __t.render();
      return renderer.info.memory.textures;
    }, loc);
  await go('jupiter');
  const b = await wp.run(() => ({
    venusFine: !!MAPS.venus.fine,
    venusNode: MAPS.venus.nodes.day.value === MAPS.venus.day,
    jup: MAPS.jupiter.fine.day.userData.file,
    jupNode: MAPS.jupiter.nodes.day.value === MAPS.jupiter.fine.day
  }));
  expect(b).toEqual({ venusFine: false, venusNode: true, jup: '8k_jupiter.jpg', jupNode: true });
  const t1 = await go('venus');
  let t2 = 0;
  for (const l of ['jupiter', 'venus', 'jupiter', 'venus', 'jupiter', 'venus']) t2 = Math.max(t2, await go(l)); // one either way by what the shot shows (a texture goes to the card when it is first drawn)
  expect(t2, 'textures after six more trips').toBeLessThanOrEqual(t1 + 1);
  expect((await wp.run(() => __t.stats())).spread).toBeGreaterThan(60);
});

/* Wallpaper Engine has no web server: it opens the wallpaper from the disk. A browser lets such a page load scripts but
   not put image files into textures (CORS), which is why the maps are packed as scripts. Here the page is opened from
   the disk under Chromium's strict rules: the maps must come, their pictures be the page's own, the console stay clean. */
test('opened from a file, as Wallpaper Engine opens it: the maps still come', async ({ page }) => {
  const log = [];
  page.on('console', m => {
    if (m.type() === 'error') log.push(m.text());
  });
  page.on('pageerror', e => log.push(String(e)));
  await page.addInitScript(() => {
    window.requestAnimationFrame = () => 0;
  });
  await page.goto(
    'file://' +
      path.resolve(__dirname, '..').split(path.sep).join('/') +
      '/index.html?gl=webgl2&loc=earth&maps=full&q=low&shotlen=600'
  );
  await page.waitForFunction(() => typeof shadersAll !== 'undefined' && shadersAll, null, {
    timeout: 120000,
    polling: 50
  });
  const r = await page.evaluate(() => {
    for (let i = 0; i < 20; i++) step(0.05);
    renderer.info.reset();
    renderer._nodes.nodeFrame.update();
    renderFrame();
    const own = t => {
      try {
        const c = document.createElement('canvas');
        c.width = c.height = 4;
        const g = c.getContext('2d');
        g.drawImage(t.image, 0, 0, 4, 4);
        g.getImageData(0, 0, 4, 4);
        return true;
      } catch (e) {
        return false;
      }
    };
    return {
      protocol: location.protocol,
      bodies: Object.keys(MAPS).length,
      fine: Object.values(MAPS.earth.fine || {})
        .map(t => t.userData.file)
        .sort(),
      own: own(MAPS.earth.day) && own(MAPS.earth.fine.day) && own(MAPS.sky.stars),
      gl: renderer.backend.gl.getError()
    };
  });
  expect(r).toEqual({
    protocol: 'file:',
    bodies: 10,
    fine: ['4k_earth_clouds.jpg', '4k_earth_daymap.jpg', '4k_earth_nightmap.jpg'],
    own: true,
    gl: 0
  });
  expect(log).toEqual([]);
});
test('the showroom opened from a file comes up', async ({ page }) => {
  const log = [];
  page.on('console', m => {
    if (m.type() === 'error') log.push(m.text());
  });
  page.on('pageerror', e => log.push(String(e)));
  await page.addInitScript(() => {
    window.requestAnimationFrame = () => 0;
  });
  await page.goto('file://' + path.resolve(__dirname, '..').split(path.sep).join('/') + '/showroom.html?gl=webgl2');
  await page.waitForFunction(() => typeof shadersAll !== 'undefined' && shadersAll, null, {
    timeout: 120000,
    polling: 50
  });
  expect(await page.evaluate(() => ship.tris > 1000)).toBe(true);
  expect(log).toEqual([]);
});
