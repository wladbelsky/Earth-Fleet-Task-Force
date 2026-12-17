// Outposts (stage 21, the user, 2026-12-17: not a home port — many of them, one at a body, a coverage of the system): built by the group with
// the budget, ore and hours; they supply, take modules, cost an upkeep, are raided where it is not safe, damaged if left alone, mended
const { test, expect } = require('./support/harness');
const Q = '?sim=1&group=corvette&pace=0.12';

test('an outpost: built at a body with the budget, ore and hours; supplies at half the pace, a module of tanks the whole; an upkeep a day; one at a body, no cap; never forgotten', async ({
  wp
}) => {
  test.setTimeout(4 * 60 * 1000);
  await wp.boot({ query: Q });
  const r = await wp.run(() => {
    const S = SIM.S,
      out = {};
    S.budget = 5000;
    S.ore = 200;
    out.why0 = SIM.postWhy();
    const id = SIM.buildPost(),
      L = LOCATIONS[id];
    out.site = [!!id, L.own, L.body, L.name, S.budget, S.ore, S.dest === id || S.loc === id];
    /* there: the work is the building */
    jumpTo(id);
    S.loc = id;
    S.dest = S.trip = null;
    SIM.leaving = null;
    out.op0 = [SIM.op(id), SIM.supplies(id), SIM.sort(id)];
    SIM.work(6);
    out.half = [Math.round(L.prog * 100), SIM.tag(id), UI.doing()];
    SIM.work(7);
    out.built = [L.prog, SIM.op(id), SIM.supplies(id), SIM.tag(id), S.log.some(l => /up and running/.test(l.s))];
    /* supply: half the pace without its tanks, the whole with them */
    S.fuel = 50;
    SIM.work(1);
    out.slow = Math.round(S.fuel - 50);
    out.modWhy = SIM.modWhy('tanks');
    out.mod = SIM.buildMod('tanks');
    out.modBusy = SIM.modWhy('bay');
    SIM.work(4.1);
    out.tanks = [!!L.mods.tanks, L.mk];
    S.fuel = 50;
    SIM.work(1);
    out.fast = Math.round(S.fuel - 50);
    /* one at a body; a cap by the rank */
    out.whyHere = SIM.postWhy();
    S.loc = 'moon';
    S.ore = 200;
    out.whyMoon = SIM.postWhy();
    out.cap = SIM.posts().length;
    S.loc = id;
    /* the upkeep: a day of it */
    S.budget = 3000;
    SIM.drift();
    NAV.ms += 24 * 3600e3;
    SIM.drift();
    out.upkeep = Math.round(3000 - S.budget);
    /* never forgotten, however many places there are */
    S.loc = 'earth';
    for (let i = 0; i < 30; i++) SIM.spawn('orbit', false);
    SIM.fill();
    out.kept = !!S.places[id] && !!LOCATIONS[id];
    return out;
  });
  console.log('outpost', JSON.stringify(r));
  expect(r.why0).toBe(null);
  expect(r.site.slice(0, 3)).toEqual([true, true, 'earth']);
  expect(r.site[3]).toMatch(/Outpost, Earth$/);
  expect(r.site[4]).toBe(3800);
  expect(r.site[5]).toBe(80);
  expect(r.site[6]).toBe(true);
  expect(r.op0).toEqual(['build', false, 'post']);
  expect(r.half[0]).toBe(50);
  expect(r.half[1]).toBe('OUTPOST · BUILDING 50%');
  expect(r.half[2]).toBe('BUILDING THE OUTPOST · 50%');
  expect(r.built).toEqual([1, 'supply', true, 'OUTPOST · RESUPPLY', true]);
  expect(r.slow).toBe(12);
  expect(r.modWhy).toBe(null);
  expect(r.mod).toBe(true);
  expect(r.modBusy).toBe('building');
  expect(r.tanks).toEqual([true, null]);
  expect(r.fast).toBe(25);
  expect(r.whyHere).toBe('here');
  expect(r.whyMoon).toBe(null);
  expect(r.cap).toBe(1);
  expect(r.upkeep).toBe(125);
  expect(r.kept).toBe(true);
});

