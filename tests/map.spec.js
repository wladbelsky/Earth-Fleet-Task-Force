// The system map (stage 22, the user, 2026-12-17: the route map made large): the regions by security, the bodies, every place, the group;
// a planet's family; a body's card with BUILD AN OUTPOST from afar; a place's card with GO; opened from the tabs and the route map, closed
const { test, expect } = require('./support/harness');
const Q = '?sim=1&group=corvette&pace=0.12';

test('the system map: opened from the tabs; the bodies and places to tap; a planet opens its family; an outpost built from afar; a place gone to; closed', async ({
  wp
}) => {
  test.setTimeout(4 * 60 * 1000);
  await wp.boot({ query: Q });
  const r = await wp.run(() => {
    const S = SIM.S,
      out = {};
    S.budget = 9000;
    S.ore = 200;
    S.fuel = 100;
    UI.key = null;
    UI.draw();
    UI.tab = 'places';
    UI.open = {};
    UI.draw();
    document.querySelector('#board button[data-map]').click(); // (at the foot of PLACES: MAP is no tab now — the user, 2026-12-17)
    const tap = h => {
      const c = MAP.cv.getBoundingClientRect();
      MAP.cv.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: c.left + h.x, clientY: c.top + h.y }));
    };
    out.open = [MAP.on, getComputedStyle(document.getElementById('sysmap')).display, MAP.view];
    out.bodies = MAP.hits.filter(h => h.body).map(h => h.body);
    out.places = MAP.hits.filter(h => h.loc).length;
    /* Mars: its family, its card */
    tap(MAP.hits.find(h => h.body === 'mars'));
    out.mars = [MAP.view, MAP.sel && MAP.sel.body, document.querySelector('#sysmap .mapcard').textContent];
    out.moons = MAP.hits.filter(h => h.body).map(h => h.body);
    /* Phobos: an outpost from afar, asked twice */
    tap(MAP.hits.find(h => h.body === 'phobos'));
    const btn = () => document.querySelector('#sysmap button[data-mbuild]');
    out.can = !!btn() && !btn().disabled;
    btn().click();
    out.sure = btn().textContent;
    btn().click();
    const p = SIM.posts()[0];
    out.built = [!!p, p && LOCATIONS[p].body, S.dest === p, S.budget];
    out.card = document.querySelector('#sysmap .mapcard').textContent;
    /* the whole system again: a place of its own (in the belt or among the Trojans) and its card */
    document.querySelector('#sysmap button[data-view="sun"]').click();
    const free = MAP.hits.find(h => h.loc && !LOCATIONS[h.loc].body);
    if (free) tap(free);
    out.free = free
      ? [MAP.sel && MAP.sel.loc === free.loc, !!document.querySelector('#sysmap .mapcard button[data-mgo]')]
      : null;
    /* closed; the route map opens it too */
    document.querySelector('#sysmap button[data-close]').click();
    out.closed = [MAP.on, getComputedStyle(document.getElementById('sysmap')).display];
    /* in Wallpaper Engine only by its button in the top right corner (the user, 2026-12-19); in a browser anywhere on it */
    const ch = document.getElementById('chart'),
      hit = (x, y) => {
        const c = ch.getBoundingClientRect();
        ch.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: c.left + x, clientY: c.top + y }));
        const o = MAP.on;
        MAP.close();
        return o;
      },
      b = CHART.knobAt();
    out.chart = [!!b, hit(CHART.W / 2, CHART.H / 2), hit(b.x + b.s / 2, b.y + b.s / 2)];
    CFG.we = false;
    out.chart.push(!CHART.knobAt(), hit(CHART.W / 2, CHART.H / 2));
    CFG.we = true;
    return out;
  });
  console.log('map', JSON.stringify(r));
  expect(r.open).toEqual([true, 'block', 'sun']);
  expect(r.bodies).toEqual(
    expect.arrayContaining(['mercury', 'venus', 'earth', 'mars', 'ceres', 'jupiter', 'saturn', 'uranus', 'neptune'])
  );
  expect(r.places).toBeGreaterThan(8);
  expect(r.mars[0]).toBe('mars');
  expect(r.mars[1]).toBe('mars');
  expect(r.mars[2]).toContain('MARS');
  expect(r.mars[2]).toContain('security');
  expect(r.moons).toEqual(expect.arrayContaining(['mars', 'phobos', 'deimos']));
  expect(r.can).toBe(true);
  expect(r.sure).toBe('SURE?');
  expect(r.built[0]).toBe(true);
  expect(r.built[1]).toBe('phobos');
  expect(r.built[2], 'the group sent to it').toBe(true);
  expect(r.built[3]).toBeLessThan(9000 - 1199);
  expect(r.card).toContain('Your outpost');
  if (r.free) expect(r.free).toEqual([true, true]);
  expect(r.closed).toEqual([false, 'none']);
  expect(r.chart, 'the button; the chart itself no; the button yes; a browser: no button, the chart').toEqual([
    true,
    false,
    true,
    true,
    true
  ]);
});

