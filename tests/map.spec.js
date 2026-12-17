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
    document.querySelector('#tabs button[data-map]').click();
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
    document.getElementById('chart').click();
    out.chart = MAP.on;
    MAP.close();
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
  expect(r.chart).toBe(true);
});
