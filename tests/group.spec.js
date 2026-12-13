// The group grows (js/sim.js, js/group.js): requests for ships, refits by the group of mounts, a ship's improvements, the flagship's modules, crews, the radio
const { test, expect } = require('./support/harness');

test('a ship is asked of the command at a shipyard, built over hours, comes off the yard and flies to her place: in the game, in the formation, after a reload', async ({ wp }) => {
  test.setTimeout(6 * 60 * 1000);
  await wp.boot({ query: '?sim=1&pace=0.3' });
  const a = await wp.run(() => { const S = SIM.S, out = { ships: S.ships.map(s => s.key).join(), fp0: S.fp0, power: SIM.power(), fleet: FLEET.ships.length, hours: [SIM.CLASS.corvette.hours, SIM.CLASS.battleship.hours] }; for (const c of WORK.craft) c.wait = 1e9; WORK.nextDock = 1e9; WORK.flagDock = 1e9;
    S.budget = 9000; S.rating = 12; out.far = SIM.cannot('frigate'); jumpTo('yard'); S.loc = 'yard'; out.rating = SIM.cannot('destroyer'); out.poor = (S.budget = 100, SIM.cannot('frigate')); S.budget = 9000; out.can = SIM.cannot('frigate'); out.ok = SIM.order('frigate'); out.paid = 9000 - S.budget; out.orders = S.orders.length; out.radio = S.log[0];
    NAV.ms += 2 * 3.6e6; SIM.work(2); out.early = S.ships.length; NAV.ms += 2 * 3.6e6; SIM.work(2); out.joined = S.ships.map(s => s.key).join(); out.said = S.log[0].from; __t.sim(1); out.fleet2 = FLEET.ships.length; const n = FLEET.ships[7]; out.vis = n.S.group.parent === LOCAL && n.S.group.visible; out.key = n.key; out.slot0 = !!n.slot0; out.power2 = SIM.power();
    /* she comes from the yard */
    const it = SETS.list[0]; out.coming = !!(n.work && n.work.join); out.off = n.slot.distanceTo(n.slot0); out.atYard = n.slot.distanceTo(it.p) < it.R + 200; __t.sim(60); out.moved = n.slot.distanceTo(n.slot0) < out.off; for (let k = 0; k < 40 && n.work; k++) __t.sim(30); out.home = !n.work && n.slot.distanceTo(n.slot0) < 1;
    out.gap = Math.min(...FLEET.ships.filter(s => s !== n).map(s => s.slot.distanceTo(n.slot) - s.S.len / 2 - n.S.len / 2)); UI.tab = 'group'; UI.key = ''; UI.draw(); out.rows = document.querySelectorAll('#board .row').length; out.subs = [...document.querySelectorAll('#board .subs button')].map(b => b.textContent).join(); out.tabs = [...document.querySelectorAll('#tabs [data-tab]')].map(b => b.textContent).join(); SAVE.write(); return out; });
  expect(a.ships).toBe('flagship,destroyer,frigate,frigate,corvette,tanker,miner'); expect(a.power).toBe(1); expect(a.fleet).toBe(7); expect(a.hours, 'a corvette in an hour, a battleship in a day (the user)').toEqual([1, 24]);
  expect(a.far).toBe('at a shipyard only'); expect(a.rating).toBe('rating 20'); expect(a.poor).toBe('the budget'); expect(a.can).toBe(''); expect(a.ok).toBe(true); expect(a.paid).toBe(2600); expect(a.orders).toBe(1);
  expect(a.radio.from).toBe('EARTH COMMAND'); expect(a.radio.s).toContain('frigate'); expect(a.early, 'not before she is built').toBe(7); expect(a.joined.split(',').length).toBe(8); expect(a.said).toBe('FLEET YARD'); expect(a.fleet2, 'she is in the formation').toBe(8); expect(a.key).toBe('frigate'); expect(a.vis).toBe(true); expect(a.slot0).toBe(true);
  expect(a.coming, 'on her way from the yard').toBe(true); expect(a.off).toBeGreaterThan(300); expect(a.atYard).toBe(true); expect(a.moved).toBe(true); expect(a.home, 'and at her place in the end').toBe(true);
  expect(a.gap, 'room to turn').toBeGreaterThan(0); expect(a.power2, 'the group is stronger for her').toBeCloseTo(1.2, 5); expect(a.rows).toBeGreaterThanOrEqual(9); expect(a.subs).toBe('REQUEST,UPGRADE,PAINT'); expect(a.tabs).toBe('MISSIONS,PLACES,GROUP,MENU');
  await wp.boot({ query: '?sim=1&pace=0.3' });
  expect(await wp.run(() => [SIM.S.ships.length, FLEET.ships.length, FLEET.ships[7].key, SIM.S.fp0, !!FLEET.ships[7].work])).toEqual([8, 8, 'frigate', a.fp0, false]);
});

