// Stage 16, part one (the user, 2026-12-17): new kinds of mission — defend a station, clear its approaches, inspections at a station and
// on a lane (contraband: she runs or fires), a distress call with a hard deadline. The game's rules (js/sim.js) and what is seen (js/battle.js, js/work.js)
const { test, expect } = require('./support/harness');

test('the game: each new kind is offered at its sort of place; raiders and mines are put out of the way and the mission is done; contraband pays; a distress call is lost if the group is late', async ({
  wp
}) => {
  test.setTimeout(3 * 60 * 1000);
  await wp.boot({ query: '?sim=1&group=flagship,frigate,corvette' });
  const r = await wp.run(() => {
    const S = SIM.S,
      out = { kinds: {} };
    for (const t of ['defend', 'sweep', 'board', 'lane', 'rescue']) {
      let m = null;
      for (let i = 0; i < 60 && !m; i++) m = SIM.offer(true, null, t);
      out.kinds[t] = m && {
        sort: SIM.sort(m.to),
        need: m.need,
        air: m.air || 0,
        stands: (m.until - Date.now()) / 60000,
        far: SIM.offer(false, null, t) ? 'far too' : 'near only'
      };
    }
    const at = (t, to) => {
      const m = SIM.offer(true, null, t);
      S.jobs = [m];
      jumpTo(m.to);
      S.loc = m.to;
      S.ammo = 100;
      S.hull = 100;
      S.budget = 0;
      return m;
    }; // (no budget: the station resupplies nothing meanwhile)
    for (const t of ['defend', 'sweep']) {
      const m = at(t);
      let h = 0;
      for (; h < 20 && S.jobs.length; h += 0.1) SIM.work(0.1);
      out[t] = {
        done: !S.jobs.length,
        hours: +h.toFixed(1),
        need: m.need,
        ammo: Math.round(100 - S.ammo),
        hull: +(100 - S.hull).toFixed(2),
        log: S.log[0].s
      };
    }
    {
      const m = at('board'),
        b0 = m.base,
        c0 = SIM.TYPES.board.contra;
      SIM.TYPES.board.contra = 1.5;
      S.tally.contra = 0;
      for (let i = 0; i < 40 && S.jobs.length; i++) SIM.work(0.125);
      out.board = { done: !S.jobs.length, contra: S.tally.contra, more: m.base - b0, screen: SIM.contra };
      SIM.contra = null;
      SIM.TYPES.board.contra = c0;
    }
    {
      jumpTo('earth');
      S.loc = 'earth';
      S.jobs = [];
      let m = null;
      for (let i = 0; i < 60 && !m; i++) m = SIM.offer(true, null, 'rescue');
      S.offers = [m];
      SIM.accept(m.id);
      const r0 = (S.rating = 5);
      out.dl = (m.dl - NAV.ms) / 3600e3;
      out.air = m.air;
      UI.tab = 'missions';
      UI.key = '';
      UI.draw();
      out.card = document.getElementById('board').textContent.includes('air for');
      NAV.ms += (m.air + 1) * 3600e3;
      SIM.lapse();
      out.late = { left: S.jobs.length, rating: S.rating - r0, log: S.log[0].s };
    }
    {
      let m = null;
      for (let i = 0; i < 60 && !m; i++) m = SIM.offer(true, null, 'rescue');
      S.offers = [m];
      SIM.accept(m.id);
      jumpTo(m.to);
      S.loc = m.to;
      SIM.lapse();
      out.met = !!m.met;
      for (let i = 0; i < 40 && S.jobs.length; i++) SIM.work(0.1);
      out.saved = !S.jobs.length;
    }
    return out;
  });
  console.log('missions', JSON.stringify(r));
  expect(r.kinds.defend.sort).toBe('station');
  expect(r.kinds.sweep.sort).toBe('station');
  expect(r.kinds.board.sort).toBe('station');
  expect(r.kinds.lane.sort).toBe('orbit');
  expect(r.kinds.rescue.sort).toBe('orbit');
  expect(r.kinds.defend.need).toBeGreaterThanOrEqual(3);
  expect(r.kinds.defend.need).toBeLessThanOrEqual(6);
  expect(r.kinds.sweep.need).toBeGreaterThanOrEqual(16);
  expect(r.kinds.rescue.air).toBeGreaterThan(2);
  expect(r.kinds.rescue.stands, 'the call stands a while (minutes)').toBeGreaterThan(30);
  expect(r.kinds.rescue.far, 'a distress call is near').toBe('near only');
  for (const t of ['defend', 'sweep']) {
    expect(r[t].done, t).toBe(true);
    expect(r[t].hours, t + ': hours, not a siege').toBeLessThan(4);
    expect(r[t].ammo, t + ': munitions spent').toBeGreaterThan(0);
    expect(r[t].log).toContain('done');
  }
  expect(r.defend.hull, 'the raiders wear the hulls').toBeGreaterThan(0);
  expect(r.board.done).toBe(true);
  expect(r.board.contra, 'contraband found now and then').toBeGreaterThan(0);
  expect(r.board.more).toBe(25 * r.board.contra);
  expect(['run', 'fire']).toContain(r.board.screen);
  expect(r.dl).toBeCloseTo(r.air, 5);
  expect(r.card, 'the card says how long her air lasts').toBe(true);
  expect(r.late.left, 'too late: lost').toBe(0);
  expect(r.late.rating).toBe(-1);
  expect(r.late.log).toContain('Too late');
  expect(r.met, 'there in time').toBe(true);
  expect(r.saved).toBe(true);
});

