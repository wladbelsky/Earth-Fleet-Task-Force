// The code review of the second plan (stages 20–29, 2026-12-18): what this session fixed of its findings (the other six are the other
// session's, e7d8c91)
const { test, expect } = require('./support/harness');

test('the review: outposts take none of the places kept; a station evacuated calls no tanker and a yard there builds nothing; an outpost handed over gives back a module begun and its defense; an unpaid one says so; truces over are forgotten', async ({
  wp
}) => {
  test.setTimeout(3 * 60 * 1000);
  await wp.boot({ query: '?sim=1&group=corvette' });
  const r = await wp.run(() => {
    const S = SIM.S,
      out = {};
    // many outposts: a place found is kept
    const posts = [];
    for (let i = 0; i < 40 && posts.length < 16; i++) {
      const k = SIM.spawn('orbit', i % 2 === 0);
      if (k && !posts.includes(k)) {
        Object.assign(S.places[k], { own: true, prog: 1, mods: {} });
        posts.push(k);
      }
    }
    out.posts = posts.length;
    const found = SIM.spawn('rocks', true) || SIM.spawn('rocks', false);
    SIM.fill();
    out.kept = !!found && !!S.places[found];
    for (const k of posts) {
      delete S.places[k];
      delete LOCATIONS[k];
    }
    // an evacuation at a yard: no tanker, no yard's work
    const m = { id: 'e1', type: 'evac', to: 'yard', need: 2, got: 0, base: 100, far: 0 }; // (an old save's: evacuations go to small stations found for them now)
    out.yard = SIM.isYard(m.to);
    jumpTo(m.to);
    S.loc = m.to;
    S.dest = null;
    S.jobs = [m];
    S.fuel = 0;
    out.stranded = SIM.stranded();
    out.atYard = SIM.atYard();
    S.jobs = [];
    out.atYardAfter = SIM.atYard();
    S.fuel = 100;
    // an outpost handed over with a module begun and its defense accepted
    const k = SIM.spawn('orbit', true);
    Object.assign(S.places[k], { own: true, prog: 1, mods: { tanks: 1 }, mk: { k: 'pier', p: 0.5 } });
    out.back = SIM.backOfPost(k);
    out.want = Math.round((SIM.POST.cost + SIM.POSTMODS.tanks.cost + SIM.POSTMODS.pier.cost) / 2);
    S.jobs = [{ id: 'x1', type: 'defend', to: k, n: 3, left: 3 }];
    S.unpaid = true;
    out.tag = SIM.tag(k);
    S.unpaid = false;
    SIM.sellPost(k);
    out.jobs = S.jobs.length;
    // truces over are forgotten
    S.truce = { [S.loc]: SIM.date() + 3.6e6, old: SIM.date() - 1 }; // (an old save's: no hours of truce now)
    SIM.fill();
    out.truce = S.truce === undefined;
    return out;
  });
  console.log('review', JSON.stringify(r));
  expect(r.posts).toBeGreaterThanOrEqual(16);
  expect(r.kept, 'a place found with 16 outposts is kept').toBe(true);
  expect(r.yard).toBe(true);
  expect(r.stranded, 'no tanker at a station being evacuated').toBe(false);
  expect(r.atYard, 'a yard being evacuated builds nothing').toBe(false);
  expect(r.atYardAfter).toBe(true);
  expect(r.back, 'half of the module begun too').toBe(r.want);
  expect(r.tag).toBe('OUTPOST · UNPAID');
  expect(r.jobs, 'its defense goes with it').toBe(0);
  expect(r.truce, 'an old save’s truces let go').toBe(true);
});

test('the review: a Covenant lifter is kept as one; traffic made ready for another owner is not sent to this one; an exercise blows nothing up', async ({
  wp
}) => {
  await wp.boot({ query: '?loc=titanport&sim=0&tour=0&scene=exercise' });
  const r = await wp.run(() => {
    const out = {};
    WORK.lwait = 0;
    WORK.llight = 1e9;
    WORK.liftReady();
    out.lift = WORK.lnext && WORK.lnext.key;
    out.hullKey = WORK.lnext && WORK.lnext.S.key;
    // made ready for the Consortium, asked for by the Covenant's station
    WORK.trafficDrop();
    WORK.twait = 0;
    WORK.tlight = 1e9;
    WORK.trafficReady('Consortium');
    out.whoA = WORK.tnext && WORK.tnext.who;
    WORK.twait = 0;
    WORK.tlight = 1e9;
    WORK.trafficReady('Covenant');
    out.whoB = WORK.tnext && WORK.tnext.who;
    out.pal = !!WORK.tnext && WORK.tnext.every(x => x.pal === COVENANT_PAL);
    // an exercise: a simulated round shot down is a marker's flash, not a blast
    BATTLE.update(1 / 60, FLEET.T);
    out.kind = BATTLE.kind;
    const booms = [];
    const b0 = BATTLE.boom;
    BATTLE.boom = (...a) => booms.push(a);
    const flags = [];
    const f0 = BATTLE.flash;
    BATTLE.flash = (p, s, col) => (flags.push(col), f0.call(BATTLE, p, s, col));
    BATTLE.miss = [];
    const m = BATTLE.missile(
      FLEET.ships[0].slot.clone().add(new THREE.Vector3(0, 0, 300)),
      new THREE.Vector3(0, 0, -60),
      FLEET.ships[0],
      1
    );
    out.sim = !!m && m.sim;
    if (m) {
      m.doom = true;
      m.p.copy(FLEET.ships[0].slot).add(new THREE.Vector3(0, 0, 200));
    }
    BATTLE.update(1 / 60, FLEET.T);
    BATTLE.boom = b0;
    BATTLE.flash = f0;
    out.booms = booms.length;
    out.simFlash = flags.includes(BATTLE.COL.sim);
    return out;
  });
  console.log('review 2', JSON.stringify(r));
  expect(r.lift, 'a Covenant lifter by her class').toBe('clifter');
  expect(r.hullKey).toBe('lifter'); // (the hull is written as one: why the class is kept beside it)
  expect(r.whoA).toBe('Consortium');
  expect(r.whoB).toBe('Covenant');
  expect(r.pal).toBe(true);
  expect(r.kind).toBe('exercise');
  expect(r.sim).toBe(true);
  expect(r.booms, 'nothing blows up in an exercise').toBe(0);
  expect(r.simFlash).toBe(true);
});
