// The app (stage 10): in a browser over http the page can be installed (the manifest, the icons, sw.js) and has settings of its own
// (js/settings.js, every property of project.json); inside Wallpaper Engine none of it.
const { test, expect } = require('./support/harness');
const fs = require('fs');

test('in a browser: the manifest, the service worker, the settings drawer — a setting kept and given again at the next start', async ({
  wp
}) => {
  await wp.boot({ query: '?sim=1&cfg=1&app=1', we: false });
  const r = await wp.run(async () => {
    const m = document.querySelector('link[rel=manifest]'),
      reg = await navigator.serviceWorker.getRegistration(),
      gear = document.getElementById('cfgGear');
    gear.click();
    const open = document.getElementById('cfg').classList.contains('open'),
      map = document.querySelector('.cfg-ctl[data-k="routemap"]');
    map.checked = false;
    map.dispatchEvent(new Event('change'));
    const music =
        !!document.querySelector('.cfg-ctl[data-k="music"]') &&
        !!document.querySelector('.cfg-btn') &&
        [...document.querySelectorAll('.cfg-lab')].some(l => l.textContent === 'Demo beat'),
      start = !!document.querySelector('.cfg-ctl[data-k="location"]');
    return {
      manifest: m && m.getAttribute('href'),
      sw: !!reg || !!navigator.serviceWorker.controller || 'pending',
      open,
      chart: document.getElementById('chart').style.display,
      kept: localStorage.getItem('eftf.settings'),
      music,
      start,
      we: CFG.we,
      app: APP.on
    };
  });
  expect(r.manifest).toBe('manifest.webmanifest');
  expect(r.sw).toBeTruthy();
  expect(r.open).toBe(true);
  expect(r.chart, 'the route map put away at once').toBe('none');
  expect(JSON.parse(r.kept).props).toEqual({ routemap: false });
  expect(r.music, 'the music: its properties, a demo beat, a file').toBe(true);
  expect(r.start, 'no Start at (the user)').toBe(false);
  expect(r.we, 'the settings do not make the page think it is in Wallpaper Engine').toBe(false);
  expect(r.app).toBe(true);
  await wp.page.reload();
  await wp.page.waitForFunction(() => typeof shadersAll !== 'undefined' && shadersAll, null, { timeout: 90000 });
  expect(await wp.run(() => [CFG.map, document.getElementById('chart').style.display]), 'and the next start').toEqual([
    false,
    'none'
  ]);
  const M = JSON.parse(fs.readFileSync('manifest.webmanifest', 'utf8'));
  for (const i of M.icons) expect(fs.existsSync(i.src), i.src).toBe(true);
  expect(fs.existsSync('icons/icon-32.png')).toBe(true);
});

test('every property has its row in the settings, each in its own section', async ({ wp }) => {
  await wp.boot({ query: '?sim=1&cfg=1', we: false });
  const r = await wp.run(() => {
    const o = {};
    let sec = '';
    for (const e of document.querySelectorAll('.cfg-body .cfg-sec, .cfg-body .cfg-ctl[data-k]'))
      if (e.classList.contains('cfg-sec')) sec = e.textContent;
      else o[e.dataset.k] = sec;
    return { o, all: Object.keys(WE_PROPERTIES) };
  });
  const own = ['schemecolor', 'autohide', 'taskbar', 'savecode'];
  expect(Object.keys(r.o).sort()).toEqual(r.all.filter(k => !own.includes(k)).sort());
  expect([r.o.camera, r.o.xo, r.o.timescale, r.o.music, r.o.quality]).toEqual([
    'Camera',
    'The game',
    'The game',
    'Music',
    'Picture'
  ]);
});

test('in a browser the interface never goes by itself, the mouse over it or not', async ({ wp }) => {
  await wp.boot({ query: '?sim=1&cfg=1', we: false });
  const r = await wp.run(() => {
    const seen = new Set(),
      el = document.getElementById('ui'),
      look = n => {
        for (let i = 0; i < n; i++) {
          UI.tick(0.05);
          seen.add(el.className);
        }
      };
    look(7);
    const b = document.querySelector('#tabs button').getBoundingClientRect();
    dispatchEvent(new MouseEvent('mousemove', { clientX: b.x + 5, clientY: b.y + 5 }));
    look(2000);
    return { seen: [...seen], tab: UI.tab };
  });
  expect(r).toEqual({ seen: [''], tab: 'missions' });
});

