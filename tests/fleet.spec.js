// The task force in formation (js/fleet.js): how a ship turns and burns; and what stands at a place beside it (js/sets.js, js/stations.js)
const { test, expect } = require('./support/harness');

test("the formation: every ship at her slot, none in another's plume, all in one wall across the line of thrust", async ({
  wp
}) => {
  await wp.boot();
  const r = await wp.run(() => {
    const S = FLEET.ships,
      near = [];
    let lat = 1e9,
      gap = 1e9;
    for (let i = 0; i < S.length; i++)
      for (let j = i + 1; j < S.length; j++) {
        const a = S[i].slot,
          b = S[j].slot;
        lat = Math.min(lat, Math.hypot(a.y - b.y, a.z - b.z));
        gap = Math.min(gap, a.distanceTo(b) - S[i].S.len / 2 - S[j].S.len / 2);
      }
    __t.sim(1);
    LOCAL.updateMatrixWorld(true);
    const mid = S.map(s =>
      new V3(s.S.cx, 0, 0)
        .applyMatrix4(s.S.group.matrixWorld.clone().premultiply(new THREE.Matrix4().copy(LOCAL.matrixWorld).invert()))
        .distanceTo(s.slot)
    );
    return {
      n: S.length,
      keys: S.map(s => s.key),
      lat,
      gap,
      R: FLEET.R,
      mid: Math.max(...mid),
      jets: FLEET.cap,
      each: S.map(s => s.jets.length),
      sub: CAM.subjects().length
    };
  });
  expect(r.keys).toEqual(['flagship', 'destroyer', 'frigate', 'frigate', 'corvette', 'tanker', 'miner']);
  expect(r.lat, 'no ship lies along the line of thrust behind another (m across it)').toBeGreaterThan(150);
  expect(r.gap, 'room for each to turn end for end').toBeGreaterThan(0);
  expect(r.mid, 'her middle is at her slot').toBeLessThan(0.01);
  expect(Math.min(...r.each), 'every ship has jets to turn on').toBeGreaterThanOrEqual(20);
  expect(r.jets, 'and room for the ships that join later').toBe(r.each.reduce((a, b) => a + b, 0) + 1600);
  expect(r.sub, 'a shot may be of any ship, or of them all').toBe(r.n + 1);
});

test('a ship turns end for end on her jets: they fire to start her and to stop her, she coasts between; no faster than her crew can bear', async ({
  wp
}) => {
  await wp.boot({ query: '?group=flagship,frigate,corvette&pace=0.2' });
  const r = await wp.run(() => {
    const out = FLEET.ships.map(s => ({
        key: s.key,
        wMax: s.wMax,
        g: (s.wMax * s.wMax * s.S.len) / 2,
        top: 0,
        t0: -1,
        t1: -1,
        fire: [],
        spun: 0
      })),
      X = new V3(1, 0, 0);
    for (const sh of FLEET.ships) {
      sh.pend = true;
      sh.hold = 0.5;
    }
    FLEET.phase = 'flip';
    NAV.phase = 'flip';
    NAV.trip = { H2: 99 }; // the order alone: the navigator is held still
    const head0 = NAV.at.head.slice();
    let t = 0;
    for (; t < 90; t += 0.05) {
      NAV.at.head = head0.map(v => -v);
      FLEET.update(0.05, t);
      FLEET.ships.forEach((sh, i) => {
        const o = out[i],
          w = sh.w.length(),
          n = sh.jets.filter(j => j.lvl > 0.5).length;
        o.top = Math.max(o.top, w);
        if (o.t0 < 0 && w > 1e-4) o.t0 = t;
        if (sh.err > 0.03 || w > 0.01) o.t1 = t;
        o.fire.push(n);
        o.spun += w * 0.05;
      });
      if (t > 5 && FLEET.aligned()) break;
    }
    for (let k = 0; k < 80; k++) FLEET.update(0.05, t); // the last of the turn, the last of the gas
    FLEET.ships.forEach((sh, i) => {
      out[i].after = sh.jets.filter(j => j.lvl > 0.5).length;
    });
    for (const o of out) {
      const a = Math.round((o.t0 + 0.6) / 0.05),
        b = Math.round(o.t1 / 0.05);
      o.start = Math.max(...o.fire.slice(a, a + 20));
      o.coast = Math.min(...o.fire.slice(a + 20, b - 20));
      o.stop = Math.max(...o.fire.slice(Math.max(0, b - 60), b));
      o.took = o.t1 - o.t0;
      delete o.fire;
    }
    const bows = FLEET.ships.map(sh => X.clone().applyQuaternion(sh.q).x);
    return { out, t, bows, plan: FLEET.turnTime(Math.PI), jetsDrawn: FLEET.jets.count };
  });
  for (const o of r.out) {
    expect(o.g, o.key + ': weight at her ends in the turn, m/s²').toBeLessThanOrEqual(2.51);
    expect(o.top, o.key + ': she reaches her rate and never passes it').toBeGreaterThan(o.wMax * 0.9);
    expect(o.top).toBeLessThanOrEqual(o.wMax * 1.001);
    expect(o.spun / Math.PI, o.key + ': half a turn, no more (no hunting)').toBeGreaterThan(0.97);
    expect(o.spun / Math.PI).toBeLessThan(1.06);
    expect(o.start, o.key + ': jets at the start').toBeGreaterThan(1);
    expect(o.coast, o.key + ': none while she coasts round').toBe(0);
    expect(o.stop, o.key + ': jets to stop her').toBeGreaterThan(1);
    expect(o.after, o.key + ': none once she is still').toBe(0);
  }
  for (const b of r.bows) expect(b).toBeLessThan(-0.999);
  const by = Object.fromEntries(r.out.map(o => [o.key, o.took]));
  expect(by.corvette).toBeLessThan(by.frigate);
  expect(by.frigate).toBeLessThan(by.flagship);
  expect(by.flagship, 'the flagship in about three quarters of a minute').toBeGreaterThan(35);
  expect(by.flagship).toBeLessThan(55);
  expect(r.t, 'within the time the navigator allows').toBeLessThan(r.plan + 1);
  expect(r.jetsDrawn).toBe(0);
});