test('an outpost where it is not safe: raided, a defense offered; left alone a day it is damaged and supplies nobody, mended by the group; a defense module drives raids off and slows the fall', async ({
  wp
}) => {
  test.setTimeout(4 * 60 * 1000);
  await wp.boot({ query: Q });
  const r = await wp.run(() => {
    const S = SIM.S,
      out = {},
      mk = (k, body, mods) => {
        const L = {
          body,
          r: 3,
          dawn: 25,
          inc: 10,
          name: k + ' Outpost',
          word: k,
          set: 'post',
          own: true,
          gen: true,
          born: S.ms,
          seed: 1,
          prog: 1,
          mods: mods || {}
        };
        S.places[k] = LOCATIONS[k] = L;
        return L;
      };
    const A = mk('Alpha', 'neptune');
    S.budget = 1e6; // (the upkeep of the long hours forced here: paid)
    S.sec.outer = 0;
    for (let i = 0; i < 20 && !A.raided; i++) SIM.postTick(100);
    out.raided = [
      A.raided,
      SIM.tag('Alpha'),
      S.offers.some(m => m.type === 'defend' && m.to === 'Alpha'),
      S.log[0].from
    ];
    SIM.postTick(25);
    out.dmg = [A.dmg, SIM.supplies('Alpha'), SIM.op('Alpha'), SIM.tag('Alpha')];
    /* mended: four hours of the group there */
    jumpTo('Alpha');
    S.loc = 'Alpha';
    S.budget = 1000;
    SIM.work(2);
    out.mending = [A.dmg, UI.doing()];
    SIM.work(2.1);
    out.mended = [A.dmg, SIM.supplies('Alpha'), Math.round(1000 - S.budget)];
    /* raided with the group lying there: driven off by it */
    A.raided = 1;
    S.ammo = 100;
    SIM.work(2);
    out.held = [A.raided, /raiders are gone/.test(S.log[0].s)];
    S.loc = 'earth';
    /* a defense module: most raids driven off by itself */
    A.dmg = true; // (out of the way: a damaged one is not raided)
    const B = mk('Bravo', 'uranus', { def: 1 });
    let off = 0,
      hit = 0;
    for (let i = 0; i < 60; i++) {
      B.raided = 0;
      const n = S.log.length;
      SIM.postTick(100);
      if (B.raided) hit++;
      else if (S.log.length > n && /driven off/.test(S.log[0].s)) off++;
    }
    out.def = [off, hit];
    /* and the region's security falls slower */
    B.raided = 0;
    S.sec.outer = 90;
    SIM.drift();
    NAV.ms += 48 * 3600e3;
    SIM.drift();
    const withDef = S.sec.outer;
    B.mods = {};
    A.mods = {};
    S.sec.outer = 90;
    NAV.ms += 48 * 3600e3;
    SIM.drift();
    out.fall = [withDef, S.sec.outer];
    return out;
  });
  console.log('outpost raided', JSON.stringify(r));
  expect(r.raided[0]).toBeTruthy();
  expect(r.raided[1]).toBe('OUTPOST · UNDER ATTACK');
  expect(r.raided[2], 'a defense mission offered there').toBe(true);
  expect(r.raided[3]).toBe('ALPHA OUTPOST');
  expect(r.dmg).toEqual([true, false, 'mend', 'OUTPOST · DAMAGED']);
  expect(r.mending[0]).toBe(true);
  expect(r.mending[1]).toMatch(/^REPAIRING THE OUTPOST/);
  expect(r.mended[0]).toBe(false);
  expect(r.mended[1]).toBe(true);
  expect(r.mended[2]).toBeGreaterThan(200);
  expect(r.held[0]).toBeFalsy();
  expect(r.held[1]).toBe(true);
  expect(r.def[0]).toBeGreaterThan(r.def[1]);
  expect(r.fall[0], 'slower with a defense').toBeGreaterThan(r.fall[1]);
});

