// Stage 27, the balance (the user, 2026-12-18, after the measurement `-g balance`): a mission's grant for the work smaller at the quicker TIMEs;
// security falls by the clock, not quickened by TIME; the time away played through up to a cap by TIME; a damaged outpost costs half its upkeep; the XO looks after an outpost near at hand
const { test, expect } = require('./support/harness');

test('the balance: the grant by TIME, security by the clock, a damaged outpost at half the upkeep, the XO at a raided outpost near', async ({
  wp
}) => {
  test.setTimeout(4 * 60 * 1000);
  await wp.boot({ query: '?sim=1&group=corvette' });
  const r = await wp.run(() => {
    const S = SIM.S,
      out = {};
    /* the grant for the work: the same missions offered at Realistic and at Brisk */
    const av = rate => {
      SIM.setRate(rate);
      let n = 0,
        sum = 0;
      for (let i = 0; i < 300 && n < 120; i++) {
        const m = SIM.offer(true, Date.now(), 'patrol');
        if (m) {
          n++;
          sum += m.base;
        }
      }
      return sum / n;
    };
    out.payK = [SIM.PAYR[1], SIM.PAYR[10], SIM.PAYR[100]];
    out.pay = av(10) / av(1);
    /* security: 120 hours of the clock at Brisk lose two thirds of what is over the floor, as at Realistic */
    SIM.setRate(10);
    const R = SIM.REGIONS.belt;
    S.sec.belt = R.floor + 50;
    S.secT = SIM.date() - 120 * 3.6e6;
    SIM.drift();
    out.fall = (S.sec.belt - R.floor) / 50;
    /* an outpost at the Moon (near the Earth): its upkeep, and half of it damaged */
    S.budget = 9000;
    S.ore = 300;
    jumpTo('moon');
    S.loc = 'moon';
    const k = SIM.buildPost();
    S.dest = S.trip = null;
    const L = LOCATIONS[k];
    L.prog = 1;
    jumpTo('earth');
    S.loc = 'earth';
    out.up = SIM.upkeepOf(k);
    L.dmg = true;
    out.upDmg = SIM.upkeepOf(k);
    /* the XO: a damaged one near is mended — the group goes and stays */
    S.xo = true;
    S.jobs = [];
    S.fuel = S.ammo = S.spares = S.hull = 100;
    out.act = SIM.act();
    out.dest = S.dest === k;
    out.note = S.log.some(l => /to repair it/.test(l.s));
    S.dest = S.trip = null;
    jumpTo(k);
    S.loc = k;
    out.stay = SIM.act();
    /* raided: the defense offered there is taken */
    L.dmg = false;
    L.raided = 1;
    jumpTo('earth');
    S.loc = 'earth';
    S.jobs = [];
    const m = SIM.offer(true, Date.now(), 'defend', k);
    S.offers.unshift(m);
    out.act2 = SIM.act();
    out.defend = S.jobs.some(j => j.type === 'defend' && j.to === k);
    out.dest2 = S.dest === k;
    /* not while a deadline is held */
    S.dest = S.trip = null;
    jumpTo('earth');
    S.loc = 'earth';
    S.jobs = [{ id: 999, type: 'rescue', to: 'yard', need: 1, got: 0, base: 1, far: 0, dl: NAV.ms + 9e6 }];
    SIM.act();
    out.deadline = S.dest !== k;
    /* a flight of no time: the grant for the distance stays a number (0 / 0 made the budget NaN) */
    const j = { id: 998, type: 'patrol', to: 'yard', need: 1, got: 0, base: 10, far: 100 };
    S.jobs = [j];
    S.dest = 'yard';
    S.trip = { from: 'earth', to: 'yard', t0: NAV.ms, T: 0, w: 0, b: 1 };
    SIM.arrive();
    out.k = j.k;
    out.payNum = Number.isFinite(SIM.pay(j));
    /* the time away played through, by TIME (the user, 2026-12-18): a month at Realistic … a day at Very fast; the card says so */
    out.caps = [1, 10, 100, 1000].map(r => (SIM.setRate(r), SIM.awayCap() / 86400));
    S.xo = false;
    S.jobs = [];
    S.dest = S.trip = null;
    SIM.setRate(1000);
    const a = SIM.away(5 * 86400);
    out.capped = a.capped;
    SIM.summary = a;
    UI.draw();
    out.card = document.getElementById('away').textContent;
    return out;
  });
  console.log('balance', JSON.stringify(r));
  expect(r.payK).toEqual([1, 0.6, 0.5]);
  expect(r.pay).toBeGreaterThan(0.5);
  expect(r.pay).toBeLessThan(0.7);
  expect(r.fall, 'e^-1 of it left, not e^-3').toBeGreaterThan(0.33);
  expect(r.fall).toBeLessThan(0.4);
  expect(r.up).toBeGreaterThan(0);
  expect(r.upDmg).toBe(Math.round(r.up / 2));
  expect(r.act).toBe('go');
  expect(r.dest).toBe(true);
  expect(r.note).toBe(true);
  expect(r.stay).toBe('stay');
  expect(r.defend, 'the defense taken').toBe(true);
  expect(r.dest2).toBe(true);
  expect(r.deadline, 'a deadline first').toBe(true);
  expect(r.k).toBe(1);
  expect(r.payNum).toBe(true);
  expect(r.caps).toEqual([30, 7, 2, 1]);
  expect(r.capped).toBe(1);
  expect(r.card).toContain('only the first day counts');
});
