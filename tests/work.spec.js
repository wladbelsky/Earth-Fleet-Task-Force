// The work at a place on the screen (js/work.js): the flagship's boats, the group's ships on errands, who else is there
const { test, expect } = require('./support/harness');
const run = () => {
  for (const c of WORK.craft) c.wait = c.i * 2;
};

test('the boats lie on the flagship: shuttles on the pads, tugs at the arms, drones in the hangar; at rocks drones cut, tugs bring pods, jets fire; all come back', async ({
  wp
}) => {
  test.setTimeout(5 * 60 * 1000);
  await wp.boot({ query: '?loc=belt' });
  const r = await wp.run(run => {
    const F = FLEET.ships[0].S.group,
      hull = WORK.span(FLEET.ships[0].S, -1e9, 1e9, 1e9),
      out = {
        n: WORK.craft.length,
        keys: WORK.craft.map(c => c.key).join(),
        parked: WORK.craft.map(c => c.S.group.parent === F && c.S.group.visible === (c.key !== 'drone')),
        cut: 0,
        pod: 0,
        near: 1e9,
        lit: 0,
        maxOut: 0,
        bad: 0,
        spark: 0,
        homed: 0,
        jets: 0
      };
    out.park = WORK.craft.map(c => [c.key, Math.round(c.park.p.x), Math.round(c.park.p.y), Math.round(c.park.p.z)]);
    out.gang = WORK.gangZ;
    out.hullZ = hull.z1;
    eval('(' + run + ')()');
    const was = WORK.craft.map(() => false);
    for (let i = 0; i < 20 * 400; i++) {
      step(0.05);
      let o = 0;
      out.jets = Math.max(out.jets, WORK.jets.count);
      WORK.craft.forEach((c, k) => {
        if (was[k] && !c.out) out.homed++;
        was[k] = c.out;
        if (!c.out) return;
        o++;
        if (!Number.isFinite(c.pos.x + c.q.w)) out.bad++;
        if (c.cut) out.cut++;
        if (c.spark && c.spark.visible) {
          out.spark++;
          out.sparkFar = Math.max(out.sparkFar || 0, c.spark.position.distanceTo(c.pos));
        }
        if (c.pod && c.pod.visible) out.pod++;
        if (c.drive) out.lit++;
        for (const sh of FLEET.ships)
          if (sh.i && !sh.work) out.near = Math.min(out.near, c.pos.distanceTo(sh.slot) - sh.S.len * 0.1);
      });
      out.maxOut = Math.max(out.maxOut, o);
    }
    out.launches = WORK.launches;
    out.back = WORK.craft.filter(c => !c.out).every(c => c.S.group.parent === F);
    return out;
  }, run.toString());
  expect(r.n).toBe(7);
  expect(r.keys).toBe('shuttle,shuttle,tug,tug,drone,drone,drone');
  expect(r.parked, 'aboard and seen there (the drones in the hangar)').toEqual([
    true,
    true,
    true,
    true,
    true,
    true,
    true
  ]);
  expect(r.bad).toBe(0);
  expect(r.park[0][1]).toBe(107);
  expect(r.park[1][1]).toBe(73);
  expect(r.park[0][2], 'on the deck, not in it').toBeGreaterThan(17);
  expect(r.park[0][2]).toBeLessThan(26);
  expect(r.park[2][3], 'a tug lies outside the arm').toBeGreaterThan(30);
  expect(r.park[2][3]).toBeLessThan(80);
  expect(r.gang).toBeGreaterThan(30);
  expect(r.gang).toBeLessThan(70);
  expect(r.cut, 'drones cut').toBeGreaterThan(400);
  expect(r.sparkFar, 'the hot spot is on the rock under the drone').toBeLessThan(120);
  expect(r.pod, 'tugs carry pods').toBeGreaterThan(300);
  expect(r.lit).toBeGreaterThan(1000);
  expect(r.jets, 'reaction jets on the boats').toBeGreaterThan(1);
  expect(r.maxOut).toBeGreaterThanOrEqual(4);
  expect(r.launches).toBeGreaterThan(8);
  expect(r.homed).toBeGreaterThan(4);
  expect(r.back).toBe(true);
  expect(r.near, 'no boat through a ship').toBeGreaterThan(5);
});