test('an outpost on the screen: what is built and a frame of the next; the tugs at it; its modules and platforms; built again as it grows; the cards', async ({
  wp
}) => {
  test.setTimeout(4 * 60 * 1000);
  await wp.boot({ query: Q });
  const r = await wp.run(() => {
    const S = SIM.S,
      out = {};
    S.budget = 9000;
    S.ore = 200;
    /* PLACES: the card, folded at first; opened; asked twice */
    UI.open = {};
    UI.tab = 'places';
    UI.key = null;
    UI.draw();
    const card = () => document.querySelector('#board .card.post');
    out.closed = [!!card(), !document.querySelector('#board button[data-act="post"]'), card().textContent];
    document.querySelector('#board button[data-fold="p-build"]').click();
    out.card0 = card() ? card().textContent : '';
    document.querySelector('#board button[data-act="post"]').click();
    out.sure = document.querySelector('#board button[data-act="post"]').textContent;
    document.querySelector('#board button[data-act="post"]').click();
    const id = SIM.posts()[0],
      L = LOCATIONS[id];
    out.made = !!id;
    jumpTo(id);
    S.loc = id;
    S.dest = S.trip = null;
    SIM.leaving = null;
    SETS.clear();
    SETS.at(id);
    const st = () => SETS.list[0].S;
    out.frame0 = [
      SETS.kind,
      st().frames.length,
      st()
        .mods.map(m => m.mod)
        .join()
    ];
    L.prog = 0.5;
    SETS.update(0.1, 1);
    for (let i = 0; i < 4; i++) SETS.update(15, 1);
    out.half = st()
      .mods.map(m => m.mod)
      .join();
    L.prog = 1;
    L.mods = { def: 1, pier: 1 };
    L.mk = { k: 'bay', p: 0.3 };
    for (let i = 0; i < 4; i++) SETS.update(15, 1);
    out.full = [
      st()
        .mods.map(m => m.mod)
        .join(),
      st().frames.length,
      SETS.list.filter(o => o.plat).length,
      !!st().pier
    ];
    /* the tugs at its frames (the user, 2026-12-17: they build it): a section on the collar to a frame, the bow turned on it */
    const fa = WORK.frameAt(23),
      it = SETS.list[0],
      fx = fa.fit.clone().sub(it.p);
    out.tug = [
      fa.p.distanceTo(fa.fit) > 22,
      st().frames.some(([x, len]) => fx.x >= x && fx.x <= x + len),
      fa.n.dot(it.p.clone().negate().setX(0).normalize()) > 0.3
    ]; // (a corvette here: no flagship and no tugs — where they go is what is asked)
    out.welders = SETS.ptick;
    /* the card at the outpost */
    UI.key = null;
    UI.draw();
    out.card1 = card() ? card().textContent : '';
    out.modBtns = document.querySelectorAll('#board button[data-mod]').length;
    return out;
  });
  console.log('outpost screen', JSON.stringify(r));
  expect(r.closed[0]).toBe(true);
  expect(r.closed[1], 'folded at first').toBe(true);
  expect(r.closed[2]).toContain('BUILD AN OUTPOSTEarth');
  expect(r.card0).toContain('BUILD AN OUTPOST');
  expect(r.card0).toContain('1200 budget');
  expect(r.sure).toBe('SURE?');
  expect(r.made).toBe(true);
  expect(r.frame0).toEqual(['post', 1, 'frame']);
  expect(r.half).toBe('aft,tanks,frame');
  expect(r.full[0]).toBe('aft,tanks,power,hab,solar,battery,pier,frame');
  expect(r.full[1]).toBe(1);
  expect(r.full[2]).toBe(2);
  expect(r.full[3]).toBe(true);
  expect(r.tug, 'off a frame, on the group’s side').toEqual([true, true, true]);
  expect(r.welders, 'no flashes at the frames').toBe(null);
  expect(r.card1).toContain('OUTPOST');
  expect(r.card1).toContain('Defense BUILT');
  expect(r.card1).toContain('Repair bay BUILDING 30%');
  expect(r.modBtns, 'tanks and the trade office').toBe(2);
});

/* the user, 2026-12-17: no cap (the upkeep is the limit); a trade office that brings it down; what if the budget runs out; handed over;
   the grant by rank. The upkeep is paid by the clock, as the grant (TIME quickens the world, not the budget), and away for a day only */