test('inside Wallpaper Engine: no manifest, no service worker, no gear', async ({ wp }) => {
  await wp.boot({ query: '?sim=1&cfg=1&app=1' });
  const r = await wp.run(() => ({
    manifest: !!document.querySelector('link[rel=manifest]'),
    gear: !!document.getElementById('cfgGear'),
    app: APP.on,
    web: document.body.classList.contains('web')
  }));
  expect(r).toEqual({ manifest: false, gear: false, app: false, web: false });
});

test("the demo beat of the browser's settings arms the guns as Wallpaper Engine's music does", async ({ wp }) => {
  await wp.boot({ query: '?sim=1&cfg=1', we: false });
  const r = await wp.run(() => {
    const lab = [...document.querySelectorAll('.cfg-lab')].find(l => l.textContent === 'Demo beat'),
      c = lab.parentNode.querySelector('input');
    c.checked = true;
    c.dispatchEvent(new Event('change'));
    __t.sim(7);
    return { demo: AUD.demo, armed: AUD.armed, kept: JSON.parse(localStorage.getItem('eftf.settings')).demo.on };
  });
  expect(r).toEqual({ demo: 124, armed: true, kept: true });
});

test.describe('a telephone held upright', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 3 });
  test('the low preset, drawn at twice the pixels of the page: a telephone screen is dense', async ({ wp }) => {
    await wp.boot({ query: '?sim=1', we: false });
    expect(await wp.run(() => [CFG.phone, CFG.low, renderer.getPixelRatio()])).toEqual([true, true, 2]);
  });
  test('the board scrolls under a finger', async ({ wp }) => {
    await wp.boot({ query: '?sim=1&cfg=1', we: false });
    const box = await wp.run(() => {
      document.querySelector('#tabs button[data-tab="places"]').click();
      UI.draw();
      const B = document.getElementById('board'),
        r = B.getBoundingClientRect();
      return {
        x: r.left + r.width / 2,
        y: r.top + r.height * 0.7,
        long: B.scrollHeight - B.clientHeight,
        top: B.scrollTop
      };
    });
    expect(box.long, 'more places than the sheet holds').toBeGreaterThan(40);
    expect(box.top).toBe(0);
    /* a finger's swipe as the touch screen sends it (a synthesized scroll gesture does not scroll anything in the tests' Chromium) */
    const c = await wp.page.context().newCDPSession(wp.page),
      x = Math.round(box.x),
      y = Math.round(box.y);
    await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    for (let i = 1; i <= 12; i++) {
      await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y - (200 * i) / 12 }] });
      await wp.page.waitForTimeout(16);
    }
    await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await wp.page.waitForTimeout(400);
    expect(await wp.run(() => document.getElementById('board').scrollTop), 'a swipe up scrolled it').toBeGreaterThan(
      60
    );
  });
});

/* the user, 2026-12-16: ▲ ▼ to page the board in Wallpaper Engine only — a browser has a wheel and a finger (the harness sets the mode once a
   page: one test each) */
for (const we of [true, false])
  test(`the board’s ▲ ▼ ${we ? 'in Wallpaper Engine' : 'not in a browser'}`, async ({ wp }) => {
    await wp.page.setViewportSize({ width: 1280, height: 620 });
    await wp.boot({ query: '?sim=1', we });
    const r = await wp.run(() => {
      UI.tab = 'missions';
      UI.key = '';
      UI.draw();
      const B = document.getElementById('board');
      return {
        long: B.scrollHeight > B.clientHeight + 4,
        shown: [...document.querySelectorAll('#tabs .pg')].map(b => getComputedStyle(b).display !== 'none')
      };
    });
    expect(r.long, 'a long board').toBe(true);
    expect(r.shown).toEqual(we ? [true, true] : [false, false]);
  });
