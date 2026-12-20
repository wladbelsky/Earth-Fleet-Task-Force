// The group grows (js/sim.js, js/group.js): requests for ships, refits by the group of mounts, a ship's improvements, the flagship's modules, crews, the radio
const { test, expect } = require('./support/harness');

test('a ship is asked of the command at a shipyard, built over hours, comes off the yard and flies to her place: in the game, in the formation, after a reload', async ({
  wp
}) => {
  test.setTimeout(6 * 60 * 1000);
  await wp.boot({ query: '?sim=1&pace=0.3' });
  const a = await wp.run(() => {
    const S = SIM.S,
      out = {
        ships: S.ships.map(s => s.key).join(),
        fp0: S.fp0,
        power: SIM.power(),
        fleet: FLEET.ships.length,
        hours: [SIM.CLASS.corvette.hours, SIM.CLASS.battleship.hours]
      };
    for (const c of WORK.craft) c.wait = 1e9;
    WORK.nextDock = 1e9;
    WORK.flagDock = 1e9;
    S.budget = 9000;
    S.rating = 12;
    out.far = SIM.cannot('frigate');
    jumpTo('yard');
    S.loc = 'yard';
    out.rating = SIM.cannot('destroyer');
    out.poor = ((S.budget = 100), SIM.cannot('frigate'));
    S.budget = 9000;
    out.can = SIM.cannot('frigate');
    out.ok = SIM.order('frigate');
    out.paid = 9000 - S.budget;
    out.orders = S.orders.length;
    out.radio = S.log[0];
    NAV.ms += 2 * 3.6e6;
    SIM.work(2);
    out.early = S.ships.length;
    NAV.ms += 2 * 3.6e6;
    SIM.work(2);
    out.joined = S.ships.map(s => s.key).join();
    out.said = S.log[0].from;
    __t.sim(1);
    out.fleet2 = FLEET.ships.length;
    const n = FLEET.ships[7];
    out.vis = n.S.group.parent === LOCAL && n.S.group.visible;
    out.key = n.key;
    out.slot0 = !!n.slot0;
    out.power2 = SIM.power();
    /* she comes from the yard */
    const it = SETS.list[0];
    out.coming = !!(n.work && n.work.join);
    out.off = n.slot.distanceTo(n.slot0);
    out.atYard = n.slot.distanceTo(it.p) < it.R + 200;
    __t.sim(60);
    out.moved = n.slot.distanceTo(n.slot0) < out.off;
    for (let k = 0; k < 40 && n.work; k++) __t.sim(30);
    out.home = !n.work && n.slot.distanceTo(n.slot0) < 1;
    out.gap = Math.min(
      ...FLEET.ships.filter(s => s !== n).map(s => s.slot.distanceTo(n.slot) - s.S.len / 2 - n.S.len / 2)
    );
    UI.tab = 'group';
    UI.key = '';
    UI.draw();
    out.rows = document.querySelectorAll('#board .row').length;
    out.subs = [...document.querySelectorAll('#board .subs button')].map(b => b.textContent).join();
    out.tabs = [...document.querySelectorAll('#tabs [data-tab]')].map(b => b.textContent).join();
    SAVE.write();
    return out;
  });
  expect(a.ships).toBe('flagship,destroyer,frigate,frigate,corvette,tanker,miner');
  expect(a.power).toBe(1);
  expect(a.fleet).toBe(7);
  expect(a.hours, 'a corvette in an hour, a battleship in a day (the user)').toEqual([1, 24]);
  expect(a.far).toBe('at a shipyard only');
  expect(a.rating).toBe('captain and up');
  expect(a.poor).toBe('the budget');
  expect(a.can).toBe('');
  expect(a.ok).toBe(true);
  expect(a.paid).toBe(2600);
  expect(a.orders).toBe(1);
  expect(a.radio.from).toBe('EARTH COMMAND');
  expect(a.radio.s).toContain('frigate');
  expect(a.early, 'not before she is built').toBe(7);
  expect(a.joined.split(',').length).toBe(8);
  expect(a.said).toBe('FLEET YARD');
  expect(a.fleet2, 'she is in the formation').toBe(8);
  expect(a.key).toBe('frigate');
  expect(a.vis).toBe(true);
  expect(a.slot0).toBe(true);
  expect(a.coming, 'on her way from the yard').toBe(true);
  expect(a.off).toBeGreaterThan(300);
  expect(a.atYard).toBe(true);
  expect(a.moved).toBe(true);
  expect(a.home, 'and at her place in the end').toBe(true);
  expect(a.gap, 'room to turn').toBeGreaterThan(0);
  expect(
    a.power2,
    'the group is stronger for her (her firepower 2 × 0.91 for her built point defense, of the 9.4 the group began with)'
  ).toBeCloseTo(1 + 1.82 / 9.4, 5);
  expect(a.rows).toBeGreaterThanOrEqual(9);
  expect(a.subs).toBe('REQUEST,UPGRADE,PAINT');
  expect(a.tabs).toBe('MISSIONS,PLACES,GROUP,MENU');
  await wp.boot({ query: '?sim=1&pace=0.3' });
  expect(
    await wp.run(() => [SIM.S.ships.length, FLEET.ships.length, FLEET.ships[7].key, SIM.S.fp0, !!FLEET.ships[7].work])
  ).toEqual([8, 8, 'frigate', a.fp0, false]);
});

