'use strict';
/* ===== The group as the game has it, seen (stage 7) =====
   The game (js/sim.js) keeps who is in the group (`S.ships`: class, crew, experience, how she is armed, her mark), what
   was asked of the command (`S.orders`) and the flagship's modules (`S.mods`). Here that is put on the screen:
   - **a ship that joins** is added to the formation at the next free slot (js/fleet.js `add`: a ship made later makes no shader) and flies there from the yard (`join`);
   - **a refit** — a group of her mounts (bow, midships, stern) to guns, missiles or point defence — is the model's own (`ship.fitGroup`);
   - **the flagship's modules** hang under her dock hull, three in a row: while one is being built it is a frame of
     girders with welding sparks about it, then the thing itself — two tanks (the bunker), a ribbed hold with a hot
     vent (the ore works), a block with rows of lit windows (the quarters). Where: measured from her hull. */
const GROW = {
  mods: {}, X: { tanks: 40, works: 76, quarters: 112 },
  update(dt, T) {
    const S = SIM.on && SIM.S; if (!S || !S.ships || !FLEET.ships.length) return;
    while (FLEET.ships.length < S.ships.length && FLEET.ships.length < FLEET.SLOTS.length && SHIPS[S.ships[FLEET.ships.length].key]) { const i = FLEET.ships.length, sh = FLEET.add(S.ships[i].key, i); sh.slot0 = sh.slot.clone(); sh.work = null; FLEET.R = Math.max(FLEET.R, sh.slot.length() + sh.S.R); if (this.live) this.join(sh); }
    this.live = true;
    FLEET.ships.forEach((sh, i) => { const fit = S.ships[i] && S.ships[i].fit; if (!fit) return; const now = sh.fit || (sh.fit = []); for (let g = 0; g < sh.S.groups.length; g++) if (fit[g] && now[g] !== fit[g]) { sh.S.fitGroup(g, fit[g]); now[g] = fit[g]; } });
    const F = FLEET.ships[0]; if (F.key !== 'flagship') return;
    for (const k in SIM.MODS) {
      const p = S.mods[k] || 0, st = p >= 1 ? 2 : p > 0 ? 1 : 0, M = this.mods[k] || (this.mods[k] = { st: 0, mesh: null }); if (M.st !== st) this.make(k, st);
      /* the welders at the frame */
      if (st === 1 && typeof BATTLE !== 'undefined' && BATTLE.bolts && Math.random() < dt * 3) { const g = F.S.group; BATTLE.flash(_ga.set(M.x + (Math.random() - 0.5) * 32, M.y + (Math.random() < 0.5 ? -6.5 : 6.5), (Math.random() < 0.5 ? -9 : 9)).applyQuaternion(g.quaternion).add(g.position), 4 + Math.random() * 4, [2.4, 2.8, 4.4], 0.1 + Math.random() * 0.1); }
    }
  },
  /* **a ship that joins while the group lies at the yard is seen to** (the user, 2026-12-15): she comes off the yard beside its building dock and flies to her place
     in the formation as a ship on an errand does (js/work.js). One that joined while nobody watched is simply there. */
  join(sh) { const at = NAV.phase === 'orbit' && typeof WORK !== 'undefined' && WORK.craft.length && WORK.station(70, 0.88); if (!at) return;
    sh.slot.copy(at.p); FLEET.pose(sh); WORK.send(sh, [{ to: sh.slot0.clone(), a: 0.4, hold: 0, ret: true }]); sh.work.join = true; if (typeof CAM !== 'undefined' && CAM.shot) CAM.cue({ ship: sh, dur: 45 }); },
  /* the module k in the state st (0 none, 1 a frame, 2 built): its mesh under the flagship's hull */
  make(k, st) {
    const F = FLEET.ships[0], g = F.S.group, M = this.mods[k], P = FLEET_PAL, x = this.X[k], a = WORK.span(F.S, x - 18, x + 18, 1e9), y = a.y0 - 7.5;
    if (M.mesh) { g.remove(M.mesh); M.mesh.geometry.dispose(); M.mesh.material.dispose(); M.mesh = null; }
    M.st = st; M.x = x; M.y = y; if (!st) return;
    HULL.open(300 + st + x);
    for (const sx of [-10, 10]) HULL.box(x + sx, a.y0 - 0.4, 0, 3.2, 2.6, 7, P.dark, HK.dark);
    if (st === 1) {
      const X = [x - 16, x + 16], Y = [y - 6.5, y + 6.5], Z = [-9, 9], b = (p, q) => HULL.beam(p, q, 0.8, P.warn, HK.mark);
      for (const yy of Y) for (const zz of Z) b([X[0], yy, zz], [X[1], yy, zz]);
      for (const xx of X) for (const zz of Z) b([xx, Y[0], zz], [xx, Y[1], zz]);
      for (const xx of X) for (const yy of Y) b([xx, yy, Z[0]], [xx, yy, Z[1]]);
      for (const zz of Z) { b([X[0], Y[0], zz], [x, Y[1], zz]); b([x, Y[1], zz], [X[1], Y[0], zz]); }
      HULL.box(x, y + 6.9, 0, 12, 0.5, 6, P.plate);
    } else if (k === 'tanks') {
      for (const z of [-4.8, 4.8]) HULL.at(HULL.m4(0, y, z), () => { HULL.tank(x - 15, x + 15, 4.5, 18, P.foil); for (const sx of [-9, 0, 9]) HULL.cyl(x + sx - 0.5, x + sx + 0.5, 4.65, 4.65, 18, P.dark, HK.dark); });
      HULL.box(x, y, 0, 26, 1.2, 1.6, P.metal, HK.metal);
    } else if (k === 'works') {
      HULL.box(x, y, 0, 32, 12, 18, P.hull); for (let sx = -12; sx <= 12; sx += 6) HULL.box(x + sx, y, 0, 0.8, 12.5, 18.5, P.hull2);
      HULL.box(x, y - 6.1, 0, 20, 0.3, 10, P.warn, HK.mark); HULL.box(x + 14, y, 9.1, 3, 5, 0.3, P.hot, HK.glow); HULL.box(x + 14, y, -9.1, 3, 5, 0.3, P.hot, HK.glow);
    } else {
      HULL.box(x, y, 0, 30, 11, 16, P.hull2); HULL.box(x, y, 0, 30.4, 1.4, 16.4, P.accent, HK.mark);
      for (const z of [-8.1, 8.1]) for (const yy of [-3, 3]) for (let sx = -12; sx <= 12; sx += 3) HULL.box(x + sx, y + yy, z, 1.3, 0.8, 0.2, P.lamp, HK.glow);
      HULL.box(x, y - 5.7, 0, 26, 0.3, 12, P.plate);
    }
    const m = M.mesh = HULL.mesh(hullMaterial(F.S.U)); m.castShadow = m.receiveShadow = true; m.name = 'module ' + k; g.add(m);
  }
};
const _ga = new V3();