/* the user, 2026-12-17: zoom — a must on a telephone: + − ⟲, the wheel about the pointer, a drag that pans and is no tap, a pinch */
test('the system map zooms: + − ⟲ on the bar, the wheel about the pointer, a drag pans (no tap), a pinch', async ({
  wp
}) => {
  await wp.boot({ query: Q });
  const r = await wp.run(() => {
    const out = {};
    MAP.open();
    const where = k => {
        const h = MAP.hits.find(x => x.body === k);
        return [Math.round(h.x), Math.round(h.y)];
      },
      mid = () => [Math.round(MAP.bx + MAP.ox), Math.round(MAP.by + MAP.oy)],
      far = k => Math.hypot(where(k)[0] - mid()[0], where(k)[1] - mid()[1]);
    out.d0 = far('mars');
    document.querySelector('#sysmap button[data-zoom="1"]').click();
    out.plus = [MAP.z, far('mars')];
    document.querySelector('#sysmap button[data-zoom="0"]').click();
    out.reset = [MAP.z, MAP.ox, MAP.oy];
    /* the wheel about a point: that point stays */
    const c = MAP.cv.getBoundingClientRect(),
      [mx, my] = where('mars');
    MAP.cv.dispatchEvent(
      new WheelEvent('wheel', {
        deltaY: -400,
        clientX: c.left + mx,
        clientY: c.top + my,
        bubbles: true,
        cancelable: true
      })
    );
    out.wheel = [MAP.z > 1.5, where('mars'), [mx, my]];
    /* a drag pans, and is no tap */
    const ev = (t, id, x, y) =>
      MAP.cv.dispatchEvent(
        new PointerEvent(t, { pointerId: id, clientX: c.left + x, clientY: c.top + y, bubbles: true })
      );
    const o0 = MAP.ox;
    ev('pointerdown', 1, 300, 300);
    ev('pointermove', 1, 340, 310);
    ev('pointermove', 1, 380, 320);
    ev('pointerup', 1, 380, 320);
    MAP.cv.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: c.left + 380, clientY: c.top + 320 }));
    out.drag = [Math.round(MAP.ox - o0), MAP.sel];
    /* a pinch */
    MAP.unzoom();
    MAP.dragT = 0;
    ev('pointerdown', 2, 400, 400);
    ev('pointerdown', 3, 500, 400);
    ev('pointermove', 3, 600, 400);
    ev('pointerup', 2, 400, 400);
    ev('pointerup', 3, 600, 400);
    out.pinch = Math.round(MAP.z * 10) / 10;
    MAP.close();
    return out;
  });
  console.log('zoom', JSON.stringify(r));
  expect(r.plus[0]).toBeCloseTo(1.6, 2);
  expect(r.plus[1]).toBeGreaterThan(r.d0 * 1.2);
  expect(r.reset).toEqual([1, 0, 0]);
  expect(r.wheel[0]).toBe(true);
  expect(Math.abs(r.wheel[1][0] - r.wheel[2][0])).toBeLessThan(3);
  expect(Math.abs(r.wheel[1][1] - r.wheel[2][1])).toBeLessThan(3);
  expect(r.drag[0]).toBe(80);
  expect(r.drag[1], 'a drag is no tap').toBe(null);
  expect(r.pinch, 'two fingers twice as far apart').toBeCloseTo(2, 1);
});