test('a ship picked: her mounts refitted by the group, her systems improved, the flagship\'s modules; more of a kind, crews, Earth on the radio after a long break', async ({ wp }) => {
  test.setTimeout(6 * 60 * 1000);
  await wp.boot({ query: '?sim=1&pace=0.3' });
  const r = await wp.run(() => { const S = SIM.S, out = {}, F = FLEET.ships[0].S.group, D = FLEET.ships[1]; for (const c of WORK.craft) c.wait = 1e9; WORK.nextDock = 1e9; WORK.flagDock = 1e9; S.budget = 30000;
    out.away = [SIM.refit(1, 0, 'missiles'), SIM.upgrade(1, 'battery')]; jumpTo('yard'); S.loc = 'yard';
    /* the mounts: three groups along her, each to a role */
    out.groups = FLEET.ships.map(sh => sh.S.groups.length); out.all = FLEET.ships.every(sh => sh.S.groups.flat().sort((a, b) => a - b).join() === sh.S.mounts.map((_, i) => i).join());
    const fit0 = D.S.fit().join(), roles = g => [...new Set(D.S.groups[g].map(i => WEAPONS[D.S.mounts[i].kind].role))].join(); out.refit = SIM.refit(1, 0, 'missiles'); __t.sim(0.2); out.fit = [S.ships[1].fit[0], D.S.fit().join() !== fit0, roles(0)]; out.again = SIM.refit(1, 0, 'missiles'); out.tanker = SIM.refit(5, 0, 'pd');
    const p0 = SIM.power(), w0 = SIM.wear(); out.pw = [p0 > 1, w0 > 1]; SIM.refit(1, 1, 'pd'); SIM.refit(1, 2, 'guns'); __t.sim(0.2); out.roles = [roles(0), roles(1), roles(2)]; out.pd = SIM.wear() < w0; out.sizes = Object.keys(ROLES).every(r => ['S', 'M', 'L'].every(s => WEAPONS[ROLES[r][s]].size === s && WEAPONS[ROLES[r][s]].role === r));
    /* her systems */
    const c0 = SIM.upCost(1, 'battery'); out.up = [SIM.upgrade(1, 'battery'), SIM.upgrade(1, 'battery'), SIM.upgrade(1, 'battery'), SIM.upgrade(1, 'battery')]; out.lvl = S.ships[1].up.battery; out.costs = SIM.upCost(1, 'battery') > c0; out.p1 = SIM.power() > p0;
    const a0 = NAV.accel, d0 = SIM.far('mars').days; out.drive = [SIM.upgrade(5, 'drive'), NAV.accel / a0, SIM.far('mars').days < d0]; out.no = [SIM.upgrade(1, 'gear'), SIM.upgrade(5, 'battery'), SIM.upgrade(1, 'nothing')]; const w1 = SIM.wear(); SIM.upgrade(2, 'armour'); out.armour = SIM.wear() < w1;
    const b9 = SIM.burn(2); SIM.upgrade(5, 'gear'); out.pumps = SIM.burn(5) < SIM.burn(5) / (1 - 0.03) + 1e-9 && SIM.sum('gear', 'tanker') === 1;
    /* the camera goes to the ship picked */
    UI.tab = 'group'; UI.sub = 'up'; UI.pick = 1; UI.key = ''; UI.draw(); out.hold = CAM.hold === D; __t.sim(4); out.cam = !!(CAM.shot && CAM.shot.sub && CAM.shot.sub.ship === D); out.card1 = document.getElementById('board').textContent;
    UI.pick = 0; UI.key = ''; UI.draw(); out.card0 = document.getElementById('board').textContent; UI.sub = 'buy'; UI.key = ''; UI.draw(); out.free = CAM.hold === null; out.cardB = document.getElementById('board').textContent;
    /* modules */
    const b0 = SIM.burn(2); out.build = [SIM.build('tanks'), SIM.build('tanks'), SIM.build('works')]; __t.sim(0.2); out.frame = F.children.filter(o => /^module/.test(o.name)).length; const tri = o => o.geometry.attributes.position.count; const fr = tri(F.children.find(o => o.name === 'module tanks'));
    S.fuel = S.ammo = S.spares = S.hull = 100; SIM.work(2); out.half = [S.mods.tanks, S.mods.works]; SIM.work(3); __t.sim(0.2); out.done = [S.mods.tanks, S.mods.works]; const mt = F.children.find(o => o.name === 'module tanks'); out.built = tri(mt) !== fr; mt.geometry.computeBoundingBox(); out.below = mt.geometry.boundingBox.max.y; out.hullBottom = WORK.span(FLEET.ships[0].S, 22, 58, 1e9).y0; out.burn = [b0, SIM.burn(2)];
    const k = SIM.spawn('rocks', true); jumpTo(k); S.loc = k; LOCATIONS[k].rich = 900; S.ore = 0; SIM.work(1); out.ore1 = S.ore; S.ships.push(SIM.ship('miner')); S.ore = 0; SIM.work(1); out.ore2 = S.ore; S.ships.pop();
    /* crews */
    const crew = () => S.ships.reduce((n, s) => n + s.crew, 0), full = crew(); const d = SIM.spawn('den', false); jumpTo(d); S.loc = d; S.ammo = 100; SIM.work(6); out.lost = full - crew(); out.xp = S.ships.map(s => s.xp); out.hull = S.hull;
    jumpTo('port'); S.loc = 'port'; const b1 = S.budget; SIM.work(40); out.back = full - crew(); out.paidCrew = b1 - S.budget > 0;
    SAVE.write(); const sv = JSON.parse(localStorage.getItem('eftf.save')); sv.seen = Date.now() - 50 * 3600e3; sv.ships[2].arm = 'missiles'; sv.ships[2].lvl = 2; delete sv.ships[2].fit; delete sv.ships[2].up; localStorage.setItem('eftf.save', JSON.stringify(sv)); SAVE.off = true; return out; });
  expect(r.away, 'the work of a yard').toEqual([false, false]); expect(Math.max(...r.groups)).toBe(3); expect(r.groups[0]).toBe(3); expect(r.all, 'every mount is in one group').toBe(true);
  expect(r.refit).toBe(true); expect(r.fit, 'the model is refitted').toEqual(['missiles', true, 'missiles']); expect(r.again, 'nothing to pay for twice').toBe(false); expect(r.tanker, 'nothing to refit on a tanker').toBe(false); expect(r.pw).toEqual([true, true]);
  expect(r.roles).toEqual(['missiles', 'pd', 'guns']); expect(r.pd, 'point defence spares the hulls').toBe(true); expect(r.sizes).toBe(true);
  expect(r.up).toEqual([true, true, true, false]); expect(r.lvl).toBe(3); expect(r.costs).toBe(true); expect(r.p1).toBe(true);
  expect(r.drive[0]).toBe(true); expect(r.drive[1], 'a little more thrust for the whole group').toBeCloseTo(1.01, 6); expect(r.drive[2]).toBe(true); expect(r.no).toEqual([false, false, false]); expect(r.armour).toBe(true); expect(r.pumps).toBe(true);
  expect(r.hold, 'the camera is held on her').toBe(true); expect(r.cam).toBe(true); expect(r.free).toBe(true);
  expect(r.card1).toContain('DESTROYER'); expect(r.card1).toContain('WEAPONS'); expect(r.card1).toContain('MIDSHIPS'); expect(r.card1).toContain('Main battery ●●●'); expect(r.card1).not.toContain('Reaction-mass bunker');
  expect(r.card0).toContain('FLAGSHIP'); expect(r.card0).toContain('Reaction-mass bunker'); expect(r.cardB).toContain('ASK THE COMMAND'); expect((r.card0 + r.card1 + r.cardB).toLowerCase()).not.toMatch(/money|credits|\$/);
  expect(r.build).toEqual([true, false, true]); expect(r.frame, 'two frames under her hull').toBe(2); expect(r.half[0]).toBeCloseTo(0.5, 2); expect(r.half[1]).toBeCloseTo(0.667, 2); expect(r.done).toEqual([1, 1]); expect(r.built, 'the frame gives way to the thing').toBe(true); expect(r.below, 'under the hull (its hangers reach a metre into the plating)').toBeLessThanOrEqual(r.hullBottom + 1.5);
  expect(r.burn[1], 'the bunker: a quarter less').toBeLessThan(r.burn[0]); expect(r.ore1, 'the ore works').toBeCloseTo(25, 5); expect(r.ore2, 'and a second mining ship').toBeCloseTo(37.5, 5);
  expect(r.lost, 'crews fall with the hulls').toBeGreaterThan(3); expect(r.hull).toBeLessThan(97); expect(Math.min(...r.xp), 'they learn in a fight').toBeGreaterThan(3); expect(r.back, 'made up where the group resupplies').toBe(0); expect(r.paidCrew).toBe(true);
  await wp.boot({ query: '?sim=1&pace=0.3' });
  const b = await wp.run(() => { __t.sim(0.3); const D = FLEET.ships[1], s = SIM.S.ships; return { from: SIM.S.log.find(l => l.from === 'EARTH COMMAND'), mods: FLEET.ships[0].S.group.children.filter(o => /^module/.test(o.name)).length, fit: s[1].fit.join(), model: [0, 1, 2].map(g => D.S.roleOf(g)).join(), old: [s[2].fit.join(), s[2].up.battery, 'arm' in s[2]], accel: NAV.accel / SIM.ACC, log: document.getElementById('log').textContent }; });
  expect(b.from.s).toContain('Nothing has been heard from you for 2 days'); expect(b.mods, 'the modules come back with the save').toBe(2); expect(b.fit).toBe('missiles,pd,guns'); expect(b.model, 'and the mounts as they were refitted').toBe('missiles,pd,guns');
  expect(b.old, 'a save of the first design is read').toEqual(['missiles,missiles,missiles', 2, false]); expect(b.accel).toBeCloseTo(1.01, 6); expect(b.log).toContain('EARTH COMMAND');
});