test('defend a station on the screen: raiders come in, three at a time at most; one is knocked out each time the game counts one, the last as the mission is done', async ({
  wp
}) => {
  test.setTimeout(5 * 60 * 1000);
  await wp.boot({ query: '?sim=1&group=flagship,frigate,corvette' });
  const r = await wp.run(() => {
    const S = SIM.S,
      out = { kinds: new Set(), most: 0, seen: new Set() };
    jumpTo('yard');
    S.loc = 'yard';
    S.ammo = 100;
    for (const c of WORK.craft) c.wait = 1e9;
    WORK.nextDock = 1e9;
    const m = { id: 990, type: 'defend', to: 'yard', need: 4, got: 0, base: 100, far: 0, skip: false };
    S.jobs = [m];
    const rate = SIM.TYPES.defend.rate;
    SIM.TYPES.defend.rate = 0; // the game's count moved by hand
    for (let i = 0; i < 20 * 150; i++) {
      step(0.05);
      out.kinds.add(BATTLE.kind);
      const F = BATTLE.foes();
      out.most = Math.max(out.most, F.length);
      for (const c of F) out.seen.add(c);
      if (i % (20 * 30) === 20 * 30 - 1 && m.got < m.need - 1) m.got++;
    }
    out.before = BATTLE.foes().length;
    out.kills0 = BATTLE.kills;
    m.got = m.need;
    SIM.work(0.001);
    for (let i = 0; i < 40; i++) step(0.05);
    out.after = BATTLE.foes().length;
    out.kind = BATTLE.kind;
    out.done = !S.jobs.length;
    out.killed = BATTLE.kills - out.kills0;
    out.fired = BATTLE.fired;
    SIM.TYPES.defend.rate = rate;
    return Object.assign(out, { kinds: [...out.kinds], seen: out.seen.size });
  });
  console.log('defend', JSON.stringify(r));
  expect(r.kinds).toContain('defend');
  expect(r.most).toBeGreaterThan(0);
  expect(r.most, 'three at a time at most').toBeLessThanOrEqual(3);
  expect(r.fired).toBeGreaterThan(50);
  expect(r.before, 'one left before the last count').toBeGreaterThan(0);
  expect(r.done).toBe(true);
  expect(r.after, 'none after it').toBe(0);
  expect(r.killed).toBeGreaterThan(0);
  expect(r.kind).toBe(null);
});

test('clearing the approaches: mines and wreckage drift between the group and the station, the point defense shoots them one by one; inspections: haulers lie to, are boarded and go on; one runs and is stopped by a shot across her bow, one fires and is fought', async ({
  wp
}) => {
  test.setTimeout(9 * 60 * 1000);
  await wp.boot({ query: '?loc=yard&scene=sweep' });
  const a = await wp.run(() => {
    for (const c of WORK.craft) c.wait = 1e9;
    WORK.nextDock = 1e9;
    const out = { mines: 0, tracers: 0 },
      st = SETS.list[0];
    for (let i = 0; i < 20 * 90; i++) {
      step(0.05);
      out.mines = Math.max(out.mines, BATTLE.mines[0].count + BATTLE.mines[1].count);
      out.tracers += BATTLE.shots.filter(s => s.col === BATTLE.COL.tracer).length > 0 ? 1 : 0;
    }
    out.kind = BATTLE.kind;
    out.kills = BATTLE.kills;
    out.between = BATTLE.targets.every(t => t.p.length() > FLEET.R + 100 && t.p.distanceTo(st.p) < st.p.length());
    return out;
  });
  console.log('sweep', JSON.stringify(a));
  expect(a.kind).toBe('sweep');
  expect(a.mines, 'mines seen').toBeGreaterThan(4);
  expect(a.tracers, 'the point defense at them').toBeGreaterThan(200);
  expect(a.kills, 'shot down one by one').toBeGreaterThan(2);
  expect(a.between).toBe(true);

  await wp.boot({ query: '?sim=1&group=flagship,frigate,corvette' });
  const b = await wp.run(() => {
    const S = SIM.S,
      out = { lay: -1, boarded: false, gone: 0, warned: 0, caught: false, rogue: false, dead: false };
    WORK.noSnap = true; // (the scene from its beginning: not taken up where it would be after a reload)
    jumpTo('yard');
    S.loc = 'yard';
    S.ammo = 100;
    WORK.nextDock = 1e9;
    S.jobs = [{ id: 991, type: 'board', to: 'yard', need: 50, got: 0, base: 100, far: 0, skip: false }];
    const T0 = SIM.TYPES.board.contra;
    SIM.TYPES.board.contra = 0;
    const H = () => WORK.guests.find(c => c.role === 'insp' && !c.gone && !c.dead && !c.done);
    let first = null,
      run = false,
      fire = false,
      lay = null;
    for (let i = 0; i < 20 * 2600 && !out.dead; i++) {
      // (the one that fires must be a civil hauler — the owner the game named; the next ones may be another's: room for a few to come)
      step(0.05);
      const c = H();
      if (!c) continue;
      if (!first) first = c;
      if (out.lay < 0 && !c.leg && c.hold > 1e8 && !c.stops.length) {
        out.lay = i / 20;
        lay = c.pos.clone();
      }
      if (c.boarded && WORK.craft.some(s => s.key === 'shuttle' && s.out && s.pos.distanceTo(c.pos) < c.S.R + 120))
        out.boarded = true;
      if (c !== first && !run && c.lyT > 30) {
        run = true;
        SIM.contra = 'run';
      }
      if (c.rogue === 'caught') out.caught = true;
      out.warned = BATTLE.warned || 0;
      if (run && !c.rogue && c.lyT > 30 && out.caught) {
        fire = true;
        SIM.contra = 'fire';
      }
      if (BATTLE.kind === 'rogue') out.rogue = true;
      if (WORK.guests.some(g => g.role === 'insp' && g.dead)) out.dead = true;
    }
    SIM.TYPES.board.contra = T0;
    out.firstGone = !!(first && first.done && lay && first.pos.distanceTo(lay) > 300);
    return out;
  });
  console.log('inspection', JSON.stringify(b));
  expect(b.lay, 'a hauler comes in and lies to').toBeGreaterThan(0);
  expect(b.boarded, 'a shuttle alongside').toBe(true);
  expect(b.firstGone, 'and she goes on').toBe(true);
  expect(b.warned, 'a runner: a shot across her bow').toBeGreaterThan(0);
  expect(b.caught, 'and she stops').toBe(true);
  expect(b.rogue, 'one that fires is fought').toBe(true);
  expect(b.dead, 'and disabled').toBe(true);
});

