/* Test harness: a `wp` fixture that boots the wallpaper deterministically and drives it (the siblings' harness).
   - Math.random is a seeded PRNG (SEED env, default 1), installed before the wallpaper's scripts run;
   - Date is fixed (21 June 2026, 12:00 UTC by default): the sky's clock starts there (EPOCH0) and runs on sim time;
   - requestAnimationFrame never fires: time only advances through wp.sim(sec) (step(0.05) per tick);
   - Wallpaper Engine mode by default (wallpaperRegisterAudioListener is defined); { we: false } boots a plain browser;
   - localStorage is cleared on the first load of a page;
   - the group stays at its place (?tour=0) unless the query says otherwise (?tour=1, ?to=mars);
   - the WebGL 2 backend of WebGPURenderer (?gl=webgl2): headless Chromium loses the WebGPU device as soon as a WebGPU
     canvas is presented.
   Every test using `wp` fails if the page logged an error or threw. */
const base = require('@playwright/test');
const fs = require('fs');

const SEED = Number(process.env.SEED || 1);
if (!Number.isInteger(SEED)) throw new Error(`SEED must be an integer, got '${process.env.SEED}'`);

function initScript({ seed, we }) {
  let s = seed >>> 0; // mulberry32
  Math.random = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  try {
    if (!sessionStorage.getItem('__t_boot')) {
      localStorage.clear();
      sessionStorage.setItem('__t_boot', '1');
    }
  } catch (e) {
    /* no storage */
  }
  window.requestAnimationFrame = () => 0;
  if (we)
    window.wallpaperRegisterAudioListener = cb => {
      window.__audio = cb;
    };
  window.__t = {
    sim(sec) {
      const n = Math.round(sec / 0.05);
      for (let i = 0; i < n; i++) step(0.05);
      return { steps: n, t: T };
    },
    render() {
      renderer.info.reset();
      renderer._nodes.nodeFrame.update();
      renderFrame();
    },
    /* the picture as a JPEG; the route map (a canvas of its own over the picture, js/chart.js) laid on it where it stands on the screen */
    jpeg(q) {
      this.render();
      const c = renderer.domElement,
        ch = document.getElementById('chart');
      if (!ch || ch.style.display === 'none' || typeof CHART === 'undefined')
        return c.toDataURL('image/jpeg', q || 0.92).split(',')[1];
      CHART.draw();
      const cv = document.createElement('canvas');
      cv.width = c.width;
      cv.height = c.height;
      const g = cv.getContext('2d'),
        k = c.width / innerWidth,
        r = ch.getBoundingClientRect();
      g.drawImage(c, 0, 0);
      g.drawImage(ch, r.left * k, r.top * k, r.width * k, r.height * k);
      return cv.toDataURL('image/jpeg', q || 0.92).split(',')[1];
    },
    /* mean colour of the canvas (0–255), how much it varies, and the share of pixels brighter than `lit` */
    stats(lit = 40) {
      this.render();
      const c = renderer.domElement,
        cv = document.createElement('canvas');
      cv.width = 128;
      cv.height = 72;
      const g = cv.getContext('2d', { willReadFrequently: true });
      g.drawImage(c, 0, 0, 128, 72);
      const b = g.getImageData(0, 0, 128, 72).data,
        m = [0, 0, 0];
      let lo = 255,
        hi = 0,
        n = 0;
      for (let i = 0; i < b.length; i += 4) {
        m[0] += b[i];
        m[1] += b[i + 1];
        m[2] += b[i + 2];
        const l = (b[i] + b[i + 1] + b[i + 2]) / 3;
        lo = Math.min(lo, l);
        hi = Math.max(hi, l);
        if (l > lit) n++;
      }
      return { mean: m.map(x => x / (b.length / 4)), spread: hi - lo, lit: n / (b.length / 4) };
    }
  };
}

class Wallpaper {
  constructor(page, errors) {
    this.page = page;
    this.errors = errors;
    this.installed = false;
  }
  /* load the wallpaper; query e.g. '?loc=saturn' */
  async boot({
    seed = SEED,
    we = true,
    query = '',
    time = '2026-06-21T12:00:00Z',
    splash = false,
    page = 'index.html'
  } = {}) {
    // page: 'showroom.html' for the models
    if (!this.installed) {
      await this.page.clock.setFixedTime(new Date(time));
      await this.page.addInitScript(initScript, { seed, we });
      this.installed = true;
    }
    if (process.env.EFTF_Q && !/[?&]q=/.test(query)) query += (query ? '&' : '?') + 'q=' + process.env.EFTF_Q; // (the README's pictures on high: tools/shots.config.js)
    if (!/[?&]gl=/.test(query)) query += (query ? '&' : '?') + 'gl=' + (process.env.EFTF_GL || 'webgl2');
    if (page === 'index.html' && !/[?&](tour|to)=/.test(query)) query += '&tour=0';
    if (page === 'index.html' && !/[?&](board|shot)=/.test(query)) query += '&board=0'; // no on-board shots unless asked for: the tests' cameras stand off their subjects
    if (page === 'index.html' && !/[?&]sim=/.test(query)) query += '&sim=0'; // no game unless a test asks for it (?sim=1): the XO would fly the group away   // the group stays where a test put it unless the test sends it somewhere
    await this.page.goto('/' + page + query);
    await this.page.waitForFunction(() => typeof shadersAll !== 'undefined' && shadersAll, null, {
      timeout: 90000,
      polling: 50
    }); // maps, build, shader warm-up
    if (!splash)
      await this.page.evaluate(() => {
        const s = document.getElementById('splash');
        if (s) s.style.display = 'none';
      });
    return this;
  }
  run(fn, arg) {
    return this.page.evaluate(fn, arg);
  }
  sim(sec) {
    return this.page.evaluate(s => __t.sim(s), sec);
  }
  /* one frame of the canvas into a JPEG file */
  async shot(file, q) {
    fs.writeFileSync(file, Buffer.from(await this.page.evaluate(q => __t.jpeg(q), q), 'base64'));
  }
}

const test = base.test.extend({
  errors: async ({ page }, use) => {
    const errors = [];
    page.on('pageerror', e => errors.push('pageerror: ' + (e.stack || e.message)));
    page.on('console', m => {
      if (m.type() === 'error') errors.push('console.error: ' + m.text());
    });
    await use(errors);
  },
  wp: async ({ page, errors }, use) => {
    await use(new Wallpaper(page, errors));
    base.expect(errors, 'the page logged errors').toEqual([]);
  }
});

module.exports = { test, expect: base.expect, SEED, Wallpaper };
