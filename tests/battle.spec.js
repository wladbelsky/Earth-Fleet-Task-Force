// The fight on the screen (js/battle.js), and what it costs in the game
const { test, expect } = require('./support/harness');

test("a strike on a raiders' rock: the guns train and fire, railgun ships turn their bows to it, missiles go both ways and are met, skiffs come out and are knocked out; it all stops when the group is elsewhere", async ({
  wp
}) => {
  test.setTimeout(6 * 60 * 1000);
  await wp.boot({ query: '?loc=den' });
  const r = await wp.run(() => {
    const out = {
        kind0: BATTLE.kindAt(),
        bolts0: BATTLE.bolts.count,
        maxBolts: 0,
        on: 0,
        bear: 0,
        alert: 0,
        flashes: 0,
        bad: 0,
        foes: 0,
        missOurs: 0,
        missTheirs: 0,
        tracers: 0,
        slugs: 0,
        shells: 0
      },
      base = SETS.list[0];
    for (const c of WORK.craft) c.wait = 1e9;
    WORK.nextDock = 1e9;
    const rails = FLEET.ships.filter(s => s.key === 'frigate' || s.key === 'destroyer'); // (any of them: one may be out on a manoeuvre the whole while — stage 27)
    let bow = -1;
    const seenFoes = new Set();
    for (let i = 0; i < 20 * 260; i++) {
      step(0.05);
      out.maxBolts = Math.max(out.maxBolts, BATTLE.bolts.count);
      out.foes = Math.max(out.foes, BATTLE.foes().length);
      for (const c of BATTLE.foes()) seenFoes.add(c);
      out.flashes = Math.max(out.flashes, BATTLE.flashes.filter(f => f.t > 0).length);
      for (const m of BATTLE.miss) {
        if (m.side) out.missTheirs++;
        else out.missOurs++;
        if (!Number.isFinite(m.p.x)) out.bad++;
      }
      for (const s of BATTLE.shots) {
        if (s.len > 100) out.slugs++;
        else if (s.col === BATTLE.COL.tracer) out.tracers++;
        else if (s.col === BATTLE.COL.shell) out.shells++;
        if (!Number.isFinite(s.p.x)) out.bad++;
      }
      if (i % 20 === 0)
        for (const sh of FLEET.ships) {
          if (sh.alert) out.alert++;
          for (const t of sh.S.turrets) {
            if (t.bear) out.bear++;
            if (t.on) out.on++;
          }
        }
      if (i > 20 * 60)
        for (const fr of rails)
          bow = Math.max(bow, new V3(1, 0, 0).applyQuaternion(fr.q).dot(base.p.clone().sub(fr.slot).normalize()));
    }
    Object.assign(out, {
      came: seenFoes.size,
      kind: BATTLE.kind,
      fired: BATTLE.fired,
      launched: BATTLE.launched,
      down: BATTLE.shotDown,
      hits: BATTLE.hitsOnUs,
      kills: BATTLE.kills,
      bow,
      dead: WORK.guests.filter(c => c.dead).length,
      boats: WORK.craft.filter(c => c.out).length
    });
    jumpTo('earth');
    __t.sim(3);
    out.after = {
      kind: BATTLE.kind,
      on: BATTLE.on,
      alert: FLEET.ships.filter(s => s.alert || s.aim || s.aimS).length,
      miss: BATTLE.miss.length,
      guests: WORK.guests.length
    };
    __t.sim(6);
    out.boltsAfter = BATTLE.bolts.count + BATTLE.trails.count;
    return out;
  });
  expect(r.kind0).toBe('strike');
  expect(r.bolts0).toBe(0);
  expect(r.kind).toBe('strike');
  expect(r.bad).toBe(0);
  expect(r.alert).toBeGreaterThan(1000);
  expect(r.bear, 'turrets that can bear train').toBeGreaterThan(2000);
  expect(r.on, 'and are laid').toBeGreaterThan(500);
  expect(r.fired).toBeGreaterThan(400);
  expect(r.tracers).toBeGreaterThan(200);
  expect(r.shells).toBeGreaterThan(50);
  expect(r.slugs, 'the railguns').toBeGreaterThan(2);
  expect(r.bow, "a railgun ship's bow on the base").toBeGreaterThan(0.995);
  expect(r.missOurs).toBeGreaterThan(100);
  expect(r.missTheirs).toBeGreaterThan(100);
  expect(r.launched).toBeGreaterThan(15);
  expect(r.down, 'most are met').toBeGreaterThan(8);
  expect(r.hits, 'few get through').toBeLessThan(r.down / 3);
  expect(r.foes, 'two at a time at most').toBeLessThanOrEqual(2);
  expect(r.came, 'skiffs come out, one after another').toBeGreaterThanOrEqual(2);
  expect(r.kills, 'a skiff knocked out').toBeGreaterThanOrEqual(1);
  expect(r.maxBolts).toBeGreaterThan(20);
  expect(r.maxBolts).toBeLessThanOrEqual(460);
  expect(r.flashes).toBeGreaterThan(2);
  expect(r.boats, 'no boats out in a fight').toBe(0);
  expect(r.after).toEqual({ kind: null, on: false, alert: 0, miss: 0, guests: 0 });
  expect(r.boltsAfter).toBe(0);
});

test('a drill puts targets out and the guns shoot them down; a rich claim brings the skiffs; in the game the hulls wear in a fight and are mended at a yard', async ({
  wp
}) => {
  test.setTimeout(6 * 60 * 1000);
  await wp.boot({ query: '?loc=earth&scene=drill' });
  const a = await wp.run(() => {
    for (const c of WORK.craft) c.wait = 1e9;
    WORK.nextDock = 1e9;
    let tg = 0;
    for (let i = 0; i < 20 * 120; i++) {
      step(0.05);
      tg = Math.max(tg, BATTLE.targets.length);
    }
    return {
      kind: BATTLE.kind,
      tg,
      kills: BATTLE.kills,
      fired: BATTLE.fired,
      miss: BATTLE.launched,
      foes: WORK.guests.length
    };
  });
  expect(a.kind).toBe('drill');
  expect(a.tg).toBeGreaterThanOrEqual(2);
  expect(a.kills, 'targets shot down').toBeGreaterThan(2);
  expect(a.fired).toBeGreaterThan(200);
  expect(a.miss).toBe(0);
  expect(a.foes).toBe(0);
  await wp.boot({ query: '?sim=1&pace=0.3&group=flagship,frigate,corvette' });
  const b = await wp.run(() => {
    const S = SIM.S,
      out = { hull0: S.hull, hud: document.getElementById('hud').textContent.includes('HULLS') };
    const m = SIM.offer(true, null, 'guard') || SIM.offer(false, null, 'guard');
    jumpTo(m.to);
    S.loc = m.to;
    LOCATIONS[m.to].rich = 900;
    let nf = 0;
    for (let i = 0; i < 600; i++) {
      step(0.05);
      nf = Math.max(nf, BATTLE.foes().length);
    }
    out.raid = BATTLE.kind;
    out.foes = nf;
    S.ammo = 0;
    __t.sim(1);
    out.dry = BATTLE.kind;
    const d = SIM.offer(true, null, 'destroy') || SIM.offer(false, null, 'destroy');
    S.ammo = 100;
    S.hull = 100;
    jumpTo(d.to);
    S.loc = d.to;
    SIM.work(4);
    out.hull = S.hull;
    out.hp = LOCATIONS[d.to].hp;
    S.hull = 20;
    S.ammo = 100;
    SIM.work(2);
    out.weak = LOCATIONS[d.to].hp;
    S.hull = 10;
    const a0 = S.ammo;
    SIM.work(2);
    out.broken = [LOCATIONS[d.to].hp, S.ammo === a0, S.hull];
    jumpTo('yard');
    S.loc = 'yard';
    S.hull = 40;
    S.budget = 1000;
    S.fuel = S.ammo = S.spares = 100;
    SIM.work(2);
    out.yard = S.hull;
    out.cost = 1000 - S.budget;
    jumpTo('port');
    S.loc = 'port';
    S.hull = 40;
    SIM.work(2);
    out.port = S.hull;
    S.xo = true;
    S.hull = 30;
    out.xo = SIM.act();
    out.to = S.dest && SIM.op(S.dest);
    return out;
  });
  expect(b.hull0).toBe(100);
  expect(b.hud).toBe(true);
  expect(b.raid).toBe('raid');
  expect(b.foes).toBeGreaterThanOrEqual(2);
  expect(b.dry, 'no munitions, no fight').toBe(null);
  expect(b.hull, '(the crews a little short after the raid: a shade more)').toBeCloseTo(97.75, 1); // (96.8 before the built roles: the default group's point defense spares the hulls — 2026-12-20)
  expect(b.hp, '(a crew a little short after the raid: a shade less)').toBeCloseTo(52, 0);
  expect(b.hp - b.weak, 'a fifth of the hulls: it still fights, its ships out of action — slowly').toBeGreaterThan(3);
  expect(b.hp - b.weak).toBeLessThan(12);
  expect(b.broken, 'under 15 %: the group stands off — nothing done, nothing spent').toEqual([b.weak, true, 10]);
  expect(b.yard).toBeCloseTo(76, 5);
  expect(b.cost, 'the hulls, and the crews made up').toBeGreaterThanOrEqual(54);
  expect(b.cost).toBeLessThan(75);
  expect(b.port).toBeCloseTo(52, 5);
  expect(['stay', 'go']).toContain(b.xo);
});