test('a distress call on the screen: a hauler adrift, her lights failing, air streaming out, her beacon blinking; the shuttles go across', async ({
  wp
}) => {
  test.setTimeout(3 * 60 * 1000);
  await wp.boot({ query: '?loc=earth&scene=rescue' });
  const r = await wp.run(() => {
    const out = { across: 0, bolts: 0, beacon: 0 };
    WORK.nextDock = 1e9;
    for (let i = 0; i < 20 * 150; i++) {
      step(0.05);
      const D = WORK.drifter;
      if (!D) continue;
      out.bolts = Math.max(out.bolts, BATTLE.trails.count);
      out.beacon = Math.max(
        out.beacon,
        BATTLE.flashes.filter(f => f.t > 0 && f.s.position.distanceTo(D.p) < D.R).length
      );
      if (WORK.craft.some(c => c.key === 'shuttle' && c.out && c.pos.distanceTo(D.p) < D.R + 120)) out.across++;
    }
    const D = WORK.drifter;
    return Object.assign(out, {
      distress: !!(D && D.distress),
      key: D && D.S.key,
      fight: BATTLE.on,
      lights: D && D.S.U.lights.value
    });
  });
  console.log('rescue', JSON.stringify(r));
  expect(r.distress).toBe(true);
  expect(r.key).toBe('freighter');
  expect(r.fight, 'no fight').toBe(false);
  expect(r.bolts, 'air streaming out').toBeGreaterThan(4);
  expect(r.beacon, 'her beacon').toBeGreaterThan(0);
  expect(r.across, 'the shuttles go across').toBeGreaterThan(20);
});

/* the user, 2026-12-17: an accepted mission can be given up (asked twice, a point of the rating, never below none); TIME changes the times the interface shows */
test("an accepted mission given up: DROP, SURE?, a point of the rating — never below none; the interface's times follow TIME", async ({
  wp
}) => {
  await wp.boot({ query: '?sim=1' });
  const r = await wp.run(() => {
    const S = SIM.S,
      out = {};
    S.jobs = [];
    S.offers = [];
    for (const t of ['patrol', 'survey']) {
      const m = SIM.offer(true, null, t);
      m.need = 6;
      S.offers.push(m);
      SIM.accept(m.id);
    }
    S.rating = 1;
    UI.tab = 'missions';
    UI.key = '';
    UI.draw();
    const btn = () => document.querySelector('#board button[data-drop]');
    out.b0 = btn().textContent;
    btn().click();
    UI.draw();
    out.b1 = btn().textContent;
    out.still = S.jobs.length;
    btn().click();
    UI.draw();
    out.after = [S.jobs.length, S.rating, S.log[0].s];
    btn().click();
    UI.draw();
    btn().click();
    UI.draw();
    out.floor = [S.jobs.length, S.rating];
    const m = SIM.offer(true, null, 'patrol');
    m.need = 6;
    S.offers = [m];
    SIM.accept(m.id);
    const card = () => {
      UI.key = '';
      UI.draw();
      return document.getElementById('board').textContent;
    };
    out.real = [card().includes('6 h on station'), UI.far('mars')];
    SIM.setRate(1000);
    out.fast = [card().includes('12 min on station'), UI.far('mars'), UI.far('moon')];
    SIM.setRate(1);
    return out;
  });
  console.log('drop', JSON.stringify(r));
  expect(r.b0).toBe('DROP');
  expect(r.b1).toBe('SURE?');
  expect(r.still, 'asked twice').toBe(2);
  expect(r.after[0]).toBe(1);
  expect(r.after[1], 'a point of the rating').toBe(0);
  expect(r.after[2]).toContain('Given up');
  expect(r.floor, 'never below none').toEqual([0, 0]);
  expect(r.real[0]).toBe(true);
  expect(r.real[1]).toMatch(/flight \d+ days/);
  expect(r.fast[0], 'the work at a place a thirtieth').toBe(true);
  expect(r.fast[1], 'a flight a thousandth').toMatch(/flight \d+ (min|h)/);
  expect(r.fast[2]).toMatch(/flight \d+ min/);
});

/* the user, 2026-12-17: the empty orbits — only the nearest few on the list; out of reaction mass where there is none — a tanker called, two points of the rating */
test('PLACES: near, everything; far, only what matters (missions, supply, shipyards, outposts — the rest on the map); stranded: CALL A TANKER, SURE?, enough for the nearest supply, the rating, the tanker alongside', async ({
  wp
}) => {
  test.setTimeout(3 * 60 * 1000);
  await wp.boot({ query: '?sim=1' });
  const r = await wp.run(() => {
    const S = SIM.S,
      out = {};
    UI.tab = 'places';
    UI.key = '';
    UI.draw();
    const names = () => [...document.querySelectorAll('#board .row b')].map(b => b.textContent);
    out.list = names();
    const far = [...document.querySelectorAll('#board .row button[data-go]')]
        .map(b => b.dataset.go)
        .filter(k => !SIM.isLocal(k)),
      jobs = new Set([...S.jobs.map(m => m.to), ...S.jobs.map(m => m.dest)]);
    out.far = far.length;
    out.farOk = far.every(k => jobs.has(k) || SIM.supplies(k) || SIM.isYard(k) || LOCATIONS[k].own);
    out.relay = out.list.some(n => /Proteus Relay/.test(n));
    out.local = [...document.querySelectorAll('#board .row button[data-go]')].filter(b =>
      SIM.isLocal(b.dataset.go)
    ).length;
    jumpTo('neptune');
    S.loc = 'neptune';
    step(0.05); // (put somewhere, the place's goings-on are played through at once: before she is called)
    S.fuel = 1;
    S.rating = 1;
    out.stranded = SIM.stranded();
    UI.key = '';
    UI.draw();
    const btn = () => document.querySelector('#board button[data-act="tanker"]');
    out.b0 = btn() && btn().textContent;
    btn().click();
    UI.key = '';
    UI.draw();
    out.b1 = btn().textContent;
    btn().click();
    const sp = SIM.supplyNear();
    out.after = {
      fuel: S.fuel,
      need: SIM.burn(SIM.far(sp).au),
      can: SIM.can(sp),
      rating: S.rating,
      stranded: SIM.stranded(),
      log: S.log[0].s
    };
    out.wait = { go: SIM.go(sp), act: ((S.xo = true), SIM.act()) };
    S.xo = false;
    UI.key = '';
    UI.draw();
    out.wait.btn = [...document.querySelectorAll('#board button[data-go]')].map(
      b => b.textContent + (b.disabled ? '-' : '')
    );
    out.wait.card = /TANKER (ON HER WAY IN|ALONGSIDE)/.test(document.getElementById('board').textContent);
    let seen = 0,
      near = 1e9,
      free = null,
      off = null;
    const said = new Set(),
      fT = CHART.g.fillText.bind(CHART.g);
    CHART.g.fillText = (t, ...a) => (said.add(String(t).replace(/ · .*/, '')), fT(t, ...a)); // what the plot writes
    for (let i = 0; i < 20 * 440; i++) {
      step(0.05);
      if (i % 40 === 0) CHART.draw();
      const t = WORK.guests.find(c => c.call && !c.gone);
      if (t) {
        seen++;
        near = Math.min(near, t.pos.distanceTo(FLEET.ships[0].slot));
        if (off == null && !t.stops.length) off = i / 20;
      }
      if (free == null && !SIM.tanking()) free = i / 20;
    }
    CHART.g.fillText = fT;
    out.tanker = { seen, near: Math.round(near), free, off, said: [...said] };
    out.go = SIM.go(sp);
    return out;
  });
  console.log('places', JSON.stringify(Object.assign({}, r, { list: r.list.length })));
  expect(r.far, 'far off: the stations that supply at least').toBeGreaterThan(0);
  expect(r.farOk, 'far off only what matters (the user, 2026-12-17)').toBe(true);
  expect(r.relay, 'a relay far off is on the map, not the list').toBe(false);
  expect(r.local).toBeGreaterThan(2);
  expect(r.stranded).toBe(true);
  expect(r.b0).toBe('CALL A TANKER');
  expect(r.b1).toBe('SURE?');
  expect(r.after.can, 'enough for the nearest supply').toBe(true);
  expect(r.after.fuel).toBeLessThan(r.after.need + 4);
  expect(r.after.rating, 'never below none').toBe(0);
  expect(r.after.stranded).toBe(false);
  expect(r.after.log).toContain('tanker');
  expect(r.tanker.seen, 'the tanker comes').toBeGreaterThan(100);
  expect(r.tanker.near, 'alongside the flagship').toBeLessThan(800);
  // the group waits for her (the user, 2026-12-15): no going until she casts off — not the player, not the XO
  expect(r.wait.go, 'no setting out while she comes').toBe(false);
  expect(r.wait.act).toBe('stay');
  expect(r.wait.card).toBe(true);
  expect(r.wait.btn.filter(b => b.startsWith('GO')).length, 'no GO').toBe(0);
  expect(r.wait.btn).toContain('TANKER-');
  expect(r.tanker.free, 'free once she has cast off').toBeCloseTo(r.tanker.off, 0);
  expect(r.tanker.free).toBeLessThan(420);
  expect(r.go, 'then the group may go').toBe(true);
  // her way in on the plot, in place of the route map (the user, 2026-12-15)
  for (const w of ['TACTICAL', 'TANKER', 'ON HER WAY IN', 'ALONGSIDE', 'CASTING OFF'])
    expect(r.tanker.said, `the plot says ${w}`).toContain(w);
});

