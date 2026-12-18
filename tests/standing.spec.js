// The STANDING card says what the hours in the Covenant's territories do now (the user, 2026-12-18: on its own mission the standing held,
// and the card said it dropped)
const { test, expect } = require('./support/harness');

test('the standing card: in a Covenant territory on its own mission it holds, and says so; on the command’s business against it, it drops, and says so', async ({
  wp
}) => {
  await wp.boot({ query: '?sim=1&group=corvette' });
  const r = await wp.run(() => {
    const S = SIM.S,
      out = {},
      k = Object.keys(LOCATIONS).find(x => SIM.op(x) === 'watch' && !LOCATIONS[x].gen);
    jumpTo(k);
    S.loc = k;
    S.dest = null;
    const card = () => UI.standLine('covenant');
    const run = () => {
      const v0 = S.standing.covenant;
      SIM.work(1);
      return +(S.standing.covenant - v0).toFixed(2);
    };
    S.standing.covenant = 5;
    S.jobs = [];
    out.plain = { drop: run(), says: card().includes('Standing drops each hour you stay') };
    S.standing.covenant = 5;
    S.jobs = [{ id: 'o1', type: 'talks', to: k, need: 6, got: 0, base: 100, far: 0 }];
    out.own = {
      drop: run(),
      says: card().includes('Not dropping here for now'),
      no: !card().includes('Standing drops')
    };
    S.standing.covenant = 20;
    S.jobs = [{ id: 'o2', type: 'scout', to: k, need: 6, got: 0, base: 100, far: 0 }];
    out.spy = { drop: run(), says: card().includes('the command’s mission is against it') };
    S.jobs = [];
    // its mission done here: it holds for as long as the group lies here; gone and back, it drops again
    S.standing.covenant = 5;
    const m = { id: 'o3', type: 'talks', to: k, need: 6, got: 6, base: 100, far: 0 };
    S.jobs = [m];
    SIM.finish(m);
    out.stay = { drop: run(), says: card().includes('Not dropping here for now') };
    const away = Object.keys(LOCATIONS).find(x => x !== k && !LOCATIONS[x].gen && LOCATIONS[x].body);
    S.loc = away;
    SIM.fill();
    S.loc = k;
    out.back = { drop: run(), stay: S.stay || null };
    // a leg of its own done here (its ship escorted on from this settlement): nothing held while the group lies here
    let pm = null;
    for (let i = 0; i < 300 && !(pm && pm.to === k); i++) pm = SIM.offer(i % 2 === 0, null, 'pilgrim');
    out.leg = null;
    if (pm && pm.to === k) {
      S.standing.covenant = 5;
      S.jobs = [pm];
      for (let i = 0; i < 40 && pm.leg !== 1; i++) SIM.work(0.1);
      out.leg = { leg: pm.leg, stay: S.stay === k, drop: run() };
    }
    S.jobs = [];
    return out;
  });
  console.log('standing', JSON.stringify(r));
  expect(r.plain.drop).toBeLessThan(0);
  expect(r.plain.says).toBe(true);
  expect(r.own.drop, 'on its own mission it holds').toBeGreaterThanOrEqual(0);
  expect(r.own.says, 'and the card says so').toBe(true);
  expect(r.own.no).toBe(true);
  expect(r.spy.drop).toBeLessThan(0);
  expect(r.spy.says).toBe(true);
  expect(r.stay.drop, 'its mission done: it holds while the group lies there').toBeGreaterThanOrEqual(0);
  expect(r.stay.says).toBe(true);
  expect(r.back.drop, 'gone and back with nothing to do: it drops').toBeLessThan(0);
  expect(r.back.stay).toBe(null);
  expect(r.leg, 'a Covenant escort from this settlement found').toBeTruthy();
  expect(r.leg.leg).toBe(1);
  expect(r.leg.stay).toBe(true);
  expect(r.leg.drop, 'a leg done here: it holds until the group leaves').toBeGreaterThanOrEqual(0);
});
