// The ships' models (the showroom) and one ship in the wallpaper's own light
const { test, expect } = require('./support/harness');

test('the frigate: built within its budget, inside its radius, every number finite', async ({ wp }) => {
  await wp.boot({ page: 'showroom.html', query: '?s=frigate' });
  const r = await wp.run(() => {
    let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], bad = 0; const hull = ship.group.getObjectByName('hull'), p = hull.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) { const v = [p.getX(i), p.getY(i), p.getZ(i)]; for (let k = 0; k < 3; k++) { if (!Number.isFinite(v[k])) bad++; lo[k] = Math.min(lo[k], v[k]); hi[k] = Math.max(hi[k], v[k]); } }
    return { tris: ship.tris, meshes: ship.meshes, len: +(hi[0] - lo[0]).toFixed(0), R: Math.max(-lo[0], hi[0], Math.hypot(hi[1], hi[2])) <= ship.R, bad, turrets: ship.turrets.length, info: SHOW.info };
  });
  expect(r.bad).toBe(0); expect(r.R).toBe(true); expect(r.turrets).toBe(8);
  expect(r.tris).toBeGreaterThan(12000); expect(r.tris).toBeLessThan(45000); expect(r.meshes).toBeLessThan(26);
  expect(r.len).toBeGreaterThan(148); expect(r.len).toBeLessThan(160);
  expect(r.info).toContain('FRIGATE');
});

test('the drive eases in, the radiators lag behind it, the plume shows only under thrust; turrets never jump', async ({ wp }) => {
  await wp.boot({ page: 'showroom.html', query: '?s=frigate&alert=1' });
  const r = await wp.run(() => {
    const seen = { plume0: ship.plume.visible, jump: 0 }; let last = ship.turrets.map(t => [t.a, t.e]);
    SHOW.drive = 1; __t.sim(0.2); seen.d02 = ship.drive; __t.sim(2); seen.d2 = ship.drive; seen.h2 = ship.heat; seen.plume = ship.plume.visible; last = ship.turrets.map(t => [t.a, t.e]);
    for (let i = 0; i < 600; i++) { step(0.05); ship.turrets.forEach((t, k) => { seen.jump = Math.max(seen.jump, Math.abs(t.a - last[k][0]), Math.abs(t.e - last[k][1])); last[k] = [t.a, t.e]; }); }
    seen.h30 = ship.heat; SHOW.drive = 0; __t.sim(5); seen.dOff = ship.drive; seen.plumeOff = ship.plume.visible; seen.hOff = ship.heat; return seen;
  });
  expect(r.plume0).toBe(false); expect(r.d02).toBeGreaterThan(0.2); expect(r.d02).toBeLessThan(0.6); expect(r.d2).toBe(1); expect(r.h2).toBeLessThan(0.6); expect(r.plume).toBe(true);
  expect(r.h30).toBeGreaterThan(0.95); expect(r.dOff).toBe(0); expect(r.plumeOff).toBe(false); expect(r.hOff).toBeGreaterThan(0.5);
  expect(r.jump, 'a turret moved at most its rate in a step').toBeLessThan(0.12);
});

test('the showroom draws the ship; ten minutes of it pile nothing up', async ({ wp }) => {
  await wp.boot({ page: 'showroom.html', query: '?s=frigate&spin=1&drive=1&alert=1' });
  await wp.sim(3); const a = await wp.run(() => { const s = __t.stats(); return { s, geo: renderer.info.memory.geometries, calls: renderer.info.render.drawCalls }; });
  expect(a.s.spread).toBeGreaterThan(80); expect(a.s.lit).toBeGreaterThan(0.03);
  await wp.sim(600); const b = await wp.run(() => { __t.render(); return { geo: renderer.info.memory.geometries, calls: renderer.info.render.drawCalls }; });
  expect(b.geo).toBe(a.geo); expect(b.calls).toBeLessThan(90);
});

test('a ship in the wallpaper: lit by the Sun, and no shader is made after the start', async ({ wp }) => {
  await wp.boot({ query: '?loc=earth&ship=frigate&zoom=260&shotlen=8&drive=1' });
  await wp.run(() => { const P = renderer._pipelines, f = P.getForRender.bind(P); window.__late = []; P.getForRender = (e, t) => { const n0 = P.programs.vertex.size + P.programs.fragment.size, r = f(e, t); if (P.programs.vertex.size + P.programs.fragment.size > n0) __late.push(`${e.material && e.material.type} ${e.object.name || e.object.type} t ${T.toFixed(0)}`); return r; }; });
  for (let i = 0; i < 20; i++) { await wp.sim(2); await wp.run(() => __t.render()); }
  expect(await wp.run(() => __late)).toEqual([]);
  expect(await wp.run(() => ({ ship: !!SHIP, shadow: sunLight.castShadow, drive: SHIP.drive }))).toEqual({ ship: true, shadow: true, drive: 1 });
});

/* the kit: every part's triangles are wound the way their normals say (a face wound the other way is not drawn), and
   the convex parts' faces look away from their middle */
test('the kit: every part faces outward', async ({ wp }) => {
  await wp.boot({ page: 'showroom.html', query: '?s=frigate' });
  const r = await wp.run(() => {
    const parts = { box: () => HULL.box(0, 0, 0, 2, 3, 4, 0x808080), wedge: () => HULL.wedge(0, 0, 0, 4, 2, 0.5, 3, 0x808080), cyl: () => HULL.cyl(-1, 2, 1, 2, 12, 0x808080), cone: () => HULL.cyl(-1, 2, 2, 0.5, 12, 0x808080),
      tank: () => HULL.tank(-4, 4, 1.5, 12, 0x808080), beam: () => HULL.beam([-1, -2, 0.5], [3, 1, -1], 0.4, 0x808080), loft: () => HULL.loft([{ x: -3, ry: 2, rz: 3 }, { x: 0, ry: 3, rz: 3.5 }, { x: 4, ry: 1, rz: 1.2 }], 8, 0x808080),
      turned: () => HULL.at(HULL.m4(1, 2, 3, 0.4, 1.1, -0.7), () => HULL.box(0, 0, 0, 2, 3, 4, 0x808080)), ring: () => HULL.ring(0, 5, 0.6, 16, 8, 0x808080) };
    const out = {};
    for (const k in parts) { HULL.open(1); parts[k](); const g = HULL.mesh(new THREE.MeshBasicMaterial()).geometry, p = g.attributes.position.array, n = g.attributes.normal.array, c = [0, 0, 0]; let wound = 0, away = 0, tris = 0;
      for (let i = 0; i < p.length; i += 3) for (let j = 0; j < 3; j++) c[j] += p[i + j] / (p.length / 3);
      for (let i = 0; i < p.length; i += 9) { const a = [p[i], p[i + 1], p[i + 2]], b = [p[i + 3], p[i + 4], p[i + 5]], d = [p[i + 6], p[i + 7], p[i + 8]], gn = vcross(vsub(b, a), vsub(d, a)); if (vlen(gn) < 1e-9) continue; tris++;
        if (vdot(gn, [n[i], n[i + 1], n[i + 2]]) > 0) wound++; if (vdot(gn, vsub(vmul(vadd(vadd(a, b), d), 1 / 3), c)) > -1e-6) away++; }
      out[k] = [wound / tris, k === 'ring' ? 1 : away / tris]; g.dispose(); }
    return out;
  });
  for (const k in r) expect(r[k], k).toEqual([1, 1]);
});