test("a ship picked: her mounts refitted by the group, her systems improved, the flagship's modules; more of a kind, crews, Earth on the radio after a long break", async ({
  wp
}) => {
  test.setTimeout(6 * 60 * 1000);
  await wp.boot({ query: '?sim=1&pace=0.3' });
  const r = await wp.run(() => {
    const S = SIM.S,
      out = {},
      F = FLEET.ships[0].S.group,
      D = FLEET.ships[1];
    for (const c of WORK.craft) c.wait = 1e9;
    WORK.nextDock = 1e9;
    WORK.flagDock = 1e9;
    S.budget = 30000;
    out.away = [SIM.refit(1, 0, 'missiles'), SIM.upgrade(1, 'battery')];
    jumpTo('yard');
    S.loc = 'yard';
    /* the mounts: three groups along her, each to a role */
    out.groups = FLEET.ships.map(sh => sh.S.groups.length);
    out.all = FLEET.ships.every(
      sh =>
        sh.S.groups
          .flat()
          .sort((a, b) => a - b)
          .join() === sh.S.mounts.map((_, i) => i).join()
    );
    const fit0 = D.S.fit().join(),
      roles = g => [...new Set(D.S.groups[g].map(i => WEAPONS[D.S.mounts[i].kind].role))].join();
    const pb = SIM.power(),
      wb = SIM.wear();
    out.refit = SIM.refit(1, 0, 'missiles');
    __t.sim(0.2);
    out.fit = [S.ships[1].fit[0], D.S.fit().join() !== fit0, roles(0)];
    out.again = SIM.refit(1, 0, 'missiles');
    out.tanker = SIM.refit(5, 0, 'pd');
    const p0 = SIM.power(),
      w0 = SIM.wear();
    out.pw = [p0 > pb, w0 > wb];
    SIM.refit(1, 1, 'pd');
    SIM.refit(1, 2, 'guns');
    __t.sim(0.2);
    out.roles = [roles(0), roles(1), roles(2)];
    out.pd = SIM.wear() < w0;
    out.sizes = Object.keys(ROLES).every(r =>
      ['S', 'M', 'L'].every(s => WEAPONS[ROLES[r][s]].size === s && WEAPONS[ROLES[r][s]].role === r)
    );
    /* her systems */
    const c0 = SIM.upCost(1, 'battery');
    out.up = [
      SIM.upgrade(1, 'battery'),
      SIM.upgrade(1, 'battery'),
      SIM.upgrade(1, 'battery'),
      SIM.upgrade(1, 'battery')
    ];
    out.lvl = S.ships[1].up.battery;
    out.costs = SIM.upCost(1, 'battery') > c0;
    out.p1 = SIM.power() > p0;
    const a0 = NAV.accel,
      d0 = SIM.far('mars').days;
    out.drive = [SIM.upgrade(5, 'drive'), NAV.accel / a0, SIM.far('mars').days < d0];
    out.no = [SIM.upgrade(1, 'gear'), SIM.upgrade(5, 'battery'), SIM.upgrade(1, 'nothing')];
    const w1 = SIM.wear();
    SIM.upgrade(2, 'armour');
    out.armour = SIM.wear() < w1;
    const b9 = SIM.burn(2);
    SIM.upgrade(5, 'gear');
    out.pumps = SIM.burn(5) < SIM.burn(5) / (1 - 0.03) + 1e-9 && SIM.sum('gear', 'tanker') === 1;
    /* the camera goes to the ship picked */
    UI.tab = 'group';
    UI.sub = 'up';
    UI.pick = 1;
    UI.key = '';
    UI.draw();
    out.hold = CAM.hold === D;
    __t.sim(4);
    out.cam = !!(CAM.shot && CAM.shot.sub && CAM.shot.sub.ship === D);
    out.card1 = document.getElementById('board').textContent;
    UI.pick = 0;
    UI.key = '';
    UI.draw();
    out.card0 = document.getElementById('board').textContent;
    UI.sub = 'buy';
    UI.key = '';
    UI.draw();
    out.free = CAM.hold === null;
    out.cardB = document.getElementById('board').textContent;
    /* modules */
    const b0 = SIM.burn(2);
    out.build = [SIM.build('tanks'), SIM.build('tanks'), SIM.build('works')];
    __t.sim(0.2);
    out.frame = F.children.filter(o => /^module/.test(o.name)).length;
    const tri = o => o.geometry.attributes.position.count;
    const fr = tri(F.children.find(o => o.name === 'module tanks'));
    S.fuel = S.ammo = S.spares = S.hull = 100;
    SIM.work(2);
    out.half = [S.mods.tanks, S.mods.works];
    SIM.work(3);
    __t.sim(0.2);
    out.done = [S.mods.tanks, S.mods.works];
    const mt = F.children.find(o => o.name === 'module tanks');
    out.built = tri(mt) !== fr;
    mt.geometry.computeBoundingBox();
    out.below = mt.geometry.boundingBox.max.y;
    out.hullBottom = WORK.span(FLEET.ships[0].S, 22, 58, 1e9).y0;
    out.burn = [b0, SIM.burn(2)];
    const k = SIM.spawn('rocks', true);
    jumpTo(k);
    S.loc = k;
    LOCATIONS[k].rich = 900;
    S.ore = 0;
    SIM.work(1);
    out.ore1 = S.ore;
    S.ships.push(SIM.ship('miner'));
    S.ore = 0;
    SIM.work(1);
    out.ore2 = S.ore;
    S.ships.pop();
    /* crews */
    const crew = () => S.ships.reduce((n, s) => n + s.crew, 0),
      full = crew();
    const d = SIM.spawn('den', false);
    jumpTo(d);
    S.loc = d;
    S.ammo = 100;
    SIM.work(6);
    out.lost = full - crew();
    out.xp = S.ships.map(s => s.xp);
    out.hull = S.hull;
    jumpTo('port');
    S.loc = 'port';
    const b1 = S.budget;
    SIM.work(40);
    out.back = full - crew();
    out.paidCrew = b1 - S.budget > 0;
    SAVE.write();
    const sv = JSON.parse(localStorage.getItem('eftf.save'));
    sv.seen = Date.now() - 50 * 3600e3;
    sv.ships[2].arm = 'missiles';
    sv.ships[2].lvl = 2;
    delete sv.ships[2].fit;
    delete sv.ships[2].up;
    localStorage.setItem('eftf.save', JSON.stringify(sv));
    SAVE.off = true;
    return out;
  });
  expect(r.away, 'the work of a yard').toEqual([false, false]);
  expect(Math.max(...r.groups)).toBe(3);
  expect(r.groups[0]).toBe(3);
  expect(r.all, 'every mount is in one group').toBe(true);
  expect(r.refit).toBe(true);
  expect(r.fit, 'the model is refitted').toEqual(['missiles', true, 'missiles']);
  expect(r.again, 'nothing to pay for twice').toBe(false);
  expect(r.tanker, 'nothing to refit on a tanker').toBe(false);
  expect(r.pw).toEqual([true, true]);
  expect(r.roles).toEqual(['missiles', 'pd', 'guns']);
  expect(r.pd, 'point defence spares the hulls').toBe(true);
  expect(r.sizes).toBe(true);
  expect(r.up).toEqual([true, true, true, false]);
  expect(r.lvl).toBe(3);
  expect(r.costs).toBe(true);
  expect(r.p1).toBe(true);
  expect(r.drive[0]).toBe(true);
  expect(r.drive[1], 'a little more thrust for the whole group').toBeCloseTo(1.01, 6);
  expect(r.drive[2]).toBe(true);
  expect(r.no).toEqual([false, false, false]);
  expect(r.armour).toBe(true);
  expect(r.pumps).toBe(true);
  expect(r.hold, 'the camera is held on her').toBe(true);
  expect(r.cam).toBe(true);
  expect(r.free).toBe(true);
  expect(r.card1).toContain('Destroyer 102');
  expect(r.card1).toContain('WEAPONS');
  expect(r.card1).toContain('MIDSHIPS');
  expect(r.card1).toContain('Main battery ●●●');
  expect(r.card1).not.toContain('Reaction-mass bunker');
  expect(r.card0).toContain('MERIDIAN');
  expect(r.card0).toContain('Reaction-mass bunker');
  expect(r.cardB).toContain('ASK THE COMMAND');
  expect((r.card0 + r.card1 + r.cardB).toLowerCase()).not.toMatch(/money|credits|\$/);
  expect(r.build).toEqual([true, false, true]);
  expect(r.frame, 'two frames under her hull').toBe(2);
  expect(r.half[0]).toBeCloseTo(0.5, 2);
  expect(r.half[1]).toBeCloseTo(0.667, 2);
  expect(r.done).toEqual([1, 1]);
  expect(r.built, 'the frame gives way to the thing').toBe(true);
  expect(r.below, 'under the hull (its hangers reach a metre into the plating)').toBeLessThanOrEqual(
    r.hullBottom + 1.5
  );
  expect(r.burn[1], 'the bunker: a quarter less').toBeLessThan(r.burn[0]);
  expect(r.ore1, 'the ore works').toBeCloseTo(25, 5);
  expect(r.ore2, 'and a second mining ship').toBeCloseTo(37.5, 5);
  expect(r.lost, 'crews fall with the hulls').toBeGreaterThan(3);
  expect(r.hull).toBeLessThan(97);
  expect(Math.min(...r.xp), 'they learn in a fight').toBeGreaterThan(3);
  expect(r.back, 'made up where the group resupplies').toBe(0);
  expect(r.paidCrew).toBe(true);
  await wp.boot({ query: '?sim=1&pace=0.3' });
  const b = await wp.run(() => {
    __t.sim(0.3);
    const D = FLEET.ships[1],
      s = SIM.S.ships;
    return {
      from: SIM.S.log.find(l => l.from === 'EARTH COMMAND'),
      mods: FLEET.ships[0].S.group.children.filter(o => /^module/.test(o.name)).length,
      fit: s[1].fit.join(),
      model: [0, 1, 2].map(g => D.S.roleOf(g)).join(),
      old: [s[2].fit.join(), s[2].up.battery, 'arm' in s[2]],
      accel: NAV.accel / SIM.ACC
    };
  });
  expect(b.from.s).toContain('Nothing has been heard from you for 2 days');
  expect(b.mods, 'the modules come back with the save').toBe(2);
  expect(b.fit).toBe('missiles,pd,guns');
  expect(b.model, 'and the mounts as they were refitted').toBe('missiles,pd,guns');
  expect(b.old, 'a save of the first design is read').toEqual(['missiles,missiles,missiles', 2, false]);
  expect(b.accel).toBeCloseTo(1.01, 6);
});

