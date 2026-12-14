// The navigator (js/nav.js): the plan of a transfer, the transfer itself from one orbit to another, the route map
const { test, expect } = require('./support/harness');

test('every trip between two places, on several dates, keeps clear of the Sun, the planets and their rings, and joins both orbits', async ({
  wp
}) => {
  test.setTimeout(4 * 60 * 1000);
  await wp.boot({ query: '?group=frigate' });
  const r = await wp.run(() => {
    const K = Object.keys(LOCATIONS),
      bad = [],
      ends = [];
    let n = 0,
      worst = 9,
      bent = 0;
    for (let day = 0; day < 600; day += 149)
      for (const a of K)
        for (const b of K) {
          if (a === b) continue;
          n++;
          const tr = NAV.plan(a, b, NAV.ms + day * 864e5);
          if (tr.bumps.length) bent++;
          for (const o of NAV.near(tr, 240)) {
            if (o.bad > o.need * 0.01) bad.push([a, b, day, o.k, +(o.miss / BODIES[o.k].R).toFixed(2)]);
            if (o.k !== 'sun') worst = Math.min(worst, o.miss / BODIES[o.k].R);
          }
          const e0 = vlen(vsub(NAV.pathAt(tr, 0, tr.t0), SOL.orbit(a, tr.t0).pos)),
            e1 = vlen(vsub(NAV.pathAt(tr, tr.d, tr.t1), SOL.orbit(b, tr.t1).pos));
          const f0 = NAV.frame(tr, 0, tr.t0, 0, 1),
            f1 = NAV.frame(tr, tr.d, tr.t1, 1, 1),
            o0 = SOL.orbit(a, tr.t0),
            o1 = SOL.orbit(b, tr.t1);
          if (
            e0 > 1e-3 ||
            e1 > 1e-3 ||
            vdot(f0.fwd, o0.fwd) < 0.99999 ||
            vdot(f0.up, o0.up) < 0.99999 ||
            vdot(f1.fwd, o1.fwd) < 0.99999 ||
            vdot(f0.head, tr.A.f) < 0.999 ||
            !(tr.Tg > 0) ||
            !(tr.t1 > tr.t0)
          )
            ends.push([a, b, day, e0, e1]);
        }
    return { n, bad, ends, worst, bent, places: K.length };
  });
  expect(r.places).toBeGreaterThanOrEqual(17);
  expect(r.bad, 'paths through a body').toEqual([]);
  expect(r.ends, 'a path begins at the one orbit and ends at the other, the frame with it').toEqual([]);
  expect(r.worst, 'never inside a planet').toBeGreaterThan(1.005);
  expect(r.bent, 'some lines had to be bent round something').toBeGreaterThan(10);
});

test('a place of its own goes round the Sun; the Trojans lead Jupiter by sixty degrees', async ({ wp }) => {
  await wp.boot({ query: '?group=frigate' });
  const r = await wp.run(() => {
    const t = NAV.ms,
      den = SOL.orbit('den', t),
      j = SOL.posAt('jupiter', t),
      belt = SOL.orbit('belt', t),
      belt2 = SOL.orbit('belt', t + 30 * 864e5);
    return {
      lead: Math.acos(vdot(vnorm(den.pos), vnorm(j))) / DEG,
      same: vlen(den.pos) / vlen(j),
      free: den.free,
      body: den.body,
      beltAU: vlen(belt.pos) / AU,
      moved: vlen(vsub(belt2.pos, belt.pos)) / AU,
      up: belt.up[1],
      ortho: Math.abs(vdot(belt.fwd, belt.up)) + Math.abs(vdot(belt.fwd, belt.right)),
      ahead: vdot(vcross(vnorm(j), vnorm(den.pos)), [0, 1, 0])
    };
  });
  expect(r.lead).toBeCloseTo(60, 1);
  expect(r.same).toBeCloseTo(1, 6);
  expect(r.ahead, 'ahead of Jupiter, the way the planets go').toBeGreaterThan(0);
  expect(r.free).toBe(true);
  expect(r.body).toBe('sun');
  expect(r.beltAU).toBeCloseTo(2.62, 2);
  expect(r.moved).toBeGreaterThan(0.2);
  expect(r.up).toBeGreaterThan(0.99);
  expect(r.ortho).toBeLessThan(1e-6);
});