test('music: in a fight the great guns fire on the kick; with music and no enemy the group holds a drill for as long as it plays; silence — its own pace, no drill', async ({
  wp
}) => {
  test.setTimeout(6 * 60 * 1000);
  await wp.boot({ query: '?loc=den&demo=120' });
  const a = await wp.run(() => {
    const out = { on: 0, off: 0, armedAt: -1, slugOn: 0, slugs: 0 };
    for (const c of WORK.craft) c.wait = 1e9;
    WORK.nextDock = 1e9;
    let last = -9,
      seen = new Set();
    AUD.listeners.push(b => {
      if (b === 'low') last = AUD.t;
    });
    for (let i = 0; i < 20 * 150; i++) {
      step(0.05);
      if (AUD.armed && out.armedAt < 0) out.armedAt = AUD.t;
      if (!AUD.armed || AUD.t < out.armedAt + 12) {
        for (const s of BATTLE.shots) seen.add(s);
        continue;
      }
      for (const s of BATTLE.shots) {
        if (seen.has(s)) continue;
        seen.add(s);
        const near = AUD.t - last < 0.11;
        if (s.col === BATTLE.COL.shell) {
          if (near) out.on++;
          else out.off++;
        } else if (s.len > 100) {
          out.slugs++;
          if (near) out.slugOn++;
        }
      }
    }
    out.music = BATTLE.music;
    out.kind = BATTLE.kind;
    out.pulse = AUD.pulse >= 0;
    return out;
  });
  expect(a.armedAt, 'armed after five seconds of sound').toBeGreaterThan(4.9);
  expect(a.armedAt).toBeLessThan(7);
  expect(a.kind).toBe('strike');
  expect(a.music).toBe(true);
  expect(a.on, 'shells on the kick').toBeGreaterThan(60);
  expect(a.off).toBe(0);
  expect(a.slugs).toBeGreaterThan(2);
  expect(a.slugOn).toBe(a.slugs);
  await wp.boot({ query: '?loc=yard&demo=120' });
  const b = await wp.run(() => {
    const out = { drill: 0, idle: 0, tg: 0 };
    for (const c of WORK.craft) c.wait = 30 + c.i * 3;
    WORK.nextDock = 1e9;
    WORK.flagDock = 1e9;
    let t0 = -1,
      gap = 0;
    for (let i = 0; i < 20 * 200; i++) {
      step(0.05);
      if (BATTLE.kind === 'drill') {
        out.drill++;
        if (t0 < 0) t0 = AUD.t;
        out.tg = Math.max(out.tg, BATTLE.targets.length);
      } else if (t0 >= 0) gap++;
    }
    out.t0 = t0;
    out.gap = gap;
    out.kills = BATTLE.kills;
    out.fired = BATTLE.fired;
    out.launches = WORK.launches;
    wallpaperPropertyListener.applyUserProperties({ music: { value: false } });
    __t.sim(8);
    out.off = AUD.armed;
    out.kindOff = BATTLE.kind;
    return out;
  });
  expect(b.t0, 'a drill as soon as the music is taken for music').toBeGreaterThan(4.9);
  expect(b.t0).toBeLessThan(8);
  expect(b.gap, 'for as long as it plays').toBe(0);
  expect(b.tg).toBeGreaterThanOrEqual(2);
  expect(b.kills).toBeGreaterThan(5);
  expect(b.fired).toBeGreaterThan(300);
  expect(b.launches, 'the work of the place goes on beside it').toBeGreaterThan(0);
  expect(b.off, 'the property turns it off').toBe(false);
  expect(b.kindOff).toBe(null);
  await wp.boot({ query: '?loc=yard' });
  expect(
    await wp.run(() => {
      __t.sim(60);
      return { armed: AUD.armed, kind: BATTLE.kind, fired: BATTLE.fired };
    })
  ).toEqual({ armed: false, kind: null, fired: 0 });
});

test('an ambush on a flight: skiffs fly with the group under its burn, the guns answer, munitions and hulls are spent; away, it is only counted', async ({
  wp
}) => {
  test.setTimeout(6 * 60 * 1000);
  await wp.boot({ query: '?sim=1&group=flagship,frigate,corvette' });
  const r = await wp.run(() => {
    const S = SIM.S,
      out = {};
    SIM.setRate(10);
    let amb = 0;
    for (let i = 0; i < 400; i++) {
      S.trip = null;
      S.dest = null;
      S.fuel = 100;
      SIM.leaving = null;
      SIM.go('mars');
      if (S.trip.amb) amb++;
    }
    out.share = amb / 400;
    S.dest = null;
    S.trip = null;
    SIM.leaving = null;
    S.fuel = 100;
    SIM.go('mars');
    for (let i = 0; i < 6000 && NAV.phase !== 'burn1'; i++) step(0.05);
    S.trip.amb = ((NAV.ms - S.trip.t0) / 1000 + 30) / S.trip.T;
    /* half a minute on (the date runs with the clock at any TIME) */ const a0 = S.ammo,
      h0 = S.hull;
    let seenAt = -1,
      kinds = new Set(),
      guests = 0,
      local = true,
      lit = 0,
      maxFired = 0,
      bow = 1,
      t = 0;
    for (; t < 20 * 240; t++) {
      step(0.05);
      if (SIM.ambushT > 0 && seenAt < 0) {
        seenAt = t / 20;
        out.spent = [a0 - S.ammo, h0 - S.hull];
        UI.draw();
        out.job = document.getElementById('job').textContent;
      }
      kinds.add(BATTLE.kind);
      const G = WORK.guests.filter(c => c.role === 'ambush' && !c.gone);
      guests = Math.max(guests, G.length);
      for (const c of G) if (c.S.group.parent !== LOCAL) local = false;
      if (BATTLE.kind === 'ambush') {
        if (FLEET.ships[1].S.drive > 0.5) lit++;
        bow = Math.min(
          bow,
          new V3(1, 0, 0)
            .applyQuaternion(FLEET.ships[1].q)
            .applyQuaternion(LOCAL.quaternion)
            .dot(new V3(...NAV.at.head))
        );
      }
    }
    Object.assign(out, {
      seenAt,
      kinds: [...kinds].filter(Boolean),
      guests,
      local,
      lit,
      bow,
      fired: BATTLE.fired,
      after: BATTLE.kind,
      left: WORK.guests.filter(c => c.role === 'ambush' && c.prowler).length,
      phase: NAV.phase,
      log: S.log.map(l => l.s).join('|'),
      tally: S.tally.ambush
    });
    SIM.skip();
    S.fuel = 100;
    S.ammo = 100;
    S.hull = 100;
    SIM.go('moon');
    S.trip.amb = 0.5;
    const s = SIM.away(20 * 3600);
    out.away = [S.loc, 100 - S.ammo > 4, S.tally.ambush, SIM.ambushT > 0 && false];
    return out;
  });
  expect(r.share, 'about one long flight in three').toBeGreaterThan(0.25);
  expect(r.share).toBeLessThan(0.45);
  expect(r.seenAt).toBeGreaterThan(20);
  expect(r.seenAt).toBeLessThan(45);
  expect(r.spent[0]).toBeGreaterThanOrEqual(5);
  expect(r.spent[1]).toBeGreaterThanOrEqual(1);
  expect(r.job).toContain('UNDER ATTACK');
  expect(r.kinds).toEqual(['ambush']);
  expect(r.guests).toBe(3);
  expect(r.local, 'they fly with the group').toBe(true);
  expect(r.fired, 'the guns answer (the skiffs keep kilometres off now)').toBeGreaterThan(25);
  expect(r.lit, 'the burn goes on').toBeGreaterThan(1000);
  expect(r.bow, 'no ship turns from the burn').toBeGreaterThan(0.99);
  expect(r.after, 'it ends').toBe(null);
  expect(r.left).toBe(0);
  expect(r.phase).toBe('burn1');
  expect(r.log).toContain('Ambushed on the way');
  expect(r.tally).toBe(1);
  expect(r.away).toEqual(['moon', true, 2, false]);
});