/* the user, 2026-12-17: a telephone's back button closed the page — it closes the map */
test('the back button closes the system map, not the page; CLOSE takes its step back', async ({ wp }) => {
  await wp.boot({ query: Q });
  const r = await wp.run(async () => {
    const out = {},
      n0 = history.length;
    MAP.open();
    out.pushed = [MAP.pushed, history.length > n0 || (history.state && history.state.eftfMap)];
    history.back();
    await new Promise(r => setTimeout(r, 300));
    out.back = [MAP.on, location.href.includes('127.0.0.1')];
    MAP.open();
    MAP.close();
    await new Promise(r => setTimeout(r, 300));
    out.close = [MAP.on, MAP.pushed, !(history.state && history.state.eftfMap)];
    return out;
  });
  console.log('back', JSON.stringify(r));
  expect(r.pushed[0]).toBe(true);
  expect(r.back).toEqual([false, true]);
  expect(r.close).toEqual([false, false, true]);
});

/* the user, 2026-12-17: Triton's orbit was on LOCAL and not on the map's card; a body with no place could not be gone to */
test('a body’s card lists every place at it, a bare orbit too; a body with none offers its orbit, laid out when the group is sent', async ({
  wp
}) => {
  await wp.boot({ query: Q });
  const r = await wp.run(() => {
    const S = SIM.S,
      out = {};
    S.fuel = 100;
    const t = 'g' + ++S.n;
    S.places[t] = LOCATIONS[t] = {
      body: 'triton',
      alt: 1140,
      inc: 20,
      name: 'Triton orbit, 1140 km',
      gen: true,
      born: S.ms,
      seed: 1
    };
    MAP.open('neptune');
    MAP.sel = { body: 'triton' };
    MAP.draw();
    out.triton = document.querySelector('#sysmap .mapcard').textContent;
    out.trButtons = [...document.querySelectorAll('#sysmap .mapcard button[data-mgo]')].map(b => b.dataset.mgo);
    out.t = t;
    MAP.open('jupiter');
    MAP.sel = { body: 'io' };
    MAP.draw();
    const b = document.querySelector('#sysmap .mapcard button[data-morbit="io"]');
    out.io = !!b;
    b.click();
    out.went = [S.dest && LOCATIONS[S.dest].body, S.dest && LOCATIONS[S.dest].name];
    MAP.close();
    return out;
  });
  console.log('orbits', JSON.stringify(r));
  expect(r.triton).toContain('Triton orbit, 1140 km');
  expect(r.trButtons).toContain(r.t);
  expect(r.io, 'Io: no place yet — its orbit offered').toBe(true);
  expect(r.went[0]).toBe('io');
  expect(r.went[1]).toMatch(/^Io orbit, /);
});

/* the user, 2026-12-18: the arrows that move the map (Wallpaper Engine passes no drag to speak of: Motherbase's way); a flight from the Earth
   to the Moon drawn in the Earth's family, the group on it */
