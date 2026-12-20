// The game (js/sim.js): the budget, places and what goes on at them, missions, the XO, the save, the time away; its interface (js/ui.js)
const { test, expect } = require('./support/harness');
const Q = '?sim=1&group=corvette&pace=0.12';

test('a new game: a budget, the XO off, offers mostly local, rock to mine found near and far, every offer at a place of its sort', async ({
  wp
}) => {
  await wp.boot({ query: Q });
  const r = await wp.run(() => {
    const S = SIM.S,
      O = S.offers;
    return {
      budget: Math.round(S.budget),
      xo: S.xo,
      loc: S.loc,
      tour: NAV.tour,
      n: O.length,
      far: O.filter(m => !SIM.isLocal(m.to)).length,
      jobs: S.jobs.length,
      fit: O.every(m => SIM.sort(m.to) === SIM.TYPES[m.type].at),
      pay: O.every(m => m.base > 0 && m.base % 5 === 0 && m.far >= 0),
      farPay: O.filter(m => !SIM.isLocal(m.to)).every(
        m =>
          m.far >
          O.filter(o => SIM.isLocal(o.to) && SIM.TYPES[o.type].kind !== 'two').reduce((a, o) => Math.max(a, o.far), 0)
      ), // (a two-leg mission's grant for the distance is for both legs: its second may be far)
      rocks: Object.values(S.places)
        .filter(p => p.set === 'rocks')
        .map(p => p.rich > 0),
      found: Object.keys(S.places).length,
      inLoc: Object.keys(S.places).every(k => LOCATIONS[k] === S.places[k]),
      names: Object.values(S.places).map(p => p.name),
      heads: [...document.querySelectorAll('#board h4')].map(h => h.textContent.split(' ').slice(0, 3).join(' ')),
      words: document.getElementById('ui').textContent
    };
  });
  expect(r.budget).toBe(400);
  expect(r.xo, 'the XO is off until asked for').toBe(false);
  expect(r.loc).toBe('earth');
  expect(r.tour).toBe(false);
  expect(r.jobs).toBe(0);
  expect(r.n).toBe(6);
  expect(r.far, 'two offers of days away, the rest local').toBe(2);
  expect(r.fit).toBe(true);
  expect(r.pay).toBe(true);
  expect(r.farPay, 'a distant mission grants more for the distance').toBe(true);
  expect(r.rocks.length).toBeGreaterThanOrEqual(3);
  expect(r.inLoc).toBe(true);
  expect(r.found).toBeGreaterThan(4);
  expect(new Set(r.names).size, 'places found are each their own').toBeGreaterThan(3);
  expect(r.heads).toEqual(['ACCEPTED 0 of', 'OFFERS · LOCAL', 'OFFERS · DISTANT']);
  expect(r.words).toContain('BUDGET');
  expect(r.words.toLowerCase()).not.toMatch(/money|credits|\$|cash/);
});

test('a place needs no mission: at rocks the holds fill for as long as the group stays, up to what they carry; the rock is worked out in the end', async ({
  wp
}) => {
  await wp.boot({ query: Q });
  const r = await wp.run(() => {
    const S = SIM.S,
      k = SIM.spawn('rocks', true),
      L = LOCATIONS[k];
    L.rich = 260;
    jumpTo(k);
    S.loc = k;
    const a = [];
    for (const h of [1, 5, 20, 40]) {
      SIM.work(h);
      a.push(Math.round(S.ore));
    }
    const full = { ore: S.ore, rich: L.rich };
    S.ore = 150;
    SIM.work(100);
    return {
      op: SIM.op(k),
      a,
      full,
      ore2: S.ore,
      rich2: L.rich,
      alive: SIM.alive(k),
      local: SIM.isLocal(k),
      set: SETS.kind,
      spares: S.spares
    };
  });
  expect(r.op).toBe('mine');
  expect(r.local).toBe(true);
  expect(r.set, 'the rocks are there to be seen').toBe('rocks');
  expect(r.a).toEqual([20, 120, 200, 200]);
  expect(r.full.rich).toBeCloseTo(60, 5);
  expect(r.ore2, 'what was left in the rock').toBeCloseTo(200, 5);
  expect(r.rich2).toBeCloseTo(10, 5);
  expect(r.spares).toBeLessThan(100);
});

test('a supply station fills the tanks while the group stays, paid from the budget as it goes, never past full nor past the budget', async ({
  wp
}) => {
  await wp.boot({ query: Q });
  const r = await wp.run(() => {
    const S = SIM.S;
    jumpTo('yard');
    S.loc = 'yard';
    S.fuel = 40;
    S.ammo = 60;
    S.spares = 90;
    S.budget = 500;
    SIM.work(2);
    const a = { fuel: S.fuel, ammo: S.ammo, spares: S.spares, budget: S.budget };
    SIM.work(50);
    const b = { fuel: S.fuel, ammo: S.ammo, spares: S.spares, budget: S.budget };
    S.fuel = 10;
    S.ammo = 10;
    S.spares = 10;
    S.budget = 30;
    SIM.work(50);
    return { a, b, poor: { fuel: S.fuel, budget: S.budget }, op: SIM.op('yard') };
  });
  expect(r.op).toBe('supply');
  expect(r.a.fuel).toBeCloseTo(90, 5);
  expect(r.a.ammo).toBeCloseTo(100, 5);
  expect(r.a.spares).toBeCloseTo(100, 5);
  expect(r.a.budget).toBeCloseTo(500 - 50 * 1.6 - 40 * 1.2 - 10, 5);
  expect(r.b.fuel).toBeCloseTo(100, 5);
  expect(r.b.ammo).toBeCloseTo(100, 5);
  expect(r.b.budget).toBeCloseTo(500 - 60 * 1.6 - 40 * 1.2 - 10, 5);
  expect(r.poor.budget, 'the budget is never overdrawn').toBeGreaterThanOrEqual(-1e-9);
  expect(r.poor.fuel).toBeGreaterThan(10);
  expect(r.poor.fuel).toBeLessThan(40);
});

test('missions: accepted they stay; destroy a base, deliver ore mined elsewhere, hold a station — each done at its place and granted', async ({
  wp
}) => {
  await wp.boot({ query: Q });
  const r = await wp.run(() => {
    const S = SIM.S,
      now = Date.now();
    SIM.PATROL_P = 0; // (a contact on patrol would teach the crews, and the base below be worn down a little faster)
    S.offers = [SIM.offer(false, now, 'destroy'), SIM.offer(true, now, 'deliver'), SIM.offer(true, now, 'patrol')];
    const [D, V, P] = S.offers;
    V.need = 50;
    P.need = 10;
    const ids = S.offers.map(m => m.id);
    const acc = ids.map(id => SIM.accept(id)),
      twice = SIM.accept(ids[0]);
    SIM.fill(now + 40 * 60000);
    const kept = S.jobs.length,
      b0 = S.budget,
      out = { acc, twice, kept, offersGone: S.offers.every(m => m.until > now + 40 * 60000) };
    jumpTo(P.to);
    S.loc = P.to;
    SIM.work(4);
    out.half = P.got;
    SIM.work(7);
    out.patrol = !S.jobs.includes(P);
    out.g1 = S.budget - b0;
    out.p1 = P.base + P.far;
    jumpTo(V.to);
    S.loc = V.to;
    S.ore = 30;
    SIM.work(5);
    out.part = V.got;
    out.oreLeft = S.ore;
    S.ore = 100;
    SIM.work(5);
    out.deliver = !S.jobs.includes(V);
    out.ore = S.ore;
    jumpTo(D.to);
    S.loc = D.to;
    const hp0 = LOCATIONS[D.to].hp;
    SIM.work(4);
    out.mid = { hp: LOCATIONS[D.to].hp, got: D.got, ammo: S.ammo };
    S.ammo = 100;
    SIM.work(12);
    out.destroy = !S.jobs.includes(D);
    out.hp = LOCATIONS[D.to].hp;
    out.alive = SIM.alive(D.to);
    out.hp0 = hp0;
    out.done = S.done;
    out.total = S.budget - b0;
    out.sum = [D, V, P].reduce((a, m) => a + m.base + m.far, 0);
    out.log = S.log.map(l => l.s).join(' | ');
    return out;
  });
  expect(r.acc).toEqual([true, true, true]);
  expect(r.twice).toBe(false);
  expect(r.kept, 'accepted missions do not lapse').toBe(3);
  expect(r.offersGone).toBe(true);
  expect(r.half).toBe(4);
  expect(r.patrol).toBe(true);
  expect(r.g1).toBeCloseTo(r.p1, 5);
  expect(r.part).toBe(30);
  expect(r.oreLeft).toBe(0);
  expect(r.deliver).toBe(true);
  expect(r.ore).toBe(80);
  expect(r.hp0).toBe(100);
  expect(r.mid.hp).toBe(52);
  expect(r.mid.got).toBe(48);
  expect(r.mid.ammo).toBeCloseTo(80, 5);
  expect(r.destroy).toBe(true);
  expect(r.hp).toBe(0);
  expect(r.alive).toBe(false);
  expect(r.done).toBe(3);
  expect(r.total).toBeCloseTo(r.sum, 5);
  expect(r.log).toContain('the base is destroyed');
});