test('damage shows: the same ships take the most, lights fail, vents stream, a ship out of action is dark and silent; the Covenant fires in its zone once breached too often; the Consortium\u2019s cutter stands by a group it trusts', async ({
  wp
}) => {
  test.setTimeout(6 * 60 * 1000);
  await wp.boot({ query: '?sim=1&pace=0.3' });
  const a = await wp.run(() => {
    const S = SIM.S,
      out = {};
    for (const c of WORK.craft) c.wait = 1e9;
    WORK.nextDock = 1e9;
    __t.sim(1);
    out.clean = [BATTLE.state(), BATTLE.bolts.count, FLEET.ships.map(s => s.S.U.lights.value).every(v => v === 1)];
    S.hull = 55;
    __t.sim(2);
    const D = FLEET.ships.map(s => Math.round(BATTLE.dmg(s)));
    out.D = D;
    out.flag = D[0] === Math.min(...D);
    out.state = BATTLE.state();
    out.vents = BATTLE.puffs.filter(f => f.t > 0).length; // (puffs of gas since 2026-12-18, not rods)
    out.lights = FLEET.ships.map(s => +s.S.U.lights.value.toFixed(2));
    out.mean = D.reduce((x, y) => x + y, 0) / D.length;
    UI.draw();
    out.hud = document.getElementById('hud').textContent;
    const worst = FLEET.ships[D.indexOf(Math.max(...D))];
    const dk = SIM.spawn('den', false);
    jumpTo(dk);
    S.loc = dk;
    __t.sim(40);
    out.kind = BATTLE.kind;
    out.silent = [worst.alert, worst.S.turrets.some(t => t.bear)];
    out.others = FLEET.ships.filter(s => s.alert).length;
    S.hull = 100;
    __t.sim(1);
    out.mended = [BATTLE.state(), FLEET.ships.every(s => s.S.U.lights.value === 1)];
    /* the Covenant */
    jumpTo('hold');
    S.loc = 'hold';
    S.ammo = 100;
    S.standing.covenant = 0;
    __t.sim(20);
    out.peace = [BATTLE.kind, SIM.hostile('hold')];
    S.standing.covenant = 0;
    SIM.work(10);
    out.cov = S.standing.covenant;
    out.ammoPeace = S.ammo;
    S.standing.covenant = -30;
    const h0 = S.hull;
    SIM.work(10);
    out.war = [SIM.hostile('hold'), 100 - S.ammo, h0 - S.hull];
    __t.sim(40);
    out.zone = BATTLE.kind;
    out.guards = WORK.guests.filter(c => c.prowler).map(c => c.key);
    let w = 0;
    for (let i = 0; i < 80; i++) {
      const m = SIM.offer(i % 2 === 0, null);
      if (m && m.type === 'watch') w++;
    }
    out.noWatch = w;
    jumpTo('earth');
    S.loc = 'earth';
    SIM.work(100);
    out.forgot = S.standing.covenant;
    /* the Consortium */
    const cnt = st => {
      S.standing.consortium = st;
      let n = 0,
        g = 0,
        gs = 0;
      for (let i = 0; i < 300; i++) {
        const m = SIM.offer(true, null);
        if (m && SIM.TYPES[m.type].who === 'consortium') {
          n++;
          if (SIM.TYPES[m.type].kind === 'stay') {
            g += m.base / m.need;
            gs++;
          } // (its grant an hour: the hours' missions alone, a two-leg one's is not by the hour)
        }
      }
      return [n, g / Math.max(1, gs)];
    };
    const lo = cnt(-20), // (short of war: at war it offers only its peace-making missions)
      hi = cnt(40);
    out.more = hi[0] / Math.max(1, lo[0]);
    out.richer = hi[1] / lo[1];
    S.standing.consortium = 20;
    S.ammo = 100;
    const m = SIM.offer(true, null, 'guard') || SIM.offer(false, null, 'guard');
    jumpTo(m.to);
    S.loc = m.to;
    LOCATIONS[m.to].rich = 900;
    __t.sim(60);
    out.ally = WORK.guests.filter(c => c.ally).map(c => c.key);
    out.foes = BATTLE.foes().every(c => !c.ally);
    UI.tab = 'menu';
    UI.unfold();
    UI.key = '';
    UI.draw();
    out.card = document.getElementById('board').textContent;
    return out;
  });
  expect(a.clean).toEqual([{ hurt: 0, out: 0 }, 0, true]);
  expect(a.flag, 'the flagship takes the least').toBe(true);
  expect(a.mean, "the ships' damage is the hulls' number").toBeGreaterThan(38);
  expect(a.mean).toBeLessThan(46);
  expect(a.state.out).toBe(1);
  expect(a.state.hurt).toBeGreaterThanOrEqual(1);
  expect(a.vents, 'vents stream').toBeGreaterThanOrEqual(8);
  expect(Math.min(...a.lights)).toBeLessThan(0.1);
  expect(a.hud).toContain('1 OUT');
  expect(a.kind).toBe('strike');
  expect(a.silent, 'out of action: no part in the fight').toEqual([false, false]);
  expect(a.others).toBeGreaterThan(3);
  expect(a.mended).toEqual([{ hurt: 0, out: 0 }, true]);
  expect(a.peace).toEqual([null, false]);
  expect(a.cov, 'ten hours in the zone').toBeCloseTo(-8, 5);
  expect(a.ammoPeace).toBe(100);
  expect(a.war[0]).toBe(true);
  expect(a.war[1], 'a fight of the third tier (plan item 19): more munitions').toBeGreaterThan(30);
  expect(a.war[2], 'and more of the hulls').toBeGreaterThan(8);
  expect(a.zone).toBe('strike');
  expect(a.guards.length).toBeGreaterThanOrEqual(1);
  expect(a.guards).toContain('guardship');
  expect(
    a.guards.every(k => k === 'guardship' || k === 'monitor'),
    'its own ships only (a monitor at the third tier)'
  ).toBe(true);
  expect(a.noWatch, 'it asks nothing of a group it fires on').toBe(0);
  expect(a.forgot, 'at war it is not forgotten: peace by missions only (plan item 19, part three)').toBeLessThanOrEqual(
    -25
  );
  expect(a.more, 'a trusted group is asked more').toBeGreaterThan(2);
  expect(a.richer).toBeGreaterThan(1.1);
  expect(a.ally).toEqual(['cutter']);
  expect(a.foes).toBe(true);
  expect(a.card).toContain('STANDING');
  expect(a.card).toContain('Ships come to help at rich claims');
});

/* the user, 2026-12-16: in a fight the map shows the plot round the group; markers on the enemy (a property); the director cuts quicker to what
   fires, looks over a ship's shoulder at her target and rides her guns; tracers that read as tracers */
test('a fight on the screen: the tactical plot, markers on the enemy (off by the property), quick cuts to what fires, gun cameras, tracers with a body', async ({
  wp
}) => {
  test.setTimeout(6 * 60 * 1000);
  await wp.boot({ query: '?loc=den&shotlen=40' });
  const r = await wp.run(() => {
    for (const c of WORK.craft) c.wait = 1e9;
    WORK.nextDock = 1e9;
    let radar = 0;
    const r0 = CHART.radar.bind(CHART);
    CHART.radar = (...a) => {
      radar++;
      return r0(...a);
    };
    const out = { shots: 0, act: 0, dur: 0, kinds: {}, gun: 0, marks: 0, base: false, wide: 0 };
    let last = -1;
    /* tracers: a far one is drawn wider than its own metres (looked for all through the fight) */
    const m = new THREE.Matrix4(),
      sc = new V3(),
      p = new V3(),
      q = new THREE.Quaternion(),
      wide = () => {
        const cam = CAM.persp.getWorldPosition(new V3());
        LOCAL.worldToLocal(cam);
        for (let i = 0; i < BATTLE.bolts.count; i++) {
          BATTLE.bolts.getMatrixAt(i, m);
          m.decompose(p, q, sc);
          const dd = p.distanceTo(cam);
          if (dd > 600 && sc.y >= dd * 0.0011) out.wide++;
        }
      };
    for (let i = 0; i < 2400; i++) {
      step(0.05);
      const s = CAM.shot;
      if (CAM.shotN !== last && s) {
        last = CAM.shotN;
        out.shots++;
        out.dur += s.dur;
        out.kinds[s.gun ? 'gun' : s.kind] = (out.kinds[s.gun ? 'gun' : s.kind] || 0) + 1;
        const sub = s.board ? { ship: s.board.sh } : s.sub,
          T = FLEET.T;
        if (
          s.gun ||
          s.chase ||
          s.vls ||
          s.kind === 'foe' ||
          sub.foe ||
          (sub.ship && sub.ship.busyT != null && T - sub.ship.busyT < 6) ||
          sub.group ||
          sub.scene
        )
          out.act++;
      }
      if (i % 200 === 100) {
        CHART.draw();
        MARKS.update();
        const v = MARKS.pool.filter(e => e.style.display !== 'none');
        out.marks = Math.max(out.marks, v.length);
        if (v.some(e => /RAIDER BASE/.test(e.textContent))) out.base = true;
        wide();
      }
    }
    out.radar = radar;
    CAM.force = 'gun';
    for (let i = 0; i < 80 && !out.gunNow; i++) {
      CAM.shot = null;
      step(0.05);
      out.gunNow = !!(CAM.shot && CAM.shot.gun);
    } // (a gun camera wants a ship that fired these three seconds: asked for over a few seconds, not in one frame — on CI's timing none had)
    CAM.force = null;
    window.wallpaperPropertyListener.applyUserProperties({ markers: { value: false } });
    step(0.05);
    MARKS.update();
    out.off = MARKS.pool.filter(e => e.style.display !== 'none').length;
    return out;
  });
  console.log('fight shots', JSON.stringify(r));
  expect(r.radar, 'the tactical plot drawn in place of the chart').toBeGreaterThan(5);
  expect(r.marks).toBeGreaterThan(0);
  expect(r.base).toBe(true);
  expect(r.off, 'markers off by the property').toBe(0);
  expect(r.dur / r.shots, 'quicker cuts than outside a fight (28-52 s), not too quick').toBeLessThan(26);
  expect(r.dur / r.shots).toBeGreaterThan(10);
  expect(r.act / r.shots, 'most shots on what fires').toBeGreaterThan(0.7);
  expect(r.kinds.foe || 0).toBeGreaterThan(0);
  expect(r.gunNow, 'a gun camera to be had').toBe(true);
  expect(r.wide, 'far tracers stay visible').toBeGreaterThan(0);
});