test('the system map moves by ◀ ▲ ▼ ▶ once zoomed; a flight within a planet’s family is drawn there, the group on it', async ({
  wp
}) => {
  test.setTimeout(4 * 60 * 1000);
  await wp.boot({ query: '?sim=1&group=corvette&pace=0.3&loc=earth' });
  const r = await wp.run(() => {
    const S = SIM.S,
      out = {};
    jumpTo('earth');
    S.loc = 'earth';
    for (const c of WORK.craft) c.wait = 1e9;
    WORK.nextDock = 1e9;
    CFG.we = false; // (the harness's properties come as Wallpaper Engine's)
    MAP.open('sun');
    MAP.draw();
    out.web = MAP.el.querySelectorAll('[data-pan]').length; // (a browser: none — the drag and the wheel)
    MAP.close();
    CFG.we = true;
    MAP.open('sun');
    MAP.draw();
    const pan = k => MAP.el.querySelector(`[data-pan="${k}"]`);
    out.off = ['l', 'u', 'd', 'r'].map(k => !!pan(k) && pan(k).disabled);
    const c = MAP.cv.getBoundingClientRect();
    MAP.zoomAt(c.left + MAP.bx, c.top + MAP.by, 3);
    MAP.draw();
    out.on = ['l', 'u', 'd', 'r'].map(k => pan(k).disabled);
    const o0 = [MAP.ox, MAP.oy];
    pan('l').click();
    pan('u').click();
    out.moved = [MAP.ox - o0[0], MAP.oy - o0[1]];
    for (let i = 0; i < 40; i++) pan('r').click();
    out.kept = Math.abs(MAP.ox) <= MAP.Rm + 1;
    MAP.close();
    SIM.go('port');
    for (let i = 0; i < 20 * 600 && !(NAV.phase === 'burn1' && NAV.tp > 8); i++) step(0.05);
    MAP.open('earth');
    MAP.draw();
    const L = MAP.line(NAV.trip, 'earth'),
      moon = SOL.posAt('moon', NAV.ms),
      earth = SOL.posAt('earth', NAV.ms),
      end = L[L.length - 1];
    out.line = L.length;
    out.toMoon = Math.hypot(end[0] - (moon[0] - earth[0]), end[1] - (moon[2] - earth[2]));
    let n = 0;
    const g0 = MAP.g.arc.bind(MAP.g);
    MAP.g.arc = (...a) => (n++, g0(...a));
    const t0 = MAP.g.fillText.bind(MAP.g),
      txt = [];
    MAP.g.fillText = (s, ...a) => (txt.push(s), t0(s, ...a));
    MAP.draw();
    out.tf = txt.includes('TF 7');
    out.from = txt.includes('Low Earth orbit');
    MAP.close();
    return out;
  });
  console.log('map pan', JSON.stringify(r));
  expect(r.web, 'no arrows in a browser').toBe(0);
  expect(r.off, 'the arrows idle until zoomed').toEqual([true, true, true, true]);
  expect(r.on).toEqual([false, false, false, false]);
  expect(r.moved[0]).toBeGreaterThan(0);
  expect(r.moved[1]).toBeGreaterThan(0);
  expect(r.kept, 'never moved off the map').toBe(true);
  expect(r.line).toBeGreaterThan(10);
  expect(r.toMoon, 'the route ends at the Moon').toBeLessThan(20000);
  expect(r.tf, 'the group drawn in the family').toBe(true);
  expect(r.from, 'where it set out from named').toBe(true);
});