test('going somewhere: reaction mass spent, the hours worked go onto the date, the group flown there; skipping the flight forfeits the grant for the distance', async ({
  wp
}) => {
  test.setTimeout(4 * 60 * 1000);
  await wp.boot({ query: Q });
  const r = await wp.run(() => {
    const S = SIM.S,
      out = {};
    __t.sim(30);
    out.extra = S.extra / 36e5;
    const d0 = SIM.date(),
      f0 = S.fuel;
    out.go = SIM.go('moon');
    out.again = SIM.go('yard');
    out.burn = f0 - S.fuel;
    for (let i = 0; i < 20 * 300 && S.dest; i++) step(0.05);
    out.loc = S.loc;
    out.nav = NAV.loc;
    out.days = (SIM.date() - d0) / 864e5;
    out.extra2 = S.extra;
    const m = SIM.offer(false, null, 'patrol');
    S.jobs.push(m);
    const full = SIM.pay(m);
    S.fuel = 100;
    out.go2 = SIM.go(m.to);
    __t.sim(3);
    out.skip = SIM.skip();
    out.at = S.loc === m.to && NAV.loc === m.to && !S.dest && NAV.phase === 'orbit';
    out.pay = [full, SIM.pay(m), m.base, m.far];
    out.none = SIM.skip();
    return out;
  });
  expect(r.extra, 'an hour on station a half minute').toBeCloseTo(1, 0);
  expect(r.go).toBe(true);
  expect(r.again, 'one flight at a time').toBe(false);
  expect(r.burn).toBeGreaterThan(2);
  expect(r.burn).toBeLessThan(8);
  expect(r.loc).toBe('moon');
  expect(r.nav).toBe('moon');
  expect(r.days, 'five hours to the Moon').toBeGreaterThan(0.17);
  expect(r.days).toBeLessThan(0.3);
  expect(r.go2).toBe(true);
  expect(r.skip).toBe(true);
  expect(r.at).toBe(true);
  expect(r.pay[3]).toBeGreaterThan(0);
  expect(r.pay[0]).toBe(r.pay[2] + r.pay[3]);
  expect(r.pay[1], 'only the part for the work is left').toBe(r.pay[2]);
  expect(r.none).toBe(false);
});

test('the XO, when he is given the group: accepts, flies, mines for a delivery, resupplies when low', async ({
  wp
}) => {
  await wp.boot({ query: Q });
  const r = await wp.run(() => {
    const S = SIM.S,
      out = {};
    S.xo = true;
    out.first = SIM.act();
    out.jobs = S.jobs.length;
    S.fuel = 20;
    S.dest = null;
    const a = SIM.act();
    out.low = a;
    out.to = S.dest && SIM.op(S.dest);
    S.dest = null;
    SIM.leaving = null;
    S.fuel = 100;
    S.jobs = [Object.assign(SIM.offer(true, null, 'deliver'), { need: 80 })];
    S.offers = [];
    S.ore = 0;
    SIM.OFFERS = 0;
    out.mine = SIM.act();
    out.mineAt = S.dest && SIM.op(S.dest);
    S.dest = null;
    SIM.leaving = null;
    S.ore = 90;
    out.bring = SIM.act();
    out.bringTo = S.dest === S.jobs[0].to || S.loc === S.jobs[0].to;
    return out;
  });
  expect(r.first).toBe('accept');
  expect(r.jobs).toBe(1);
  expect(r.low).toBe('go');
  expect(r.to).toBe('supply');
  expect(['go', 'stay']).toContain(r.mine);
  if (r.mine === 'go') expect(r.mineAt).toBe('mine');
  expect(r.bringTo).toBe(true);
});

test('the save: the books, the place, the date, what was found and what was accepted come back; a flight under way ends at its place', async ({
  wp
}) => {
  test.setTimeout(4 * 60 * 1000);
  await wp.boot({ query: Q });
  const a = await wp.run(() => {
    const S = SIM.S;
    S.budget = 777;
    S.ore = 12;
    SIM.accept(S.offers.find(m => !SIM.isLocal(m.to)).id);
    const k = Object.keys(S.places).find(p => S.places[p].set === 'rocks' && !SIM.isLocal(p));
    SIM.go(k);
    __t.sim(20);
    SAVE.write();
    return {
      k,
      name: LOCATIONS[k].name,
      date: SIM.date(),
      job: S.jobs[0].id,
      seed: S.seed,
      code: SAVE.exportCode().length
    };
  });
  await wp.boot({ query: Q });
  const b = await wp.run(() => {
    const S = SIM.S;
    return {
      budget: Math.round(S.budget),
      loc: S.loc,
      nav: NAV.loc,
      name: LOCATIONS[S.loc] && LOCATIONS[S.loc].name,
      set: SETS.kind,
      dest: S.dest,
      job: S.jobs[0] && S.jobs[0].id,
      jobPlace: !!LOCATIONS[S.jobs[0].to],
      date: SIM.date(),
      seed: S.seed,
      xo: S.xo,
      sum: SIM.summary
    };
  });
  expect(b.budget).toBeGreaterThanOrEqual(777);
  expect(b.budget).toBeLessThan(780);
  expect(b.loc).toBe(a.k);
  expect(b.nav).toBe(a.k);
  expect(b.name).toBe(a.name);
  expect(b.set).toBe('rocks');
  expect(b.dest).toBe(null);
  expect(b.job).toBe(a.job);
  expect(b.jobPlace).toBe(true);
  expect(b.date).toBeGreaterThanOrEqual(a.date);
  expect(b.seed).toBe(a.seed);
  expect(b.xo).toBe(false);
  expect(b.sum).toBe(null);
  expect(a.code).toBeGreaterThan(300);
  const c = await wp.run(() => {
    localStorage.setItem('eftf.save', '{"v":1,"budget":5}');
    const old = SAVE.read();
    SAVE.wipe();
    return { old, wiped: SAVE.read() };
  });
  expect(c).toEqual({ old: null, wiped: null });
});

/* the save out and in (the user, 2026-12-20: as Pit Wall has it, without the QR code): a code, checked; asked before it replaces the game, the
   present one kept as a backup; MENU's SAVE card (in Wallpaper Engine the clipboard alone, and the "Import save code" property — once) */