/* the user, 2026-12-16: with music on a flight, a drill or raiders shadowing the burn, nothing spent; 2026-12-21: the drill all the way (it was in
   bouts with lulls of minutes — in WE it looked as if it had stopped), the raiders now and then instead, then the drill again */
test('music on a flight: a drill all the way, raiders shadowing the burn now and then instead; nothing is spent', async ({
  wp
}) => {
  test.setTimeout(300000);
  await wp.boot({ query: '?sim=1&pace=1.5&demo=124' });
  const r = await wp.run(() => {
    const S = SIM.S;
    SIM.go('moon');
    for (let i = 0; i < 20 * 600 && NAV.phase !== 'burn1'; i++) step(0.05);
    const a0 = S.ammo,
      h0 = S.hull;
    __t.sim(8);
    const kind = BATTLE.kind,
      keep = [];
    for (let i = 0; i < 10; i++) {
      __t.sim(1);
      if (NAV.phase === 'burn1') keep.push(BATTLE.kind);
    }
    const real = BATTLE.real(),
      gap = BATTLE.fl.raid - FLEET.T;
    BATTLE.fl.raid = FLEET.T;
    __t.sim(1);
    const raid = NAV.phase === 'burn1' ? BATTLE.kind : 'not on the burn',
      eye = BATTLE.eye;
    BATTLE.fl.end = FLEET.T - 0.01;
    __t.sim(1);
    const after = NAV.phase === 'burn1' ? BATTLE.kind : 'not on the burn',
      next = BATTLE.fl.raid - FLEET.T;
    return { kind, keep, real, gap, raid, eye, after, next, spent: [a0 - S.ammo, h0 - S.hull] };
  });
  expect(r.kind).toBe('drill');
  expect(
    r.keep.every(k => k === 'drill'),
    'the drill all the way'
  ).toBe(true);
  expect(r.gap, 'the raiders some minutes on').toBeGreaterThan(300);
  expect(r.raid).toBe('ambush');
  expect(r.eye, 'for the eye').toBe(true);
  expect(r.after, 'then the drill again, no lull').toBe('drill');
  expect(r.next).toBeGreaterThan(355);
  expect(r.spent, 'for the eye only').toEqual([0, 0]);
  expect(r.real, 'the chart keeps the way').toBe(false);
});

/* the user: the drill's targets went so quickly that the destroyers never turned to them — a hulk for the great guns */
test('a drill puts out a hulk for the great guns: far off and slow, only the guns and the railguns fire at her, a railgun ship turns to her; she lasts a minute and is broken up; let go with the drill', async ({
  wp
}) => {
  test.setTimeout(6 * 60 * 1000);
  await wp.boot({ query: '?loc=earth&scene=drill' });
  const r = await wp.run(() => {
    for (const c of WORK.craft) c.wait = 1e9;
    WORK.nextDock = 1e9;
    const out = { life: [], dist: [], pd: 0, rail: 0, bore: 0, miss: 0, wreck: 0 };
    let H = null,
      t0 = 0,
      u = 0;
    for (let i = 0; i < 20 * 300; i++) {
      step(0.05);
      const t = i * 0.05;
      if (BATTLE.hulk !== H) {
        if (H) {
          out.life.push(Math.round(t - t0));
          out.wreck = Math.max(out.wreck, (BATTLE.wreck || []).length);
        }
        H = BATTLE.hulk;
        t0 = t;
        u = 0;
        if (H) out.dist.push(Math.round(H.p.length()));
      }
      if (!H) continue;
      if (H.under - u >= 19) out.rail++;
      u = H.under;
      for (const sh of FLEET.ships) {
        if (sh.tS === H) out.pd++;
        if (sh.key === 'destroyer' && sh.aim && sh.tL === H && sh.err < 0.04) out.bore++;
      }
      for (const m of BATTLE.miss) if (m.tgt === H) out.miss++;
    }
    for (let i = 0; i < 20 * 60 && !BATTLE.hulk; i++) step(0.05);
    out.marks = MARKS.list().some(m => m.name === 'TARGET HULK');
    __t.render(); // (a geometry is counted once it is drawn)
    const g0 = renderer.info.memory.geometries;
    BATTLE.force = null;
    WORK.scene = () => false;
    BATTLE.stop();
    out.gone = !BATTLE.hulk;
    out.geo = [g0, renderer.info.memory.geometries];
    return out;
  });
  console.log('hulk', JSON.stringify(r));
  expect(r.life.length, 'hulks put out and broken up').toBeGreaterThanOrEqual(2);
  for (const l of r.life) expect(l, 'a minute or so under the guns').toBeGreaterThan(40);
  for (const d of r.dist) expect(d, 'far off').toBeGreaterThan(2500);
  expect(r.pd, 'no point defense at her').toBe(0);
  expect(r.miss, 'no missiles at her').toBe(0);
  expect(r.bore, 'the destroyer brings her bow round to her').toBeGreaterThan(20 * 10);
  expect(r.rail, 'railgun hits').toBeGreaterThan(2);
  expect(r.wreck, 'her wreckage').toBeGreaterThan(0);
  expect(r.marks, 'marked').toBe(true);
  expect(r.gone, 'let go with the drill').toBe(true);
  expect(r.geo[1]).toBeLessThan(r.geo[0]);
});

/* the user, 2026-12-16: a salvo from the cells — the lids open, the missiles leave them — and the director's two shots: at the cells, then riding a missile */
test('a salvo from the cells: lids open, missiles leave along the cells and turn on the target, the lids close; the director shows it and rides a missile', async ({
  wp
}) => {
  test.setTimeout(300000);
  await wp.boot({ query: '?loc=den&shotlen=40' });
  const r = await wp.run(() => {
    for (const c of WORK.craft) c.wait = 1e9;
    WORK.nextDock = 1e9;
    const out = { open: 0, out: 0, shut: false, vls: 0, chase: 0, from: [] };
    const sh = FLEET.ships.find(s => s.key === 'destroyer'),
      m0 = BATTLE.miss.length;
    let seen = null;
    const s0 = CAM.salvo.bind(CAM);
    CAM.salvo = (a, b) => {
      const r0 = Math.random;
      Math.random = () => 0;
      try {
        s0(a, b);
      } finally {
        Math.random = r0;
      }
    }; // the director's draw for the salvo shot always won here (its odds are not what is tested)
    for (let i = 0; i < 20 * 90; i++) {
      step(0.05);
      const C = sh.S.cells;
      out.open = Math.max(out.open, C.filter(c => c.a > 0.95).length);
      if (sh.vls) {
        seen = sh.vls;
      } else if (seen) {
        out.shut = C.every(c => c.want === 0);
      }
      for (const m of BATTLE.miss)
        if (!m.seenT && !m.side) {
          m.seenT = 1;
          const p = new V3(),
            n = new V3();
          let best = 1e9;
          for (let c = 0; c < C.length; c++) {
            sh.S.cellAt(c, p, n);
            p.applyQuaternion(sh.S.group.quaternion).add(sh.S.group.position);
            best = Math.min(best, p.distanceTo(m.p));
          }
          out.from.push(Math.round(best));
        }
      {
        const V = CAM.shot && CAM.shot.vls;
        if (V && V.k === 1 && out.firstT == null) out.firstT = CAM.shot.t;
      } // the first missile leaves once the shot is in (the user: some showed only the lids closing)
      if (CAM.shot && CAM.shot.vls) out.vls++;
      if (CAM.shot && CAM.shot.chase) out.chase++;
      out.bodies = Math.max(out.bodies || 0, BATTLE.bodies[0].count);
      out.theirs = Math.max(out.theirs || 0, BATTLE.bodies[1].count);
    }
    out.lids = !!sh.S.group.getObjectByName('lids');
    return out;
  });
  console.log('salvo', JSON.stringify(Object.assign({}, r, { from: r.from.slice(0, 12) })));
  expect(r.bodies, 'our missiles have bodies').toBeGreaterThan(0);
  expect(r.theirs, 'and theirs').toBeGreaterThan(0);
  expect(r.lids).toBe(true);
  expect(r.open, 'lids open for a launch').toBeGreaterThan(1);
  expect(r.shut, 'and close after').toBe(true);
  expect(Math.min(...r.from), 'a missile leaves a cell').toBeLessThan(15);
  expect(r.vls + r.chase, 'the director showed a salvo or rode a missile').toBeGreaterThan(0);
  expect(r.firstT, 'the launch is seen: the first leaves after the shot has faded in').toBeGreaterThan(1.2);
});