// stage 8: looks
test('paint by scheme, camouflage and stripe for the group or one ship; hull numbers and names; citations that open paints and are told on the radio', async ({
  wp
}) => {
  test.setTimeout(6 * 60 * 1000);
  await wp.boot({ query: '?sim=1&pace=0.3' });
  const r = await wp.run(() => {
    const S = SIM.S,
      out = {},
      hex = (sh, k) => sh.S.U[k].value.getHex(),
      H = h => new THREE.Color(h).getHex(),
      D = FLEET.ships[1];
    __t.sim(0.3);
    out.names = S.ships.map(s => s.name);
    out.nos = S.ships.map(s => s.no);
    out.first = [hex(D, 'c1') === H(FLEET_PAL.hull), hex(D, 'c4') === H(FLEET_PAL.accent), D.S.U.pat.value];
    const kit = D.S.group.children.find(o => o.name === 'hull').geometry.attributes.aKit,
      n = [0, 0, 0, 0, 0];
    for (let i = 0; i < kit.count; i++) if (kit.getZ(i) === 0 || kit.getZ(i) === 6) n[Math.round(kit.getW(i))]++;
    out.slots = n.map(v => v > 0);
    out.locked = [
      SIM.setPaint(null, 'scheme', 'navy'),
      SIM.setPaint(null, 'stripe', 'red'),
      SIM.setPaint(null, 'stripe', 'white')
    ];
    __t.sim(0.2);
    out.white = hex(D, 'c4') === H(SIM.STRIPES.white.c);
    S.done = 1;
    SIM.cite();
    out.cited = [!!S.awards.first, S.log[0].from, S.log[0].s];
    SIM.cite();
    out.once = S.log.filter(l => /First mission/.test(l.s)).length;
    out.red = SIM.setPaint(null, 'stripe', 'red');
    __t.sim(0.2);
    out.redOn = [hex(D, 'c4') === H(SIM.STRIPES.red.c), WORK.craft[0].S.U.c4.value.getHex() === H(SIM.STRIPES.red.c)];
    for (const k in SIM.AWARDS) S.awards[k] = 1;
    out.own = [SIM.setPaint(2, 'scheme', 'rust'), SIM.setPaint(2, 'camo', 'blotch'), SIM.setPaint(2, 'camo', 'tartan')];
    __t.sim(0.2);
    out.two = [
      hex(FLEET.ships[2], 'c1') === H(SIM.SCHEMES.rust.c[0]),
      FLEET.ships[2].S.U.pat.value,
      hex(D, 'c1') === H(FLEET_PAL.hull),
      D.S.U.pat.value
    ];
    UI.tab = 'group';
    UI.sub = 'paint';
    UI.pp = null;
    UI.key = '';
    UI.draw();
    out.list = document.getElementById('board').textContent;
    UI.pp = 2;
    UI.key = '';
    UI.draw();
    out.card = document.getElementById('board').textContent;
    out.hold = CAM.hold === FLEET.ships[2];
    out.back = SIM.unpaint(2);
    __t.sim(0.2);
    out.grey = hex(FLEET.ships[2], 'c1') === H(FLEET_PAL.hull);
    const n0 = S.ships[1].name;
    out.ren = SIM.rename(1);
    out.newName = S.ships[1].name !== n0 && new Set(S.ships.map(s => s.name)).size === S.ships.length;
    /* on the hulls */
    __t.sim(0.2);
    out.decals = FLEET.ships.map(sh => sh.decals.length);
    out.flat = FLEET.ships.every(sh => sh.decals.every(d => Math.abs(d.userData.at.n.z) > 0.7));
    const px = DECAL.g.getImageData(0, 0, 1024, 96).data;
    let ink = 0;
    for (let i = 3; i < px.length; i += 4) if (px[i] > 128) ink++;
    out.ink = ink;
    out.oneMat = FLEET.ships.every(sh => sh.decals.every(d => d.material === DECAL.mat));
    const j = SIM.christen(SIM.ship('frigate'));
    out.joined = [j.no, typeof j.name];
    SIM.setPaint(null, 'scheme', 'navy');
    SAVE.write();
    return out;
  });
  expect(new Set(r.names).size, 'every ship her own name').toBe(7);
  expect(r.names[0]).toBe('Meridian');
  expect(r.nos).toEqual([101, 102, 103, 104, 105, 106, 107]);
  expect(r.first, "the fleet's own paint until a scheme is chosen").toEqual([true, true, 0]);
  expect(r.slots, 'faces of each paint on a hull').toEqual([true, true, true, true, true]);
  expect(r.locked, 'what a citation opens is shut until then').toEqual([false, false, true]);
  expect(r.white).toBe(true);
  expect(r.cited[0]).toBe(true);
  expect(r.cited[1]).toBe('EARTH COMMAND');
  expect(r.cited[2]).toContain('First mission');
  expect(r.cited[2]).toContain('red stripe');
  expect(r.once).toBe(1);
  expect(r.red).toBe(true);
  expect(r.redOn, "on the ships and on the flagship's boats").toEqual([true, true]);
  expect(r.own).toEqual([true, true, false]);
  expect(r.two, 'one ship in her own paint, the rest as the group').toEqual([true, 3, true, 0]);
  expect(r.list).toContain('The whole group');
  expect(r.list).toContain('CITATIONS');
  expect(r.list).toContain('Meridian');
  expect(r.card).toContain('NEXT NAME');
  expect(r.card).toContain('MARS OCHER');
  expect(r.card).toContain('AS THE GROUP');
  expect(r.hold).toBe(true);
  expect(r.back).toBe(true);
  expect(r.grey).toBe(true);
  expect(r.ren).toBe(true);
  expect(r.newName).toBe(true);
  expect(Math.min(...r.decals), 'a number and a name on every hull').toBeGreaterThanOrEqual(1);
  expect(r.flat).toBe(true);
  expect(r.ink).toBeGreaterThan(2000);
  expect(r.oneMat, 'one material for all of them').toBe(true);
  expect(r.joined[0]).toBe(108);
  expect(r.joined[1]).toBe('string');
  await wp.boot({ query: '?sim=1&pace=0.3' });
  const b = await wp.run(() => {
    __t.sim(0.3);
    return [
      SIM.S.paint.scheme,
      FLEET.ships[1].S.U.c1.value.getHex() === new THREE.Color(SIM.SCHEMES.navy.c[0]).getHex(),
      SIM.S.ships[0].name,
      Object.keys(SIM.S.awards).length === Object.keys(SIM.AWARDS).length
    ];
  });
  expect(b).toEqual(['navy', true, 'Meridian', true]); // (every citation kept through a save)
});

