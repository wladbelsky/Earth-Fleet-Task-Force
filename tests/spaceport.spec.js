// Stage 24: the spaceports — a station in a low orbit of the Earth and of Mars, the rockets from the ground at its cradles (js/stations.js `cradles`,
// js/work.js `lifts`), the haulers on its space side
const { test, expect } = require('./support/harness');

test('the spaceports: two places in low orbits, supply stations, built with cradles and a lifter in one; on the map and in PLACES', async ({
  wp
}) => {
  await wp.boot({ query: '?sim=1&pace=0.12' });
  const r = await wp.run(() => {
    const out = {};
    for (const k of ['spaceport', 'marsport', 'titanport']) {
      const L = LOCATIONS[k],
        S = STATIONS[L.set].build(null, SETS.SEED[k], L);
      out[k] = {
        body: L.body,
        alt: L.alt,
        op: SIM.op(k),
        supplies: SIM.supplies(k),
        kind: MAP.kind(k),
        cradles: S.cradles.length,
        kid: S.cradles.filter(c => c[2]).length,
        lifters: S.kids.filter(x => x.key === 'lifter').length,
        below: S.cradles.every(c => c[1] < -20),
        len: Math.round(S.R * 2),
        owner: SIM.owner(k),
        pal: S.kids.map(x => x.U.c1.value.getHex())[0]
      };
      S.dispose();
    }
    out.who = STATIONS.spaceport.who;
    out.cwho = STATIONS.cspaceport.who;
    out.cpal = COVENANT_PAL.hull;
    out.lifter = (() => {
      const S = buildShip('lifter'),
        o = [Math.round(S.len), S.plumes.length];
      S.dispose();
      return o;
    })();
    return out;
  });
  console.log('spaceports', JSON.stringify(r));
  expect(r.spaceport.body).toBe('earth');
  expect(r.marsport.body).toBe('mars');
  expect(r.titanport.body).toBe('titan');
  for (const k of ['spaceport', 'marsport', 'titanport']) {
    const cov = k === 'titanport';
    expect(r[k].alt, 'a low orbit').toBeLessThan(800);
    expect(r[k].op).toBe(cov ? 'watch' : 'supply');
    expect(r[k].supplies, 'the Covenant serves only from +30').toBe(!cov);
    expect(r[k].kind).toBe(cov ? 'cov' : 'st');
    expect(r[k].owner).toBe(cov ? 'covenant' : null);
    expect(r[k].cradles).toBeGreaterThanOrEqual(4);
    expect(r[k].kid, 'one lies in her cradle').toBe(1);
    expect(r[k].lifters).toBe(1);
    expect(r[k].below, 'the cradles on the planet side').toBe(true);
  }
  expect(r.who).toBe('Civil');
  expect(r.cwho).toBe('Covenant');
  expect(r.titanport.pal, 'its lifter in its paint').toBe(r.cpal);
  expect(r.lifter[0]).toBeGreaterThan(50);
  expect(r.lifter[1]).toBe(1);
});

test('a lifter comes up from the ground into a free cradle, lies there, lets go, burns retrograde and falls away glowing; the haulers lie on the space side', async ({
  wp
}) => {
  test.setTimeout(5 * 60 * 1000);
  await wp.boot({ query: '?sim=1&pace=0.12' });
  const r = await wp.run(() => {
    jumpTo('spaceport');
    SIM.S.loc = 'spaceport';
    for (let i = 0; i < 20; i++) step(0.25);
    WORK.liftT = 0;
    WORK.trafT = 0;
    const out = { ph: [], glowUp: false, glowFall: false, start: null, dockErr: null, burnDx: null, hauler: null };
    let c = null,
      x0 = 0;
    for (let i = 0; i < 9000; i++) {
      step(0.25);
      UNSEEN.tick(1e9);
      c = c || WORK.guests.find(g => g.lift);
      if (!out.hauler) {
        const h = WORK.guests.find(g => g.role === 'trade' && !g.esc && g.stops.length);
        if (h) out.hauler = h.stops[0].n.toArray();
      }
      if (!c) continue;
      if (out.start == null) out.start = [Math.round(c.pos.y - c.lift.D.y), Math.round(c.pos.distanceTo(c.lift.D))];
      const ph = c.gone ? 'gone' : c.lift.ph;
      if (out.ph[out.ph.length - 1] !== ph) {
        out.ph.push(ph);
        if (ph === 'dock') out.dockErr = c.pos.distanceTo(c.lift.D);
        if (ph === 'burn') x0 = c.pos.x;
        if (ph === 'fall') out.burnDx = Math.round(c.pos.x - x0);
      }
      if (ph === 'up' && WORK.glows[0].visible) out.glowUp = true;
      if (ph === 'fall' && WORK.glows[1].visible) out.glowFall = true;
      if (ph === 'gone') break;
    }
    out.glowsHidden = WORK.glows.every(g => !g.visible);
    return out;
  });
  console.log('lifter', JSON.stringify(r));
  expect(r.start[0], 'from far below').toBeLessThan(-40000);
  expect(r.ph).toEqual(['up', 'close', 'dock', 'undock', 'turn', 'burn', 'fall', 'gone']);
  expect(r.dockErr, 'in her cradle').toBeLessThan(0.5);
  expect(r.burnDx, 'retrograde: aft along the track').toBeLessThan(-500);
  expect(r.glowUp, 'her drive seen far off').toBe(true);
  expect(r.glowFall, 'her shield glowing as she goes into the air').toBe(true);
  expect(r.glowsHidden).toBe(true);
  expect(r.hauler, 'the haulers on its space side').toEqual([0, 1, 0]);
});