test('what stands at a place: built there, beside the group, a subject for the cameras; let go when the group is elsewhere', async ({
  wp
}) => {
  test.setTimeout(5 * 60 * 1000);
  await wp.boot({ query: '?loc=earth&group=frigate,corvette' });
  await wp.sim(1);
  const base = await wp.run(() => {
    __t.render();
    return { geo: renderer.info.memory.geometries, tex: renderer.info.memory.textures };
  });
  const seen = {};
  for (const loc of [
    'yard',
    'belt',
    'works',
    'hold',
    'den',
    'lair',
    'relay',
    'outpost',
    'vigil',
    'depot',
    'port',
    'ring',
    'anchorage',
    'watch',
    'belt',
    'yard'
  ]) {
    seen[loc] = await wp.run(l => {
      jumpTo(l);
      __t.sim(1);
      const S = CAM.subjects(),
        st = SETS.list[0],
        cam = CAM.persp.position.clone().applyQuaternion(LOCAL.quaternion.clone().invert());
      return {
        kind: SETS.kind,
        things: SETS.list.length,
        off: st.p.length(),
        R: st.R,
        tris: st.S ? st.S.tris : 0,
        kids: st.S ? st.S.kids.length : 0,
        plats: SETS.list.filter(o => o.plat).length,
        want: st.S.plan.plats || 0,
        def: st.S.defence,
        rubble: (SETS.fields || []).reduce((n, f) => n + f.im.count, 0),
        platsClear: SETS.list
          .filter(o => o.plat)
          .every(
            o =>
              o.p.distanceTo(st.p) > o.R + 120 && FLEET.ships.every(sh => sh.slot.distanceTo(o.p) > sh.S.R + o.R + 200)
          ),
        scene: !!SETS.scene,
        subs: S.length,
        shown: SETS.root.visible,
        at: SETS.root.position.length(),
        clear: S.filter(o => !o.group).every(o => cam.distanceTo(o.p) > o.R),
        lit: __t.stats(14).lit,
        geo: renderer.info.memory.geometries
      };
    }, loc);
    const s = seen[loc];
    expect(s.kind, loc).toBe(loc === 'belt' ? 'rocks' : loc);
    expect(s.things).toBeGreaterThan(0);
    expect(s.shown).toBe(true);
    expect(s.at, loc + ': beside the group, not left behind').toBeLessThan(1);
    expect(s.off - s.R, loc + ': clear of the formation (m)').toBeGreaterThan(300);
    expect(s.scene).toBe(true);
    expect(s.clear, loc + ': the camera is inside nothing').toBe(true);
    expect(s.tris, loc + ': a built thing in its budget').toBeGreaterThan(loc === 'relay' ? 4000 : 30000);
    expect(s.tris).toBeLessThan(380000);
    if (loc !== 'relay') {
      expect(s.kids, loc + ': a ship moored to it').toBeGreaterThan(0);
      expect(s.def, loc + ': it can defend itself').toBeGreaterThan(0);
    }
    expect(s.plats, loc + ': its gun platforms stand off it').toBe(s.want);
    expect(s.platsClear, loc + ': clear of the station and of the formation').toBe(true);
    if (['yard', 'ring', 'anchorage', 'watch', 'hold'].includes(loc)) expect(s.plats).toBeGreaterThan(1);
    if (loc === 'belt') expect(s.rubble, 'the claim: rubble round the mine').toBeGreaterThan(80);
  }
  const end = await wp.run(() => {
    jumpTo('earth');
    __t.sim(1);
    __t.render();
    return {
      geo: renderer.info.memory.geometries,
      tex: renderer.info.memory.textures,
      kind: SETS.kind,
      kids: SETS.root.children.length
    };
  });
  expect(end.kind).toBe(null);
  expect(end.kids).toBe(0);
  expect(
    end.geo,
    'every set let go: nothing piles up (the sphere of a body more or less in view: a few either way)'
  ).toBeLessThanOrEqual(base.geo + 4);
  expect(end.tex).toBe(base.tex);
});

