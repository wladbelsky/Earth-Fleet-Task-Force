// Security of the regions (stage 20, the user, 2026-12-17: a living system, X4's kind): it falls by itself, the group's work raises it,
// and it weighs the ambushes, the board, where the raiders are found and the XO's redeployments
const { test, expect } = require('./support/harness');
const Q = '?sim=1&group=corvette&pace=0.12';

test('security of the regions: seven regions, a fall to the floor by the date, raised by the work; the board, the raiders and the XO by it; shown and saved', async ({
  wp
}) => {
  test.setTimeout(4 * 60 * 1000);
  await wp.boot({ query: Q });
  const r = await wp.run(() => {
    const S = SIM.S,
      out = {};
    /* where each place is */
    out.regions = ['earth', 'moon', 'venus', 'mars', 'phobos', 'ceres', 'io', 'titan', 'neptune'].map(k =>
      SIM.regionOf(k)
    );
    out.start = Object.keys(SIM.REGIONS).every(k => S.sec[k] === SIM.REGIONS[k].start);
    /* the fall: towards the floor, by the date */
    S.sec.belt = 90;
    SIM.drift();
    NAV.ms += 120 * 3600e3;
    SIM.drift();
    out.fall = [S.sec.belt, SIM.REGIONS.belt.floor];
    NAV.ms += 5000 * 3600e3;
    SIM.drift();
    out.floor = S.sec.belt;
    /* raised: a patrol done there, a base destroyed */
    const s0 = S.sec.earth,
      m = { id: 9999, type: 'patrol', to: 'earth', need: 1, got: 1, base: 10, far: 0 };
    S.jobs.push(m);
    SIM.finish(m);
    out.patrol = S.sec.earth - s0;
    const den = SIM.spawn('den', false);
    const s1 = S.sec[SIM.regionOf(den)];
    S.loc = den;
    LOCATIONS[den].hp = 0.5;
    SIM.work(0.5);
    out.base = [LOCATIONS[den].hp, S.sec[SIM.regionOf(den)] - s1];
    S.loc = 'earth';
    /* the board's mix: more of the work against the raiders where it is dangerous */
    const fights = sec => {
      S.sec.earth = sec;
      let n = 0,
        all = 0;
      for (let i = 0; i < 300; i++) {
        const o = SIM.offer(true, Date.now());
        if (!o) continue;
        all++;
        if (SIM.SEC[o.type] && !SIM.CIVIL.includes(o.type)) n++;
      }
      return n / Math.max(1, all);
    };
    out.mix = [fights(5), fights(95)];
    S.sec.earth = 80;
    /* the raiders' places found where it is least safe */
    for (const k in S.sec) S.sec[k] = 100;
    S.sec.saturn = 0;
    const where = {};
    for (let i = 0; i < 40; i++) {
      const k = SIM.spawn('den', false);
      if (k) {
        where[SIM.regionOf(k)] = (where[SIM.regionOf(k)] || 0) + 1;
        delete S.places[k];
        delete LOCATIONS[k];
      }
    }
    out.where = where;
    for (const k in SIM.REGIONS) S.sec[k] = SIM.REGIONS[k].start;
    /* the XO redeploys: 1 % at first, 5 % after ten days in one region; when he does, the distant offer */
    S.regH = 0;
    const r0 = SIM.roam();
    S.regH = 1e4;
    out.roam = [r0, SIM.roam()];
    const roam = SIM.roam;
    SIM.roam = () => 1;
    S.jobs = [];
    S.fuel = S.ammo = S.spares = S.hull = 100;
    S.budget = 0;
    SIM.fill();
    out.farOffers = S.offers.filter(o => !SIM.isLocal(o.to)).length;
    out.act = SIM.act();
    out.took = S.jobs.map(o => SIM.isLocal(o.to));
    SIM.roam = roam;
    /* shown: the line under the place, the MENU's card, a mission's chip */
    UI.tab = 'menu';
    UI.unfold();
    UI.key = null;
    UI.draw();
    out.job = document.querySelector('#job').textContent;
    out.card = [...document.querySelectorAll('.card.secs .stand')].map(e => e.textContent);
    UI.tab = 'missions';
    UI.key = null;
    S.offers.unshift(Object.assign(SIM.offer(true, Date.now(), 'patrol') || {}, { id: 8888 }));
    UI.draw();
    out.chip = document.querySelector('#board').textContent.includes('Security +6');
    /* saved, and an old save's given the starting numbers */
    SAVE.write();
    out.saved = !!JSON.parse(localStorage.getItem(SAVE.KEY)).sec;
    const old = JSON.parse(localStorage.getItem(SAVE.KEY));
    delete old.sec;
    SIM.init(old);
    out.old = SIM.S.sec.outer;
    return out;
  });
  console.log('security', JSON.stringify(r));
  expect(r.regions).toEqual(['earth', 'earth', 'inner', 'mars', 'mars', 'belt', 'jupiter', 'saturn', 'outer']);
  expect(r.start).toBe(true);
  expect(r.fall[0]).toBeLessThan(55);
  expect(r.fall[0]).toBeGreaterThan(r.fall[1]);
  expect(r.floor).toBeCloseTo(15, 0);
  expect(r.patrol).toBeCloseTo(6, 1);
  expect(r.base[0]).toBe(0);
  expect(r.base[1]).toBeGreaterThanOrEqual(15);
  expect(r.mix[0], 'more fights where it is dangerous').toBeGreaterThan(r.mix[1] * 1.5);
  expect(r.where.saturn || 0, 'the raiders where it is least safe').toBeGreaterThan(18);
  expect(r.roam[0]).toBeCloseTo(0.01, 3);
  expect(r.roam[1]).toBeCloseTo(0.05, 3);
  if (r.farOffers) {
    expect(r.act).toBe('accept');
    expect(r.took).toEqual([false]);
  }
  expect(r.job).toContain('Earth and the Moon · security');
  expect(r.card.length).toBe(7);
  expect(r.chip).toBe(true);
  expect(r.saved).toBe(true);
  expect(r.old).toBe(30);
});