// the user, 2026-12-17: a base's end — blasts all over it, the great one, the rock split into shards drifting apart, wreckage tumbling
test("a base's end: blasts all over it, then the great one; its rock gives way to shards that drift apart, wreckage tumbles away", async ({
  wp
}) => {
  test.setTimeout(3 * 60 * 1000);
  await wp.boot({ query: '?loc=den' });
  const r = await wp.run(() => {
    const it = SETS.list[0],
      out = {},
      b0 = BATTLE.boom.bind(BATTLE);
    let booms = 0;
    BATTLE.boom = (...a) => {
      booms++;
      return b0(...a);
    };
    for (const c of WORK.craft) c.wait = 1e9;
    WORK.nextDock = 1e9;
    BATTLE.over = BATTLE.END;
    for (let i = 0; i < 20 * 7.5; i++) step(0.05);
    out.chain = booms;
    out.made = BATTLE.shards ? BATTLE.shards.length : 0;
    out.hiddenBefore = BATTLE.shards ? BATTLE.shards.every(s => !s.m.visible) : false;
    for (let i = 0; i < 20 * 1; i++) step(0.05);
    out.finales = BATTLE.finales;
    const mid = () => BATTLE.shards.reduce((a, s) => a + s.m.position.length(), 0) / BATTLE.shards.length;
    out.d0 = mid();
    for (let i = 0; i < 20 * 20; i++) step(0.05);
    out.d1 = mid();
    out.rock = it.S.group.getObjectByName('rock').visible;
    out.built = it.S.group.children.filter(o => o.visible && o.name !== 'shard').length;
    out.shown = BATTLE.shards.filter(s => s.m.visible).length;
    out.wreck = BATTLE.mines[1].count;
    out.bare = !!it.bare;
    BATTLE.boom = b0;
    return out;
  });
  console.log('finale', JSON.stringify(r));
  expect(r.chain, 'blasts all over it').toBeGreaterThan(10);
  expect(r.made, 'the shards made beforehand').toBeGreaterThan(4);
  expect(r.hiddenBefore).toBe(true);
  expect(r.finales).toBe(1);
  expect(r.rock, 'the rock gone').toBe(false);
  expect(r.built, 'nothing built left').toBe(0);
  expect(r.shown).toBe(7);
  expect(r.d1 - r.d0, 'they drift apart slowly').toBeGreaterThan(20);
  expect(r.d1 - r.d0).toBeLessThan(200);
  expect(r.wreck, 'wreckage tumbling').toBeGreaterThan(10);
  expect(r.bare).toBe(true);
});

/* stage 30 (the user, 2026-12-18: "so we do not only fire at asteroids"): a hideout in a derelict station and a raft of hulks */
test('raider bases that are not rocks: a hideout and a raft found, fought as a base; the hideout breaks up, the raft comes apart into its ships', async ({
  wp
}) => {
  test.setTimeout(4 * 60 * 1000);
  await wp.boot({ query: '?sim=1' });
  const r = await wp.run(() => {
    const out = {};
    for (const set of ['hideout', 'raft']) {
      const k = SIM.spawn(set, false),
        L = LOCATIONS[k];
      jumpTo(k);
      SIM.S.loc = k;
      for (const c of WORK.craft) c.wait = 1e9;
      WORK.nextDock = 1e9;
      __t.sim(2);
      const it = SETS.list[0],
        o = (out[set] = {
          name: L.name,
          op: SIM.op(k),
          sort: SIM.sort(k),
          hp: L.hp,
          tier: L.tier,
          built: !!(it && it.S && it.S.mods),
          rock: !!(it && it.S && it.S.rock),
          kids: it.S.kids.length,
          kind: BATTLE.kindAt ? BATTLE.kindAt() : null,
          mark: MARKS.list().some(m => m.base && /RAIDER (HIDEOUT|RAFT)/.test(m.name))
        });
      BATTLE.shards = null;
      BATTLE.over = BATTLE.END;
      for (let i = 0; i < 20 * 8.5; i++) step(0.05);
      o.finales = BATTLE.finales;
      const sh = BATTLE.shards || [];
      o.shards = sh.length;
      o.ships = sh.filter(s => s.m.userData.kid).length;
      const mid = () => sh.reduce((a, s) => a + s.m.position.length(), 0) / Math.max(1, sh.length);
      o.d0 = mid();
      for (let i = 0; i < 20 * 15; i++) step(0.05);
      o.d1 = mid();
      o.dark = sh.filter(s => s.m.userData.kid).every(s => s.m.userData.kid.still);
    }
    return out;
  });
  console.log('bases', JSON.stringify(r));
  for (const set of ['hideout', 'raft']) {
    const o = r[set];
    expect(o.op, set).toBe('strike');
    expect(o.sort).toBe('raider');
    expect(o.hp, set + ': a base to wear down').toBeGreaterThan(99);
    expect(o.tier).toBeGreaterThanOrEqual(1);
    expect(o.built && !o.rock, set + ': a station, not a rock').toBe(true);
    expect(o.mark, set + ': named on its marker').toBe(true);
    expect(o.shards, set + ': broken up').toBeGreaterThanOrEqual(2);
    expect(o.d1 - o.d0, set + ': the pieces drift apart').toBeGreaterThan(10);
  }
  expect(r.hideout.ships, 'the hideout: its ships gone in the blast').toBe(0);
  expect(r.raft.kids, 'the raft: its ships moored').toBeGreaterThanOrEqual(5);
  expect(r.raft.ships, 'the raft comes apart into its ships').toBe(r.raft.kids);
  expect(r.raft.dark).toBe(true);
});

test('a drill to the music is said so — the plot with its targets, the status line — and the shot over a shoulder at a target is not taken', async ({
  wp
}) => {
  await wp.boot({ query: '?loc=earth&sim=1&demo=124&shotlen=600' });
  const r = await wp.run(() => {
    SIM.S.jobs = [];
    __t.sim(20);
    UI.draw();
    const kinds = new Set();
    for (let i = 0; i < 40; i++) {
      CAM.shot = null;
      __t.sim(0.2);
      kinds.add(CAM.shot && CAM.shot.kind);
    }
    return { kind: BATTLE.kind, job: document.getElementById('job').textContent, foe: kinds.has('foe') };
  });
  expect(r.kind).toBe('drill');
  expect(r.job).toContain('DRILL · SIMULATED ROUNDS');
  expect(r.foe).toBe(false);
});

/* plan item 19, part one (the user, 2026-12-15): threat tiers — the rank opens them, the card says how the group stands, the fight goes by the
   two sides' firepower (a heavier one wears the hulls faster and is won slower), the XO takes nothing where the group is outmatched */
test('threat tiers: opened by the rank, weighed against the group, a heavier fight costs more and pays more, the XO keeps clear of the worst', async ({
  wp
}) => {
  await wp.boot({ query: '?sim=1&pace=0.3' });
  const r = await wp.run(() => {
    const S = SIM.S,
      out = {};
    out.max = [0, 4, 20, 35].map(x => ((S.rating = x), SIM.maxTier()));
    S.rating = 0;
    const tiers = new Set();
    for (let i = 0; i < 40; i++) {
      const m = SIM.offer(i % 2 === 0, null, 'defend');
      if (m) tiers.add(m.tier);
    }
    out.low = [...tiers];
    S.rating = 40;
    const by = {};
    for (let i = 0; i < 160; i++) {
      const m = SIM.offer(i % 2 === 0, null, 'defend');
      if (m) (by[m.tier] = by[m.tier] || []).push(m.base / m.need);
    }
    out.high = Object.keys(by).map(Number).sort();
    const avg = a => a.reduce((x, y) => x + y, 0) / a.length;
    out.payK = by[3] && by[1] ? avg(by[3]) / avg(by[1]) : 0;
    out.odds = [1, 2, 3, 4].map(t => SIM.odds(t));
    /* the same base at tier 1 and tier 3: four hours each */
    const d = SIM.offer(true, null, 'destroy') || SIM.offer(false, null, 'destroy'),
      L = LOCATIONS[d.to];
    jumpTo(d.to);
    S.loc = d.to;
    const run = t => {
      L.tier = t;
      L.hp = 100;
      S.hull = S.ammo = 100;
      SIM.work(4);
      return [100 - S.hull, 100 - L.hp, 100 - S.ammo];
    };
    out.t1 = run(1);
    out.t3 = run(3);
    /* the XO: only outmatched offers on the board — he takes none of them */
    S.xo = true;
    S.jobs = [];
    S.offers = [];
    for (let i = 0; i < 120 && S.offers.length < 3; i++) {
      const m = SIM.offer(i % 2 === 0, null, 'defend');
      if (m && m.tier === 4) S.offers.push(m);
    }
    out.only4 = S.offers.length;
    /* a battered group fights worse: ships over 35 % damaged at half their firepower, over 70 % none (and the screen shows the same ships so) */
    S.hull = 100;
    const fp100 = SIM.fp();
    S.hull = 20;
    out.battered = [SIM.fp() / fp100, FLEET.ships.every(sh => Math.abs(BATTLE.dmg(sh) - SIM.dmgOf(sh.i)) < 1e-9)];
    out.out = S.ships.filter((_, i) => SIM.dmgOf(i) > 70).length;
    S.hull = 100;
    out.xo = SIM.act();
    out.jobs = S.jobs.length;
    /* the card */
    S.jobs = [];
    S.offers.length = 1;
    UI.tab = 'missions';
    UI.key = '';
    UI.draw();
    out.card = document.getElementById('board').textContent;
    return out;
  });
  expect(r.max).toEqual([1, 2, 3, 4]);
  expect(r.low, 'a lieutenant is offered the first tier only').toEqual([1]);
  expect(r.high).toEqual([1, 2, 3, 4]);
  expect(r.payK, 'the third tier pays some two and a half times').toBeGreaterThan(2);
  expect(r.odds).toEqual(['superior', 'even', 'outmatched', 'outmatched']);
  expect(r.t3[0], 'a heavier fight wears the hulls faster').toBeGreaterThan(r.t1[0] * 2.5);
  expect(r.t3[1], 'and is won slower').toBeLessThan(r.t1[1] * 0.5);
  expect(r.t3[2], 'and costs more munitions').toBeGreaterThan(r.t1[2]);
  expect(r.only4).toBeGreaterThan(0);
  expect(r.jobs, 'the XO takes no fight he would lose').toBe(0);
  expect(r.battered[0], 'at a fifth of the hulls the group has under half its firepower').toBeLessThan(0.5);
  expect(r.battered[1], 'the screen and the game agree on who is damaged').toBe(true);
  expect(r.out, 'four of seven out of action').toBe(4);
  expect(r.card).toContain('THREAT ●●●●');
  expect(r.card).toContain('outmatched');
});