test('at a station: boats go to it and to the escorts; told to leave, everything is back before the drives light; a full group sends nobody for stores', async ({
  wp
}) => {
  test.setTimeout(5 * 60 * 1000);
  await wp.boot({ query: '?loc=earth&sim=1&pace=0.3' });
  const r = await wp.run(run => {
    const S = SIM.S,
      out = {};
    jumpTo('yard');
    S.loc = 'yard';
    S.fuel = 30;
    S.budget = 0;
    eval('(' + run + ')()');
    const st = SETS.list[0];
    let atSt = 0,
      atShip = 0,
      far = 0;
    for (let i = 0; i < 20 * 150; i++) {
      step(0.05);
      for (const c of WORK.craft)
        if (c.out && !c.leg) {
          if (c.pos.distanceTo(st.p) < st.R) atSt++;
          else if (FLEET.ships.some(sh => sh.i && c.pos.distanceTo(sh.slot) < 80)) atShip++;
        }
      for (const c of WORK.craft) if (c.out) far = Math.max(far, c.pos.length());
    }
    out.atSt = atSt;
    out.atShip = atShip;
    out.far = far;
    out.stFar = st.p.length() + st.R;
    out.drones = WORK.craft.filter(c => c.key === 'drone' && c.out).length;
    out.out0 = WORK.craft.filter(c => c.out).length;
    out.tanker = !!FLEET.ships.find(sh => sh.key === 'tanker').work;
    WORK.flagDock = 0;
    __t.sim(60);
    out.awayBefore = FLEET.ships
      .filter(sh => sh.work)
      .map(sh => sh.key)
      .join();
    for (const c of WORK.craft) c.wait = 0;
    for (let i = 0; i < 6000 && !WORK.craft.some(c => c.out && !c.guest && !c.rush); i++) step(0.05);
    S.fuel = 100;
    SIM.go('moon');
    let rush = 0,
      jump = 0,
      form = 0,
      alignEarly = 0;
    const prev = FLEET.ships.map(sh => sh.slot.clone());
    for (let i = 0; i < 20 * 700 && NAV.phase !== 'burn1'; i++) {
      step(0.05);
      rush = Math.max(rush, WORK.craft.filter(c => c.rush).length);
      if (WORK.busy()) {
        form++;
        if (NAV.phase !== 'orbit') alignEarly++;
      }
      FLEET.ships.forEach((sh, k) => {
        jump = Math.max(jump, sh.slot.distanceTo(prev[k]));
        prev[k].copy(sh.slot);
      });
    }
    out.jump = jump;
    out.form = form / 20;
    out.alignEarly = alignEarly;
    UI.draw();
    out.outAtBurn = WORK.craft.filter(c => c.out).length;
    __t.sim(2);
    out.rush = rush;
    out.away = FLEET.ships.filter(sh => sh.work || sh.slot.distanceTo(sh.slot0) > 0.01).length;
    out.aboard = WORK.craft.every(c => c.S.group.parent === FLEET.ships[0].S.group);
    jumpTo('yard');
    S.loc = 'yard';
    S.dest = null;
    SIM.leaving = null;
    S.fuel = S.ammo = S.spares = 100;
    eval('(' + run + ')()');
    __t.sim(40);
    out.fullOp = WORK.opAt('yard');
    out.tugs = WORK.craft.filter(c => c.key === 'tug' && c.out).length;
    return out;
  }, run.toString());
  expect(r.atSt, 'boats lie off the station').toBeGreaterThan(200);
  expect(r.atShip, 'and off the escorts').toBeGreaterThan(50);
  expect(r.far).toBeLessThan(r.stFar + 200);
  expect(r.drones).toBe(0);
  expect(r.out0).toBeGreaterThan(0);
  expect(r.tanker, 'the tanker goes alongside the station').toBe(true);
  expect(r.awayBefore, 'the flagship and the tanker were at the station').toContain('flagship');
  expect(r.jump, 'they fly back: no ship is moved at once').toBeLessThan(3);
  expect(r.form, 'the group waits for them').toBeGreaterThan(30);
  expect(r.form).toBeLessThan(420);
  expect(r.alignEarly, 'no turn to leave before all are back').toBe(0);
  expect(r.rush).toBeGreaterThan(0);
  expect(r.outAtBurn, 'aboard before the burn').toBe(0);
  expect(r.away, 'every ship in her place').toBe(0);
  expect(r.aboard).toBe(true);
  expect(r.fullOp).toBe('idle');
  expect(r.tugs).toBe(0);
});

