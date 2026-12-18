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
    S.truce = {};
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
    out.hrs = [4.993, 5.0, 4.5, 4.05].map(h => UI.hrs(h, true));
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
  expect(r.hrs, 'never "4 h 60 min"').toEqual(['5 h', '5 h', '4 h 30 min', '4 h']);
});