/* the screen: what a tier brings — a hulk at the second, captured warships at the third, the raiders' flagship at the fourth; their own guns fire */
test('threat tiers on the screen: hulks, captured warships and the raiders flagship come out by the tier, and their turrets fire', async ({
  wp
}) => {
  test.setTimeout(6 * 60 * 1000);
  const out = {};
  for (const t of [1, 3, 4]) {
    await wp.boot({ query: `?loc=den&scene=battle&tier=${t}` });
    out[t] = await wp.run(() => {
      for (const c of WORK.craft) c.wait = 1e9;
      WORK.nextDock = 1e9;
      const seen = new Set();
      let fire = 0;
      for (let i = 0; i < 20 * (BATTLE.forceTier === 3 ? 120 : 60); i++) {
        step(0.05);
        for (const c of BATTLE.foes()) seen.add(c.key);
        for (const c of BATTLE.foes()) if (c.heavy) for (const tt of c.S.turrets) if (tt.on) fire++;
      }
      return {
        kind: BATTLE.kind,
        tier: BATTLE.tier,
        keys: [...seen].sort(),
        fire,
        shells: BATTLE.heavyShots || 0,
        hits: BATTLE.hitsOnUs
      };
    });
  }
  expect(out[1].kind).toBe('strike');
  expect(out[1].keys, 'the first tier: skiffs only').toEqual(['skiff']);
  expect(out[3].tier).toBe(3);
  expect(
    out[3].keys.some(k => k === 'hulk' || k === 'minelayer'),
    'a hulk or a minelayer (stage 25)'
  ).toBe(true);
  expect(
    out[3].keys.some(k => k === 'rfrigate' || k === 'rdestroyer'),
    'a captured warship'
  ).toBe(true);
  expect(out[3].fire, 'her turrets laid on our ships').toBeGreaterThan(50);
  expect(out[3].shells, 'her guns firing').toBeGreaterThan(5);
  expect(out[3].hits, 'and hitting').toBeGreaterThan(0);
  expect(out[4].keys).toContain('rflag');
});

/* plan item 19, part two (the user, 2026-12-15): a raiders' stronghold — a station they armed, gun platforms off it (as many as its tier),
   fought in steps: the platforms, the batteries, the station; its own guns fire; at its end it breaks up */
test('a raiders stronghold: platforms by its tier, fought in steps, its guns fire back, it breaks up at its end', async ({
  wp
}) => {
  test.setTimeout(6 * 60 * 1000);
  await wp.boot({ query: '?sim=1&pace=0.3' });
  const r = await wp.run(() => {
    const S = SIM.S,
      out = {};
    S.rating = 40;
    const k = SIM.spawn('fort', false) || SIM.spawn('fort', true),
      L = LOCATIONS[k];
    out.place = [L.set, L.tier >= 2, L.plats === L.tier, SIM.op(k), SIM.sort(k)];
    out.steps = [100, 86, 61, 59, 31, 29].map(hp => ((L.hp = hp), SIM.fort(k)));
    L.hp = 100;
    out.k = [SIM.fortK(k), ((L.hp = 25), SIM.fortK(k))];
    L.hp = 100;
    jumpTo(k);
    S.loc = k;
    for (const c of WORK.craft) c.wait = 1e9;
    WORK.nextDock = 1e9;
    S.hull = 100;
    for (let i = 0; i < 20 * 25; i++) step(0.05);
    const plats = SETS.list.filter(s => s.plat);
    out.fight = [BATTLE.kind, plats.length, SETS.kind];
    out.marks = MARKS.list().map(m => m.name);
    const st = SETS.list[0];
    out.laid = st.S.turrets.some(t => t.on) || plats.some(p => p.S.turrets.some(t => t.on));
    out.shells = BATTLE.heavyShots || 0;
    /* the game takes out a platform: one goes on the screen, drifting away dark */
    L.hp = 100 - 40 / L.plats - 1;
    for (let i = 0; i < 20 * 3; i++) step(0.05);
    const dead = plats.filter(p => p.dead);
    out.platDown = [dead.length, BATTLE.platKills];
    const p0 = dead[0] && dead[0].p.clone();
    for (let i = 0; i < 20 * 4; i++) step(0.05);
    out.drift = dead[0] ? dead[0].p.distanceTo(p0) : 0;
    L.hp = 50;
    for (let i = 0; i < 20 * 2; i++) step(0.05);
    out.allPlats = plats.every(p => p.dead);
    L.hp = 25;
    for (let i = 0; i < 20 * 2; i++) step(0.05);
    out.bat = !!st.batDown;
    out.status = document.getElementById('job').textContent;
    L.hp = 0;
    for (let i = 0; i < 20 * 16; i++) step(0.05);
    out.broken = [BATTLE.brokenUp || 0, (BATTLE.shards || []).filter(s => s.m.visible).length];
    return out;
  });
  expect(r.place).toEqual(['fort', true, true, 'strike', 'raider']);
  expect(r.steps.map(f => [f.plats > 0 ? 'p' + f.plats : f.bat ? 'bat' : 'st'])).toEqual(
    expect.arrayContaining([['bat'], ['st']])
  );
  expect(r.steps[0].plats).toBe(r.steps[0].n);
  expect(r.steps[2].plats, 'the last platform until 60 %').toBe(1);
  expect(r.steps[3].plats).toBe(0);
  expect(r.steps[4].bat).toBe(true);
  expect(r.steps[5].bat).toBe(false);
  expect(r.k[0], 'its defences make the fight harder').toBeGreaterThan(r.k[1]);
  expect(r.fight).toEqual(['strike', r.steps[0].n, 'fort']);
  expect(r.marks).toContain('RAIDER STRONGHOLD');
  expect(r.marks.filter(m => m === 'GUN PLATFORM').length).toBe(r.steps[0].n);
  expect(r.laid, 'its guns laid on our ships').toBe(true);
  expect(r.shells).toBeGreaterThan(0);
  expect(r.platDown).toEqual([1, 1]);
  expect(r.drift, 'the wreck drifts away').toBeGreaterThan(10);
  expect(r.allPlats).toBe(true);
  expect(r.bat, 'the batteries put out').toBe(true);
  expect(r.status).toContain('the station');
  expect(r.broken, 'the station broken in three').toEqual([1, 3]);
});

/* plan item 19, part three (the user, 2026-12-15): the factions both ways — standing won and lost with each, war with either, peace by their
   own missions only, the Covenant trusting the group opens its zones and its settlements */
test('the factions both ways: their own missions raise it, the command’s against them lower it, war closes their places, peace by missions', async ({
  wp
}) => {
  await wp.boot({ query: '?sim=1&pace=0.3' });
  const r = await wp.run(() => {
    const S = SIM.S,
      out = {};
    S.rating = 40;
    /* the Consortium: at war its stations neither serve nor are listed as supply, its missions are gone but the peace-making ones */
    out.owners = [SIM.owner('depot'), SIM.owner('works'), SIM.owner('hold'), SIM.owner('yard')];
    S.standing.consortium = -30;
    SIM.work(0.01); // (the radio speaks as the line is crossed)
    out.war = [SIM.atWar('consortium'), SIM.hostile('depot'), SIM.supplies('depot'), SIM.tag('depot')];
    const types = new Set();
    for (let i = 0; i < 300; i++) {
      const m = SIM.offer(i % 2 === 0);
      if (m) types.add(m.type);
    }
    out.offered = ['convoy', 'guard', 'escort', 'hvwar'].map(t => types.has(t));
    const e = { type: 'escort', to: 'yard', need: 1, got: 0, base: 100, far: 0, id: 9999 };
    S.jobs.push(e);
    SIM.finish(e);
    out.peace = S.standing.consortium;
    /* the Covenant: hours in its zone cost, not when it trusts the group — unless the command's business is against it */
    S.standing.covenant = 0;
    jumpTo('hold');
    S.loc = 'hold';
    SIM.work(2);
    out.zone = S.standing.covenant;
    S.standing.covenant = 16;
    SIM.work(2);
    out.trusted = S.standing.covenant;
    const sc = { type: 'scout', to: 'hold', need: 9, got: 0, base: 100, far: 0, id: 9998 };
    S.jobs.push(sc);
    SIM.work(1);
    out.spying = S.standing.covenant;
    S.jobs = S.jobs.filter(m => m !== sc);
    S.standing.covenant = 31;
    S.fuel = 50;
    S.budget = 1000;
    SIM.work(1);
    out.csupply = [SIM.supplies('hold'), S.fuel > 50];
    /* a faction's own mission given up; a claim of the Consortium's mined */
    S.standing.covenant = 20;
    const t = { type: 'talks', to: 'hold', need: 4, got: 0, base: 100, far: 0, id: 9997 };
    S.jobs.push(t);
    SIM.drop(9997);
    out.dropped = S.standing.covenant;
    /* the XO keeps out of a war of his own making */
    S.standing.covenant = -14;
    S.xo = true;
    S.jobs = [];
    S.offers = [{ type: 'cblock', to: 'hold', need: 6, got: 0, base: 9000, far: 0, id: 9996, until: Date.now() + 1e7 }];
    SIM.act();
    out.xo = S.jobs.length;
    out.radio = S.log.filter(l => l.from).map(l => l.from + ': ' + l.s);
    return out;
  });
  expect(r.owners).toEqual(['consortium', 'consortium', 'covenant', null]);
  expect(r.war).toEqual([true, true, false, 'HALDEN-VEY · AT WAR']);
  expect(r.offered, 'at war: no convoy, no guard; its escort (peace) and the command’s fight against it').toEqual([
    false,
    false,
    true,
    true
  ]);
  expect(r.peace, 'its own mission at war: +10').toBe(-20);
  expect(r.zone).toBeCloseTo(-1.6, 5);
  expect(r.trusted, 'trusted: its zone costs nothing').toBe(16);
  expect(r.spying, 'unless the command’s business is against it').toBeLessThan(16);
  expect(r.csupply, 'at +30 its settlements resupply').toEqual([true, true]);
  expect(r.dropped, 'its own mission given up: −5').toBe(15);
  expect(r.xo).toBe(0);
  expect(r.radio.some(l => /HALDEN-VEY: Our stations are closed/.test(l))).toBe(true);
});