/* the user, 2026-12-17: the page closed and opened again at a shipyard, and they were still docking — found at the berth */
test('found at the berth: the page started (or the group put) at a station resupplying, the flagship and the tanker are there already, docked; a flight in still docks from afar', async ({
  wp
}) => {
  await wp.boot({ query: '?sim=1' });
  const r = await wp.run(() => {
    const S = SIM.S;
    S.fuel = 40;
    S.budget = 5000;
    jumpTo('yard');
    S.loc = 'yard';
    for (let i = 0; i < 20 * 3; i++) step(0.05);
    const F = FLEET.ships[0],
      T = FLEET.ships.find(s => s.key === 'tanker');
    return {
      flag: !!(F.work && F.work.docked),
      tanker: !!(T && T.work && T.work.docked),
      docking: WORK.docking(),
      job: (UI.draw(), document.getElementById('job').textContent)
    };
  });
  console.log('berth', JSON.stringify(r));
  expect(r.flag, 'the flagship at the pier').toBe(true);
  expect(r.tanker, 'the tanker alongside').toBe(true);
  expect(r.docking).toBe(false);
  expect(r.job).not.toContain('DOCKING');
});

// the user, 2026-12-17: after a reload the asteroid's push began again from the hangar — what goes on at a place is taken up where it was
test('taken up where it was: the page started at a rock being pushed aside, the drones are on it already and it is moving; the mining ship at her rock', async ({
  wp
}) => {
  await wp.boot({ query: '?sim=1' });
  const r = await wp.run(() => {
    const S = SIM.S;
    let m = null;
    for (let i = 0; i < 80 && !m; i++) m = SIM.offer(true, null, 'deflect');
    m.got = m.need * 0.4;
    S.jobs = [m];
    S.ammo = S.fuel = 100;
    jumpTo(m.to);
    S.loc = m.to;
    for (let i = 0; i < 20 * 2; i++) step(0.05);
    const mi = FLEET.ships.find(s => s.key === 'miner');
    return {
      push: WORK.craft.filter(c => c.push).length,
      moving: +(WORK.defV ? WORK.defV.length() : 0).toFixed(2),
      miner: !!(mi && mi.work && mi.slot.distanceTo(mi.slot0) > 100)
    };
  });
  console.log('taken up', JSON.stringify(r));
  expect(r.push, 'drones pushing the rock already').toBeGreaterThan(0);
  expect(r.moving, 'the rock under way').toBeGreaterThan(1);
  expect(r.miner, 'the mining ship away at her rock').toBe(true);
});

