/* The flashes' light (the user, 2026-12-26): real lights on WebGPU (`GLOW`, clustered), a light of each hull's own on WebGL 2. The harness
   draws on WebGL 2 — a WebGPU canvas loses its device there — so the pool is held to its rules without the card; the picture was looked at
   and measured on the UHD 770 (CLAUDE.md, "Real lights for the flashes") */
const { test, expect } = require('./support/harness');

test('on WebGL 2 no light is added to the scene: a flash lights the hull it is near, and goes out', async ({ wp }) => {
  await wp.boot({ query: '?loc=earth&sim=0&tour=0' });
  const r = await wp.page.evaluate(() => {
    const sh = FLEET.ships[0],
      out = { on: GLOW.on };
    BATTLE.lights = [];
    BATTLE.light(sh.slot.clone().add(new V3(0, 60, 0)), [1, 0.7, 0.4], 3, 70, 0.4);
    BATTLE.lightHulls(0.01);
    out.lit = sh.S.U.blast.value;
    BATTLE.lightHulls(1);
    out.after = sh.S.U.blast.value;
    out.points = 0;
    nearScene.traverse(o => o.isPointLight && out.points++);
    return out;
  });
  expect(r.on).toBe(false);
  expect(r.lit).toBeGreaterThan(1);
  expect(r.after).toBe(0);
  expect(r.points).toBe(0);
});

test('the pool of lights: as many as burn, never over the cap, the weakest goes first, none left on', async ({
  wp
}) => {
  await wp.boot({ query: '?loc=earth&sim=0&tour=0' });
  const r = await wp.page.evaluate(() => {
    const out = {},
      lit = () => GLOW.pool.filter(l => l.visible).length;
    GLOW.on = true;
    BATTLE.lights = [];
    BATTLE.light(new V3(1, 2, 3), [1, 0.6, 0.3], 5, 900, 3); // a base's end
    for (let i = 0; i < GLOW.CAP * 2; i++) BATTLE.light(new V3(i, 0, 0), [1, 0.8, 0.5], 1.2, 22, 0.25);
    BATTLE.lightHulls(0.01);
    out.cap = GLOW.CAP;
    out.lit = lit();
    const big = GLOW.pool.find(l => l.decay === 900);
    out.big = !!big && big.visible && big.distance > 900 && big.position.z === 3;
    BATTLE.lightHulls(0.5);
    out.one = lit();
    BATTLE.lightHulls(5);
    out.none = lit();
    out.pool = GLOW.pool.length;
    // (let go: the harness draws on WebGL 2, where the set of lights is fixed)
    for (const l of GLOW.pool) LOCAL.remove(l);
    GLOW.pool = [];
    GLOW.on = false;
    return out;
  });
  expect(r.lit).toBe(r.cap);
  expect(r.big, 'the great light is not put out by small ones').toBe(true);
  expect(r.one).toBe(1);
  expect(r.none).toBe(0);
  expect(r.pool).toBe(r.cap);
});