/* the screen: whose ships come out — the Covenant's guardships and monitor at a settlement at war, the Consortium's cutters and wardens at
   its station at war; a trusted Covenant sends a guardship to fight beside the group */
test('the factions at war on the screen: their own ships fight, a trusted Covenant’s guardship fights beside the group', async ({
  wp
}) => {
  test.setTimeout(6 * 60 * 1000);
  const out = {};
  for (const [f, loc] of [
    ['covenant', 'hold'],
    ['consortium', 'works']
  ]) {
    await wp.boot({ query: `?sim=1&pace=0.3&loc=${loc}` });
    out[f] = await wp.run(
      ([f, loc]) => {
        const S = SIM.S;
        S.rating = 40;
        S.standing = { consortium: 0, covenant: 0 };
        S.jobs = [];
        jumpTo(loc);
        S.loc = loc;
        S.standing[f] = -40;
        for (const c of WORK.craft) c.wait = 1e9;
        WORK.nextDock = 1e9;
        const seen = new Set();
        for (let i = 0; i < 20 * 90; i++) {
          step(0.05);
          for (const c of BATTLE.foes()) seen.add(c.key);
        }
        return { kind: BATTLE.kind, faction: BATTLE.faction(), tier: BATTLE.tier, keys: [...seen].sort() };
      },
      [f, loc]
    );
  }
  await wp.boot({ query: '?sim=1&pace=0.3&loc=belt&scene=raid' });
  out.ally = await wp.run(() => {
    SIM.S.standing = { consortium: 0, covenant: 20 };
    for (const c of WORK.craft) c.wait = 1e9;
    let g = false;
    for (let i = 0; i < 20 * 20; i++) {
      step(0.05);
      g = g || WORK.guests.some(c => c.ally && c.key === 'guardship');
    }
    return g;
  });
  expect(out.covenant.kind).toBe('strike');
  expect(out.covenant.faction).toBe('covenant');
  expect(out.covenant.keys).toContain('guardship');
  expect(out.covenant.keys).toContain('monitor');
  expect(out.consortium.faction).toBe('consortium');
  expect(out.consortium.keys).toContain('cutter');
  expect(out.consortium.keys).toContain('warden');
  expect(out.ally).toBe(true);
});

/* the user, 2026-12-16: a hauler caught with contraband is in her owner's paint; a raiders' stronghold wears what they bolted on */
test('a contraband hauler in her owner’s paint; a stronghold patched and jury-rigged', async ({ wp }) => {
  test.setTimeout(4 * 60 * 1000);
  await wp.boot({ query: '?sim=1&loc=earth&scene=lane' });
  const r = await wp.run(() => {
    for (const c of WORK.craft) c.wait = 1e9;
    WORK.nextDock = 1e9;
    SIM.contra = 'run';
    SIM.contraWho = 'covenant';
    let c = null,
      other = false;
    for (let i = 0; i < 20 * 700 && !c; i++) {
      step(0.05);
      c = WORK.guests.find(g => g.rogue) || null;
      other = other || WORK.guests.some(g => g.role === 'insp' && g.rogue && g.who !== 'covenant');
    } // (one lying there already, of another owner, goes on: the next to come is the Covenant's — in its paint from the start)
    const want = new THREE.Color(COVENANT_PAL.hull);
    const out = { who: c && c.who, paint: c ? c.S.U.c1.value.equals(want) : false, other };
    const R = stationPlan('fort', 1),
      a = buildStation(R);
    R.pal = Object.assign({}, CAPTURED_PAL);
    const b = buildStation(R);
    out.rig = [a.tris, b.tris];
    a.dispose();
    b.dispose();
    return out;
  });
  expect(r.who).toBe('covenant');
  expect(r.paint, 'her hull in the Covenant’s colour').toBe(true);
  expect(r.other, 'no hauler of another owner made the runner').toBe(false);
  expect(r.rig[0], 'the stronghold carries more than the plain station').toBeGreaterThan(r.rig[1] * 1.03);
});

/* the user, 2026-12-16: an enemy ship destroyed is blown apart — blasts along her, her hull in pieces flung apart; a camera on a battleship's
   great guns as they fire */
test('an enemy ship blown apart into pieces; a camera on the great guns as they fire', async ({ wp }) => {
  test.setTimeout(5 * 60 * 1000);
  await wp.boot({ query: '?loc=den&scene=battle&tier=3&group=flagship,battleship,frigate' });
  const r = await wp.run(() => {
    for (const c of WORK.craft) c.wait = 1e9;
    WORK.nextDock = 1e9;
    let c = null;
    for (let i = 0; i < 20 * 60 && !c; i++) {
      step(0.05);
      c = BATTLE.foes().find(f => f.heavy) || null;
    }
    const out = { foe: c && c.key };
    if (c) {
      BATTLE.down(c);
      const P = BATTLE.pieces.filter(s => s.m.parent === c.S.group),
        far = () => Math.max(0, ...P.flatMap(a => P.map(b => a.m.position.distanceTo(b.m.position)))),
        d0 = far();
      for (let i = 0; i < 20 * 6; i++) step(0.05);
      out.pieces = P.length;
      out.apart = far() - d0; // (the two farthest apart: of three pieces two may fly the same way)
      out.hull = c.S.group.children.find(o => o.name === 'hull').visible;
    }
    /* the great guns */
    CAM.force = 'turret';
    let s = null;
    for (let i = 0; i < 20 * 60 && !(s && s.turret); i++) {
      CAM.shot = null;
      step(0.05);
      s = CAM.shot;
    }
    out.turret = !!(s && s.turret);
    out.on = s && s.board ? s.board.sh.key : null;
    return out;
  });
  expect(r.foe).toBeTruthy();
  expect(r.pieces, 'her hull in pieces').toBeGreaterThanOrEqual(2);
  expect(r.apart, 'flung apart').toBeGreaterThan(20);
  expect(r.hull, 'the whole hull gone').toBe(false);
  expect(r.turret).toBe(true);
  expect(r.on).toBe('battleship');
});

/* the user, 2026-12-16: leaving a rich claim, the raiders no longer vanish — they fight on while the group forms up, and once the burn begins
   those still out are left behind: not chasing, falling astern, the guns on both sides at work while they are near */