// stage 16, part two (the user, 2026-12-17): escort traders, carry passengers — two legs, two stations; evacuate a station against the clock
test('the game, part two: an escort and a passage are met at one station and done at another; an evacuation has a deadline', async ({
  wp
}) => {
  await wp.boot({ query: '?sim=1' });
  const r = await wp.run(() => {
    const S = SIM.S,
      out = {};
    const get = t => {
      let m = null;
      for (let i = 0; i < 80 && !m; i++) m = SIM.offer(true, null, t);
      return m;
    };
    for (const t of ['escort', 'ferry']) {
      const m = get(t),
        A = m.to,
        B = m.dest;
      out[t] = { A: SIM.sort(A), B: B && SIM.sort(B), apart: A !== B, pax: m.pax || null };
      S.jobs = [m];
      jumpTo(A);
      S.loc = A;
      for (let i = 0; i < 20 && m.leg !== 1; i++) SIM.work(0.1);
      out[t].leg = m.leg;
      out[t].to = m.to === B;
      out[t].log = S.log[0].s;
      jumpTo(B);
      S.loc = B;
      for (let i = 0; i < 20 && S.jobs.length; i++) SIM.work(0.1);
      out[t].done = !S.jobs.length;
    }
    const e = get('evac');
    out.evac = {
      air: e.air || 0,
      sort: SIM.sort(e.to),
      near: !SIM.offer(false, null, 'evac'),
      found: SIM.SMALL.includes(LOCATIONS[e.to].set),
      name: LOCATIONS[e.to].name
    }; // (a small station found for it, never a great one: the user, 2026-12-18)
    out.evac.places = [];
    for (let i = 0; i < 30; i++) {
      const x = get('evac');
      if (x) out.evac.places.push(LOCATIONS[x.to].set);
    }
    // a station being evacuated serves nobody (the user, 2026-12-18): no resupply there until it is done — an old save's at a port
    const ev = Object.assign({}, e, { to: 'port' });
    jumpTo('port');
    S.loc = 'port';
    S.jobs = [ev];
    S.fuel = S.ammo = S.spares = 40;
    S.budget = 5000;
    SIM.work(0.5);
    out.evac.held = {
      sup: SIM.supplies('port'),
      op: SIM.op('port'),
      sort: SIM.sort('port'),
      tag: SIM.tag('port'),
      fuel: S.fuel,
      line: UI.doing()
    };
    S.jobs = [];
    out.evac.after = SIM.supplies('port');
    return out;
  });
  console.log('part two', JSON.stringify(r));
  for (const t of ['escort', 'ferry']) {
    expect(r[t].A).toBe('station');
    expect(r[t].B).toBe('station');
    expect(r[t].apart, t + ': another station').toBe(true);
    expect(r[t].leg, t + ': on to the second leg').toBe(1);
    expect(r[t].to).toBe(true);
    expect(r[t].log).toContain('on to');
    expect(r[t].done, t + ': done at the second').toBe(true);
  }
  expect(r.ferry.pax).toBeTruthy();
  expect(r.evac.air).toBeGreaterThanOrEqual(2); // (two hours at least: at the station the group lies at, the flight is none)
  expect(['habitat', 'station']).toContain(r.evac.sort);
  expect(r.evac.places, 'a habitat found now and then').toContain('habitat');
  expect(r.evac.found, 'a small station found for it').toBe(true);
  expect(
    r.evac.places.every(k => ['habitat', 'outpost', 'depot', 'works'].includes(k)),
    'never a great station'
  ).toBe(true);
  expect(r.evac.near).toBe(true);
  expect(r.evac.held.sup, 'no resupply at a station being evacuated').toBe(false);
  expect(r.evac.held.op).toBe('idle');
  expect(r.evac.held.sort, 'still a station for the missions').toBe('station');
  expect(r.evac.held.tag).toBe('EVACUATION');
  expect(r.evac.held.fuel).toBe(40);
  expect(r.evac.held.line).not.toContain('RESUPPL');
  expect(r.evac.after, 'it serves again once the mission is over').toBe(true);
});

/* the user's screenshot: "then on, undefined" — a passage to the station the group lies at; "Jupiter's Trojans orbit, NaN km" — a bare point found there */
test("the card of a two-legged mission says the second flight from the first place; a point in open space is named so, an old save's too", async ({
  wp
}) => {
  await wp.boot({ query: '?sim=1' });
  const r = await wp.run(() => {
    const S = SIM.S,
      out = {};
    let m = null;
    for (let i = 0; i < 80 && !m; i++) m = SIM.offer(true, null, 'ferry');
    S.jobs = [];
    S.offers = [m];
    jumpTo(m.dest);
    S.loc = m.dest;
    UI.tab = 'missions';
    UI.key = '';
    UI.draw();
    out.card = document.querySelector('#board .card').textContent;
    out.leg2 = UI.far(m.dest, m.to).split(' · ')[1];
    LOCATIONS.zzT = { lead: 'jupiter', deg: 60 };
    S.loc = 'zzT';
    out.names = [];
    for (let i = 0; i < 40; i++) {
      const k = SIM.spawn('orbit', true);
      if (k) out.names.push(SIM.S.places[k] ? SIM.S.places[k].name : LOCATIONS[k].name);
    }
    S.loc = m.dest;
    delete LOCATIONS.zzT;
    const old = (S.places.zzOld = {
      lead: 'mars',
      deg: -60,
      name: "Mars's Trojans orbit, NaN km",
      gen: true,
      born: S.ms,
      seed: 1
    });
    SIM.init(S);
    out.old = old.name; // (the place itself may be forgotten as the board is filled again)
    return out;
  });
  console.log('names', JSON.stringify(r));
  expect(r.card).not.toContain('undefined');
  expect(r.card).toContain('onward ' + r.leg2);
  expect(r.leg2).toMatch(/\d/);
  expect(r.names.length).toBeGreaterThan(0);
  for (const n of r.names) expect(n).not.toContain('NaN');
  expect(r.names.some(n => n === "Jupiter's Trojans, open space")).toBe(true);
  expect(r.old).toBe("Mars's Trojans, open space");
});