test('the save exported as a code and imported: checked, asked about, the present game kept; the property taken once', async ({
  wp
}) => {
  await wp.boot({ query: Q });
  const r = await wp.run(() => {
    window.wallpaperPropertyListener.applyUserProperties({}); // (Wallpaper Engine's)
    const out = {},
      S = SIM.S;
    SAVEIO.restart = () => (out.restarted = (out.restarted || 0) + 1);
    const code = SAVE.exportCode(),
      back = SAVE.importCode(code);
    out.code = [
      code.slice(0, 4),
      !!back.state,
      back.state && back.state.budget === S.budget,
      back.state && back.state.seed === S.seed
    ];
    const [, b64, sum] = code.split('.');
    out.errors = [
      SAVE.importCode('not a save').error,
      SAVE.importCode('EF1.' + b64 + '.00000000').error,
      SAVE.importCode(SAVE.exportCode(Object.assign({}, S, { v: 1 }))).error,
      SAVE.importCode(' ' + code.slice(0, 40) + '\n' + code.slice(40) + ' ').error || 'ok'
    ];
    /* markup in a code from outside is taken out */
    const evil = JSON.parse(JSON.stringify(S));
    evil.ships[0].name = '<img src=x onerror=alert(1)>Vigil';
    out.clean = SAVE.importCode(SAVE.exportCode(evil)).state.ships[0].name;
    /* MENU's card in Wallpaper Engine: the clipboard alone */
    UI.open.save = 1;
    UI.tab = 'menu';
    UI.key = '';
    UI.draw();
    out.card = [...document.querySelectorAll('#board button[data-io]')].map(b => b.dataset.io);
    /* another game's code offered: asked, cancelled, nothing changes */
    const other = JSON.parse(JSON.stringify(S));
    other.budget = 123456;
    other.rating = 37;
    const oc = SAVE.exportCode(other),
      before = localStorage.getItem('eftf.save');
    SAVEIO.offer(oc);
    const A = document.getElementById('ask');
    out.ask = [
      !A.hidden,
      /IMPORT THIS SAVE/.test(A.textContent),
      /123,456/.test(A.textContent),
      /Commodore/.test(A.textContent)
    ];
    A.querySelector('[data-a="no"]').click();
    out.cancel = [A.hidden, localStorage.getItem('eftf.save') === before, !out.restarted];
    /* taken: the present one kept, the new one written, the page started again */
    SAVEIO.offer(oc);
    A.querySelector('[data-a="yes"]').click();
    const now = JSON.parse(localStorage.getItem('eftf.save')),
      kept = JSON.parse(localStorage.getItem('eftf.save.backup'));
    out.taken = [now.budget, kept.budget === S.budget, out.restarted, SAVE.off, Math.abs(now.seen - Date.now()) < 5000];
    SAVE.off = false;
    /* the property: offered once, not again at the next start with the same code */
    out.restarted = 0;
    SAVEIO.prop(oc);
    SAVEIO.tick();
    out.prop1 = !A.hidden;
    A.querySelector('[data-a="no"]').click();
    SAVEIO.prop(oc);
    SAVEIO.tick();
    out.prop2 = !A.hidden;
    SAVEIO.prop('rubbish');
    SAVEIO.tick();
    out.toast = document.getElementById('toast').textContent;
    return out;
  });
  expect(r.code).toEqual(['EF1.', true, true, true]);
  expect(r.errors).toEqual(['format', 'checksum', 'state', 'ok']);
  expect(r.clean).toBe('img src=x onerror=alert(1)Vigil');
  expect(r.card, 'in Wallpaper Engine: the clipboard alone').toEqual(['savecopy']);
  expect(r.ask).toEqual([true, true, true, true]);
  expect(r.cancel).toEqual([true, true, true]);
  expect(r.taken).toEqual([123456, true, 1, true, true]);
  expect(r.prop1, 'the property: offered').toBe(true);
  expect(r.prop2, 'and not again').toBe(false);
  expect(r.toast).toBe('That is not a save code.');
  /* in a browser: files and the clipboard both ways */
  const b = await wp.run(() => {
    CFG.we = false;
    UI.open.save = 1;
    UI.tab = 'menu';
    UI.key = '';
    UI.draw();
    return [...document.querySelectorAll('#board button[data-io]')].map(b => b.dataset.io);
  });
  expect(b).toEqual(['savefile', 'loadfile', 'savecopy', 'loadpaste']);
});

test('away: the work on station goes on (the holds fill and no more); with the XO on, missions and flights; counted for seven days and told once', async ({
  wp
}) => {
  await wp.boot({ query: Q });
  const r = await wp.run(() => {
    const S = SIM.S,
      out = {};
    out.short = SIM.away(40);
    const k = SIM.spawn('rocks', true);
    LOCATIONS[k].rich = 900;
    jumpTo(k);
    S.loc = k;
    const b0 = S.budget,
      d0 = SIM.date();
    const a = SIM.away(5 * 3600);
    out.off = {
      ore: S.ore,
      missions: a.missions,
      trips: a.trips,
      budget: S.budget - b0,
      loc: S.loc === k,
      days: (SIM.date() - d0) / 864e5
    };
    S.xo = true;
    S.ore = 0;
    const b = SIM.away(3 * 86400);
    out.on = { missions: b.missions, trips: b.trips, budget: b.budget, fuel: S.fuel, nav: NAV.loc === S.loc };
    S.xo = false;
    S.jobs = [];
    const g0 = S.budget,
      c = SIM.away(45 * 86400);
    out.cap = { capped: c.capped, grant: S.budget - g0, hour: SIM.grant() }; // (the grant by rank: the user, 2026-12-17)
    SIM.summary = b;
    UI.draw();
    out.card = document.getElementById('away').textContent;
    return out;
  });
  expect(r.short).toBe(null);
  expect(r.off.ore, 'the holds are full and stay full').toBeCloseTo(200, 5);
  expect(r.off.missions).toBe(0);
  expect(r.off.trips).toBe(0);
  expect(r.off.loc).toBe(true);
  expect(r.off.budget).toBeCloseTo(300, 0);
  expect(r.off.days, '5 h away: 25 days of the game on station').toBeCloseTo(25, 0);
  expect(r.on.missions).toBeGreaterThan(5);
  expect(r.on.trips).toBeGreaterThan(5);
  expect(r.on.budget).toBeGreaterThan(3 * 24 * 60);
  expect(r.on.fuel).toBeGreaterThan(0);
  expect(r.on.nav).toBe(true);
  expect(r.cap.capped, 'the days that count (the time-lapse: seven)').toBe(7);
  expect(r.cap.grant, 'the grant for the first day away and no more').toBeLessThanOrEqual(24 * r.cap.hour + 1);
  expect(r.card).toContain('WHILE YOU WERE AWAY');
  expect(r.card).toContain('3.0 days');
});

test('the interface: tabs; ACCEPT and GO; the skip is in the menu and only under way; the properties', async ({
  wp
}) => {
  await wp.boot({ query: Q });
  expect(await wp.run(() => ({ tab: UI.tab, skipShown: !!document.querySelector('[data-act="skip"]') }))).toEqual({
    tab: 'missions',
    skipShown: false
  });
  const id = await wp.run(() => +document.querySelector('#board button[data-accept]').dataset.accept);
  await wp.page.click(`#board button[data-accept="${id}"]`);
  expect(await wp.run(() => SIM.S.jobs.map(m => m.id))).toEqual([id]);
  await wp.page.click('#tabs button[data-tab="places"]');
  const to = await wp.run(() => {
    const b = document.querySelector('#board .row button:not([disabled])');
    return {
      to: b.dataset.go,
      rows: document.querySelectorAll('#board .row').length,
      heads: [...document.querySelectorAll('#board h4')].map(h => h.textContent.split(' ')[0])
    };
  });
  expect(to.rows).toBeGreaterThan(6);
  expect(to.heads).toEqual(['NEAREST', 'LOCAL', 'DISTANT']);
  await wp.page.click(`#board .row button[data-go="${to.to}"]`);
  expect(await wp.run(() => SIM.S.dest)).toBe(to.to);
  await wp.page.click('#tabs button[data-tab="menu"]');
  await wp.page.click('#board button[data-act="xo"]');
  expect(await wp.run(() => SIM.S.xo)).toBe(true);
  expect(await wp.run(() => !!document.querySelector('#board [data-act="skip"]')), 'SKIP hidden by default').toBe(
    false
  );
  await wp.run(() => {
    wallpaperPropertyListener.applyUserProperties({ timecontrols: { value: true } });
    UI.key = '';
    UI.draw();
  });
  await wp.page.click('#board button[data-act="skip"]');
  expect(
    await wp.run(() => ({ loc: SIM.S.loc, dest: SIM.S.dest, head: document.getElementById('job').textContent }))
  ).toMatchObject({ loc: to.to, dest: null });
  expect(
    await wp.run(() => {
      wallpaperPropertyListener.applyUserProperties({ interface: { value: false }, xo: { value: false } });
      return { shown: document.getElementById('ui').style.display, xo: SIM.S.xo };
    })
  ).toEqual({ shown: 'none', xo: false });
});