/* the user, 2026-12-16: no way to part with a ship, so a full group could never take a new one */
test('a ship handed back at a shipyard: half her cost returned, she leaves for the yard and is let go, the others close up; a full group can ask again', async ({
  wp
}) => {
  await wp.boot({ query: '?loc=yard&sim=1&pace=0.12' });
  const r = await wp.run(() => {
    const S = SIM.S,
      out = {};
    jumpTo('yard');
    S.loc = 'yard';
    for (const c of WORK.craft) c.wait = 1e9;
    WORK.nextDock = 1e9;
    WORK.flagDock = 1e9;
    __t.sim(1);
    __t.render();
    out.geo0 = renderer.info.memory.geometries;
    out.flag = SIM.retire(0);
    const b0 = S.budget,
      x = S.ships[2],
      next = S.ships[3],
      n0 = S.ships.length,
      sh2 = FLEET.ships[2],
      sh3 = FLEET.ships[3];
    out.cost = SIM.backOf(2);
    out.back = SIM.retire(2);
    out.budget = S.budget - b0;
    out.left = [S.ships.length, n0 - 1, S.ships.includes(x), S.ships[2] === next];
    out.radio = S.log[0].from;
    __t.sim(0.2);
    out.fleet = [FLEET.ships.length, FLEET.ships[2] === sh3, sh3.i, GROW.gone.includes(sh2), !!sh3.work];
    __t.sim(80);
    __t.render();
    out.gone = [GROW.gone.length, !sh2.S.group.parent];
    out.slot = sh3.slot.distanceTo(new V3(...FLEET.SLOTS[2]));
    out.decals =
      DECAL.mat && !!DECAL.mat.userData.keep && FLEET.ships.every(sh => !sh.decals || sh.decals.every(m => m.parent));
    out.geo1 = renderer.info.memory.geometries;
    while (S.ships.length + S.orders.length < SIM.MAXSHIPS) S.ships.push(SIM.ship('corvette'));
    S.budget = 1e5;
    S.rating = 99;
    out.full = SIM.cannot('corvette');
    SIM.retire(4);
    out.again = SIM.cannot('corvette');
    jumpTo('earth');
    S.loc = 'earth';
    out.away = SIM.canRetire(3);
    return out;
  });
  expect(r.flag, 'never the flagship').toBe(false);
  expect(r.back).toBe(r.cost);
  expect(r.budget).toBe(r.cost);
  expect(r.cost).toBeGreaterThan(0);
  expect(r.left).toEqual([r.left[1], r.left[1], false, true]);
  expect(r.radio).toBe('FLEET YARD');
  expect(r.fleet, 'the next ship takes her place in the list and flies to her new slot').toEqual([
    r.left[1],
    true,
    2,
    true,
    true
  ]);
  expect(r.gone, 'let go at the yard').toEqual([0, true]);
  expect(r.slot, 'closed up').toBeLessThan(2);
  expect(r.decals).toBe(true);
  expect(r.geo1, 'her geometry let go').toBeLessThan(r.geo0);
  expect(r.full).toBe('the group is full');
  expect(r.again, 'room again').toBe('');
  expect(r.away, 'only at a shipyard').toBe(false);
});