test('escort traders on the screen: the haulers come in, form up in the group and burn with it, and go in to the station at the far end', async ({
  wp
}) => {
  test.setTimeout(6 * 60 * 1000);
  await wp.boot({ query: '?sim=1' });
  const r = await wp.run(() => {
    const S = SIM.S,
      out = { lay: 0, inGroup: 0, lit: 0, left: false };
    jumpTo('yard');
    S.loc = 'yard';
    S.fuel = 100;
    for (const c of WORK.craft) c.wait = 1e9;
    WORK.nextDock = 1e9;
    WORK.flagDock = 1e9;
    const m = {
      id: 995,
      type: 'escort',
      to: 'yard',
      dest: 'port',
      leg: 0,
      need: 1,
      got: 0,
      base: 100,
      far: 50,
      skip: false
    };
    S.jobs = [m];
    const T = () => WORK.guests.filter(c => (c.role === 'trader' || c.role === 'escort') && !c.gone);
    for (let i = 0; i < 20 * 300 && T().filter(c => !c.leg && c.hold > 1e8).length < 3; i++) step(0.05);
    out.lay = T().filter(c => !c.leg && c.hold > 1e8).length;
    m.got = 1;
    SIM.work(0.001);
    out.leg = m.leg;
    for (let i = 0; i < 20 * 5; i++) step(0.05);
    out.formed = T().filter(c => c.role === 'escort' && c.S.group.parent === LOCAL).length;
    SIM.setRate(1000);
    SIM.go('port');
    for (let i = 0; i < 20 * 600 && S.dest; i++) {
      step(0.05);
      if (NAV.phase === 'burn1' || NAV.phase === 'burn2') {
        out.inGroup = Math.max(out.inGroup, T().filter(c => c.role === 'escort').length);
        if (T().some(c => c.drive)) out.lit++;
      }
    }
    out.at = S.loc;
    for (let i = 0; i < 20 * 20; i++) step(0.05);
    out.done = !S.jobs.length;
    out.left = WORK.guests.some(c => c.role === 'trader-done');
    SIM.setRate(1);
    return out;
  });
  console.log('escort', JSON.stringify(r));
  expect(r.lay, 'three haulers lie off the station').toBe(3);
  expect(r.leg).toBe(1);
  expect(r.formed, 'formed up in the group').toBe(3);
  expect(r.inGroup, 'with the group on the flight').toBe(3);
  expect(r.lit, 'burning with it').toBeGreaterThan(50);
  expect(r.at).toBe('port');
  expect(r.done).toBe(true);
  expect(r.left, 'in to the station at the far end').toBe(true);
});

test('passengers and an evacuation on the screen: the shuttles go to the station and back; evacuated, its lights fail, air streams out, escorts lie at its airlocks', async ({
  wp
}) => {
  test.setTimeout(4 * 60 * 1000);
  await wp.boot({ query: '?loc=yard&scene=ferry' });
  const a = await wp.run(() => {
    let st = 0;
    const it = SETS.list[0];
    for (let i = 0; i < 20 * 150; i++) {
      step(0.05);
      if (WORK.craft.some(c => c.key === 'shuttle' && c.out && c.pos.distanceTo(it.p) < it.R)) st++;
    }
    return { st, docked: !!(FLEET.ships[0].work && FLEET.ships[0].work.berth) };
  });
  await wp.boot({ query: '?loc=yard&scene=evac' });
  const b = await wp.run(() => {
    let trails = 0,
      alongside = 0,
      lights = 1;
    for (let i = 0; i < 20 * 150; i++) {
      step(0.05);
      trails = Math.max(trails, BATTLE.trails.count);
      alongside = Math.max(
        alongside,
        FLEET.ships.filter(s => ['corvette', 'frigate'].includes(s.key) && s.work && s.work.docked).length
      );
      lights = Math.min(lights, SETS.list[0].S.U.lights.value);
    }
    return { trails, alongside, lights };
  });
  console.log('ferry/evac', JSON.stringify({ a, b }));
  expect(a.st, 'shuttles at the station').toBeGreaterThan(100);
  expect(a.docked, 'the flagship at the pier').toBe(true);
  expect(b.trails, 'air streaming').toBeGreaterThan(6);
  expect(b.alongside, 'escorts at its airlocks').toBeGreaterThanOrEqual(1);
  expect(b.lights, 'its lights failing').toBeLessThan(0.2);
});

// stage 16, part three (the user, 2026-12-17): a tow on a slow burn, an interception under the burn, an asteroid turned aside
test('the game, part three: a tow goes to the nearest yard on a quarter of the thrust; an interception is caught on the way and done on arrival; an asteroid is pushed aside for hours', async ({
  wp
}) => {
  test.setTimeout(3 * 60 * 1000);
  await wp.boot({ query: '?sim=1' });
  const r = await wp.run(() => {
    const S = SIM.S,
      out = {};
    const get = (t, local = true) => {
      let m = null;
      for (let i = 0; i < 80 && !m; i++) m = SIM.offer(local, null, t);
      return m;
    };
    const t = get('tow');
    out.tow = { A: SIM.sort(t.to), yard: SIM.isYard(t.dest) };
    S.jobs = [t];
    jumpTo(t.to);
    S.loc = t.to;
    const a0 = NAV.accel;
    for (let i = 0; i < 20 && t.leg !== 1; i++) SIM.work(0.1);
    out.tow.slow = NAV.accel / a0;
    jumpTo(t.dest);
    S.loc = t.dest;
    SIM.work(0.01);
    out.tow.done = !S.jobs.length;
    out.tow.back = NAV.accel / a0;
    jumpTo('earth');
    S.loc = 'earth';
    const c = get('intercept');
    S.fuel = 100;
    S.ammo = 100;
    S.jobs = [c];
    out.icp = { go: SIM.go(c.to) };
    out.icp.share = S.trip.icp;
    /* time away is played through for seven days at most: a far flight takes a few such */
    for (let i = 0; i < 6 && S.jobs.length; i++) SIM.away(7 * 86400);
    out.icp.done = !S.jobs.length;
    out.icp.tally = S.tally.intercept || 0;
    out.icp.ammo = 100 - S.ammo;
    const d = get('deflect');
    out.deflect = { sort: SIM.sort(d.to), raid: !!LOCATIONS[d.to].raid };
    return out;
  });
  console.log('part three', JSON.stringify(r));
  expect(r.tow.A).toBe('orbit');
  expect(r.tow.yard, 'to a shipyard').toBe(true);
  expect(r.tow.slow, 'a quarter of the thrust in tow').toBeCloseTo(0.25, 5);
  expect(r.tow.done).toBe(true);
  expect(r.tow.back, 'the whole thrust again').toBeCloseTo(1, 5);
  expect(r.icp.go).toBe(true);
  expect(r.icp.share, 'about halfway').toBeGreaterThan(0.4);
  expect(r.icp.share).toBeLessThan(0.56);
  expect(r.icp.done, 'caught on the way, done on arrival').toBe(true);
  expect(r.icp.tally).toBe(1);
  expect(r.icp.ammo).toBeGreaterThan(5);
  expect(r.deflect.sort).toBe('rocks');
  expect(r.deflect.raid).toBe(false);
});