test('the board wherever the group is: mostly local, and never the same raiders twice — a den destroyed is gone and another is found', async ({
  wp
}) => {
  await wp.boot({ query: Q });
  const r = await wp.run(() => {
    const S = SIM.S,
      out = {};
    for (const loc of ['earth', 'neptune', 'belt', 'den', 'titan']) {
      jumpTo(loc);
      S.loc = loc;
      S.offers = [];
      SIM.fill();
      out[loc] = {
        n: S.offers.length,
        far: S.offers.filter(m => !SIM.isLocal(m.to)).length,
        days: Math.max(0, ...S.offers.filter(m => SIM.isLocal(m.to)).map(m => SIM.far(m.to).days))
      };
    }
    jumpTo('earth');
    S.loc = 'earth';
    const dens = new Set();
    for (let i = 0; i < 12; i++) {
      const m = SIM.offer(false, null, 'destroy');
      dens.add(LOCATIONS[m.to].name + '|' + m.to);
      LOCATIONS[m.to].hp = 0;
      S.offers = [];
      SIM.fill();
    }
    out.dens = dens.size;
    out.places = Object.keys(S.places).length;
    out.dead = Object.values(S.places).filter(p => p.hp <= 0).length;
    out.leak = Object.keys(LOCATIONS).filter(k => LOCATIONS[k].gen && !S.places[k]).length;
    return out;
  });
  for (const k of ['earth', 'neptune', 'belt', 'den', 'titan']) {
    expect(r[k].n, k).toBeGreaterThanOrEqual(4);
    expect(r[k].far, k).toBeLessThanOrEqual(2);
    expect(r[k].days).toBeLessThan(3);
  }
  expect(r.dens, 'twelve strikes, twelve different dens').toBe(12);
  expect(r.dead, 'the destroyed ones are forgotten').toBe(0);
  expect(r.places).toBeLessThanOrEqual(14);
  expect(r.leak).toBe(0);
});

test('shipyards only where the fleet holds the ground, supply commoner but not everywhere; the nearest of each is always on the list of places', async ({
  wp
}) => {
  await wp.boot({ query: Q });
  const r = await wp.run(() => {
    const S = SIM.S,
      K = Object.keys(LOCATIONS),
      yards = K.filter(k => SIM.isYard(k)),
      sup = K.filter(k => SIM.op(k) === 'supply' && !SIM.isYard(k)),
      root = k => {
        const b = LOCATIONS[k].body;
        return b ? BODIES[b].parent || b : 'free';
      },
      out = {
        yards: yards.map(root).sort(),
        supN: sup.length,
        depot: Object.values(S.places)
          .filter(p => p.set === 'depot')
          .map(p => p.body),
        none: []
      };
    for (const loc of ['venus', 'neptune', 'den', 'mercury', 'earth', 'titan']) {
      jumpTo(loc);
      S.loc = loc;
      SIM.fill();
      UI.tab = 'places';
      UI.key = '';
      UI.draw();
      const rows = [...document.querySelectorAll('#board .row')].map(x => x.querySelector('button').dataset.go),
        first = document.querySelector('#board h4').textContent;
      const localSup = K.concat(Object.keys(S.places)).filter(
        k => LOCATIONS[k] && SIM.op(k) === 'supply' && SIM.isLocal(k)
      ).length;
      if (!localSup) out.none.push(loc);
      out[loc] = {
        first,
        yard: SIM.nearestOf('yard'),
        sup: SIM.nearestOf('supply'),
        pinned: rows.slice(0, 2),
        yardFar: SIM.isLocal(SIM.nearestOf('yard'))
      };
    }
    return out;
  });
  expect(r.yards, 'the Earth and Mars').toEqual(['earth', 'earth', 'mars']);
  expect(r.supN).toBeGreaterThan(r.yards.length);
  expect(r.depot.length).toBe(1);
  expect(r.none, 'whole regions with no supply at hand').toEqual(
    expect.arrayContaining(['venus', 'neptune', 'den', 'mercury'])
  );
  expect(r.none).not.toContain('earth');
  for (const k of ['venus', 'neptune', 'den', 'mercury', 'titan']) {
    expect(r[k].first).toContain('NEAREST');
    expect(r[k].pinned, k + ': the nearest shipyard and supply station head the list').toEqual([r[k].yard, r[k].sup]);
    expect(r[k].yardFar).toBe(false);
  }
  expect(
    r.neptune.sup === 'outpost' || /^g/.test(r.neptune.sup),
    'the outpost at Uranus, or a depot found nearer'
  ).toBe(true);
  expect(r.earth.yardFar).toBe(true);
});

test('the clock is one to one: a flight is flown as the physics has it, the work on station takes its hours; TIME shortens both (from the next flight), the date still runs with the clock; TIME and SKIP hidden unless asked for', async ({
  wp
}) => {
  await wp.boot({ query: '?sim=1&group=corvette' });
  const r = await wp.run(() => {
    const S = SIM.S,
      out = { rate: S.rate, nav: NAV.rate, cine: SIM.cine };
    SIM.PATROL_P = 0; // (a contact on patrol would add to the grant counted here)
    const k = SIM.spawn('rocks', true);
    jumpTo(k);
    S.loc = k;
    __t.sim(60);
    out.ore = S.ore;
    out.extra = S.extra;
    jumpTo('earth');
    S.loc = 'earth';
    const J = to => ({
      id: 900 + S.jobs.length,
      type: 'patrol',
      to,
      need: 500,
      got: 0,
      base: 100,
      far: 200,
      skip: false
    });
    S.jobs.push(J('moon'));
    SIM.go('moon');
    SIM.away(30 * 3600);
    out.slow = [S.loc, S.jobs[0].k, SIM.pay(S.jobs[0])];
    S.jobs = [J('moon')];
    jumpTo('earth');
    S.loc = 'earth';
    S.fuel = 100;
    out.go = SIM.go('moon');
    for (let i = 0; i < 4000 && NAV.phase !== 'burn1'; i++) step(0.05);
    const t0 = NAV.trip.t0;
    __t.sim(200);
    out.t = (NAV.ms - t0) / 1000;
    out.x = NAV.x;
    out.want = (0.5 * NAV.accel * out.t * out.t) / 1000;
    out.Tg = NAV.trip.Tg;
    out.trip = S.trip && S.trip.to;
    UI.draw();
    out.eta = document.getElementById('job').textContent;
    out.set = SIM.setRate(1000);
    out.bad = SIM.setRate(7);
    const x1 = NAV.x,
      a1 = NAV.accel;
    step(0.05);
    out.jump = NAV.x - x1;
    out.kept = NAV.accel === a1;
    __t.sim(5);
    out.t2 = (NAV.ms - t0) / 1000;
    SIM.skip();
    step(0.05);
    out.boost = NAV.accel / a1;
    S.jobs = [J('earth')];
    S.fuel = 100;
    out.go2 = SIM.go('earth');
    const m0 = NAV.ms;
    let n = 0;
    for (; n < 20 * 600 && S.dest; n++) step(0.05);
    out.real = n * 0.05;
    out.dated = (NAV.ms - m0) / 1000;
    out.loc = S.loc;
    out.k = S.jobs[0].k;
    out.pay = SIM.pay(S.jobs[0]);
    UI.tab = 'menu';
    UI.unfold();
    UI.key = '';
    UI.draw();
    out.hidden = !document.querySelector('#board [data-rate]') && !document.querySelector('#board [data-act="skip"]');
    CFG.timectl = true;
    UI.key = '';
    UI.draw();
    out.btn = [...document.querySelectorAll('#board [data-rate]')].map(
      b => b.textContent + (b.className === 'on' ? '*' : '')
    );
    CFG.timectl = false;
    out.work = SIM.RATES.map(r => {
      S.rate = r;
      return SIM.rate();
    });
    S.rate = 1000;
    return out;
  });
  expect(r.rate).toBe(1);
  expect(r.nav).toBe(1);
  expect(r.cine).toBe(false);
  expect(r.ore, 'a minute at rocks: a third of a ton').toBeCloseTo(1 / 3, 2);
  expect(r.extra).toBe(0);
  expect(r.go).toBe(true);
  expect(r.t, 'the date runs with the clock').toBeCloseTo(200, 0);
  expect(r.x).toBeCloseTo(r.want, 1);
  expect(r.Tg / 3600).toBeGreaterThan(4);
  expect(r.trip).toBe('moon');
  expect(r.eta).toMatch(/arrives in \d+ h \d\d min/);
  expect(r.set).toBe(true);
  expect(r.bad).toBe(false);
  expect(r.kept, 'a flight under way keeps her TIME').toBe(true);
  expect(Math.abs(r.jump)).toBeLessThan(1);
  expect(r.t2).toBeGreaterThan(204);
  expect(r.t2).toBeLessThan(207);
  expect(r.boost, 'the next flight a thousand times shorter: her drive as if a million times harder').toBeCloseTo(
    1e6,
    -2
  );
  expect(r.go2).toBe(true);
  expect(r.loc).toBe('earth');
  expect(r.real, 'the Moon to the Earth in minutes').toBeLessThan(240);
  expect(Math.abs(r.dated - r.real), 'and the date with the clock').toBeLessThan(2);
  expect(r.slow, 'flown in real time: the whole grant').toEqual(['moon', 1, 300]);
  expect(r.k, 'shortened: that much less for the distance').toBeCloseTo(0.001, 4);
  expect(r.pay).toBe(100);
  expect(r.hidden, 'TIME and SKIP hidden by default').toBe(true);
  expect(r.btn).toEqual(['REALISTIC', 'BRISK', 'FAST', 'VERY FAST*']);
  expect(r.work, 'the work at a place shortened less than a flight').toEqual([1, 3, 10, 30]);
  expect(
    await wp.run(() => {
      wallpaperPropertyListener.applyUserProperties({ timescale: { value: '10' } });
      return [SIM.S.rate, NAV.rate, NAV.boost];
    })
  ).toEqual([10, 1, 10]);
});