test('the ships take part: the mining ship goes to a rock and lies off it, her cage towards it; an escort comes alongside the port gangways and goes back', async ({
  wp
}) => {
  test.setTimeout(8 * 60 * 1000);
  await wp.boot({ query: '?loc=belt' });
  const r = await wp.run(() => {
    const out = {},
      M = FLEET.ships.find(sh => sh.key === 'miner'),
      F = FLEET.ships[0];
    for (const c of WORK.craft) c.wait = 1e9;
    WORK.nextDock = 1e9;
    let lit = 0,
      t = 0;
    for (; t < 20 * 600 && !(M.work && M.work.stage === 'hold'); t++) {
      step(0.05);
      if (M.S.drive > 0.5) lit++;
    }
    out.t = t / 20;
    out.lit = lit;
    const rk = WORK.minerRock;
    out.off = M.slot.distanceTo(rk.p) - Math.max(rk.s.x, rk.s.y, rk.s.z);
    out.moved = M.slot.distanceTo(M.slot0);
    __t.sim(60);
    const bow = new V3(1, 0, 0).applyQuaternion(M.q),
      to = rk.p.clone().sub(M.slot).normalize();
    out.face = bow.dot(to);
    out.still = M.work && M.work.stage;
    out.clear = Math.min(
      ...FLEET.ships.filter(s => s !== M).map(s => M.slot.distanceTo(s.slot) - s.S.R * 0.3 - M.S.R * 0.3)
    );
    /* an escort to the gangways */
    WORK.nextDock = 0;
    step(0.05);
    const E = FLEET.ships.find(sh => sh.work && sh.work.dock);
    out.who = E && E.key;
    let docked = null,
      minGap = 1e9;
    for (let i = 0; i < 20 * 900 && E.work; i++) {
      step(0.05);
      const W = E.work;
      if (W && W.m && W.m.lateral && W.stage === 'hold' && W.m.hold > 50 && !docked) {
        const bw = new V3(1, 0, 0).applyQuaternion(E.q);
        docked = {
          z: E.slot.z - F.S.group.position.z,
          x: E.slot.x - F.S.group.position.x,
          y: E.slot.y,
          bow: bw.x,
          drive: E.S.drive
        };
      }
      if (Math.abs(E.slot.x - F.slot.x) < 250)
        minGap = Math.min(minGap, Math.hypot(E.slot.z - F.slot.z, E.slot.y - F.slot.y));
    }
    out.docked = docked;
    out.minGap = minGap;
    out.gang = WORK.gangZ;
    out.home = E.slot.distanceTo(E.slot0);
    out.errands = WORK.errands;
    jumpTo('earth');
    step(0.05);
    out.snap = M.slot.distanceTo(M.slot0) + (M.work ? 1 : 0);
    return out;
  });
  expect(r.moved, 'she left her slot').toBeGreaterThan(300);
  expect(r.lit, 'on her own drive').toBeGreaterThan(200);
  expect(r.off, 'off the rock, not in it').toBeGreaterThan(100);
  expect(r.off).toBeLessThan(260);
  expect(r.face, 'her cage towards the rock').toBeGreaterThan(0.97);
  expect(r.still).toBe('hold');
  expect(r.clear).toBeGreaterThan(0);
  expect(['corvette', 'frigate', 'destroyer']).toContain(r.who);
  expect(r.docked, 'she lay alongside').toBeTruthy();
  expect(r.docked.z, 'to port').toBeLessThan(-r.gang);
  expect(r.docked.z).toBeGreaterThan(-r.gang - 45);
  expect(Math.abs(r.docked.y)).toBeLessThan(1);
  expect(r.docked.bow, 'bows as the flagship').toBeGreaterThan(0.99);
  expect(r.docked.drive).toBeLessThan(0.05);
  expect(r.minGap, 'never nearer the flagship than her berth').toBeGreaterThan(r.gang);
  expect(r.home).toBeLessThan(0.01);
  expect(r.errands).toBeGreaterThanOrEqual(2);
  expect(r.snap, 'put elsewhere: every ship in her slot').toBe(0);
});

