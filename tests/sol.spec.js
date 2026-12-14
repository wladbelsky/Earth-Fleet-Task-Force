// The sky's clock: the planets, the Moon and the Earth's turn against dates that are known
const { test, expect } = require('./support/harness');

/* the angle (degrees) between two bodies seen from a third, on a date */
const ANGLE = ([date, from, a, b]) => {
  SOL.update(Date.parse(date));
  const p = SOL.pos,
    u = vnorm(vsub(p[a], p[from])),
    v = vnorm(vsub(p[b], p[from]));
  return Math.acos(Math.max(-1, Math.min(1, vdot(u, v)))) / DEG;
};
test('the Earth: perihelion and aphelion distances', async ({ wp }) => {
  await wp.boot();
  const r = await wp.run(() =>
    [Date.parse('2026-01-03T17:00Z'), Date.parse('2026-07-06T18:00Z')].map(t => {
      SOL.update(t);
      return vlen(SOL.pos.earth) / AU;
    })
  );
  expect(r[0]).toBeCloseTo(0.9833, 2);
  expect(r[1]).toBeCloseTo(1.0166, 2);
});
test('the Moon: full on 3 January 2026, new on 18 January 2026', async ({ wp }) => {
  await wp.boot();
  expect(await wp.run(ANGLE, ['2026-01-03T10:03Z', 'earth', 'moon', 'sun'])).toBeGreaterThan(175);
  expect(await wp.run(ANGLE, ['2026-01-18T19:52Z', 'earth', 'moon', 'sun'])).toBeLessThan(5);
  const d = await wp.run(() => {
    SOL.update(Date.parse('2026-01-03T10:03Z'));
    return vlen(vsub(SOL.pos.moon, SOL.pos.earth));
  });
  expect(d).toBeGreaterThan(356000);
  expect(d).toBeLessThan(407000);
});
test('oppositions (180° apart in ecliptic longitude): Mars 16 Jan 2025, Saturn 21 Sep 2025, Jupiter 10 Jan 2026', async ({
  wp
}) => {
  await wp.boot();
  for (const [date, k] of [
    ['2025-01-16T02:00Z', 'mars'],
    ['2025-09-21T05:00Z', 'saturn'],
    ['2026-01-10T08:00Z', 'jupiter']
  ])
    expect(
      await wp.run(
        ([date, k]) => {
          SOL.update(Date.parse(date));
          const lon = v => Math.atan2(-v[2], v[0]);
          const a = lon(vsub(SOL.pos[k], SOL.pos.earth)),
            b = lon(vsub(SOL.pos.sun, SOL.pos.earth));
          return Math.abs(angleWrap(a - b)) / DEG;
        },
        [date, k]
      ),
      k
    ).toBeGreaterThan(178.5);
});
test('the Earth turns: at noon UTC on the June solstice the Sun stands over the Greenwich meridian at 23.4° N', async ({
  wp
}) => {
  await wp.boot();
  const r = await wp.run(() => {
    SOL.update(Date.parse('2026-06-21T12:00:00Z'));
    const s = vnorm(vsub(SOL.pos.sun, SOL.pos.earth)),
      q = SOL.axes.earth.q.clone().invert(),
      v = new V3(...s).applyQuaternion(q);
    return { lat: Math.asin(v.y) / DEG, lon: Math.atan2(-v.z, v.x) / DEG };
  });
  expect(r.lat).toBeCloseTo(23.44, 0);
  expect(Math.abs(r.lon)).toBeLessThan(2.5);
});
test('the task force: a circular orbit, its frame orthonormal, the Sun hidden on the night side', async ({ wp }) => {
  await wp.boot();
  const r = await wp.run(() => {
    let dark = 0,
      lit = 0;
    for (let i = 0; i < 120; i++) {
      const ms = Date.parse('2026-06-21T12:00Z') + i * 60000;
      SOL.update(ms);
      const o = SOL.orbit('earth', ms),
        s = SOL.sunSeen(o.pos, ['earth', 'moon']);
      if (s < 0.01) dark++;
      else if (s > 0.99) lit++;
      if (
        Math.abs(vdot(o.up, o.fwd)) > 1e-9 ||
        Math.abs(vlen(o.right) - 1) > 1e-9 ||
        Math.abs(vlen(vsub(o.pos, SOL.pos.earth)) - o.r) > 1e-3
      )
        return 'bad frame';
    }
    const o = SOL.orbit('earth', 0);
    return { period: o.period / 60, dark, lit };
  });
  expect(r.period).toBeGreaterThan(94);
  expect(r.period).toBeLessThan(96);
  expect(r.dark).toBeGreaterThan(20);
  expect(r.lit).toBeGreaterThan(50);
});