test('a flight saved on the way goes on: an hour away is an hour flown, a long time away ends it at its place', async ({
  wp
}) => {
  await wp.boot({ query: '?sim=1&group=corvette' });
  const a = await wp.run(() => {
    const S = SIM.S;
    SIM.go('moon');
    for (let i = 0; i < 4000 && NAV.phase !== 'burn1'; i++) step(0.05);
    __t.sim(30);
    SAVE.write();
    const s = JSON.parse(localStorage.getItem('eftf.save'));
    s.rate = 1;
    s.seen = Date.now() - 3600e3;
    localStorage.setItem('eftf.save', JSON.stringify(s));
    SAVE.off = true;
    return { x: NAV.x, t: (NAV.ms - NAV.trip.t0) / 1000, budget: S.budget };
  });
  await wp.boot({ query: '?sim=1&group=corvette' });
  const b = await wp.run(() => {
    const S = SIM.S,
      out = {
        dest: S.dest,
        loc: S.loc,
        phase: NAV.phase,
        x: NAV.x,
        t: (NAV.ms - NAV.trip.t0) / 1000,
        sum: SIM.summary && { trips: SIM.summary.trips, h: SIM.summary.hours },
        budget: S.budget,
        drive: FLEET.phase
      };
    __t.sim(5);
    out.x2 = NAV.x;
    out.ok = Number.isFinite(NAV.at.pos[0]);
    SAVE.write();
    const s = JSON.parse(localStorage.getItem('eftf.save'));
    s.seen = Date.now() - 40 * 3600e3;
    localStorage.setItem('eftf.save', JSON.stringify(s));
    SAVE.off = true;
    return out;
  });
  expect(a.t, 'the date with the clock').toBeCloseTo(30, 0);
  expect(b.dest).toBe('moon');
  expect(b.loc).toBe('earth');
  expect(b.phase).toBe('burn1');
  expect(b.t, 'an hour more').toBeCloseTo(a.t + 3600, -2);
  expect(b.x).toBeGreaterThan(a.x * 3);
  expect(b.x2).toBeGreaterThan(b.x);
  expect(b.ok).toBe(true);
  expect(b.sum.trips).toBe(0);
  expect(b.sum.h).toBeCloseTo(1, 1);
  expect(b.budget - a.budget).toBeCloseTo(60, 0);
  await wp.boot({ query: '?sim=1&group=corvette' });
  const c = await wp.run(() => ({
    dest: SIM.S.dest,
    loc: SIM.S.loc,
    nav: NAV.loc,
    phase: NAV.phase,
    trips: SIM.summary.trips,
    set: SETS.loc || NAV.loc
  }));
  expect(c).toMatchObject({ dest: null, loc: 'moon', nav: 'moon', phase: 'orbit', trips: 1 });
});

test('a rich claim: raiders about — twice the ore an hour, munitions spent while the group lies there, no mining without them; a mission to guard the miners', async ({
  wp
}) => {
  await wp.boot({ query: Q });
  const r = await wp.run(() => {
    const S = SIM.S,
      out = {};
    out.known = Object.values(S.places)
      .filter(p => p.raid)
      .map(p => [p.name.startsWith('Rich claim'), p.rich >= 700, p.set]);
    const m = SIM.offer(true, null, 'guard') || SIM.offer(false, null, 'guard');
    out.type = SIM.TYPES.guard.name;
    out.sort = SIM.sort(m.to);
    out.tag = SIM.tag(m.to);
    S.jobs.push(m);
    m.need = 10;
    jumpTo(m.to);
    S.loc = m.to;
    const L = LOCATIONS[m.to];
    L.rich = 1000;
    S.ammo = 100;
    S.ore = 0;
    SIM.work(5);
    out.ore = S.ore;
    out.ammo = S.ammo;
    out.got = m.got;
    UI.draw();
    out.doing = UI.doing();
    S.ammo = 0;
    S.ore = 0;
    SIM.work(5);
    out.dry = S.ore;
    out.gotDry = m.got;
    out.doingDry = UI.doing();
    out.opDry = WORK.opAt(m.to);
    S.ammo = 50;
    const b0 = S.budget,
      st = S.standing.consortium;
    SIM.work(6);
    out.done = !S.jobs.includes(m);
    out.paid = S.budget - b0 > 0;
    out.st = S.standing.consortium - st;
    out.plain = Object.values(S.places).filter(p => p.set === 'rocks' && !p.raid).length;
    return out;
  });
  expect(r.known.length, 'one is always to be had').toBeGreaterThanOrEqual(1);
  expect(r.known[0]).toEqual([true, true, 'rocks']);
  expect(r.type).toBe('Guard the miners');
  expect(r.sort).toBe('contested');
  expect(r.tag).toBe('MINING · RAIDERS');
  expect(r.ore, 'forty tons an hour: the holds are full').toBeCloseTo(200, 5);
  expect(r.ammo).toBeCloseTo(100 - 5 * 1.5 - 5 * 1.5, 5);
  expect(r.got).toBe(5);
  expect(r.doing).toContain('UNDER GUARD');
  expect(r.dry, 'no munitions, no mining').toBe(0);
  expect(r.gotDry).toBe(5);
  expect(r.doingDry).toContain('OUT OF MUNITIONS');
  expect(r.opDry).toBe('idle');
  expect(r.done).toBe(true);
  expect(r.paid).toBe(true);
  expect(r.st).toBe(3);
  expect(r.plain, 'plain claims are still found').toBeGreaterThanOrEqual(2);
});