test('raiders left behind at the departure: the fight goes on while forming up, then they fall astern under fire', async ({
  wp
}) => {
  test.setTimeout(8 * 60 * 1000);
  await wp.boot({ query: '?sim=1&pace=0.3' });
  const r = await wp.run(() => {
    const S = SIM.S,
      k = SIM.spawn('rocks', true, true) || SIM.spawn('rocks', false, true);
    LOCATIONS[k].rich = 900;
    jumpTo(k);
    S.loc = k;
    for (const c of WORK.craft) c.wait = 1e9;
    WORK.nextDock = 1e9;
    const keep = () => {
      for (const c of BATTLE.foes()) c.tough = 1e9;
    }; // (none knocked out meanwhile: a raider is to be there when the burn begins)
    for (let i = 0; i < 20 * 40 || (i < 20 * 300 && BATTLE.foes().length < 2); i++) {
      keep();
      step(0.05);
    }
    const to = Object.keys(LOCATIONS).find(x => x !== k && SIM.can(x) && LOCATIONS[x].body);
    const out = { before: BATTLE.kind, to, go: SIM.go(to) };
    let formUp = null,
      left = 0,
      spawned = 0,
      fired0 = null,
      d0 = null,
      d1 = 0,
      flightRaid = false;
    const raidN = () => WORK.guests.filter(c => c.role === 'raid' && c.prowler && !c.ally && !c.gone).length; // (raiders at the place: not the Consortium's miners)
    for (let i = 0; i < 20 * 600 && !(NAV.phase === 'burn1' && NAV.tp > 40); i++) {
      if (NAV.phase !== 'burn1') keep();
      step(0.05);
      if (S.dest && NAV.phase === 'orbit' && formUp == null) formUp = BATTLE.kind;
      if (NAV.phase === 'burn1') {
        const L = WORK.guests.filter(c => c.left && !c.gone && !c.dead);
        left = Math.max(left, L.length);
        if (fired0 == null && L.length) {
          fired0 = BATTLE.fired;
          d0 = L[0].pos.length();
        }
        if (L.length) d1 = Math.max(d1, L[0].pos.length());
        spawned = Math.max(spawned, raidN());
        flightRaid = flightRaid || BATTLE.kind === 'raid';
      }
    }
    Object.assign(out, {
      formUp,
      left,
      spawned,
      flightRaid,
      firedOnThem: BATTLE.fired - (fired0 || BATTLE.fired),
      astern: d1 - (d0 || 0),
      phase: NAV.phase
    });
    return out;
  });
  expect(r.before).toBe('raid');
  expect(r.go).toBe(true);
  expect(r.formUp, 'forming up, the fight goes on').toBe('raid');
  expect(r.left, 'raiders left behind').toBeGreaterThan(0);
  expect(r.spawned, 'none put out once the burn has begun').toBe(0);
  expect(r.flightRaid, 'fought under the burn').toBe(true);
  expect(r.firedOnThem, 'our guns at them').toBeGreaterThan(0);
  expect(r.astern, 'falling astern').toBeGreaterThan(500);
});

test('the next ships of a fight are made in the dark between two shots and come out of there; let go with the fight', async ({
  wp
}) => {
  await wp.boot({ query: '?loc=den&scene=battle&tier=4&shotlen=600' });
  await wp.sim(1);
  const r = await wp.run(() => {
    const out = {},
      fade = v => Object.defineProperty(CAM, 'fade', { value: v, writable: true, configurable: true });
    const go = (n, v) => {
      for (let i = 0; i < n; i++) {
        fade(v);
        WORK.prepare(true, 'raiders');
        UNSEEN.tick(v < 0.03 ? 1e9 : 4); // (once a frame: no frames in the tests)
      }
    };
    WORK.dropSpares();
    go(5, 1);
    out.light = WORK.spares.size;
    WORK.lightT = 0;
    go(12, 0);
    out.dark = [...WORK.spares.keys()].sort();
    out.hidden = [...WORK.spares.values()].every(x => x.job.done && !x.S.group.visible);
    let culled = true;
    for (const x of WORK.spares.values())
      x.S.group.traverse(o => o.name === 'hull' && !(o.visible && o.frustumCulled) && (culled = false));
    out.culled = culled;
    const S = WORK.spares.get('skiff').S,
      c = WORK.guest('skiff', RAIDER_PAL, new V3(0, 0, 4000));
    out.taken = [c.S === S, S.group.visible, WORK.spares.has('skiff')];
    out.heavy = WORK.heavies(4, 'raid').map(h => h.S.armed);
    out.left = WORK.spares.size;
    // cut beforehand, and broken up into just those pieces
    Object.assign(c, { prowler: true });
    c.parts = BATTLE.cutShip(c);
    const p = c.parts.map(x => x.m);
    BATTLE.breakShip(c);
    out.pieces = p.every(m => m.parent === c.S.group) && c.parts === null;
    go(12, 0);
    out.again = WORK.spares.size;
    for (let i = 0; i < 700; i++) WORK.prepare(false, 'raiders');
    out.gone = WORK.spares.size;
    // the isometric view has no dark: they are made all the same, a few parts a frame, one after another
    const cam = CFG.cam;
    CFG.cam = 'iso';
    let most = 0;
    for (let i = 0; i < 900; i++) {
      go(1, 1);
      for (const x of WORK.spares.values()) if (!x.job.done) most = Math.max(most, x.job.on.length);
    }
    CFG.cam = cam;
    out.iso = [WORK.spares.size, [...WORK.spares.values()].every(x => x.job.done && x.S.group.scale.x === 1), most];
    return out;
  });
  expect(r.light).toBe(0);
  expect(r.dark).toHaveLength(3);
  expect(r.dark).toContain('skiff');
  expect(r.dark).toContain('rflag');
  expect([r.hidden, r.culled]).toEqual([true, true]);
  expect(r.taken).toEqual([true, true, false]);
  expect(r.heavy).toEqual([true, true]);
  expect(r.left).toBe(0);
  expect(r.pieces).toBe(true);
  expect([r.again, r.gone]).toEqual([3, 0]);
  expect(r.iso).toEqual([3, true, 4]);
});

/* the user, 2026-12-17: outmatched at ●●●● and the hulls stayed at 100 %, the raiders' flagships went down as quickly as ever */
test('outmatched shows: the repair ship cannot keep up under fire, and the enemy holds out longer by the odds', async ({
  wp
}) => {
  await wp.boot({ query: '?sim=1&pace=0.12' });
  const r = await wp.run(() => {
    const S = SIM.S,
      out = {};
    S.ships.push(SIM.ship('tender'));
    S.ships.find(s => s.key === 'tender').up.gear = 3;
    const k = SIM.spawn('den', false) || SIM.spawn('den', true);
    LOCATIONS[k].tier = 4;
    jumpTo(k);
    S.loc = k;
    S.ammo = 100;
    S.hull = 100;
    out.odds = SIM.odds(4);
    for (let i = 0; i < 4; i++) SIM.work(1);
    out.hull = S.hull;
    BATTLE.forceTier = 4;
    step(0.05);
    out.toughK = BATTLE.toughK;
    return out;
  });
  console.log('outmatched', JSON.stringify(r));
  expect(r.odds).toBe('outmatched');
  expect(r.hull, 'the hulls go down').toBeLessThan(97);
  expect(r.toughK, 'their ships tougher').toBeGreaterThan(1.3);
});

/* the user, 2026-12-17: in a fight the ships stood still */
test('manoeuvre in a fight: an escort stands out towards the enemy a while and comes back to her place; the flagship keeps hers', async ({
  wp
}) => {
  test.setTimeout(4 * 60 * 1000);
  await wp.boot({ query: '?loc=den&scene=battle' });
  const r = await wp.run(() => {
    for (const c of WORK.craft) c.wait = 1e9;
    WORK.nextDock = 1e9;
    let out = 0,
      man = 0,
      flag = 0;
    const F = FLEET.ships[0],
      f0 = F.slot.clone();
    for (let i = 0; i < 20 * 240; i++) {
      step(0.05);
      for (const sh of FLEET.ships)
        if (sh.work && sh.work.man) {
          man = Math.max(man, 1);
          out = Math.max(out, sh.slot.distanceTo(sh.slot0));
        }
      flag = Math.max(flag, F.slot.distanceTo(f0));
    }
    return { kind: BATTLE.kind, man, out: Math.round(out), flag: Math.round(flag) };
  });
  console.log('manoeuvre', JSON.stringify(r));
  expect(r.man, 'an escort out').toBe(1);
  expect(r.out).toBeGreaterThan(250);
  expect(r.flag, 'the flagship in her place').toBeLessThan(1);
});

/* the user, 2026-12-18: markers in the isometric view — the enemy's, ours, allies', each switched off by itself; marks close together are one */
test('markers in the isometric view: ours, allies and the enemy, each its own switch; out of the frame at its edge; marks close together made one', async ({
  wp
}) => {
  await wp.boot({ query: '?loc=den&cam=iso&scene=covally&sim=0&tour=0&ui=0&map=0' });
  const r = await wp.run(() => {
    __t.sim(40);
    for (let i = 0; i < 120 && BATTLE.foes().length < 1; i++) __t.sim(1);
    const L = MARKS.list(),
      shown = () => MARKS.pool.filter(e => e.style.display !== 'none');
    MARKS.update();
    const out = {
      own: L.filter(m => m.own).length,
      ships: FLEET.ships.length,
      ally: L.filter(m => m.ally).map(m => m.name),
      foe: L.some(m => m.foe && !m.base),
      shown: shown().length,
      many: shown().some(e => e.classList.contains('many')),
      words: shown().map(e => e.lastChild.textContent)
    };
    CFG.marksOwn = false;
    CFG.marksAlly = false;
    out.offOwn = MARKS.list().filter(m => m.own || m.ally).length;
    CFG.marksOwn = CFG.marksAlly = true;
    CAM.setMode('cine');
    out.cine = MARKS.list().filter(m => m.own || m.ally).length;
    return out;
  });
  console.log('iso marks', JSON.stringify(r));
  expect(r.own, 'ours, every ship').toBe(r.ships);
  expect(r.ally).toContain('GUARDSHIP');
  expect(r.foe, 'the enemy too').toBe(true);
  expect(r.shown, 'fewer marks than things: those close together made one').toBeLessThan(r.own + r.ally.length + 2);
  expect(r.many).toBe(true);
  expect(r.words.some(w => /\+\d|\d × /.test(w))).toBe(true);
  expect(r.offOwn, 'switched off').toBe(0);
  expect(r.cine, 'ours and allies in the isometric view only').toBe(0);
});
