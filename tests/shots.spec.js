// The user, 2026-12-18: tracers began behind the gun, not at the barrel's end (seen from some cameras); at a gunnery drill the shot over a
// ship's shoulder was gone altogether — back, at the hulk only
const { test, expect } = require('./support/harness');

test("a shot leaves from the barrels' end and its tail is never longer than the way it has flown", async ({ wp }) => {
  await wp.boot({ query: '?loc=earth&sim=0&tour=0&group=flagship,battleship,destroyer' });
  const r = await wp.run(() => {
    const out = { tips: {}, muzzle: {} };
    for (const sh of FLEET.ships)
      for (const t of sh.S.turrets) {
        const k = t.mount.kind + ':' + t.mount.size;
        if (out.tips[k]) continue;
        t.arm.gun.geometry.computeBoundingBox();
        out.tips[k] = [t.arm.tip, t.arm.gun.geometry.boundingBox.max.x];
        // the muzzle as far from the guns' pivot as the barrels reach
        const m = sh.S.muzzle(t, new THREE.Vector3()),
          pv = new THREE.Matrix4()
            .copy(t.mount.m)
            .multiply(new THREE.Matrix4().makeTranslation(0, MOUNTS[t.mount.size].h, 0))
            .multiply(new THREE.Matrix4().makeRotationY(t.a))
            .multiply(new THREE.Matrix4().makeTranslation(t.arm.W.pivot[0], t.arm.W.pivot[1], 0)),
          o = new THREE.Vector3().applyMatrix4(pv),
          sc = new THREE.Vector3().setFromMatrixScale(pv).x;
        out.muzzle[k] = m.distanceTo(o) / sc;
      }
    BATTLE.shots = [];
    const p0 = FLEET.ships[0].slot.clone().add(new THREE.Vector3(0, 300, 0)),
      dir = new THREE.Vector3(1, 0, 0);
    BATTLE.shot(p0, dir, 1500, 5000, 15, 0.45, [3, 2, 1], null);
    const s = BATTLE.shots[0];
    BATTLE.update(1 / 60, FLEET.T);
    const M = new THREE.Matrix4(),
      P = new THREE.Vector3(),
      Q = new THREE.Quaternion(),
      Sc = new THREE.Vector3();
    out.tail = null;
    for (let i = 0; i < BATTLE.bolts.count; i++) {
      BATTLE.bolts.getMatrixAt(i, M);
      M.decompose(P, Q, Sc);
      const head = P.clone().add(new THREE.Vector3(1, 0, 0).applyQuaternion(Q).multiplyScalar(Sc.x));
      if (head.distanceTo(s.p) < 0.5 && Sc.x > 1) {
        out.tail = { behind: p0.x - P.x, len: Sc.x, flown: s.p.distanceTo(p0) };
        break;
      }
    }
    return out;
  });
  console.log('shots', JSON.stringify(r));
  for (const k in r.tips) {
    expect(r.tips[k][0], k + ': the tip from the guns themselves').toBeCloseTo(r.tips[k][1], 3);
    expect(r.muzzle[k], k + ': the muzzle at the tip').toBeCloseTo(r.tips[k][0], 1);
  }
  expect(r.tips['heavy:L'][0], 'the great guns reach past the 16 m the muzzle was put at').toBeGreaterThan(20);
  expect(r.tail, 'the shot is drawn').toBeTruthy();
  expect(r.tail.behind, 'no tail behind the muzzle').toBeLessThan(0.01);
  expect(r.tail.len).toBeLessThanOrEqual(r.tail.flown + 0.01);
});

test("a gunnery drill: the shot over a ship's shoulder looks at the hulk, and at nothing while there is none", async ({
  wp
}) => {
  await wp.boot({ query: '?loc=earth&sim=0&tour=0&scene=drill' });
  const r = await wp.run(() => {
    const sub = CAM.subjects().find(s => s.ship);
    BATTLE.update(0.05, FLEET.T);
    if (!BATTLE.hulk) BATTLE.hulkOut();
    const at = CAM.aimOf(sub),
      out = { kind: BATTLE.kind, hulk: !!at && at === BATTLE.hulk.p };
    BATTLE.hulkGo(false);
    out.none = CAM.aimOf(sub);
    return out;
  });
  expect(r.kind).toBe('drill');
  expect(r.hulk, 'at the hulk').toBe(true);
  expect(r.none, 'no hulk: no foe shot').toBe(null);
});