test('who else is there: a convoy brings two haulers to lie off the station and they leave when it is done; an inspection finds a dark hull adrift and the shuttles go across', async ({
  wp
}) => {
  test.setTimeout(8 * 60 * 1000);
  await wp.boot({ query: '?loc=yard&scene=convoy' });
  const a = await wp.run(() => {
    const out = {},
      st = SETS.list[0];
    for (const c of WORK.craft) c.wait = 1e9;
    WORK.nextDock = 1e9;
    step(0.05);
    out.n = WORK.guests.length;
    out.keys = WORK.guests.map(c => c.key).join();
    out.start = WORK.guests.map(c => Math.round(c.pos.length()));
    let t = 0;
    for (; t < 20 * 900 && !WORK.guests.every(c => c.hold > 1e8); t++) step(0.05);
    out.t = t / 20;
    out.lie = WORK.guests.map(c => c.pos.distanceTo(st.p) < st.R + 400);
    __t.sim(40);
    out.bow = WORK.guests.map(c => new V3(1, 0, 0).applyQuaternion(c.q).x);
    out.subs = CAM.subjects().filter(s => s.guest).length;
    out.clear = Math.min(...WORK.guests.flatMap(c => FLEET.ships.map(s => c.pos.distanceTo(s.slot) - s.S.R - c.S.R)));
    WORK.force = null;
    for (t = 0; t < 20 * 900 && WORK.guests.length; t++) step(0.05);
    out.left = WORK.guests.length;
    out.kids =
      WORK.root.children.filter(o => !WORK.glows.includes(o)).length -
      (WORK.tnext ? WORK.tnext.length : 0) -
      WORK.spares.size; // (made ready unseen: the next of the traffic, a fight's; the lifters' two glows stay)
    return out;
  });
  expect(a.n).toBe(2);
  expect(a.keys).toBe('freighter,lighter');
  for (const d of a.start) expect(d, 'they come in from afar').toBeGreaterThan(2000);
  expect(a.lie).toEqual([true, true]);
  for (const b of a.bow) expect(b, 'bows as the group').toBeGreaterThan(0.98);
  expect(a.subs).toBe(2);
  expect(a.clear, 'clear of the group').toBeGreaterThan(0);
  expect(a.left, 'gone when it is done').toBe(0);
  expect(a.kids).toBe(0);
  await wp.boot({ query: '?loc=moon&scene=inspect' });
  const b = await wp.run(() => {
    const out = {};
    for (const c of WORK.craft) c.wait = c.key === 'shuttle' ? 1 + c.j * 20 : 1e9;
    WORK.nextDock = 1e9;
    step(0.05);
    const D = WORK.drifter;
    out.has = !!D;
    out.far = D.p.length() - FLEET.R;
    out.dark = D.S.U.lights.value;
    const q0 = D.S.group.quaternion.clone();
    let at = 0;
    for (let i = 0; i < 20 * 300; i++) {
      step(0.05);
      for (const c of WORK.craft) if (c.out && !c.leg && c.pos.distanceTo(D.p) < D.R) at++;
    }
    out.tumble = q0.angleTo(D.S.group.quaternion);
    out.at = at;
    out.sub = CAM.subjects().some(s => s.ship && s.ship.key === 'drifter');
    WORK.force = null;
    jumpTo('earth');
    step(0.05);
    out.gone = !WORK.drifter && WORK.root.children.filter(o => !WORK.glows.includes(o)).length === 0;
    return out;
  });
  expect(b.has).toBe(true);
  expect(b.far).toBeGreaterThan(300);
  expect(b.dark).toBe(0);
  expect(b.tumble, 'it tumbles').toBeGreaterThan(0.2);
  expect(b.at, 'a shuttle lies beside it').toBeGreaterThan(300);
  expect(b.sub).toBe(true);
  expect(b.gone, 'left behind with its place').toBe(true);
});