/* the user, 2026-12-16: a ship picked for an upgrade, the menu left — the camera stayed on her */
test('a ship picked: the camera goes to her; the menu left, the cinema takes over at once', async ({ wp }) => {
  await wp.boot({ query: '?loc=yard&sim=1&pace=0.12&shotlen=60' });
  const r = await wp.run(() => {
    const out = {};
    UI.tab = 'group';
    UI.sub = 'up';
    UI.pick = 2;
    UI.key = '';
    UI.draw();
    __t.sim(3);
    const sh = FLEET.ships[2];
    out.held = [CAM.hold === sh, CAM.shot.sub.ship === sh];
    document.querySelector('#tabs button[data-tab="group"]').click();
    __t.sim(3);
    out.free = [
      CAM.hold,
      CAM.shot.sub.ship === sh && CAM.shot.t < 2.5 ? 'new shot of her by chance' : CAM.shot.t < 2.5
    ];
    return out;
  });
  expect(r.held).toEqual([true, true]);
  expect(r.free[0]).toBe(null);
  expect(r.free[1], 'a new shot within the fade').toBeTruthy();
});

/* the user, 2026-12-16: the rating shown as a rank, each with its insignia, from an officer's */
test('ranks: the rating shown as a rank with its insignia; a class asks for a rank; a promotion is told on the radio', async ({
  wp
}) => {
  await wp.boot({ query: '?sim=1&pace=0.12' });
  const r = await wp.run(() => {
    const S = SIM.S,
      out = {};
    out.r0 = SIM.RANKS[SIM.rank()].name;
    out.hud = document.getElementById('hud').textContent;
    out.badge = !!document.querySelector('#hud .rank svg');
    out.ask = Object.keys(SIM.CLASS)
      .filter(k => SIM.CLASS[k].cost)
      .map(k => SIM.rankFor(SIM.CLASS[k].rating).at === SIM.CLASS[k].rating);
    S.rating = 21;
    SIM.cite();
    out.promo = (S.log.find(l => /commanded by/.test(l.s)) || { s: '' }).s;
    out.r1 = SIM.RANKS[SIM.rank()].name;
    SIM.cite();
    out.once = S.log.filter(l => /commanded by/.test(l.s)).length;
    out.order = SIM.rankFor(60).name;
    out.top = SIM.RANKS[SIM.rank(9999)].name;
    out.laces = new Set(SIM.RANKS.map(x => x.lace)).size;
    UI.tab = 'menu';
    UI.unfold();
    UI.key = '';
    UI.draw();
    out.menu = document.getElementById('board').textContent;
    return out;
  });
  expect(r.r0).toBe('Lieutenant');
  expect(r.hud).toContain('LIEUTENANT');
  expect(r.hud).not.toMatch(/RATING/);
  expect(r.badge).toBe(true);
  expect(r.ask.every(Boolean), 'every class asks for a rank exactly').toBe(true);
  expect(r.r1).toBe('Captain');
  expect(r.promo).toContain('captain');
  expect(r.once).toBe(1);
  expect(r.order).toBe('Rear Admiral');
  expect(r.top).toBe('Fleet Admiral');
  expect(r.laces, 'each rank its own lace').toBe(9);
  expect(r.menu).toContain('Next: Commodore');
});