test('a station falls astern as the group leaves and grows ahead as it comes', async ({ wp }) => {
  test.setTimeout(5 * 60 * 1000);
  await wp.boot({ query: '?loc=yard&pace=0.15&group=frigate,corvette' });
  const r = await wp.run(() => {
    NAV.go('works');
    const tr = NAV.trip,
      out = { left: [], came: [], kinds: [], hid: false, back: false, ahead: -9 };
    for (let i = 0; i < 20 * 500 && !(NAV.phase === 'orbit' && !NAV.trip); i++) {
      step(0.05);
      const d = SETS.root.position.length();
      if (NAV.phase === 'burn1' && i % 20 === 0) out.left.push(Math.round(d));
      if (NAV.phase === 'burn1' && !SETS.root.visible) out.hid = true;
      if (NAV.phase === 'burn2') {
        if (SETS.root.visible) {
          out.back = true;
          if (i % 4 === 0) out.came.push(Math.round(d));
          if (d > 5000)
            out.ahead = Math.max(
              out.ahead,
              SETS.root.position
                .clone()
                .normalize()
                .dot(new V3(...NAV.at.head).negate())
            );
        }
      }
      if (out.kinds[out.kinds.length - 1] !== SETS.kind) out.kinds.push(SETS.kind);
    }
    return Object.assign(out, {
      end: SETS.root.position.length(),
      loc: NAV.loc,
      shown: SETS.root.visible,
      far: SETS.FAR
    });
  });
  expect(r.kinds, 'the yard, then at the flip what is at the other end').toEqual(['yard', 'works']);
  expect(r.loc).toBe('works');
  expect(r.left.length).toBeGreaterThan(3);
  for (let i = 1; i < r.left.length; i++)
    expect(r.left[i], 'ever farther astern').toBeGreaterThanOrEqual(r.left[i - 1]);
  expect(r.left[r.left.length - 1]).toBeGreaterThan(r.far);
  expect(r.hid, 'hidden once it is far').toBe(true);
  expect(r.back, 'seen again on the way in').toBe(true);
  expect(r.came.length).toBeGreaterThan(2);
  for (let i = 1; i < r.came.length; i++) expect(r.came[i], 'ever nearer').toBeLessThanOrEqual(r.came[i - 1]);
  expect(r.ahead, 'it lies ahead along the way the group flies').toBeGreaterThan(0.9);
  expect(r.end, 'and the group stops beside it').toBeLessThan(1);
  expect(r.shown).toBe(true);
});