test('a new course while under way: asked twice; not yet under way the order is withdrawn; before the midpoint the group brakes to a stop and sets out from there; past it, it goes on from where it was bound', async ({
  wp
}) => {
  test.setTimeout(6 * 60 * 1000);
  await wp.boot({ query: '?sim=1&group=corvette' });
  const r = await wp.run(() => {
    const S = SIM.S,
      out = {};
    SIM.setRate(100);
    const f0 = S.fuel;
    SIM.go('moon');
    out.w = SIM.reroute('yard');
    out.back0 = [S.dest, Math.abs(f0 - S.fuel - SIM.burn(SIM.far('yard').au)) < 1e-9];
    SIM.reroute('earth');
    out.home = [S.dest, S.fuel === f0, NAV.phase];
    const far = 'titan';
    out.days = SIM.far(far).days;
    SIM.go(far);
    for (let i = 0; i < 4000 && NAV.phase !== 'burn1'; i++) step(0.05);
    const t0 = NAV.trip.t0;
    __t.sim(40);
    const tc = (NAV.ms - t0) / 1000,
      xc = NAV.x,
      d0 = NAV.ms;
    UI.tab = 'places';
    UI.key = '';
    UI.draw();
    const btn = () => document.querySelector('#board button[data-go="moon"]');
    out.b1 = btn().textContent;
    out.hasHome = !!document.querySelector('#board button[data-go="earth"]');
    btn().click();
    out.dest1 = S.dest;
    out.b2 = btn().textContent;
    btn().click();
    out.dest = S.dest;
    out.next = S.next;
    out.way = !!LOCATIONS.way;
    out.again = SIM.reroute('yard');
    UI.draw();
    out.job = document.getElementById('job').textContent;
    out.b3 = btn().textContent;
    let maxX = 0,
      jump = 0,
      px = NAV.x,
      swing = 0,
      n = 0;
    const q = LOCAL.quaternion.clone();
    for (; n < 20 * 600 && S.dest !== 'moon'; n++) {
      step(0.05);
      if (NAV.trip && NAV.trip.ret) {
        maxX = Math.max(maxX, NAV.x);
        jump = Math.max(jump, Math.abs(NAV.x - px));
        px = NAV.x;
      }
      swing = Math.max(swing, q.angleTo(LOCAL.quaternion));
      q.copy(LOCAL.quaternion);
    }
    out.maxX = maxX / xc;
    out.took = (NAV.ms - d0) / 1000 / tc;
    out.jump = jump / xc;
    out.swing = swing;
    out.at = [S.loc, NAV.loc, S.dest, S.next];
    out.stopErr = vlen(vsub(SOL.orbit('way', NAV.ms).pos, NAV.at.pos));
    SIM.setRate(1000);
    for (let i = 0; i < 20 * 900 && S.dest; i++) step(0.05);
    out.end = [S.loc, NAV.loc, NAV.phase];
    SIM.fill();
    out.wayGone = !LOCATIONS.way && !S.places.way;
    S.fuel = 100;
    SIM.go('yard');
    for (let i = 0; i < 40000 && NAV.phase !== 'burn2'; i++) step(0.05);
    out.late = SIM.reroute('moon');
    out.lateState = [S.dest, S.next];
    for (let i = 0; i < 20 * 900 && !(S.loc === 'moon' && !S.dest); i++) step(0.05);
    out.lateEnd = [S.loc, S.dest, S.next];
    return out;
  });
  expect(r.w).toBe(true);
  expect(r.back0, 'the first order withdrawn, the new one given').toEqual(['yard', true]);
  expect(r.home, 'back where it lies: nothing spent').toEqual([null, true, 'orbit']);
  expect(r.days, 'Saturn in under three weeks at half a g').toBeLessThan(21);
  expect(r.b1).toBe('REROUTE');
  expect(r.hasHome, 'the place it left is on the list').toBe(true);
  expect(r.dest1, 'asked twice').toBe('titan');
  expect(r.b2).toBe('SURE?');
  expect(r.dest).toBe('way');
  expect(r.next).toBe('moon');
  expect(r.way).toBe(true);
  expect(r.again).toBe(false);
  expect(r.job).toContain('braking for a new course, then Lunar orbit');
  expect(r.b3).toBe('BOUND');
  expect(r.maxX, 'she stops at twice as far').toBeCloseTo(2, 1);
  expect(r.took, 'in as long again as she had flown').toBeGreaterThan(0.95);
  expect(
    r.took,
    'and the turn end for end (the date runs with the clock: at Fast the burn is short beside it)'
  ).toBeLessThan(2.6);
  expect(r.jump, 'no leap').toBeLessThan(0.2);
  expect(r.swing, 'the formation never swings').toBeLessThan(0.02);
  expect(r.at).toEqual(['way', 'way', 'moon', null]);
  expect(r.stopErr, 'the place is where she stopped').toBeLessThan(1);
  expect(r.end).toEqual(['moon', 'moon', 'orbit']);
  expect(r.wayGone, 'the point is forgotten').toBe(true);
  expect(r.late).toBe(true);
  expect(r.lateState).toEqual(['yard', 'moon']);
  expect(r.lateEnd).toEqual(['moon', null, null]);
});

/* the user, 2026-12-16: back after 47 minutes the camera went mad and the card would not go — the game was begun anew on every frame (the clock of the last frame was never set) */
test('a pause of the page is played through once: the card can be dismissed, the game is not begun again on every frame; a hidden tab loses no time', async ({
  wp
}) => {
  await wp.boot({ query: '?sim=1' });
  const r = await wp.run(() => {
    let n = 0;
    const init0 = SIM.init;
    SIM.init = function (s) {
      n++;
      return init0.call(this, s);
    };
    const S = SIM.S,
      out = {};
    __t.sim(1);
    out.cine = SIM.cine;
    const b0 = S.budget;
    SIM.wall = Date.now() - 47 * 60e3;
    __t.sim(0.5);
    out.first = n;
    out.card = !!SIM.summary && SIM.summary.hours;
    out.grant = S.budget - b0;
    SIM.summary = null;
    __t.sim(2);
    out.after = n;
    out.gone = SIM.summary === null;
    out.same = SIM.S === S;
    /* a flight goes on while the tab is hidden */
    SIM.go('moon');
    for (let i = 0; i < 20 * 600 && !NAV.trip; i++) step(0.05);
    __t.sim(5);
    const x0 = NAV.x,
      ms0 = NAV.ms;
    SIM.wall = Date.now() - 40 * 60e3;
    __t.sim(0.5);
    out.flew = [NAV.x > x0, Math.round((NAV.ms - ms0) / 60e3), !!NAV.trip, S.dest];
    SIM.summary = { hours: 3 };
    SIM.wall = Date.now() - 60e3;
    __t.sim(0.5);
    out.kept = !!SIM.summary;
    out.inits = n;
    return out;
  });
  expect(r.cine).toBe(false);
  expect(r.first, 'played through once').toBe(1);
  expect(r.card).toBeCloseTo(47 / 60, 1);
  expect(r.grant).toBeGreaterThan(40);
  expect(r.after, 'and not again').toBe(1);
  expect(r.gone, 'the card stays dismissed').toBe(true);
  expect(r.same).toBe(true);
  expect(r.flew[0], 'the flight went on meanwhile').toBe(true);
  expect(r.flew[1]).toBeGreaterThanOrEqual(39);
  expect(r.flew[1]).toBeLessThan(42);
  expect(r.flew[2]).toBe(true);
  expect(r.flew[3]).toBe('moon');
  expect(r.kept, 'a short pause does not take an unread card away').toBe(true);
  expect(r.inits).toBe(3);
});