/* the user, 2026-12-15: a card says the group's commander was promoted, gone by itself, never with the XO on; the card of the time away
   goes by itself too, and a promotion waits for it */
test('a promotion shown on a card that goes by itself, not with the XO; the card of the time away goes by itself', async ({
  wp
}) => {
  await wp.boot({ query: '?sim=1&pace=0.12' });
  const r = await wp.run(() => {
    const S = SIM.S,
      P = document.getElementById('promo'),
      A = document.getElementById('away'),
      run = sec => {
        for (let t = 0; t < sec; t += 0.25) UI.tick(0.25);
      },
      out = {};
    S.xo = false;
    S.rating = 21;
    SIM.cite();
    run(0.5);
    out.shown = [P.classList.contains('on'), P.textContent];
    run(10);
    out.gone = P.classList.contains('on');
    S.xo = true;
    S.rating = 36;
    SIM.cite();
    run(0.5);
    out.xo = [P.classList.contains('on'), SIM.promoted, S.rk === SIM.rank()];
    S.xo = false;
    SIM.summary = SIM.away(3 * 3600);
    UI.draw();
    out.away = getComputedStyle(A).display;
    S.rating = 61;
    SIM.cite();
    run(5);
    out.wait = P.classList.contains('on');
    run(30);
    out.awayGone = [getComputedStyle(A).display, SIM.summary];
    run(0.5);
    out.after = [P.classList.contains('on'), P.textContent];
    return out;
  });
  expect(r.shown[0], 'the card is up').toBe(true);
  expect(r.shown[1]).toContain('PROMOTED');
  expect(r.shown[1]).toContain('CAPTAIN');
  expect(r.gone, 'gone by itself').toBe(false);
  expect(r.xo, 'with the XO on: told on the radio only').toEqual([false, null, true]);
  expect(r.away).toBe('block');
  expect(r.wait, 'a promotion waits for the card of the time away').toBe(false);
  expect(r.awayGone, 'the card of the time away gone by itself').toEqual(['none', null]);
  expect(r.after[0]).toBe(true);
  expect(r.after[1]).toContain('REAR ADMIRAL');
});

