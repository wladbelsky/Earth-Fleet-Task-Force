// Civilian traffic (stage 23, the user, 2026-12-17: the stations stood empty with no mission there): haulers in to a station and out again, as
// often as its kind and its region's security have it, in its owner's paint; the Consortium's ore carrier and repair barge; a ship met on a flight
const { test, expect } = require('./support/harness');

test('traffic at a station: by its kind and its region’s security; a hauler comes in, lies at its far side, leaves; made ready unseen first', async ({
  wp
}) => {
  test.setTimeout(5 * 60 * 1000);
  await wp.boot({ query: '?sim=1&pace=0.12' });
  const r = await wp.run(() => {
    const S = SIM.S,
      out = {};
    const at = k => {
      jumpTo(k);
      S.loc = k;
      const a = WORK.trafficAt();
      return a && [Math.round(a.per), a.cap, a.who];
    };
    out.port = at('port');
    out.relay = at('relay');
    S.sec.earth = 20;
    out.portLow = at('port');
    S.sec.earth = 80;
    out.works = at('works');
    /* at the port: one comes in */
    at('port');
    for (let i = 0; i < 4; i++) step(0.05);
    WORK.trafT = 0;
    let first = null,
      lay = null,
      left = null;
    for (let i = 0; i < 5000; i++) {
      step(0.25);
      UNSEEN.tick(1e9); // (made ready unseen: drawn in a frame, which a test has none of)
      const c = WORK.guests.find(g => g.role === 'trade');
      if (c && first == null)
        first = { i, ready: !c.S.group.visible ? 'hidden' : 'shown', key: c.key, d: c.pos.length() };
      if (c && lay == null && !c.leg && c.hold > 0) lay = { i, d: c.pos.length() };
      if (c && lay && c.gone && left == null) left = i;
      if (left != null) break;
    }
    out.first = first;
    out.lay = lay;
    out.left = left;
    out.station = SETS.list[0].p.length();
    return out;
  });
  console.log('traffic', JSON.stringify(r));
  expect(r.port[1]).toBe(3);
  expect(r.port[2]).toBe('Civil');
  expect(r.relay, 'nobody calls at a relay').toBe(null);
  expect(r.portLow[0], 'fewer where it is less safe').toBeGreaterThan(r.port[0] * 1.3);
  expect(r.works[2]).toBe('Consortium');
  expect(r.first, 'a hauler came in').toBeTruthy();
  expect(r.first.ready).toBe('shown');
  expect(r.first.d, 'from far off').toBeGreaterThan(3000);
  expect(r.lay, 'she lay at the station a while').toBeTruthy();
  expect(r.left, 'and left').toBeTruthy();
});

test('a ship met on a flight; the Consortium’s ore carrier and repair barge built', async ({ wp }) => {
  test.setTimeout(5 * 60 * 1000);
  await wp.boot({ query: '?sim=0&loc=earth&pace=0.12' });
  const r = await wp.run(() => {
    const out = {};
    NAV.go('mars');
    for (let i = 0; i < 2000 && NAV.phase !== 'burn1'; i++) step(0.1);
    WORK.trafT = 0;
    let c = null,
      x0 = null;
    for (let i = 0; i < 1200 && !c; i++) {
      step(0.1);
      UNSEEN.tick(1e9);
      c = WORK.guests.find(g => g.role === 'pass');
    }
    out.phase = NAV.phase;
    out.pass = !!c;
    if (c) {
      x0 = c.pos.x;
      out.parent = c.S.group.parent === LOCAL;
      for (let i = 0; i < 300; i++) step(0.1);
      out.moved = c.pos.x - x0;
      out.off = Math.abs(c.pos.z);
    }
    out.ships = ['orecarrier', 'barge'].map(k => {
      const S = buildShip(k);
      const o = [k, Math.round(S.len), S.tris > 3000, SHIPS[k].who];
      S.dispose();
      return o;
    });
    return out;
  });
  console.log('pass', JSON.stringify(r));
  expect(r.pass, 'a ship met under the burn').toBe(true);
  expect(r.parent, 'in the group’s own frame').toBe(true);
  expect(r.moved, 'crossing the group’s way').toBeGreaterThan(300);
  expect(r.off, 'kilometres off, not through the formation').toBeGreaterThan(1500);
  for (const s of r.ships) {
    expect(s[1]).toBeGreaterThan(100);
    expect(s[2]).toBe(true);
    expect(s[3]).toBe('Consortium');
  }
});

test('a ship of the traffic gone her way is kept for the next of her kind and paint: no hull built again; two of a kind at most', async ({
  wp
}) => {
  await wp.boot({ query: '?loc=port&sim=0&tour=0' });
  const r = await wp.run(() => {
    const built = [],
      bs = buildShip;
    buildShip = (k, p) => (built.push(k), bs(k, p));
    WORK.dropPool();
    WORK.trafficDrop();
    const go = key => {
      const c = WORK.guest(key, CIVIL_PAL, new THREE.Vector3(), null);
      c.role = 'trade';
      WORK.aboard(c);
      return c.S;
    };
    const a = go('freighter'),
      b = go('freighter');
    go('freighter'); // (a third of the kind: let go)
    const kept = WORK.pool.length,
      hidden = !a.group.parent && !a.group.visible,
      n0 = built.length;
    WORK.trafficPick = () => [['freighter', CIVIL_PAL]];
    const ready = WORK.trafficReady('Civil'),
      same = WORK.tnext && [a, b].includes(WORK.tnext[0].S);
    WORK.trafficPick = () => [['lighter', COVENANT_PAL]];
    WORK.tnext = null;
    WORK.twait = 0;
    const other = WORK.trafficReady('Civil');
    buildShip = bs;
    const out = { kept, hidden, ready, same, newBuilt: built.length - n0, other, left: WORK.pool.length };
    WORK.trafficDrop();
    WORK.dropPool();
    return out;
  });
  expect(r.kept).toBe(2);
  expect(r.hidden).toBe(true);
  expect(r.ready, 'one of her kind kept: ready at once').toBe(true);
  expect(r.same).toBe(true);
  expect(r.other, 'another kind or paint is built as before, made ready unseen').toBe(false);
  expect(r.newBuilt, 'only the one not kept was built').toBe(1);
  expect(r.left).toBe(1);
});