test('a rich claim on the screen: the Consortium mining ship at a rock of her own, two raider skiffs prowling well off the group', async ({
  wp
}) => {
  test.setTimeout(5 * 60 * 1000);
  await wp.boot({ query: '?loc=belt&scene=raid' });
  const r = await wp.run(() => {
    const out = {};
    for (const c of WORK.craft) c.wait = 1e9;
    WORK.nextDock = 1e9;
    step(0.05);
    const G = WORK.guests;
    out.keys = G.map(c => c.key).join();
    const m = G[0],
      ours = FLEET.ships.find(sh => sh.key === 'miner');
    let near = 1e9,
      moved = 0,
      lit = 0;
    const sk = G.find(c => c.prowler),
      p0 = sk.pos.clone();
    for (let i = 0; i < 20 * 240; i++) {
      step(0.05);
      for (const c of G)
        if (c.prowler) {
          near = Math.min(near, c.pos.length());
          if (c.drive) lit++;
        }
    }
    out.near = near;
    out.R = FLEET.R;
    out.moved = sk.pos.distanceTo(p0);
    out.lit = lit;
    out.minerStill = m.hold > 1e8 && !m.leg;
    out.apart = WORK.minerRock !== null && ours.work ? m.pos.distanceTo(ours.slot) : -1;
    out.subs = CAM.subjects().filter(s => s.guest).length;
    WORK.force = null;
    jumpTo('earth');
    step(0.05);
    out.left = WORK.guests.length + WORK.root.children.filter(o => !WORK.glows.includes(o)).length;
    return out;
  });
  expect(r.keys, "three of the Consortium's mining ships, two skiffs").toBe('miner,miner,miner,skiff,skiff');
  expect(r.minerStill).toBe(true);
  expect(r.apart, "not at our mining ship's rock").toBeGreaterThan(300);
  expect(r.near, 'the raiders keep off').toBeGreaterThan(r.R + 100);
  expect(r.moved).toBeGreaterThan(200);
  expect(r.lit).toBeGreaterThan(200);
  expect(r.subs).toBeGreaterThanOrEqual(1);
  expect(r.left).toBe(0);
});

test('the great stations have a pier for the flagship, and she docks at it: her two port gangways on its landing, her boats with her; a station without one she leaves alone', async ({
  wp
}) => {
  test.setTimeout(8 * 60 * 1000);
  await wp.boot({ query: '?loc=yard' });
  await wp.run(() => {
    WORK.noSnap = true;
    jumpTo('yard');
    step(0.05);
  }); // the way in, not found at the berth
  const r = await wp.run(() => {
    const out = {},
      F = FLEET.ships[0],
      st = SETS.list[0],
      pier = st.S.pier;
    out.pier = pier && { x: Math.round(pier.x), reach: Math.round(pier.reach) };
    out.mod = st.S.mods.some(m => m.mod === 'pier');
    out.mesh = !!st.S.group.children.find(o => o.name === 'pier');
    out.types = ['yard', 'anchorage', 'port', 'depot', 'outpost', 'ring', 'hold'].map(k =>
      stationPlan(k, 2).mods.some(m => m[0] === 'pier')
    );
    for (const c of WORK.craft) c.wait = 1e9;
    WORK.nextDock = 1e9;
    WORK.flagDock = 0;
    step(0.05);
    out.sent = !!(F.work && F.work.berth);
    let lit = 0,
      t = 0;
    for (; t < 20 * 1200 && !(F.work.m && F.work.m.lateral && F.work.stage === 'hold' && F.work.m.hold > 50); t++) {
      step(0.05);
      if (F.S.drive > 0.5) lit++;
    }
    __t.sim(60);
    out.lit = lit;
    out.moved = F.slot.distanceTo(F.slot0);
    /* her gangways' tips against the landing's face, in the station's frame */
    const g = F.S.group,
      tip = x => new V3(x, 0, -WORK.gangZ).applyQuaternion(g.quaternion).add(g.position).sub(st.p),
      a = tip(100),
      b = tip(46);
    out.tips = [a, b].map(p => [Math.round(p.x - pier.x), +p.y.toFixed(1), +(Math.abs(p.z) - pier.reach).toFixed(1)]);
    out.side = Math.sign(a.z) === -Math.sign(st.p.z);
    out.boats = WORK.craft.every(c => c.S.group.parent === g);
    for (const c of WORK.craft) c.wait = c.key === 'tug' ? 0 : 1e9;
    __t.sim(30);
    out.launch = WORK.craft.filter(c => c.out).length;
    jumpTo('earth');
    step(0.05);
    out.snap = F.slot.distanceTo(F.slot0) + (F.work ? 1 : 0);
    return out;
  });
  expect(r.mod).toBe(true);
  expect(r.mesh).toBe(true);
  expect(r.pier.reach, 'past everything the station has').toBeGreaterThan(100);
  expect(r.pier.reach).toBeLessThan(900);
  expect(r.types).toEqual([true, true, true, false, false, false, false]);
  expect(r.sent).toBe(true);
  expect(r.moved).toBeGreaterThan(200);
  expect(r.lit, 'on her own drives').toBeGreaterThan(100);
  expect(r.side, "the landing on the group's side").toBe(true);
  for (const t of r.tips) {
    expect(Math.abs(t[0]), 'a gangway on the landing').toBeLessThan(40);
    expect(Math.abs(t[1])).toBeLessThan(1);
    expect(t[2], 'touching, not through').toBeGreaterThan(0);
    expect(t[2]).toBeLessThan(2);
  }
  expect(Math.abs(Math.abs(r.tips[0][0]) - 27)).toBeLessThan(2);
  expect(r.boats).toBe(true);
  expect(r.launch).toBeGreaterThan(0);
  expect(r.snap).toBe(0);
  await wp.boot({ query: '?loc=depot' });
  const d = await wp.run(() => {
    for (const c of WORK.craft) c.wait = 1e9;
    WORK.flagDock = 0;
    __t.sim(20);
    return {
      set: SETS.kind,
      pier: !!SETS.list[0].S.pier,
      flag: !!FLEET.ships[0].work,
      tanker: !!FLEET.ships.find(s => s.key === 'tanker').work
    };
  });
  expect(d).toEqual({ set: 'depot', pier: false, flag: false, tanker: true });
});