/* the user, 2026-12-15: the radio log back (it went with the log panel), with a head, the time and who speaks; the notes stay out of it */
test('the radio log: a head, the time and who speaks, the newest first; notes left out; its head folds it; a telephone has it on MENU', async ({
  wp
}) => {
  await wp.boot({ query: '?sim=1&pace=0.12' });
  const r = await wp.run(() => {
    const S = SIM.S,
      R = document.getElementById('radio'),
      out = {};
    S.log.length = 0;
    UI.draw();
    out.empty = R.textContent;
    SIM.note('the flight was skipped');
    SIM.radio('EARTH COMMAND', 'First line.');
    SIM.radio('ANCHORAGE YARD', 'Second line.');
    UI.draw();
    out.text = R.textContent;
    out.lines = [...R.querySelectorAll('p')].map(p => [
      p.querySelector('time').textContent,
      p.querySelector('b').textContent
    ]);
    R.querySelector('h4').click();
    out.folded = [R.querySelectorAll('p').length, R.textContent];
    R.querySelector('h4').click();
    out.open = R.querySelectorAll('p').length;
    /* said in the time away: stamped with the hour it was said */
    SIM.clock = Date.now() - 3 * 3600e3;
    SIM.radio('EARTH COMMAND', 'Said while away.');
    SIM.clock = null;
    out.stamp = (Date.now() - S.log[0].t) / 3600e3;
    document.body.classList.add('small');
    UI.tab = 'menu';
    UI.unfold();
    UI.key = '';
    UI.draw();
    out.menu = document.getElementById('board').textContent;
    out.panel = getComputedStyle(R).display;
    return out;
  });
  expect(r.empty).toContain('RADIO LOG');
  expect(r.empty).toContain('Nothing on the radio yet.');
  expect(r.text).not.toContain('skipped');
  expect(r.text.indexOf('Second line.')).toBeLessThan(r.text.indexOf('First line.'));
  expect(r.lines[0][1]).toBe('ANCHORAGE YARD');
  expect(r.lines[0][0]).toMatch(/^\d\d:\d\d$/);
  expect(r.folded[0], 'folded: the head alone').toBe(0);
  expect(r.folded[1]).toContain('RADIO LOG');
  expect(r.open).toBe(2);
  expect(r.stamp).toBeCloseTo(3, 1);
  expect(r.menu).toContain('RADIO LOG');
  expect(r.menu).toContain('Said while away.');
  expect(r.panel, 'no panel over the picture on a small screen').toBe('none');
});