test('the interface: the open tab pressed again puts the board away; in Wallpaper Engine it dims, then goes, and is back with the pointer over it, an open tab put away when long unused; a telephone gets a sheet', async ({
  wp
}) => {
  await wp.boot({ query: Q });
  const r = await wp.run(() => {
    const out = {},
      tab = t => document.querySelector(`#tabs button[data-tab="${t}"]`).click(),
      B = document.getElementById('board'),
      U = document.getElementById('ui');
    out.open = [UI.tab, B.style.display];
    tab('missions');
    out.shut = [UI.tab, B.style.display, document.querySelectorAll('#tabs button.on').length];
    tab('places');
    out.again = [UI.tab, B.style.display];
    window.wallpaperPropertyListener.applyUserProperties({});
    __t.sim(UI.HIDE + 2);
    out.off = U.classList.contains('dim') || U.classList.contains('gone'); // (the property off, as it is by default: never hidden)
    /* an open tab put away after CLOSE s with the pointer off the panels, the property off too (the user, 2026-12-20) */
    tab('missions');
    __t.sim(UI.CLOSE - 5);
    out.kept = UI.tab;
    __t.sim(10);
    out.closed = [UI.tab, B.style.display];
    window.wallpaperPropertyListener.applyUserProperties({ autohide: { value: true } });
    const S = document.getElementById('side').getBoundingClientRect(),
      on = { clientX: S.left + 20, clientY: S.top + 20 },
      off = { clientX: innerWidth * 0.45, clientY: innerHeight * 0.55 }; // (on the column; over the open scene)
    dispatchEvent(new MouseEvent('mousemove', on));
    __t.sim(UI.DIM - 2);
    out.rest = U.classList.contains('dim') || U.classList.contains('gone'); // just used: it stays
    /* left over a panel and then over a window: Wallpaper Engine sends nothing more — it goes all the same (the user, 2026-12-20: it never did) */
    __t.sim(UI.HIDE);
    out.left = U.classList.contains('gone');
    dispatchEvent(new MouseEvent('mousemove', on));
    dispatchEvent(new MouseEvent('mousemove', off));
    __t.sim(UI.DIM + 2);
    out.dim = [U.classList.contains('dim'), U.classList.contains('gone')];
    __t.sim(UI.HIDE - UI.DIM);
    out.gone = [
      U.classList.contains('dim'),
      U.classList.contains('gone'),
      getComputedStyle(document.getElementById('side')).pointerEvents
    ];
    dispatchEvent(new MouseEvent('mousemove', off));
    out.away = U.classList.contains('gone'); // a move over the scene does not bring it back
    dispatchEvent(new MouseEvent('mousemove', on));
    out.back = U.classList.contains('gone') || U.classList.contains('dim');
    return out;
  });
  expect(r.open).toEqual(['missions', '']);
  expect(r.shut, 'pressed again: closed').toEqual([null, 'none', 0]);
  expect(r.again).toEqual(['places', '']);
  expect(r.off, 'the property off: it stays').toBe(false);
  expect(r.kept, 'used a little while ago: the tab stays').toBe('missions');
  expect(r.closed, 'long unused: the tab is put away').toEqual([null, 'none']);
  expect(r.rest, 'just used: it stays').toBe(false);
  expect(r.left, 'the pointer left on it and the page told nothing more: gone all the same').toBe(true);
  expect(r.dim).toEqual([true, false]);
  expect(r.gone, 'a minute still: gone, and no click lands on it').toEqual([false, true, 'none']);
  expect(r.away, 'the mouse moving over the scene: still gone').toBe(true);
  expect(r.back, 'over where the column is: back').toBe(false);
  await wp.page.setViewportSize({ width: 390, height: 844 });
  await wp.page.waitForFunction(() => innerWidth === 390);
  const p = await wp.run(() => {
    UI.layout();
    UI.tab = 'places'; // (put away above after CLOSE s unused)
    UI.key = '';
    UI.draw();
    __t.sim(0.6);
    const C = document.body.classList,
      s = document.getElementById('side').getBoundingClientRect(),
      t = document.getElementById('tabs').getBoundingClientRect(),
      b = document.getElementById('board').getBoundingClientRect();
    return {
      phone: C.contains('phone'),
      small: C.contains('small'),
      sheet: C.contains('sheet'),
      bottom: Math.round(innerHeight - s.bottom),
      tabsLast: t.top > b.bottom - 1,
      wide: Math.round(s.width),
      chart: getComputedStyle(document.getElementById('chart')).visibility
    };
  });
  expect(p.phone).toBe(true);
  expect(p.small).toBe(true);
  expect(p.sheet).toBe(true);
  expect(p.bottom).toBeLessThan(20);
  expect(p.tabsLast, 'the tabs under the board, by the thumb').toBe(true);
  expect(p.wide).toBeGreaterThan(360);
  expect(p.chart, 'the map out of the way of the sheet').toBe('hidden');
});

/* the user, 2026-12-16: on the way to Mars, after the page was started again, the escorts were at full thrust and the flagship was still
   turning — the flight was taken up with every ship as she stood in orbit */
test('Wallpaper Engine: the interface and the map end above the taskbar, the picture stays full; none in a browser', async ({
  wp
}) => {
  await wp.boot({ query: Q });
  const r = await wp.run(() => {
    const out = {},
      bot = id => Math.round(innerHeight - document.getElementById(id).getBoundingClientRect().bottom);
    window.wallpaperPropertyListener.applyUserProperties({ taskbar: { value: 60 } }, 'web');
    out.web = bot('ui'); // (the browser's drawer: no taskbar there)
    window.wallpaperPropertyListener.applyUserProperties({ taskbar: { value: 60 } });
    MAP.open();
    out.ui = bot('ui');
    out.map = bot('sysmap');
    out.cv = [MAP.H, innerHeight - 60];
    out.pic = Math.round(innerHeight - document.getElementById('c').getBoundingClientRect().bottom);
    MAP.close();
    return out;
  });
  expect(r.web).toBe(0);
  expect(r.ui).toBe(60);
  expect(r.map).toBe(60);
  expect(r.cv[0]).toBe(r.cv[1]);
  expect(r.pic, 'the picture itself under the taskbar too').toBe(0);
});

test('a flight taken up after a reload: every ship already on her course and burning, nobody turning, nobody out on an errand', async ({
  wp
}) => {
  test.setTimeout(300000);
  await wp.boot({ query: '?sim=1' });
  await wp.run(() => {
    const S = SIM.S;
    jumpTo('yard');
    S.loc = 'yard';
    SIM.go('mars');
    for (let i = 0; i < 20 * 900 && NAV.phase !== 'burn1'; i++) step(0.05);
    __t.sim(30);
    SAVE.write();
  });
  await wp.page.reload();
  await wp.page.waitForFunction(() => typeof shadersAll !== 'undefined' && shadersAll, null, { timeout: 90000 });
  const look = () =>
    wp.run(() => ({
      ph: NAV.phase,
      err: Math.max(...FLEET.ships.map(sh => sh.err)),
      spin: Math.max(...FLEET.ships.map(sh => sh.w.length())),
      drive: Math.min(...FLEET.ships.map(sh => sh.S.drive)),
      work: FLEET.ships.filter(sh => sh.work).length
    }));
  await wp.sim(0.5);
  const a = await look();
  await wp.sim(5);
  const b = await look();
  expect(a.ph).toBe('burn1');
  expect(a.err, 'on her course from the first frame').toBeLessThan(0.05);
  expect(a.spin).toBeLessThan(0.01);
  expect(a.work).toBe(0);
  expect(b.err).toBeLessThan(0.05);
  expect(b.drive, 'every drive lit').toBeGreaterThan(0.9);
});

/* the user, 2026-12-16: back while flying to Mars, the card said "Now at" the place left behind */
test('the card of the time away says where the group is bound when it is on its way', async ({ wp }) => {
  await wp.boot({ query: '?sim=1' });
  const t = await wp.run(() => {
    const S = SIM.S;
    SIM.go('moon');
    for (let i = 0; i < 20 * 600 && !NAV.trip; i++) step(0.05);
    SIM.summary = { hours: 2, at: S.loc, budget: 10, trips: 0, missions: 0, ore: 0 };
    UI.draw();
    return document.getElementById('away').textContent;
  });
  expect(t).toContain('Now on the way to');
  expect(t).not.toContain('Now at');
});