/* the user, 2026-12-16: a DOCKING status before RESUPPLYING, and the director shows it now and then */
test('at a station with a pier: DOCKING while the flagship comes in, RESUPPLYING once she lies there', async ({
  wp
}) => {
  test.setTimeout(300000);
  await wp.boot({ query: '?loc=yard&sim=1&pace=0.12' });
  const r = await wp.run(() => {
    const S = SIM.S;
    WORK.noSnap = true;
    jumpTo('yard');
    S.loc = 'yard';
    S.fuel = 30;
    for (const c of WORK.craft) c.wait = 1e9;
    WORK.nextDock = 1e9;
    WORK.flagDock = 0;
    const seen = [];
    for (let i = 0; i < 20 * 400; i++) {
      step(0.05);
      const d = UI.doing();
      if (seen[seen.length - 1] !== d) seen.push(d);
      if (FLEET.ships[0].work && FLEET.ships[0].work.docked && d !== 'DOCKING') break;
    }
    return { seen, cue: CAM.shot && CAM.shot.sub && CAM.shot.sub.ship === FLEET.ships[0] };
  });
  console.log('statuses', JSON.stringify(r.seen));
  const dk = r.seen.findIndex(s => /DOCKING/.test(s));
  expect(dk, 'DOCKING while she comes in').toBeGreaterThanOrEqual(0);
  expect(
    r.seen.findIndex((s, i) => i > dk && /RESUPPL/.test(s)),
    'and resupplying after'
  ).toBeGreaterThan(dk);
});

test('boats: no two to one place (two shuttles to a hull adrift lie apart); one coming home lies as she is parked before she touches down', async ({
  wp
}) => {
  test.setTimeout(6 * 60 * 1000);
  await wp.boot({ query: '?loc=earth&scene=rescue' });
  const r = await wp.run(() => {
    WORK.nextDock = 1e9;
    const out = { minApart: 1e9, pairs: 0, landed: 0, worst: 0 };
    const ab = WORK.aboard.bind(WORK);
    WORK.aboard = c => {
      if (!c.guest && c.out) {
        out.landed++;
        out.worst = Math.max(out.worst, c.q.angleTo(WORK.flag.S.group.quaternion));
      }
      return ab(c);
    };
    for (let i = 0; i < 20 * 400; i++) {
      step(0.05);
      const S = WORK.craft.filter(
        c => c.out && c.key === 'shuttle' && ((c.leg && c.leg.to.wreck) || (!c.leg && c.atW))
      );
      if (S.length === 2) {
        const a = S[0].leg ? S[0].leg.to.p : S[0].pos,
          b = S[1].leg ? S[1].leg.to.p : S[1].pos;
        out.minApart = Math.min(out.minApart, a.distanceTo(b));
        out.pairs++;
      }
    }
    WORK.aboard = ab;
    return out;
  });
  console.log('boats', JSON.stringify(r));
  expect(r.pairs, 'both shuttles went to the hull adrift at once').toBeGreaterThan(0);
  expect(r.minApart).toBeGreaterThan(40);
  expect(r.landed).toBeGreaterThan(2);
  expect(r.worst, 'lying as parked as she touches down').toBeLessThan(0.15);
});