test('the upkeep: by the clock whatever TIME, a day of it away; a trade office earns by its region; unpaid, they supply nobody; handed over for half; the grant by rank', async ({
  wp
}) => {
  test.setTimeout(4 * 60 * 1000);
  await wp.boot({ query: '?sim=1&group=corvette' });
  const r = await wp.run(() => {
    const S = SIM.S,
      out = {},
      mk = (k, body, mods) => {
        const L = {
          body,
          alt: 2000,
          inc: 10,
          name: k + ' Outpost, X',
          word: k,
          set: 'post',
          own: true,
          gen: true,
          born: S.ms,
          seed: 1,
          prog: 1,
          mods: mods || {}
        };
        S.places[k] = LOCATIONS[k] = L;
        return L;
      };
    const A = mk('Alpha', 'earth');
    /* by the clock: a day at Fast is a day's upkeep, not ten */
    SIM.setRate(100);
    S.budget = 5000;
    SIM.drift();
    NAV.ms += 24 * 3600e3;
    SIM.drift();
    out.fast = Math.round(5000 - S.budget);
    SIM.setRate(1);
    /* a trade office: 40 and the region's security a day off the upkeep */
    A.mods = { trade: 1 };
    out.trade = [SIM.upkeepOf('Alpha'), Math.round(100 - 40 - SIM.sec('earth'))];
    A.mods = {};
    /* the grant by rank */
    S.rating = 0;
    const g0 = SIM.grant();
    S.rating = 250;
    out.grant = [g0, SIM.grant()];
    S.rating = 0;
    /* away a week: the grant for a day, the upkeep for a day */
    S.fuel = S.ammo = S.spares = S.hull = 100;
    S.xo = false;
    S.budget = 1000;
    const a = SIM.away(7 * 86400);
    out.away = Math.round(S.budget - 1000);
    /* unpaid */
    S.budget = 10;
    SIM.drift();
    NAV.ms += 6 * 3600e3;
    SIM.drift();
    out.unpaid = [!!S.unpaid, SIM.supplies('Alpha'), S.budget, S.log[0].s];
    S.budget = 500;
    NAV.ms += 3600e3;
    SIM.drift();
    out.paid = [!!S.unpaid, SIM.supplies('Alpha')];
    /* shown: YOUR OUTPOST in green, the list of them with HAND OVER, the sections fold */
    UI.tab = 'places';
    UI.key = null;
    UI.draw();
    out.label = !!document.querySelector('#board .row small i.up');
    out.head = [...document.querySelectorAll('#board h4.fold')].map(h => h.textContent);
    document.querySelector('#board button[data-fold="p-near"]').click();
    out.folded = [...document.querySelectorAll('#board h4.fold')].find(h =>
      /LOCAL/.test(h.textContent)
    ).nextElementSibling;
    out.folded = out.folded ? out.folded.tagName : null;
    /* handed over: half of what it cost, a bare orbit again */
    A.mods = { tanks: 1 };
    const b0 = S.budget;
    document.querySelector('#board button[data-sell="Alpha"]').click();
    document.querySelector('#board button[data-sell="Alpha"]').click();
    out.sold = [
      Math.round(S.budget - b0),
      !!LOCATIONS.Alpha.own,
      LOCATIONS.Alpha.set || null,
      LOCATIONS.Alpha.name,
      SIM.posts().length
    ];
    return out;
  });
  console.log('upkeep', JSON.stringify(r));
  expect(r.fast, 'a day of upkeep at Fast').toBeCloseTo(100, -1);
  expect(r.trade[0]).toBe(r.trade[1]);
  expect(r.grant).toEqual([60, 108]);
  expect(r.away, 'a day of grant less a day of upkeep').toBeCloseTo(1440 - 100, -1);
  expect(r.unpaid.slice(0, 3)).toEqual([true, false, 0]);
  expect(r.unpaid[3]).toMatch(/upkeep/);
  expect(r.paid).toEqual([false, true]);
  expect(r.label).toBe(true);
  expect(r.head.some(h => /YOUR OUTPOSTS/.test(h))).toBe(true);
  expect(r.folded).not.toBe('DIV');
  expect(r.sold).toEqual([800, false, null, 'Earth orbit, 2000 km', 0]);
});

test('the tugs build it: out with a section on the collar to a frame, the bow turned on it, the section fitted; out again soon', async ({
  wp
}) => {
  await wp.boot({ query: '?sim=1&pace=0.12' });
  const r = await wp.run(() => {
    const S = SIM.S;
    S.budget = 9000;
    S.ore = 200;
    S.loc = 'earth';
    const id = SIM.buildPost();
    jumpTo(id);
    S.loc = id;
    S.dest = S.trip = null;
    SIM.leaving = null;
    LOCATIONS[id].prog = 0.4;
    SETS.clear();
    SETS.at(id);
    for (let i = 0; i < 4; i++) SETS.update(15, 1);
    const tug = WORK.craft.find(c => c.key === 'tug');
    for (const c of WORK.craft) c.wait = c === tug ? 0 : 1e9;
    let launched = null,
      held = false,
      fitted = null,
      faced = 1;
    for (let i = 0; i < 4000 && !fitted; i++) {
      step(0.1);
      if (tug.out && launched == null) launched = tug.load;
      if (tug.fit && tug.load && !tug.leg)
        faced = tug.q.angleTo(
          new THREE.Quaternion().setFromUnitVectors(new V3(1, 0, 0), tug.fit.clone().sub(tug.pos).normalize())
        ); // (the last of her hold there: turned to the frame by then)
      if (tug.fit && tug.load) held = true;
      if (held && !tug.load) fitted = true; // (held at a frame with the section, then without it)
    }
    return { op: WORK.op, launched, fitted, faced };
  });
  console.log('tugs', JSON.stringify(r));
  expect(r.op).toBe('build');
  expect(r.launched, 'a section on her collar').toBe(true);
  expect(r.fitted, 'held at a frame and fitted').toBe(true);
  expect(r.faced, 'her bow on the frame').toBeLessThan(0.3);
});