test('part three on the screen: the hauler taken in tow with two tugs at her sides; the raider ship met under the burn and disabled; the rock pushed off by drones', async ({
  wp
}) => {
  test.setTimeout(6 * 60 * 1000);
  await wp.boot({ query: '?loc=earth&scene=tow' });
  const a = await wp.run(() => {
    const out = { tugsAt: 0 };
    WORK.nextDock = 1e9;
    for (let i = 0; i < 20 * 100; i++) {
      step(0.05);
      const c = WORK.towed;
      if (c && WORK.craft.some(b => b.key === 'tug' && b.out && b.pos.distanceTo(c.pos) < c.S.R + 80)) out.tugsAt++;
    }
    for (let i = 0; i < 20 * 60; i++) step(0.05);
    const c = WORK.guests.find(g => g.role === 'towing');
    out.towing = !!c;
    out.local = !!c && c.S.group.parent === LOCAL;
    out.tugs = c && c.tugs ? c.tugs.length : 0;
    out.hidden = WORK.craft.filter(b => b.key === 'tug').every(b => !b.S.group.visible);
    return out;
  });
  await wp.boot({ query: '?sim=1' });
  const b = await wp.run(() => {
    const S = SIM.S,
      out = { kind: null, foes: 0, fired: 0 };
    S.fuel = 100;
    for (const c of WORK.craft) c.wait = 1e9;
    SIM.go('moon');
    for (let i = 0; i < 6000 && NAV.phase !== 'burn1'; i++) step(0.05);
    const f0 = BATTLE.fired;
    SIM.interceptT = 60;
    for (let i = 0; i < 20 * 55; i++) {
      step(0.05);
      out.foes = Math.max(out.foes, BATTLE.foes().length);
      if (BATTLE.kind) out.kind = BATTLE.kind;
    }
    out.fired = BATTLE.fired - f0;
    for (let i = 0; i < 20 * 8; i++) step(0.05);
    const h = WORK.guests.find(c => c.role === 'icp' && c.key === 'hulk');
    out.hulkDown = !!(h && h.dead);
    out.after = BATTLE.kind;
    return out;
  });
  await wp.boot({ query: '?loc=belt&scene=deflect' });
  const c = await wp.run(() => {
    const out = { pushing: 0 };
    WORK.nextDock = 1e9;
    for (let i = 0; i < 20 * 5; i++) step(0.05);
    const it = WORK.defRock,
      p0 = it ? it.p.clone() : null;
    for (let i = 0; i < 20 * 260; i++) {
      step(0.05);
      out.pushing = Math.max(out.pushing, WORK.craft.filter(d => d.key === 'drone' && d.push).length);
    }
    out.moved = it ? Math.round(it.p.distanceTo(p0)) : -1;
    out.speed = +(WORK.defS || 0).toFixed(1);
    return out;
  });
  console.log('part three screen', JSON.stringify({ a, b, c }));
  expect(a.tugsAt, 'the tugs go to her').toBeGreaterThan(20);
  expect(a.towing, 'taken in tow').toBe(true);
  expect(a.local, 'in the group').toBe(true);
  expect(a.tugs, 'two tugs at her sides').toBe(2);
  expect(a.hidden, "the flagship's tugs with her, not aboard").toBe(true);
  expect(b.kind).toBe('intercept');
  expect(b.foes, 'the ship and a skiff').toBe(2);
  expect(b.fired).toBeGreaterThan(20);
  expect(b.hulkDown, 'disabled').toBe(true);
  expect(b.after).toBe(null);
  expect(c.pushing, 'drones on the rock').toBeGreaterThanOrEqual(2);
  expect(c.moved, 'the rock leaves its place').toBeGreaterThan(300);
  expect(c.speed).toBeCloseTo(6, 0);
});

test('the status line says what the mission held here does and how long it has left; under way, a tow, the haulers, an interception', async ({
  wp
}) => {
  await wp.boot({ query: '?loc=earth&sim=1&tour=0' });
  const r = await wp.run(() => {
    const S = SIM.S,
      out = {},
      job = () => {
        UI.draw();
        return document.getElementById('job').textContent;
      },
      mk = (type, o) => Object.assign({ id: 990, type, to: S.loc, need: 4, got: 1, base: 100, far: 0 }, o);
    S.jobs = [mk('patrol')];
    out.patrol = job();
    S.jobs = [mk('defend', { need: 5, got: 2 }), mk('patrol')];
    out.defend = job();
    S.jobs = [mk('rescue', { dl: NAV.ms + 7200e3, met: false })];
    out.rescue = job();
    S.jobs = [mk('tow', { leg: 0, got: 0.5, dest: 'moon' })];
    out.tow = job();
    S.jobs = [];
    out.none = job();
    S.jobs = [mk('tow', { leg: 1, got: 0, to: 'moon' })];
    S.dest = 'moon';
    out.way = job();
    S.jobs = [];
    SIM.interceptT = 30;
    out.icp = job();
    SIM.interceptT = 0;
    S.dest = null;
    return out;
  });
  expect(r.patrol).toContain('ON PATROL');
  expect(r.patrol).toMatch(/to go/);
  expect(r.defend, 'a fight first').toContain('DEFENDING THE STATION');
  expect(r.defend).toContain('2 of 5 raiders');
  expect(r.rescue).toContain('DISTRESS');
  expect(r.rescue).toContain('air for');
  expect(r.tow).toContain('THE TUGS TAKE HER IN TOW');
  expect(r.none).toContain('ON STATION');
  expect(r.way).toContain('a hauler in tow');
  expect(r.icp).toContain('INTERCEPTING');
});