test('the showroom shows the stations and the den', async ({ wp }) => {
  const sizes = {};
  for (const k of [
    'relay',
    'outpost',
    'vigil',
    'depot',
    'yard',
    'works',
    'hold',
    'den',
    'lair',
    'mine',
    'port',
    'ring',
    'watch',
    'anchorage'
  ]) {
    await wp.boot({ query: '?s=' + k + '&fill=1&d=2.2', page: 'showroom.html' });
    await wp.sim(1);
    const r = await wp.run(() => ({ name: ship.name, tris: ship.tris, len: ship.len, R: ship.R, st: __t.stats(20) }));
    sizes[k] = Math.round(Math.max(r.len, k === 'ring' ? 2100 : 0));
    expect(r.tris, k).toBeGreaterThan(k === 'relay' ? 4000 : 30000);
    expect(r.st.lit, k + ': on the screen').toBeGreaterThan(0.01);
  }
  /* of every size (the user, 2026-12-13): from a relay no one lives on to stations of kilometres */
  expect(sizes.relay).toBeLessThan(300);
  expect(sizes.outpost).toBeGreaterThan(300);
  expect(sizes.outpost).toBeLessThan(560);
  expect(sizes.depot).toBeGreaterThan(450);
  expect(sizes.yard).toBeGreaterThan(1000);
  expect(sizes.port).toBeGreaterThan(1200);
  expect(sizes.ring).toBeGreaterThan(2000);
  expect(sizes.watch).toBeGreaterThan(2300);
  expect(sizes.anchorage).toBeGreaterThan(3200);
});

test('stations are put together from modules: another seed is another station, the same seed the same one; all but a relay carry a defence module', async ({
  wp
}) => {
  await wp.boot({ page: 'showroom.html', query: '?s=relay' });
  const r = await wp.run(() => {
    const out = {};
    for (const k of [
      'relay',
      'outpost',
      'depot',
      'yard',
      'port',
      'anchorage',
      'ring',
      'works',
      'hold',
      'vigil',
      'watch'
    ]) {
      const P = [1, 2, 3, 4, 5, 6].map(s => stationPlan(k, s)),
        sig = p => p.mods.map(m => m[0] + JSON.stringify(m[1] || {})).join('|');
      out[k] = {
        kinds: new Set(P.map(sig)).size,
        orders: new Set(P.map(p => p.mods.map(m => m[0]).join('+'))).size,
        same: sig(stationPlan(k, 3)) === sig(P[2]),
        def: Math.min(...P.map(p => p.mods.filter(m => MOD[m[0]].def).length)),
        known: P.every(p => p.mods.every(m => MOD[m[0]])),
        first: P[0].mods[0][0],
        n: Math.min(...P.map(p => p.mods.length))
      };
    }
    const a = buildStation(stationPlan('yard', 1)),
      b = buildStation(stationPlan('yard', 3)),
      d = {
        lenA: a.len,
        lenB: b.len,
        modsA: a.mods.map(m => m.mod),
        gaps: a.mods.every((m, i) => !i || Math.abs(a.mods[i - 1].x + a.mods[i - 1].len - m.x) < 1e-6),
        span: a.mods[a.mods.length - 1].x + a.mods[a.mods.length - 1].len - a.mods[0].x,
        turrets: a.mounts.length,
        big: a.mounts.filter(t => t.size === 'L').length
      };
    a.dispose();
    b.dispose();
    const G = buildPlatform(null, 1),
      plat = { len: G.len, L: G.mounts.filter(t => t.size === 'L').length, n: G.mounts.length };
    G.dispose();
    return { out, d, plat, mods: Object.keys(MOD).length, defs: Object.keys(MOD).filter(k => MOD[k].def) };
  });
  expect(r.mods, 'the catalogue of modules').toBeGreaterThan(20);
  expect(r.defs.sort()).toEqual(['bastions', 'battery', 'cells', 'keep']);
  for (const k in r.out) {
    const o = r.out[k];
    expect(o.known, k).toBe(true);
    expect(o.same, k + ': a seed gives one station').toBe(true);
    expect(o.kinds, k + ': six seeds, six stations').toBeGreaterThanOrEqual(k === 'vigil' ? 3 : 5);
    expect(o.n).toBeGreaterThanOrEqual(3);
    if (k !== 'relay') expect(o.def, k + ': every variant carries a defence module').toBeGreaterThan(0);
    if (!['vigil', 'watch', 'relay'].includes(k))
      expect(o.orders, k + ': the order of its modules differs too').toBeGreaterThan(2);
  }
  expect(r.d.gaps, 'modules end to end').toBe(true);
  expect(Math.abs(r.d.lenA - r.d.lenB), 'two yards, two lengths').toBeGreaterThan(20);
  expect(r.d.modsA[0]).toBe('aft');
  expect(r.d.modsA[r.d.modsA.length - 1]).toBe('dock');
  expect(r.d.modsA.some(m => m === 'battery' || m === 'cells')).toBe(true);
  expect(r.d.turrets).toBeGreaterThan(10);
  expect(r.plat.len).toBeGreaterThan(60);
  expect(r.plat.len).toBeLessThan(120);
  expect(r.plat.L, 'a gun platform carries a great turret').toBe(1);
  expect(r.plat.n).toBeGreaterThan(4);
});