/* the user, 2026-12-22: in Wallpaper Engine the pointer near an edge moves the map (the zones seen, faint); the marks by the screen, larger in a family */
test('Wallpaper Engine: the pointer at an edge moves the zoomed map, the zones drawn; the marks grow with the screen and in a family', async ({
  wp
}) => {
  test.setTimeout(3 * 60 * 1000);
  await wp.page.setViewportSize({ width: 2560, height: 1440 });
  await wp.boot({ query: '?sim=1&group=corvette&pace=0.3&loc=earth' });
  const r = await wp.run(() => {
    const out = {};
    CFG.we = true;
    MAP.open('sun');
    MAP.draw();
    out.ukSun = MAP.uk;
    MAP.hov = { x: 10, y: MAP.H / 2 };
    out.flat = [MAP.edges(), MAP.edgeAt()]; // (not zoomed: nothing to move)
    const c = MAP.cv.getBoundingClientRect();
    MAP.zoomAt(c.left + MAP.bx, c.top + MAP.by, 3);
    let fills = 0;
    const f0 = MAP.g.createLinearGradient.bind(MAP.g);
    MAP.g.createLinearGradient = (...a) => (fills++, f0(...a));
    MAP.draw();
    out.zones = fills;
    const o0 = MAP.ox;
    for (let i = 0; i < 20; i++) MAP.tick(0.05);
    out.left = MAP.ox - o0;
    MAP.hov = { x: MAP.W - 10, y: 60 };
    const o1 = [MAP.ox, MAP.oy];
    for (let i = 0; i < 20; i++) MAP.tick(0.05);
    out.corner = [MAP.ox - o1[0], MAP.oy - o1[1]];
    MAP.hov = { x: MAP.W - 10, y: MAP.H / 2 };
    for (let i = 0; i < 400; i++) MAP.tick(0.05);
    out.kept = Math.abs(MAP.ox) <= MAP.Rm + 1;
    MAP.hov = { x: MAP.W / 2, y: MAP.H / 2 };
    const o2 = MAP.ox;
    MAP.tick(0.5);
    out.still = MAP.ox - o2;
    MAP.open('jupiter');
    MAP.draw();
    out.ukFam = MAP.uk;
    out.markR = Math.min(...MAP.hits.filter(h => h.loc).map(h => h.r));
    CFG.we = false;
    MAP.open('jupiter');
    MAP.zoomAt(c.left + MAP.bx, c.top + MAP.by, 3);
    MAP.hov = { x: 10, y: MAP.H / 2 };
    out.web = MAP.edges();
    MAP.close();
    return out;
  });
  console.log('map edges', JSON.stringify(r));
  /* the top zone begins under the bar, one row of buttons or two (the user, 2026-12-23) */
  for (const [w, h] of [
    [2560, 1440],
    [900, 700]
  ]) {
    await wp.page.setViewportSize({ width: w, height: h });
    const b = await wp.run(() => {
      CFG.we = true;
      MAP.open('jupiter');
      const c = MAP.cv.getBoundingClientRect();
      MAP.zoomAt(c.left + MAP.bx, c.top + MAP.by, 3);
      const low = Math.max(...[...MAP.el.querySelectorAll('.bar button')].map(q => q.getBoundingClientRect().bottom)),
        out = {
          low,
          rows: new Set(
            [...MAP.el.querySelectorAll('.bar button')].map(q => Math.round(q.getBoundingClientRect().top / 12))
          ).size
        };
      out.zone = MAP.edges().list.find(z => z[0] === 'u')[2];
      MAP.close();
      return out;
    });
    console.log('map bar', w, JSON.stringify(b));
    expect(b.zone, 'under the buttons at ' + w).toBeGreaterThanOrEqual(b.low);
    expect(b.zone - b.low, 'and close under them at ' + w).toBeLessThan(12);
  }
  expect(r.flat, 'not zoomed: no zones').toEqual([null, null]);
  expect(r.zones, 'four zones drawn').toBe(4);
  expect(r.left, 'the left edge moves the map right').toBeGreaterThan(200);
  expect(r.corner[0]).toBeLessThan(-100);
  expect(r.corner[1]).toBeGreaterThan(100);
  expect(r.kept, 'never off the map').toBe(true);
  expect(r.still, 'the middle moves nothing').toBe(0);
  expect(r.ukSun).toBeGreaterThan(1.7);
  expect(r.ukFam).toBeCloseTo(r.ukSun * 1.4, 5);
  expect(r.markR, 'a mark of a family on 1440 p easy to hit').toBeGreaterThan(24);
  expect(r.web, 'a browser has the drag').toBe(null);
});