test("a transfer from the Earth to the Moon: the phases in order, the flip at the midpoint, the frame never swings, the date is the flight's", async ({
  wp
}) => {
  test.setTimeout(4 * 60 * 1000);
  await wp.boot({ query: '?loc=earth&pace=0.25&group=frigate,corvette,tanker&map=1' });
  const r = await wp.run(() => {
    NAV.go('moon');
    const tr = NAV.trip,
      t0 = NAV.ms,
      seen = [],
      q = new THREE.Quaternion().copy(LOCAL.quaternion),
      log = { swing: 0, jump: 0, litInFlip: 0, astern: 9, ahead: -9, far: 0, steps: 0 };
    let last = NAV.at.pos,
      rate = 0;
    for (let i = 0; i < 20 * 400 && !(NAV.phase === 'orbit' && !NAV.trip); i++) {
      const ms0 = NAV.ms;
      step(0.05);
      log.steps++;
      if (seen[seen.length - 1] !== NAV.phase) seen.push(NAV.phase);
      log.swing = Math.max(log.swing, q.angleTo(LOCAL.quaternion) / DEG);
      q.copy(LOCAL.quaternion);
      const body = SOL.posAt(NAV.at.body, NAV.ms),
        rel = vsub(NAV.at.pos, body),
        d = vlen(vsub(rel, last));
      if (NAV.at.body === log.body) log.jump = Math.max(log.jump, d / Math.max(1, vlen(rel)));
      last = rel;
      log.body = NAV.at.body;
      rate = Math.max(rate, (NAV.ms - ms0) / 50);
      const bow = sh =>
        new V3(1, 0, 0)
          .applyQuaternion(sh.q)
          .applyQuaternion(LOCAL.quaternion)
          .dot(new V3(...NAV.at.head));
      if (NAV.phase === 'flip')
        log.litInFlip = Math.max(log.litInFlip, ...FLEET.ships.filter(s => !s.pend).map(s => s.S.drive));
      if (NAV.phase === 'burn2' && NAV.tp > 4 && NAV.x < tr.d - 3 * tr.B.x0)
        log.astern = Math.min(log.astern, ...FLEET.ships.map(bow)); // head is astern-first while braking: the bows follow it
      if (NAV.phase === 'burn1' && NAV.tp > 4) {
        log.ahead = Math.max(log.ahead, ...FLEET.ships.map(s => s.S.drive));
        log.far = Math.max(log.far, NAV.x);
      }
    }
    return {
      seen,
      log,
      rate,
      loc: NAV.loc,
      body: SPACE.body,
      alt: Math.round(SPACE.orbit.r - BODIES.moon.R),
      days: (NAV.ms - t0) / 864e5,
      Tg: tr.Tg / 86400,
      d: tr.d,
      mid: tr.d / 2,
      aligned: FLEET.aligned(),
      chart: !!document.getElementById('chart')
    };
  });
  expect(r.seen).toEqual(['align', 'burn1', 'flip', 'burn2', 'arrive', 'orbit']);
  expect(r.loc).toBe('moon');
  expect(r.body).toBe('moon');
  expect(r.alt).toBe(320);
  expect(r.aligned).toBe(true);
  expect(r.d).toBeGreaterThan(3.4e5);
  expect(r.d).toBeLessThan(4.2e5);
  expect(r.log.far / r.mid, 'the first burn takes it to the midpoint').toBeGreaterThan(0.95);
  expect(r.log.far).toBeLessThanOrEqual(r.mid);
  expect(r.days, "the date moved on by the flight's own time (half a g: five hours)").toBeGreaterThan(r.Tg);
  expect(r.days).toBeLessThan(r.Tg + 0.02);
  expect(r.Tg).toBeGreaterThan(0.17);
  expect(r.Tg).toBeLessThan(0.25);
  expect(r.rate, 'days pass in seconds between the two').toBeGreaterThan(500);
  expect(r.log.swing, "the group's frame turns slowly, never swings (° a step)").toBeLessThan(0.6);
  expect(r.log.jump, 'the group never jumps').toBeLessThan(0.2);
  expect(r.log.litInFlip, 'no ship turns with her drive lit').toBeLessThan(0.06);
  expect(r.log.ahead, 'the drives burn on the way out').toBeGreaterThan(0.95);
  expect(r.log.astern, 'and on the way in the ships point along the braking burn').toBeGreaterThan(0.98);
  expect(r.chart).toBe(true);
});

test('the tour: the group leaves by itself, and the place it is bound for is known before it goes', async ({ wp }) => {
  await wp.boot({ query: '?loc=mars&tour=1&stay=20&pace=0.2&group=corvette' });
  await wp.sim(12);
  const a = await wp.run(() => ({ next: NAV.next, phase: NAV.phase }));
  expect(a.phase).toBe('orbit');
  expect(a.next, 'known half a stay ahead').toBeTruthy();
  expect(a.next).not.toBe('mars');
  await wp.sim(12);
  const b = await wp.run(() => ({ phase: NAV.phase, to: NAV.trip && NAV.trip.to }));
  expect(b.phase).not.toBe('orbit');
  expect(b.to).toBe(a.next);
});

test('the route map: drawn in orbit and on a trip, the flown line ends where the target will be; the property hides it', async ({
  wp
}) => {
  await wp.boot({ query: '?loc=earth&pace=0.2&group=corvette&map=1' });
  const ink = () =>
    wp.run(() => {
      CHART.draw();
      const c = CHART.el,
        d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      let n = 0,
        amber = 0;
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] > 200 && d[i] + d[i + 1] + d[i + 2] > 300) n++;
        if (d[i] > 220 && d[i + 1] > 140 && d[i + 1] < 210 && d[i + 2] < 130) amber++;
      }
      return { n, amber, shown: c.style.display };
    });
  const a = await ink();
  expect(a.shown).toBe('block');
  expect(a.n, 'orbits, names, the words').toBeGreaterThan(300);
  expect(a.amber, 'no trip, no line').toBeLessThan(40);
  await wp.run(() => {
    NAV.go('mars');
    __t.sim(60);
  });
  const b = await ink();
  expect(b.amber, 'the trajectory').toBeGreaterThan(60);
  const end = await wp.run(() => {
    const tr = NAV.trip,
      L = CHART.line(tr, 'sun'),
      e = L[L.length - 1],
      m1 = SOL.posAt('mars', tr.t1),
      m0 = SOL.posAt('mars', tr.t0);
    return { toFuture: Math.hypot(e[0] - m1[0], e[1] - m1[2]), toNow: Math.hypot(e[0] - m0[0], e[1] - m0[2]) };
  });
  expect(end.toFuture, 'the line ends where Mars will be').toBeLessThan(20000);
  expect(end.toNow, 'not where it is now').toBeGreaterThan(1e6);
  await wp.run(() => {
    wallpaperPropertyListener.applyUserProperties({ routemap: { value: false } });
  });
  expect((await ink()).shown).toBe('none');
});