test('a rock base: everything on decks clear of the rock; the den has a quarry and more sites than the lair, which has none', async ({
  wp
}) => {
  test.setTimeout(4 * 60 * 1000);
  await wp.boot({ page: 'showroom.html', query: '?s=relay' });
  const r = await wp.run(() => {
    const out = {},
      v = new V3(),
      s = new V3();
    for (const [k, seed] of [
      ['den', 1],
      ['lair', 1],
      ['mine', 1],
      ['den', 3]
    ]) {
      const S = STATIONS[k].build(null, seed),
        f = S.rock.f,
        RR = S.rock.RR,
        hull = S.group.children.find(c => c.name === 'hull'),
        P = hull.geometry.attributes.position;
      let deep = 0,
        high = 0,
        sunk = 0,
        all = 0;
      for (let i = 0; i < P.count; i += 3) {
        v.fromBufferAttribute(P, i);
        const l = v.length();
        rockAt(f, v.x / f.sq[0], v.y / f.sq[1], v.z / f.sq[2], s).multiplyScalar(RR);
        deep = Math.max(deep, s.length() - l);
        if (s.length() - l > 20) sunk++;
        all++;
        high = Math.max(high, l - s.length());
      }
      const Q = S.plan.quarry,
        q = Q ? new V3(...Q.dir).normalize() : null;
      out[k + seed] = {
        sites: S.sites,
        quarry: S.quarry,
        deep,
        high,
        sunk: sunk / all,
        guns: S.mounts.length,
        kids: S.kids.length,
        RR,
        floor: q
          ? rockAt(f, q.x, q.y, q.z, s).length() / Math.hypot(q.x * f.sq[0], q.y * f.sq[1], q.z * f.sq[2])
          : null,
        cut: q ? [f.cut(q.x, q.y, q.z), f.cut(-q.x, -q.y, -q.z)] : null,
        tris: S.tris
      };
      S.dispose();
    }
    return out;
  });
  for (const k in r) {
    expect(
      r[k].sunk,
      k + ': nothing is sunk into the rock but the feet of the legs (the share of points over 20 m down)'
    ).toBeLessThan(0.03);
    expect(r[k].deep, k + ': and those not far (a long leg on a quarry wall)').toBeLessThan(120);
    expect(r[k].high, k + ': and the buildings stand up from it').toBeGreaterThan(60);
    expect(r[k].kids).toBeGreaterThan(0);
    expect(r[k].guns).toBeGreaterThan(2);
  }
  expect(r.den1.quarry).toBe(true);
  expect(r.mine1.quarry).toBe(true);
  expect(r.lair1.quarry, 'not every base has a quarry').toBe(false);
  expect(r.den1.floor, 'the pit is cut deep into the rock').toBeLessThan(0.86);
  expect(r.den1.cut).toEqual([1, 0]);
  expect(r.mine1.floor).toBeLessThan(0.84);
  expect(r.den1.sites, 'more buildings than the first den had (eleven)').toBeGreaterThan(15);
  expect(r.den1.sites).toBeGreaterThan(r.lair1.sites);
  expect(r.mine1.RR).toBeGreaterThan(r.den1.RR);
  expect(r.den1.RR).toBeGreaterThan(r.lair1.RR);
});