/* the user, 2026-12-17: MENU had grown long on a telephone — its cards fold, all folded at first, what is opened kept */
test("MENU's cards fold: folded at first with a line of what matters, opened by their head and kept; the switches stay open", async ({
  wp
}) => {
  await wp.boot({ query: Q });
  const r = await wp.run(() => {
    localStorage.removeItem('eftf.menu');
    UI.open = {};
    UI.tab = 'menu';
    UI.key = null;
    UI.draw();
    const heads = () =>
      [...document.querySelectorAll('#board .card.fold')].map(c => [
        c.querySelector('button.fh b').textContent,
        c.classList.contains('on'),
        c.textContent.length
      ]);
    const out = { first: heads(), xo: !!document.querySelector('#board button[data-act="xo"]') };
    document.querySelector('#board button[data-fold="security"]').click();
    out.opened = heads().find(h => h[0] === 'SECURITY');
    out.bars = document.querySelectorAll('.card.secs .secbar').length;
    out.kept = JSON.parse(localStorage.getItem('eftf.menu') || '{}').security;
    document.querySelector('#board button[data-fold="security"]').click();
    out.closed = heads().find(h => h[0] === 'SECURITY')[1];
    return out;
  });
  expect(r.first.map(h => h[0])).toEqual(expect.arrayContaining(['RANK', 'STANDING', 'SECURITY', 'SIGHTS']));
  expect(r.first.every(h => !h[1])).toBe(true);
  expect(r.xo).toBe(true);
  expect(r.opened[1]).toBe(true);
  expect(r.bars).toBe(7);
  expect(r.kept).toBe(1);
  expect(r.closed).toBe(false);
});

/* the user, 2026-12-17: raiders may come at a patrol — likelier where it is less safe; seen as a fight at the place */
test('a contact on patrol: by the region’s danger; driven off for +20 and the region safer; the fight seen; said on the status line', async ({
  wp
}) => {
  test.setTimeout(3 * 60 * 1000);
  await wp.boot({ query: Q });
  const r = await wp.run(() => {
    const S = SIM.S,
      out = {};
    jumpTo('saturn');
    S.loc = 'saturn';
    /* (a chance an hour: 600 tries, the region's security put back at each — a contact driven off makes it safer; with 200 and no reset it
       failed some 3 % of runs, 2026-12-21) */
    const run = sec => {
      let n = 0;
      for (let i = 0; i < 600; i++) {
        S.sec.saturn = sec;
        S.ammo = S.hull = 100;
        SIM.contactT = 0;
        const m = { id: 7000 + i, type: 'patrol', to: 'saturn', need: 99, got: 0, base: 100, far: 0 };
        S.jobs = [m];
        const t0 = S.tally.contact || 0;
        SIM.work(1);
        if ((S.tally.contact || 0) > t0) n++;
      }
      return n;
    };
    out.low = run(5);
    out.high = run(100);
    /* one, live */
    S.sec.saturn = 30;
    S.ammo = S.hull = 100;
    const m = { id: 7999, type: 'patrol', to: 'saturn', need: 99, got: 0, base: 100, far: 0 };
    S.jobs = [m];
    SIM.contactT = 0;
    const s0 = S.sec.saturn;
    SIM.contact(m);
    out.one = [m.base, S.ammo < 100, S.sec.saturn - s0, SIM.contactT, SIM.contactTier, S.log[0].s];
    out.kind = BATTLE.kindAt();
    UI.key = null;
    UI.draw();
    out.status = document.querySelector('#job').textContent;
    return out;
  });
  console.log('contact', JSON.stringify(r));
  expect(r.low, 'contacts where it is dangerous').toBeGreaterThan(r.high * 2);
  expect(r.low).toBeGreaterThan(30);
  expect(r.one[0]).toBe(120);
  expect(r.one[1]).toBe(true);
  expect(r.one[2]).toBeGreaterThan(1.5);
  expect(r.one[3]).toBe(150);
  expect(r.one[4]).toBeGreaterThanOrEqual(1);
  expect(r.one[5]).toMatch(/driven off/);
  expect(r.kind).toBe('raid');
  expect(r.status).toContain('PATROL · CONTACT');
});