/* the user's list for the interface (2026-12-16): stats in place of sentences, citations plain to see, no "hours away", the flight named, the
   rich claim's tag, stations with names of their own, a ship let go when the menu is left */
test('the interface, read again: stats on the buttons and the systems, citations plain, the flight named, station names, a pick let go', async ({
  wp
}) => {
  await wp.boot({ query: '?loc=yard&sim=1&pace=0.12' });
  const r = await wp.run(() => {
    const S = SIM.S,
      out = {},
      click = q => document.querySelector(q).click(),
      B = () => document.getElementById('board');
    S.awards = { first: 1 };
    UI.tab = 'group';
    UI.sub = 'up';
    UI.pick = 1;
    UI.key = '';
    UI.draw();
    out.up = B().textContent;
    out.btn = [...B().querySelectorAll('button[data-fit] small')].map(e => e.textContent).slice(0, 3);
    click('#tabs button[data-tab="missions"]');
    out.pick = [UI.pick, CAM.hold];
    out.mis = B().textContent;
    click('#tabs button[data-tab="places"]');
    out.pl = B().textContent;
    UI.tab = 'group';
    UI.sub = 'paint';
    UI.pp = null;
    UI.key = '';
    UI.draw();
    out.won = B().querySelectorAll('.row.cite.won').length;
    out.not = B().querySelectorAll('.row.cite.not').length;
    out.all = Object.keys(SIM.AWARDS).length; // (the points of interest brought four more: 2026-12-17)
    const k = SIM.spawn('rocks', true, true);
    out.tag = SIM.tag(k);
    out.yard = LOCATIONS.yard.name;
    out.relay = SIM.tag('relay'); // (the user, 2026-12-17: it read ORBIT)
    return out;
  });
  expect(r.btn).toEqual(['+2% dmg', '+5% dmg +ammo +wear', '−3% dmg −wear']);
  expect(r.up).not.toContain('Missiles strike harder');
  expect(r.up).toContain('+10% dmg a step');
  expect(r.up).toContain('% thrust, whole group');
  expect(r.pick, 'the ship let go, the camera too').toEqual([null, null]);
  expect(r.mis).not.toMatch(/hours away|days away/);
  expect(r.pl).not.toMatch(/hours away|days away/);
  expect(r.mis + r.pl).toMatch(/flight \d/);
  expect(r.won).toBe(1);
  expect(r.not).toBe(r.all - 1);
  expect(r.tag).toBe('MINING · RAIDERS');
  expect(r.relay, 'a station, not a bare orbit').toBe('RELAY STATION');
  expect(r.yard).toBe('Aldine Yard, high Earth orbit');
});

/* the user, 2026-12-18: the whole group picked to be painted — a ship of it is shown close, so the change is seen */
test('painting the whole group, the camera holds a ship in the group’s paint; let go when the menu is left', async ({
  wp
}) => {
  await wp.boot({ query: '?sim=1' });
  const r = await wp.run(() => {
    UI.tab = 'group';
    UI.sub = 'paint';
    UI.pp = 'all';
    UI.draw();
    const h = CAM.hold,
      i = FLEET.ships.indexOf(h),
      rec = SIM.S.ships[i];
    UI.pp = null;
    UI.draw();
    return { held: !!h, key: h && h.key, own: !!(rec && rec.paint), after: CAM.hold };
  });
  expect(r.held).toBe(true);
  expect(['frigate', 'destroyer', 'corvette', 'cruiser', 'ewar']).toContain(r.key);
  expect(r.own, 'she wears the group’s paint').toBe(false);
  expect(r.after).toBe(null);
});

/* a new ship's groups of mounts have the roles they were built with (the user, 2026-12-20: BOW "point defense, as built" and no button lit — the
   group counted for nothing in the game, and DEFENSE cost 150 for nothing on the screen): `SIM.BUILT` against the models' own `roleOf` */
test('a new ship carries the roles her mounts were built with, and the game counts them', async ({ wp }) => {
  test.setTimeout(4 * 60 * 1000);
  await wp.boot({ query: '?sim=1&pace=0.3' });
  const r = await wp.run(() => {
    const out = { built: {}, table: SIM.BUILT };
    for (const k in SIM.CLASS) {
      if (!SIM.CLASS[k].fp) continue;
      const sh = buildShip(k);
      out.built[k] = [0, 1, 2].map(g => (g < sh.groups.length ? sh.roleOf(g) : null));
      sh.dispose();
    }
    out.fresh = SIM.ship('corvette').fit;
    out.group = SIM.S.ships.map(s => [s.key, s.fit.join()]);
    return out;
  });
  console.log('built', JSON.stringify(r.built));
  expect(r.table, 'the game knows how each class was built').toEqual(r.built);
  expect(r.fresh).toEqual(r.built.corvette);
  for (const [k, f] of r.group) if (r.built[k]) expect(f, k).toBe(r.built[k].join());
});