test('an on-board camera rides a ship: outside her hull, turning with her; shots fade in and out unhurried', async ({
  wp
}) => {
  await wp.boot({ query: '?loc=earth&shot=board&shotlen=20' });
  const r = await wp.run(() => {
    const out = { n: 0, kinds: new Set(), ships: new Set(), inside: 0, fades: [] };
    for (let k = 0; k < 14; k++) {
      CAM.shot = null;
      step(0.05);
      const s = CAM.shot;
      out.kinds.add(s.kind);
      if (!s.board) continue;
      out.n++;
      out.ships.add(s.board.sh.key);
      const H = s.board.sh.S,
        a = WORK.span(H, s.board.p.x - 4, s.board.p.x + 4, 1e9);
      if (s.board.p.y < a.y1 && s.board.p.y > a.y0 && s.board.p.z < a.z1 && s.board.p.z > a.z0) out.inside++;
    }
    const sh = CAM.shot.board.sh,
      g = sh.S.group,
      rel = () =>
        CAM.persp.position
          .clone()
          .applyQuaternion(LOCAL.quaternion.clone().invert())
          .sub(g.position)
          .applyQuaternion(g.quaternion.clone().invert()),
      p0 = rel();
    sh.q.multiply(new THREE.Quaternion().setFromAxisAngle(new V3(0, 1, 0), 0.6));
    FLEET.pose(sh);
    const f0 = CAM.fade;
    __t.sim(0.5);
    out.rides = rel().distanceTo(p0);
    out.fadeEarly = [f0, CAM.fade];
    __t.sim(2);
    out.full = CAM.fade;
    out.F = CAM.F;
    out.stats = (__t.render(), __t.stats());
    return { ...out, kinds: [...out.kinds], ships: out.ships.size };
  });
  expect(r.kinds).toEqual(['board']);
  expect(r.n).toBe(14);
  expect(r.ships, 'any ship of the group').toBeGreaterThan(2);
  expect(r.inside, 'never inside the hull it rides').toBe(0);
  expect(r.rides, 'it turns with her').toBeLessThan(0.5);
  expect(r.F).toBeGreaterThan(1);
  expect(r.fadeEarly[1], 'half a second in: still coming out of the dark').toBeLessThan(0.5);
  expect(r.full).toBe(1);
  expect(r.stats.spread).toBeGreaterThan(20);
});

test('the cameras look at a lit side and at what is doing something', async ({ wp }) => {
  await wp.boot({ query: '?loc=earth&shotlen=20' });
  const r = await wp.run(() => {
    const out = { lit: 0, n: 0, busy: 0, idle: 0 },
      sun = new V3(),
      fr = FLEET.ships[2];
    fr.work = {
      tgt: null,
      drive: 0,
      moves: [],
      m: {
        L: {
          len: 1,
          T: 1e9,
          tm: 1,
          c: 0,
          a: 1,
          tab: new Array(33).fill(0),
          p0: fr.slot.clone(),
          p1: fr.slot.clone(),
          p2: fr.slot.clone(),
          p3: fr.slot.clone()
        },
        to: fr.slot.clone(),
        hold: 1e9
      },
      stage: 'hold',
      t: 0
    };
    WORK.nextDock = 1e9;
    for (let k = 0; k < 300; k++) {
      CAM.shot = null;
      step(0.05);
      const s = CAM.shot;
      if (!s || s.board || s.kind === 'sun') continue;
      CAM.local(SPACE.dirTo('sun', new V3()), sun);
      const l = new V3();
      CAM.look(s, 0, l);
      if (SPACE.seen > 0.3) {
        out.n++;
        if (l.dot(sun) < 0.16) out.lit++;
      }
      if (s.sub.ship === fr) out.busy++;
      else if (s.sub.ship && s.sub.ship.i && s.sub.ship.S) out.idle++;
    }
    out.w = [FLEET.busy(fr), FLEET.busy(FLEET.ships[1])];
    fr.work = null;
    return out;
  });
  expect(r.n).toBeGreaterThan(40);
  expect(r.lit / r.n, 'most shots stand on the sunlit side').toBeGreaterThan(0.8);
  expect(r.w).toEqual([3, 1]);
  expect(r.busy, 'the ship on an errand is looked at more than the other five escorts each').toBeGreaterThan(
    (r.idle / 5) * 1.6
  );
});

/* the user, 2026-12-16: an on-board camera inside the tanker's tanks and lattice. Every class of the group, every on-board view it gives:
   rays through the frame (the hull, as three sees it) find most of the view open and its middle clear */