test('the director is cued to a mission: a shuttle at a wreck seen over her shoulder, a runner always; under way the haulers flown with are subjects; clearing, the mine most under fire', async ({
  wp
}) => {
  test.setTimeout(6 * 60 * 1000);
  await wp.boot({ query: '?loc=earth&scene=rescue&shotlen=600' });
  const a = await wp.run(() => {
    WORK.nextDock = 1e9;
    let i = 0;
    const at = () => CAM.shot && CAM.shot.sub && CAM.shot.sub.ship && CAM.shot.sub.ship.atW;
    for (; i < 20 * 400 && !at(); i++) step(0.05);
    return { found: !!at(), kind: CAM.shot.kind, toWreck: !!CAM.shot.sub.at, sec: i / 20 };
  });
  expect(a.found, 'a shuttle at the wreck was shown').toBe(true);
  expect(a.kind).toBe('foe');
  expect(a.toWreck).toBe(true);
  await wp.boot({ query: '?loc=earth&scene=lane&shotlen=600' });
  const b = await wp.run(() => {
    WORK.nextDock = 1e9;
    WORK.contraNext = 'run';
    let i = 0;
    const run = () => WORK.guests.find(c => c.rogue === 'run');
    for (; i < 20 * 400 && !run(); i++) step(0.05);
    for (let k = 0; k < 20 * 4; k++) step(0.05);
    return { ran: !!run(), shown: !!(CAM.shot && CAM.shot.sub.ship && CAM.shot.sub.ship.rogue) };
  });
  expect(b.ran).toBe(true);
  expect(b.shown, 'a runner is always shown').toBe(true);
  await wp.boot({ query: '?loc=yard&scene=escort' });
  const c = await wp.run(() => {
    WORK.flagDock = 1e9;
    WORK.nextDock = 1e9;
    const E = () => WORK.guests.filter(c => c.role === 'escort' && !c.leg && c.hold > 1e8).length;
    for (let i = 0; i < 20 * 400 && E() < 3; i++) step(0.05);
    NAV.go('moon');
    for (let i = 0; i < 20 * 400 && NAV.phase !== 'burn1'; i++) step(0.05);
    __t.sim(10);
    return CAM.subjects().filter(s => s.ship && s.ship.role === 'escort').length;
  });
  expect(c, 'the haulers flown with').toBeGreaterThan(0);
  await wp.boot({ query: '?loc=yard&scene=sweep' });
  const d = await wp.run(() => {
    __t.sim(20);
    return CAM.subjects().filter(s => s.mine).length;
  });
  expect(d).toBe(1);
});

/* the user, 2026-12-17: escorting a Covenant ship the standing fell in its territory, and the way read "passengers aboard" */
test('on the Covenant’s own business its territory is not held against the group — both ends of its mission, and after it is done until the group leaves', async ({
  wp
}) => {
  await wp.boot({ query: '?sim=1&pace=0.12' });
  const r = await wp.run(() => {
    const S = SIM.S,
      out = {};
    S.standing.covenant = 0;
    const m = {
      id: 9001,
      type: 'pilgrim',
      to: 'hold',
      dest: 'vigil',
      leg: 0,
      got: 0,
      need: 0.5,
      base: 150,
      far: 0,
      k: 1
    };
    S.jobs = [m];
    jumpTo('vigil');
    S.loc = 'vigil';
    SIM.work(1);
    out.atDest = S.standing.covenant;
    S.jobs = [];
    SIM.work(1);
    out.none = S.standing.covenant;
    S.standing.covenant = 0;
    S.jobs = [m];
    SIM.finish(m);
    const s0 = S.standing.covenant; // (its own mission done: +3)
    SIM.work(1);
    out.after = S.standing.covenant - s0;
    NAV.ms += 5 * 3.6e6;
    SIM.work(1);
    out.later = S.standing.covenant - s0; // (hours later, still lying there: held as it was — the user, 2026-12-18)
    S.loc = 'hold';
    SIM.fill();
    jumpTo('vigil');
    S.loc = 'vigil';
    SIM.work(1);
    out.back = S.standing.covenant - s0;
    m.leg = 1;
    m.to = 'vigil';
    S.jobs = [m];
    S.dest = 'vigil';
    UI.draw();
    out.way = document.getElementById('job').textContent;
    S.dest = null;
    return out;
  });
  console.log('truce', JSON.stringify(r));
  expect(r.atDest, 'at its far end').toBe(0);
  expect(r.none, 'no mission: held against').toBeLessThan(0);
  expect(r.after, 'just done').toBe(0);
  expect(r.later, 'hours later, still lying there').toBe(0);
  expect(r.back, 'gone and back with nothing to do').toBeLessThan(0);
  expect(r.way).toContain('the Covenant ship with us');
  expect(r.way).not.toContain('passengers');
});

/* the user, 2026-12-17: a silent contact inspected — the radio says what the boarding party found */
test('a silent contact inspected: the boarding party says what it found — survivors, nobody, something strange — now and then something left for the group', async ({
  wp
}) => {
  await wp.boot({ query: '?sim=1&pace=0.12' });
  const r = await wp.run(() => {
    const S = SIM.S,
      seen = new Set();
    let gain = 0;
    for (let i = 0; i < 80; i++) {
      const m = { id: 7000 + i, type: 'inspect', to: S.loc, need: 1, got: 1, base: 50, far: 0, k: 1 };
      S.jobs = [m];
      S.spares = S.ammo = 50;
      SIM.finish(m);
      if (S.log[0].from === 'BOARDING PARTY') seen.add(S.log[0].s.replace(/\d+/g, 'N'));
      if (S.spares > 50 || S.ammo > 50) gain++;
    }
    return { kinds: seen.size, gain, any: [...seen][0] };
  });
  console.log('silent', JSON.stringify(r));
  expect(r.kinds, 'many outcomes').toBeGreaterThan(6);
  expect(r.gain, 'now and then something left').toBeGreaterThan(0);
});

/* the user, 2026-12-17: the escorted ship did not seem to fly with the group */
test('those escorted fly with the group on the second leg even when the page started on the flight; the Covenant ship is one', async ({
  wp
}) => {
  test.setTimeout(3 * 60 * 1000);
  await wp.boot({ query: '?sim=1&pace=0.12' });
  const r = await wp.run(() => {
    const S = SIM.S,
      out = {};
    for (const [type, pal] of [
      ['escort', 'civil'],
      ['pilgrim', 'covenant']
    ]) {
      jumpTo('earth');
      S.loc = 'earth';
      S.dest = S.trip = null;
      SIM.leaving = null;
      S.fuel = 100;
      for (const c of WORK.guests) c.gone = true;
      WORK.guests = [];
      S.jobs = [{ id: 8100, type, to: 'yard', dest: 'yard', leg: 1, got: 0, need: 1, base: 100, far: 0, k: 1 }];
      SIM.go('yard');
      for (let i = 0; i < 4000 && NAV.phase !== 'burn1'; i++) step(0.05);
      for (let i = 0; i < 40; i++) step(0.05);
      const E = WORK.guests.filter(c => c.role === 'escort' && !c.gone);
      out[type] = [E.length, E.every(c => c.S.group.parent === LOCAL)];
    }
    return out;
  });
  console.log('escorted', JSON.stringify(r));
  expect(r.escort).toEqual([3, true]);
  expect(r.pilgrim, 'the Covenant ship: one').toEqual([1, true]);
});