/* the review of 2026-12-16 (all since the one before): an interception missed on the flight caught on arrival; a two-leg mission's second place
   kept; a tow given up gives the thrust back; a peace-making mission at war is a truce; the zone's hours do not save every frame; an
   interception is no fight at its place; a tanker called in the time away is not seen after it */
test('the review of 2026-12-16: interception on arrival, the second place kept, a tow given up, a truce, no save a frame', async ({
  wp
}) => {
  await wp.boot({ query: '?sim=1&pace=0.3' });
  const r = await wp.run(() => {
    const S = SIM.S,
      out = {};
    S.rating = 40;
    /* an interception with the flight skipped */
    const icp = { id: 9001, type: 'intercept', to: 'moon', need: 1, got: 0, base: 200, far: 0 };
    S.jobs = [icp];
    SIM.go('moon');
    SIM.skip();
    SIM.work(0.1);
    out.icp = [S.loc, S.jobs.includes(icp), S.done >= 1];
    out.tierAt = SIM.tierAt('moon');
    /* a two-leg mission's second place outlives the clearing out of places */
    const d = SIM.spawn('depot', false) || SIM.spawn('depot', true);
    S.jobs.push({ id: 9002, type: 'escort', to: 'yard', dest: d, leg: 0, need: 1, got: 0, base: 100, far: 0 });
    for (let i = 0; i < 20; i++) SIM.spawn('orbit', i % 2 === 0);
    SIM.fill();
    out.dest = !!LOCATIONS[d];
    S.jobs = [];
    /* a tow given up */
    const a0 = NAV.accel;
    S.jobs.push({ id: 9003, type: 'tow', to: 'yard', dest: 'yard', leg: 1, need: 1, got: 0, base: 100, far: 0 });
    SIM.drive();
    const a1 = NAV.accel;
    SIM.drop(9003);
    out.tow = [a1 < a0 * 0.3, Math.abs(NAV.accel - a0) < 1e-9];
    /* at war, its own mission there: a truce — no fire, nothing held against the group */
    S.standing.covenant = -40;
    jumpTo('hold');
    S.loc = 'hold';
    S.jobs = [{ id: 9004, type: 'talks', to: 'hold', need: 4, got: 0, base: 100, far: 0 }];
    S.ammo = S.hull = 100;
    SIM.dirty = 0;
    SIM.work(1);
    out.truce = [SIM.hostile('hold'), S.ammo, S.hull, S.standing.covenant];
    /* the zone's hours: no save every frame */
    S.jobs = [];
    S.standing.covenant = 0;
    SIM.work(0.01); // (the radio says the war is over: an event, saved)
    SIM.dirty = 0;
    SIM.work(0.01);
    out.quiet = [SIM.dirty, S.standing.covenant < 0];
    /* a tanker called in the time away */
    SIM.tanker = 'hold';
    S.tank = NAV.ms + 1000;
    SIM.away(3 * 3600);
    out.tanker = [SIM.tanker, S.tank];
    return out;
  });
  expect(r.icp, 'caught as the group arrived, and done').toEqual(['moon', false, true]);
  expect(r.tierAt, 'an interception is no fight at its place').toBe(0);
  expect(r.dest).toBe(true);
  expect(r.tow).toEqual([true, true]);
  expect(r.truce).toEqual([false, 100, 100, -40]);
  expect(r.quiet).toEqual([0, true]);
  expect(r.tanker).toEqual([false, 0]);
});

/* the user, 2026-12-16: halfway to Neptune the local offers were still the Earth's — under way the board is reckoned from where the group is bound */
test('under way the board is the place it is bound for: local offers near it, the place left as far as any, refreshed on the way', async ({
  wp
}) => {
  test.setTimeout(4 * 60 * 1000);
  await wp.boot({ query: Q });
  const r = await wp.run(() => {
    const S = SIM.S,
      out = {};
    S.fuel = 100;
    const near0 = S.offers.filter(m => SIM.isLocal(m.to)).map(m => m.to);
    out.start = [SIM.here(), near0.length];
    out.go = SIM.go('neptune');
    out.forming = SIM.here();
    for (let i = 0; i < 20 * 120 && !(SIM.leaving && SIM.leaving.gone); i++) step(0.05);
    for (let i = 0; i < 20 * 20; i++) step(0.05);
    out.under = [SIM.here(), NAV.phase];
    const nf = m => SIM.far(m.to, 'neptune').days * (NAV.boost || 1);
    out.local = S.offers.filter(m => SIM.isLocal(m.to)).map(m => [m.to, nf(m) < SIM.LOCAL_DAYS]);
    out.away = S.offers.filter(m => !SIM.isLocal(m.to)).length;
    out.air = S.offers.filter(m => m.air).length;
    out.earth = S.offers.filter(m => near0.includes(m.to) && !SIM.isLocal(m.to)).length;
    UI.tab = 'missions';
    UI.key = null;
    UI.draw();
    out.head = document.querySelector('#board') ? document.querySelector('#board').textContent : '';
    return out;
  });
  console.log('board under way', JSON.stringify(r));
  expect(r.start[0]).toBe('earth');
  expect(r.start[1]).toBeGreaterThan(0);
  expect(r.go).toBe(true);
  expect(r.forming, 'forming up it is still where it lies').toBe('earth');
  expect(r.under[0]).toBe('neptune');
  expect(r.local.length, 'offers near Neptune').toBeGreaterThan(0);
  expect(r.local.every(a => a[1])).toBe(true);
  expect(r.away, 'no more than DISTANT far ones').toBeLessThanOrEqual(2);
  expect(r.head).toContain('near Neptune');
  expect(r.air, 'no deadline by air while under way').toBe(0);
});

/* the user, 2026-12-17: marines carried to the relay — a station with nobody aboard has only the fights round it */
test('no people nor cargo for a station with nobody aboard: the relay is defended and swept, nothing else', async ({
  wp
}) => {
  await wp.boot({ query: Q });
  const r = await wp.run(() => {
    const out = { bad: [], ok: {} };
    for (const type of ['deliver', 'convoy', 'board', 'escort', 'ferry', 'evac', 'defend', 'sweep'])
      for (let i = 0; i < 150; i++) {
        const m = SIM.offer(i % 2 === 0, null, type);
        if (!m) continue;
        const at = [m.to, m.dest].filter(Boolean);
        if (at.includes('relay')) {
          if (SIM.TYPES[type].empty) out.ok[type] = true;
          else out.bad.push(type);
        }
      }
    return out;
  });
  expect(r.bad).toEqual([]);
  expect(r.ok.defend || r.ok.sweep, 'its fights still offered there').toBe(true);
});

/* the user, 2026-12-17: how many passengers, for the feel of it */
test('passengers counted: who and how many on the card and under way', async ({ wp }) => {
  await wp.boot({ query: Q });
  const r = await wp.run(() => {
    const out = [];
    for (let i = 0; i < 30 && out.length < 6; i++) {
      const m = SIM.offer(i % 2 === 0, null, 'ferry');
      if (m) out.push([m.pax, m.paxN]);
    }
    return out;
  });
  console.log('passengers', JSON.stringify(r));
  expect(r.length).toBeGreaterThan(2);
  for (const [pax, n] of r) {
    expect(n).toBeGreaterThan(3);
    expect(pax).toContain(String(n));
    expect(pax).not.toContain('{n}');
  }
});

/* the user, 2026-12-17: Brisk the most comfortable — a new game begins at it (the tests' new games stay Realistic unless `?rate0`) */
test('a new game begins at Brisk', async ({ wp }) => {
  await wp.boot({ query: '?sim=1&rate0=1' });
  const r = await wp.run(() => SIM.S.rate);
  expect(r).toBe(10);
});