test('on-board cameras: clear of the hull, the view open', async ({ wp }) => {
  test.setTimeout(300000);
  await wp.boot({
    query: '?loc=earth&shotlen=60&group=flagship,destroyer,frigate,corvette,tanker,miner,battleship,tender,cruiser'
  });
  const r = await wp.run(() => {
    const out = {},
      rc = new THREE.Raycaster(),
      P = CAM.persp;
    for (const sh of FLEET.ships) {
      const k = sh.S.key;
      out[k] = { n: 0, bad: 0, none: 0 };
      CAM.forceSub = k;
      for (let t = 0; t < 12; t++) {
        const s = CAM.boardShot();
        if (!s) {
          out[k].none++;
          continue;
        }
        out[k].n++;
        CAM.shot = s;
        s.t = 0.5;
        __t.sim(0.05);
        P.updateMatrixWorld();
        const hull = sh.S.group.children.filter(o => o.isMesh && !o.isInstancedMesh && o.name !== 'decal'),
          L = sh.S.len;
        let open = 0,
          mid = true;
        for (let i = -2; i <= 2; i++)
          for (let j = -2; j <= 2; j++) {
            rc.setFromCamera({ x: i * 0.4, y: j * 0.4 }, P);
            const h = rc.intersectObjects(hull, false)[0],
              far = !h || h.distance > 0.2 * L;
            if (far) open++;
            if (!i && !j && !far) mid = false;
          }
        if (open < 15 || !mid) out[k].bad++;
      }
    }
    CAM.forceSub = null;
    return out;
  });
  console.log('board views', JSON.stringify(r));
  for (const k in r) {
    expect(r[k].n, k + ': an on-board view at all').toBeGreaterThan(0);
    expect(r[k].bad, k + ': views blocked by her own hull').toBeLessThanOrEqual(1);
  }
});

/* the user, 2026-12-16: at the yard, high over the Earth, every shot was against the Sun */
test('the director looks against the Sun rarely, wherever the group lies (high over the Earth too)', async ({ wp }) => {
  test.setTimeout(300000);
  const r = {};
  for (const loc of ['yard', 'earth', 'moon']) {
    await wp.boot({ query: `?loc=${loc}&shotlen=8` });
    r[loc] = await wp.run(() => {
      const v = new V3();
      let n = 0,
        bad = 0,
        sun = 0;
      for (let i = 0; i < 60; i++) {
        CAM.shot = null;
        step(0.05);
        const s = CAM.shot;
        if (!s || s.board) continue;
        n++;
        if (s.kind === 'sun') {
          sun++;
          continue;
        }
        const up = CAM.local(SPACE.dirTo('sun', new V3()), new V3());
        CAM.look(s, 0, v);
        if (SPACE.seen > 0.3 && v.dot(up) > 0.5) bad++;
      }
      return { n, bad, sun };
    });
  }
  console.log('against the Sun', JSON.stringify(r));
  for (const k in r) {
    expect(r[k].bad / r[k].n, k + ': shots against the Sun').toBeLessThan(0.15);
    expect(r[k].sun / r[k].n, k + ': straight into it').toBeLessThan(0.15);
  }
});

/* the user, 2026-12-18: flying sunwards to Mercury it was never seen — a shot of where the group is bound is of the body, whatever the light */
test('on a flight the director looks at where the group is bound, the Sun behind it or not', async ({ wp }) => {
  test.setTimeout(300000);
  await wp.boot({ query: '?loc=earth&to=mercury&pace=0.3&shotlen=8' });
  const r = await wp.run(() => {
    for (let i = 0; i < 600 && NAV.phase !== 'burn1'; i++) __t.sim(0.5);
    const v = new V3();
    let n = 0,
      dest = 0,
      sunward = 0;
    for (let i = 0; i < 80; i++) {
      CAM.shot = null;
      step(0.05);
      const s = CAM.shot;
      if (!s || s.board) continue;
      n++;
      if (s.kind === 'body' && s.target === 'mercury') {
        dest++;
        CAM.look(s, 0, v);
        if (v.dot(CAM.local(SPACE.dirTo('sun', new V3()), new V3())) > 0.5) sunward++;
      }
    }
    return { phase: NAV.phase, n, dest, sunward };
  });
  console.log('bound for Mercury', JSON.stringify(r));
  expect(r.phase).toBe('burn1');
  expect(r.dest / r.n, 'Mercury, where the group is bound, filmed').toBeGreaterThan(0.12);
  expect(r.sunward, 'looking sunwards at it').toBeGreaterThan(0);
});

