// The fight on the screen (js/battle.js), and what it costs in the game
const { test, expect } = require('./support/harness');

test('a strike on a raiders\' rock: the guns train and fire, railgun ships turn their bows to it, missiles go both ways and are met, skiffs come out and are knocked out; it all stops when the group is elsewhere', async ({ wp }) => {
  test.setTimeout(6 * 60 * 1000);
  await wp.boot({ query: '?loc=den' });
  const r = await wp.run(() => { const out = { kind0: BATTLE.kindAt(), bolts0: BATTLE.bolts.count, maxBolts: 0, on: 0, bear: 0, alert: 0, flashes: 0, bad: 0, foes: 0, missOurs: 0, missTheirs: 0, tracers: 0, slugs: 0, shells: 0 }, base = SETS.list[0]; for (const c of WORK.craft) c.wait = 1e9; WORK.nextDock = 1e9;
    const fr = FLEET.ships.find(s => s.key === 'frigate'); let bow = -1;
    for (let i = 0; i < 20 * 260; i++) { step(0.05); out.maxBolts = Math.max(out.maxBolts, BATTLE.bolts.count); out.foes = Math.max(out.foes, BATTLE.foes().length); out.flashes = Math.max(out.flashes, BATTLE.flashes.filter(f => f.t > 0).length);
      for (const m of BATTLE.miss) { if (m.side) out.missTheirs++; else out.missOurs++; if (!Number.isFinite(m.p.x)) out.bad++; } for (const s of BATTLE.shots) { if (s.len > 100) out.slugs++; else if (s.col === BATTLE.COL.tracer) out.tracers++; else if (s.col === BATTLE.COL.shell) out.shells++; if (!Number.isFinite(s.p.x)) out.bad++; }
      if (i % 20 === 0) for (const sh of FLEET.ships) { if (sh.alert) out.alert++; for (const t of sh.S.turrets) { if (t.bear) out.bear++; if (t.on) out.on++; } }
      if (i > 20 * 60) bow = Math.max(bow, new V3(1, 0, 0).applyQuaternion(fr.q).dot(base.p.clone().sub(fr.slot).normalize())); }
    Object.assign(out, { kind: BATTLE.kind, fired: BATTLE.fired, launched: BATTLE.launched, down: BATTLE.shotDown, hits: BATTLE.hitsOnUs, kills: BATTLE.kills, bow, dead: WORK.guests.filter(c => c.dead).length, boats: WORK.craft.filter(c => c.out).length });
    jumpTo('earth'); __t.sim(3); out.after = { kind: BATTLE.kind, on: BATTLE.on, alert: FLEET.ships.filter(s => s.alert || s.aim || s.aimS).length, miss: BATTLE.miss.length, guests: WORK.guests.length }; __t.sim(6); out.boltsAfter = BATTLE.bolts.count; return out; });
  expect(r.kind0).toBe('strike'); expect(r.bolts0).toBe(0); expect(r.kind).toBe('strike'); expect(r.bad).toBe(0); expect(r.alert).toBeGreaterThan(1000); expect(r.bear, 'turrets that can bear train').toBeGreaterThan(2000); expect(r.on, 'and are laid').toBeGreaterThan(500);
  expect(r.fired).toBeGreaterThan(400); expect(r.tracers).toBeGreaterThan(200); expect(r.shells).toBeGreaterThan(50); expect(r.slugs, 'the railguns').toBeGreaterThan(2); expect(r.bow, 'a frigate\'s bow on the base').toBeGreaterThan(0.995);
  expect(r.missOurs).toBeGreaterThan(100); expect(r.missTheirs).toBeGreaterThan(100); expect(r.launched).toBeGreaterThan(15); expect(r.down, 'most are met').toBeGreaterThan(8); expect(r.hits, 'few get through').toBeLessThan(r.down / 3);
  expect(r.foes).toBe(2); expect(r.kills, 'a skiff knocked out').toBeGreaterThanOrEqual(1); expect(r.maxBolts).toBeGreaterThan(20); expect(r.maxBolts).toBeLessThanOrEqual(460); expect(r.flashes).toBeGreaterThan(2); expect(r.boats, 'no boats out in a fight').toBe(0);
  expect(r.after).toEqual({ kind: null, on: false, alert: 0, miss: 0, guests: 0 }); expect(r.boltsAfter).toBe(0);
});

