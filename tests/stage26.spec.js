// Stage 26: new missions — an exercise with another task force on simulated rounds (and every drill said so), a courier run against the
// clock, a flight recorder recovered from a giant's clouds
const { test, expect } = require('./support/harness');

test('the missions of stage 26 in the game: an exercise with another group, a courier run paid for its speed and lost when late, a recorder low over a giant', async ({
  wp
}) => {
  await wp.boot({ query: '?sim=1&pace=0.12' });
  const r = await wp.run(() => {
    const S = SIM.S,
      out = {};
    const ex = SIM.offer(true, null, 'exercise');
    out.ex = ex && [ex.tf > 0, SIM.TYPES.exercise.ammo || 0];
    let rc = null;
    for (let i = 0; i < 6 && !rc; i++) rc = SIM.offer(false, null, 'recorder') || SIM.offer(true, null, 'recorder');
    out.rec = rc && [LOCATIONS[rc.to].body, !!LOCATIONS[rc.to].low, LOCATIONS[rc.to].name];
    let cr = null;
    for (let i = 0; i < 6 && !cr; i++) cr = SIM.offer(true, null, 'courier');
    out.cour = cr && [!!cr.dest, cr.cdlH > 0];
    S.jobs = [];
    S.offers = [cr];
    SIM.accept(cr.id);
    out.cdl = cr.cdl > NAV.ms;
    const b0 = S.budget;
    S.loc = cr.dest;
    cr.leg = 1;
    cr.to = cr.dest;
    SIM.finish(cr);
    out.bonus = cr.bonus;
    out.paid = S.budget - b0;
    const late = SIM.offer(true, null, 'courier') || cr;
    S.jobs = [];
    S.offers = [late];
    SIM.accept(late.id);
    const r0 = (S.rating = 5);
    NAV.ms = late.cdl + 1000;
    SIM.lapse();
    out.lost = [S.jobs.length, S.rating < r0];
    UI.key = '';
    out.drillTask = UI.TASK.drill;
    return out;
  });
  console.log('stage26', JSON.stringify(r));
  expect(r.ex[0], 'the other group has a number').toBe(true);
  expect(r.ex[1], 'nothing spent').toBe(0);
  expect(['jupiter', 'saturn', 'uranus', 'neptune']).toContain(r.rec[0]);
  expect(r.rec[1]).toBe(true);
  expect(r.cour).toEqual([true, true]);
  expect(r.cdl).toBe(true);
  expect(r.bonus, 'paid for the speed').toBeGreaterThan(0);
  expect(r.lost, 'too late: lost, a point of the rating').toEqual([0, true]);
  expect(r.drillTask).toContain('SIMULATED ROUNDS');
});

test('an exercise on the screen: the other task force in our paint under its number, a mock battle — ruled out, never blown up, nothing spent', async ({
  wp
}) => {
  test.setTimeout(4 * 60 * 1000);
  await wp.boot({ query: '?loc=earth&scene=exercise' });
  const r = await wp.run(() => {
    for (const c of WORK.craft) c.wait = 1e9;
    WORK.nextDock = 1e9;
    let n = 0;
    for (let i = 0; i < 20 * 150; i++) {
      step(0.05);
      UNSEEN.tick(1e9);
      n = Math.max(n, WORK.guests.filter(c => c.role === 'exercise' && !c.gone).length);
    }
    const ex = WORK.guests.filter(c => c.role === 'exercise');
    return {
      kind: BATTLE.kind,
      n,
      keys: [...new Set(ex.map(c => c.key))],
      dead: ex.filter(c => c.dead).length,
      simKills: BATTLE.simKills || 0,
      sim: ex.every(c => c.sim && c.tf > 0)
    };
  });
  console.log('exercise', JSON.stringify(r));
  expect(r.kind).toBe('exercise');
  expect(r.n).toBeGreaterThanOrEqual(3);
  expect(
    r.keys.every(k => ['destroyer', 'frigate', 'corvette'].includes(k)),
    'ours, in our paint'
  ).toBe(true);
  expect(r.sim).toBe(true);
  expect(r.dead, 'nobody blown up').toBe(0);
  expect(r.simKills, 'ruled out now and then').toBeGreaterThan(0);
});

test('a flight recorder on the screen: a shuttle goes down kilometres below the group to its beacon, the director with her', async ({
  wp
}) => {
  test.setTimeout(3 * 60 * 1000);
  await wp.boot({ query: '?loc=jupiter&scene=recorder' });
  const r = await wp.run(() => {
    for (const c of WORK.craft) c.wait = c.key === 'shuttle' ? 2 + c.j * 30 : 1e9;
    WORK.nextDock = 1e9;
    let deep = 0,
      sub = false;
    for (let i = 0; i < 20 * 200; i++) {
      step(0.05);
      for (const c of WORK.craft) if (c.key === 'shuttle' && c.out) deep = Math.min(deep, c.pos.y);
      if (CAM.subjects().some(s => s.boat && s.ship && s.ship.atD)) sub = true;
    }
    return { deep: Math.round(deep), beacon: !!WORK.recP, sub };
  });
  console.log('recorder', JSON.stringify(r));
  expect(r.deep, 'down towards the clouds').toBeLessThan(-2500);
  expect(r.beacon).toBe(true);
  expect(r.sub, 'a subject for the director').toBe(true);
});