/* the user, 2026-12-17: at Neptune the director filmed the group as if upside down (a shot of a neighbour took its pole for the frame's up) */
test("the director never shows the group upside down nor on its side (a neighbour's pole, a planet's)", async ({
  wp
}) => {
  test.setTimeout(300000);
  const r = {};
  for (const loc of ['earth', 'relay', 'watch']) {
    await wp.boot({ query: `?loc=${loc}&shotlen=8` });
    r[loc] = await wp.run(() => {
      const inv = new THREE.Quaternion();
      let n = 0,
        bad = 0;
      for (let i = 0; i < 60; i++) {
        CAM.shot = null;
        step(0.05);
        const s = CAM.shot;
        if (!s || s.board) continue;
        inv.copy(LOCAL.quaternion).invert();
        const up = new V3(0, 1, 0).applyQuaternion(CAM.persp.quaternion).applyQuaternion(inv),
          fwd = new V3(0, 0, -1).applyQuaternion(CAM.persp.quaternion).applyQuaternion(inv),
          g = new V3(0, 1, 0).addScaledVector(fwd, -fwd.y);
        if (g.lengthSq() < 0.05) continue; // (looking straight down or up: no way is up)
        n++;
        if (up.dot(g.normalize()) < 0.5) bad++;
      }
      return { n, bad };
    });
  }
  console.log('upright', JSON.stringify(r));
  for (const k in r) expect(r[k].bad, k + ': shots with the group on its side or upside down').toBe(0);
});

/* the user, 2026-12-17: for the camera on the great guns — the barrels' recoil, the reload at the loading angle */
test('a great gun recoils at the shot, is brought to the loading angle while it reloads and laid on its target again', async ({
  wp
}) => {
  await wp.boot({ query: '?loc=earth&sim=0&tour=0' });
  const r = await wp.run(() => {
    const S = buildShip('battleship'),
      t = S.turrets.find(x => x.mount.size === 'L' && x.arm.W.role === 'guns'),
      m = new THREE.Matrix4(),
      h = new THREE.Matrix4(),
      look = () => {
        t.arm.gun.getMatrixAt(t.i, m);
        t.arm.house.getMatrixAt(t.i, h);
        const gx = new V3(1, 0, 0).transformDirection(m),
          hx = new V3(1, 0, 0).transformDirection(h),
          hy = new V3(0, 1, 0).transformDirection(h),
          gp = new V3().setFromMatrixPosition(m),
          hp = new V3().setFromMatrixPosition(h);
        return { el: Math.atan2(gx.dot(hy), gx.dot(hx)), along: gp.sub(hp).dot(hx) };
      };
    t.e = t.te = 0.6;
    t.wait = 1e9;
    S.tick(0.01, { drive: 0, alert: true, T: 0 });
    const a0 = look();
    S.fired(t, 4);
    S.tick(0.06, { drive: 0, alert: true, T: 0 });
    const a1 = look();
    for (let i = 0; i < 40; i++) S.tick(0.05, { drive: 0, alert: true, T: 0 });
    const a2 = look();
    for (let i = 0; i < 60; i++) S.tick(0.05, { drive: 0, alert: true, T: 0 });
    const a3 = look();
    S.fired(t, 4);
    for (let i = 0; i < 36; i++) S.tick(0.05, { drive: 0, alert: true, T: 0 });
    const mid = look().el;
    S.fired(t, 4);
    S.tick(0.05, { drive: 0, alert: true, T: 0 });
    const jump = Math.abs(look().el - mid); // (fired again at the loading angle: the barrels rise, they do not snap)
    S.dispose();
    return { a0, a1, a2, a3, jump };
  });
  console.log('recoil', JSON.stringify(r));
  expect(r.a1.along, 'thrown back').toBeLessThan(r.a0.along - 2);
  expect(Math.abs(r.a2.el - 0.09), 'at the loading angle').toBeLessThan(0.05);
  expect(Math.abs(r.a3.el - 0.6), 'laid again').toBeLessThan(0.05);
  expect(Math.abs(r.a3.along - r.a0.along)).toBeLessThan(0.01);
  expect(r.jump, 'no snap').toBeLessThan(0.05);
});