test('a drill puts targets out and the guns shoot them down; a rich claim brings the skiffs; in the game the hulls wear in a fight and are mended at a yard', async ({ wp }) => {
  test.setTimeout(6 * 60 * 1000);
  await wp.boot({ query: '?loc=earth&scene=drill' });
  const a = await wp.run(() => { for (const c of WORK.craft) c.wait = 1e9; WORK.nextDock = 1e9; let tg = 0; for (let i = 0; i < 20 * 120; i++) { step(0.05); tg = Math.max(tg, BATTLE.targets.length); } return { kind: BATTLE.kind, tg, kills: BATTLE.kills, fired: BATTLE.fired, miss: BATTLE.launched, foes: WORK.guests.length }; });
  expect(a.kind).toBe('drill'); expect(a.tg).toBeGreaterThanOrEqual(2); expect(a.kills, 'targets shot down').toBeGreaterThan(2); expect(a.fired).toBeGreaterThan(200); expect(a.miss).toBe(0); expect(a.foes).toBe(0);
  await wp.boot({ query: '?sim=1&pace=0.3&group=flagship,frigate,corvette' });
  const b = await wp.run(() => { const S = SIM.S, out = { hull0: S.hull, hud: document.getElementById('hud').textContent.includes('HULLS') }; const m = SIM.offer(true, null, 'guard') || SIM.offer(false, null, 'guard'); jumpTo(m.to); S.loc = m.to; LOCATIONS[m.to].rich = 900; __t.sim(30); out.raid = BATTLE.kind; out.foes = BATTLE.foes().length; S.ammo = 0; __t.sim(1); out.dry = BATTLE.kind;
    const d = SIM.offer(true, null, 'destroy') || SIM.offer(false, null, 'destroy'); S.ammo = 100; S.hull = 100; jumpTo(d.to); S.loc = d.to; SIM.work(10); out.hull = S.hull; out.hp = LOCATIONS[d.to].hp; S.hull = 20; S.ammo = 100; SIM.work(2); out.weak = LOCATIONS[d.to].hp;
    jumpTo('yard'); S.loc = 'yard'; S.hull = 40; S.budget = 1000; S.fuel = S.ammo = S.spares = 100; SIM.work(5); out.yard = S.hull; out.cost = 1000 - S.budget; jumpTo('port'); S.loc = 'port'; S.hull = 40; SIM.work(5); out.port = S.hull; S.xo = true; S.hull = 30; out.xo = SIM.act(); out.to = S.dest && SIM.op(S.dest); return out; });
  expect(b.hull0).toBe(100); expect(b.hud).toBe(true); expect(b.raid).toBe('raid'); expect(b.foes).toBeGreaterThanOrEqual(2); expect(b.dry, 'no munitions, no fight').toBe(null);
  expect(b.hull).toBeCloseTo(96.5, 5); expect(b.hp).toBe(50); expect(b.weak, 'under a quarter: half strength').toBe(45); expect(b.yard).toBeCloseTo(70, 5); expect(b.cost).toBeCloseTo(45, 5); expect(b.port).toBeCloseTo(50, 5); expect(['stay', 'go']).toContain(b.xo);
});

test('music: in a fight the great guns fire on the kick; with music and no enemy the group holds a drill for as long as it plays; silence — its own pace, no drill', async ({ wp }) => {
  test.setTimeout(6 * 60 * 1000);
  await wp.boot({ query: '?loc=den&demo=120' });
  const a = await wp.run(() => { const out = { on: 0, off: 0, armedAt: -1, slugOn: 0, slugs: 0 }; for (const c of WORK.craft) c.wait = 1e9; WORK.nextDock = 1e9; let last = -9, seen = new Set(); AUD.listeners.push(b => { if (b === 'low') last = AUD.t; });
    for (let i = 0; i < 20 * 150; i++) { step(0.05); if (AUD.armed && out.armedAt < 0) out.armedAt = AUD.t; if (!AUD.armed || AUD.t < out.armedAt + 12) { for (const s of BATTLE.shots) seen.add(s); continue; }
      for (const s of BATTLE.shots) { if (seen.has(s)) continue; seen.add(s); const near = AUD.t - last < 0.11; if (s.col === BATTLE.COL.shell) { if (near) out.on++; else out.off++; } else if (s.len > 100) { out.slugs++; if (near) out.slugOn++; } } }
    out.music = BATTLE.music; out.kind = BATTLE.kind; out.pulse = AUD.pulse >= 0; return out; });
  expect(a.armedAt, 'armed after five seconds of sound').toBeGreaterThan(4.9); expect(a.armedAt).toBeLessThan(7); expect(a.kind).toBe('strike'); expect(a.music).toBe(true);
  expect(a.on, 'shells on the kick').toBeGreaterThan(60); expect(a.off).toBe(0); expect(a.slugs).toBeGreaterThan(2); expect(a.slugOn).toBe(a.slugs);
  await wp.boot({ query: '?loc=yard&demo=120' });
  const b = await wp.run(() => { const out = { drill: 0, idle: 0, tg: 0 }; for (const c of WORK.craft) c.wait = 30 + c.i * 3; WORK.nextDock = 1e9; WORK.flagDock = 1e9; let t0 = -1, gap = 0;
    for (let i = 0; i < 20 * 200; i++) { step(0.05); if (BATTLE.kind === 'drill') { out.drill++; if (t0 < 0) t0 = AUD.t; out.tg = Math.max(out.tg, BATTLE.targets.length); } else if (t0 >= 0) gap++; }
    out.t0 = t0; out.gap = gap; out.kills = BATTLE.kills; out.fired = BATTLE.fired; out.launches = WORK.launches; wallpaperPropertyListener.applyUserProperties({ music: { value: false } }); __t.sim(8); out.off = AUD.armed; out.kindOff = BATTLE.kind; return out; });
  expect(b.t0, 'a drill as soon as the music is taken for music').toBeGreaterThan(4.9); expect(b.t0).toBeLessThan(8); expect(b.gap, 'for as long as it plays').toBe(0); expect(b.tg).toBeGreaterThanOrEqual(2); expect(b.kills).toBeGreaterThan(5); expect(b.fired).toBeGreaterThan(300);
  expect(b.launches, 'the work of the place goes on beside it').toBeGreaterThan(0); expect(b.off, 'the property turns it off').toBe(false); expect(b.kindOff).toBe(null);
  await wp.boot({ query: '?loc=yard' });
  expect(await wp.run(() => { __t.sim(60); return { armed: AUD.armed, kind: BATTLE.kind, fired: BATTLE.fired }; })).toEqual({ armed: false, kind: null, fired: 0 });
});
