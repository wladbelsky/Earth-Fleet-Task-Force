'use strict';
/* ===== The work at a place, seen: the flagship's boats, the group's own ships on errands, and who else is there =====
   Purely for the eye — nothing here changes the game (js/sim.js); it shows what the game says goes on (`opAt`).

   **The boats** live on the flagship and are seen there: the two shuttles stand on the flight deck's pads, the two tugs
   lie at the mooring arms of her starboard side, the three drones are in the hangar (hidden; they come out of its door).
   Parked, a boat is the flagship's child and turns with her. In orbit they fly sorties by what the place is:
   - `mine` (rocks): the drones cut — a hot spot on a rock's skin under the drone, a thin beam now and then — and go
     between the rocks, the mining ship and the hangar; the tugs bring sealed pods from the worked asteroid;
   - `supply` (a station): tugs bring stores from the station to the flagship or first to an escort; shuttles go
     between the station, the ships and the flagship;
   - anything else: a shuttle goes the round of the ships now and then, a drone flies out on picket. At the raiders'
     rocks nobody is out (stage 6).
   A boat flies as the ships do, only quicker: a burn, a turn end for end at the middle, a burn to stop; **its reaction
   jets fire as it starts and stops a turn** (`jets`: the group's jet mesh's twin). Its way is a cubic that leaves a
   deck, an arm, a hull, a rock straight out and comes in straight on (`path`), pushed aside from a ship in its middle.

   **The group's own ships go on errands** (the user, 2026-12-14: "the other ships should take part too — the mining ship
   flying to the asteroid"): a ship leaves her slot (`sh.slot` is moved; `sh.work` tells js/fleet.js where to point and
   when to burn — she turns on her jets as ever), flies there with a coast for the flip, and comes back.
   - the **mining ship** goes to a rock beside the claim, her cage towards it, and lies there while there is ore to take;
   - the **tanker** goes alongside the station while the group resupplies; the **flagship** docks at the station's pier, where it has one;
   - now and then an **escort comes alongside the flagship's port gangways** (off her beam first, then sideways in),
     lies there a few minutes and goes back to her place.
   **Who else is there**, by the missions held at this place: a *convoy* — two of the Consortium's haulers come in and
   lie off the station until it is done, then leave; an *inspection* — a dark hull adrift, tumbling, and the shuttles
   go across to it. They hang in the place's own frame (`root`) and stay behind when the group leaves.

   **Leaving**: the boats run for home (twelve seconds, whatever burn it takes); the game recalls the ships on errands
   in the dark between two shots (`recall(true)`, js/sim.js), and whatever is still out when the drives light is taken
   as back. **The ships on errands fly back first** (`callIn`: the leg she is on is finished, the rest dropped but the way back, flown briskly); only then does the group turn to leave. `?boats=0`: none of this. `?scene=convoy|inspect`: that scene without its mission (sheets, tests). */
const WORK = {
  craft: [],
  guests: [],
  drifter: null,
  root: null,
  rootLoc: null,
  seq: -1,
  A: 2.0,
  T: 0,
  launches: 0,
  errands: 0,
  force: null,
  jets: null,
  cap: 0,
  nextDock: 50,
  flagDock: 35,
  flag: null,
  minerRock: null,
  op: null,
  NOZ: [
    [1.45, 0.5, 0, 1, 0, 0],
    [-1.45, 0.5, 0, -1, 0, 0],
    [0, 0.5, 1.45, 0, 0, 1],
    [0, 0.5, -1.45, 0, 0, -1],
    [0, 1.6, 0, 0, 1, 0]
  ],
  /* the hull's mesh of a built ship, and how far it reaches where: z and y of every vertex with x in [x0, x1] and |y| under ymax */
  /* the flagship coming in to the station's pier, or the tanker coming alongside, not there yet: the interface says DOCKING (the user, 2026-12-16) */
  docking() {
    for (const sh of FLEET.ships) {
      const W = sh.work;
      if (W && !W.docked && !W.called && W.moves.concat(W.m || []).some(m => m.dockAt)) return true;
    }
    return false;
  },
  span(S, x0, x1, ymax) {
    let m = null;
    for (const o of S.group.children)
      if (
        o.isMesh &&
        !o.isInstancedMesh &&
        o.geometry &&
        o.geometry.attributes.position &&
        (!m || o.geometry.attributes.position.count > m.geometry.attributes.position.count)
      )
        m = o;
    const out = { z0: 0, z1: 0, y0: 0, y1: 0, n: 0 };
    if (!m) return out;
    const a = m.geometry.attributes.position.array;
    for (let i = 0; i < a.length; i += 3) {
      const x = a[i],
        y = a[i + 1],
        z = a[i + 2];
      if (x < x0 || x > x1 || Math.abs(y) > ymax) continue;
      if (z < out.z0) out.z0 = z;
      if (z > out.z1) out.z1 = z;
      if (y < out.y0) out.y0 = y;
      if (y > out.y1) out.y1 = y;
      out.n++;
    }
    return out;
  },
  init() {
    if (!FLEET.ships.length || FLEET.ships[0].key !== 'flagship') return; // the boats are the flagship's
    const F = (this.flag = FLEET.ships[0]),
      arm = x => this.span(F.S, x - 3.4, x + 3.4, 8);
    let n = 0;
    this.gangZ = -Math.min(arm(100).z0, arm(46).z0); // how far the port gangways reach
    for (const sh of FLEET.ships) {
      sh.slot0 = sh.slot.clone();
      sh.work = null;
    }
    for (const [key, k] of [
      ['shuttle', 2],
      ['tug', 2],
      ['drone', 3]
    ])
      for (let j = 0; j < k; j++) {
        const S = buildShip(key),
          all = this.span(S, -1e9, 1e9, 1e9),
          c = {
            key,
            S,
            i: n++,
            j,
            pos: new V3(),
            q: new THREE.Quaternion(),
            q1: new THREE.Quaternion(),
            out: false,
            leg: null,
            hold: 0,
            stops: [],
            wait: 8 + n * 7 + Math.random() * 12,
            rush: false,
            load: false,
            cut: null,
            drive: 0,
            A: this.A * (key === 'drone' ? 1.5 : 1),
            TURN: 1.5,
            coast: 0,
            jet: new V3(),
            w: new V3(),
            jets: []
          };
        /* where she lies aboard (the flagship's own frame, her middle): a pad on the flight deck; a mooring arm to starboard; the hangar's door */
        c.park =
          key === 'shuttle'
            ? { p: new V3([107, 73][j], 16.8 - all.y0, 0), n: new V3(0, 1, 0) }
            : key === 'tug'
              ? {
                  p: new V3([120, 26][j], 0, arm([120, 26][j]).z1 + Math.max(all.z1, -all.z0) + 0.6),
                  n: new V3(0, 0, 1)
                }
              : { p: new V3(54, 21.5, (j - 1) * 5), n: new V3(0.45, 0.9, 0).normalize() };
        if (key === 'tug') {
          // what a tug pushes: a sealed pod on its collar
          const P = FLEET_PAL,
            x = S.cx + S.len / 2 + 5.2;
          HULL.open(70 + j);
          HULL.box(x, 0, 0, 9.6, 5.2, 5.2, P.hull2);
          for (const s of [-1, 1]) {
            HULL.box(x + s * 4.4, 0, 0, 0.5, 5.6, 5.6, P.warn, HK.mark);
            HULL.box(x, s * 2.65, 0, 8.2, 0.12, 4.4, P.plate);
            HULL.box(x, 0, s * 2.65, 8.2, 4.4, 0.12, P.plate);
          }
          HULL.box(x - 5.0, 0, 0, 0.5, 2.6, 2.6, P.metal, HK.metal);
          c.pod = HULL.mesh(hullMaterial(S.U));
          c.pod.castShadow = c.pod.receiveShadow = true;
          c.pod.visible = false;
          S.group.add(c.pod);
        }
        if (key === 'drone') {
          c.spark = new THREE.Sprite(
            glowBlend(
              new THREE.SpriteMaterial({
                map: TEX.glow,
                color: new THREE.Color(1.0, 0.62, 0.3).multiplyScalar(2.4),
                depthWrite: false,
                transparent: true
              })
            )
          );
          c.spark.visible = false;
          LOCAL.add(c.spark);
          /* the cutting beam, seen by the dust it lights: a thin line from the drone to the spot */
          const bg = new THREE.CylinderGeometry(0.22, 0.22, 1, 6, 1, true);
          bg.rotateZ(-Math.PI / 2);
          bg.translate(0.5, 0, 0);
          const bm = glowBlend(new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false }));
          bm.colorNode = THREE.TSL.vec4(1.6, 0.7, 0.3, 1);
          c.beam = new THREE.Mesh(bg, bm);
          c.beam.visible = false;
          c.beam.frustumCulled = false;
          LOCAL.add(c.beam);
        }
        /* her reaction jets: where each nozzle is from her middle, the way it blows, the turn it gives (as js/fleet.js) */
        let top = 1e-6;
        const mid = new V3(S.cx, 0, 0);
        for (const M of S.rcs || []) {
          const kk = M.getMaxScaleOnAxis();
          for (const z of this.NOZ) {
            const p = new V3(z[0], z[1], z[2]).applyMatrix4(M),
              d = new V3(z[3], z[4], z[5]).transformDirection(M),
              tq = new V3().subVectors(p, mid).cross(d).negate();
            top = Math.max(top, tq.length());
            c.jets.push({ p: p.sub(mid), d, k: kk, tq, lvl: 0 });
          }
        }
        for (const z of c.jets) z.tq.multiplyScalar(1 / top);
        this.cap += c.jets.length;
        this.craft.push(c);
        this.aboard(c);
        c.wait = 8 + n * 7 + Math.random() * 12;
      }
    if (this.cap && FLEET.jets) {
      this.jets = new THREE.InstancedMesh(FLEET.jets.geometry, FLEET.jets.material, this.cap);
      this.jets.count = 0;
      this.jets.frustumCulled = false;
      this.jets.renderOrder = 9;
      this.jets.name = 'boat jets';
      LOCAL.add(this.jets);
    }
    for (const c of this.craft) {
      const P = c.S.plumes && c.S.plumes[0],
        cn = P && P.children.map(o => o.geometry.parameters);
      c.plL = cn ? Math.max(...cn.map(q => q.height)) : 1;
    }
    this.root = new THREE.Group();
    this.root.name = 'guests';
    nearScene.add(this.root);
    /* the lifters' glows (stage 24): a drive seen from afar coming up out of the air, a heat shield glowing as she goes into it */
    this.glows = [0, 1].map(() => {
      const g = new THREE.Sprite(
        glowBlend(
          new THREE.SpriteMaterial({
            map: TEX.glow,
            color: new THREE.Color(1, 1, 1),
            depthWrite: false,
            transparent: true
          })
        )
      );
      g.visible = false;
      g.user = null;
      this.root.add(g);
      return g;
    });
  },
  /* ---- places a boat goes to: { p: where its middle stops, n: the way it leaves and comes in } (the group's frame) ---- */
  home(c) {
    const g = this.flag.S.group;
    return {
      p: c.park.p.clone().applyQuaternion(g.quaternion).add(g.position),
      n: c.park.n.clone().applyQuaternion(g.quaternion),
      home: true,
      hold: 0
    };
  },
  ship(j) {
    const sh = FLEET.ships[j];
    if (!sh || !j || sh.work) return null; // not one that is away on an errand
    const hy = clamp(sh.S.len * 0.11, 10, 40) + 14,
      up = j % 2 ? -1 : 1;
    return { p: new V3((Math.random() - 0.5) * sh.S.len * 0.4, up * hy, 0).add(sh.slot), n: new V3(0, up, 0) };
  },
  anyShip() {
    return this.ship(1 + Math.floor(Math.random() * (FLEET.ships.length - 1)));
  },
  /* beside what stands at the place: off its long axis on the group's side, clear of everything it has (its box, measured once); off: how far clear; u: where along it */
  station(off, u, back, side) {
    // back: on its far side from the group (the haulers: out of the group's way); side: on that side (a spaceport's haulers: its space side, +Y)
    const it = SETS.loc === NAV.loc && SETS.list[0];
    if (!it || !it.S) return null;
    if (!it.box) {
      const g = it.S.group,
        inv = new THREE.Matrix4(),
        b = new THREE.Box3(),
        bb = new THREE.Box3();
      g.updateWorldMatrix(true, true);
      inv.copy(g.matrixWorld).invert();
      g.traverse(o => {
        if (!o.isMesh || o.isInstancedMesh || !o.geometry) return;
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
        b.union(bb.copy(o.geometry.boundingBox).applyMatrix4(_wm.multiplyMatrices(inv, o.matrixWorld)));
      });
      it.box = b;
    }
    const b = it.box,
      d = new V3(0, -it.p.y, -it.p.z);
    if (d.lengthSq() < 1) d.set(0, 1, 0);
    d.normalize();
    const ext = Math.abs(d.y) * Math.max(-b.min.y, b.max.y) + Math.abs(d.z) * Math.max(-b.min.z, b.max.z),
      x = lerp(b.min.x, b.max.x, u == null ? 0.3 + 0.4 * Math.random() : u);
    if (side) d.copy(side);
    else if (back) d.negate();
    return { p: new V3(x, 0, 0).addScaledVector(d, ext + (off || 35)).add(it.p), n: d, long: b.max.x - b.min.x };
  },
  /* by a frame of the outpost going up: a point off it on the group's side (not through the station), her bow to be turned on it (`fit`);
     with no frame (mended): off the hull, as `station` */
  frameAt(off) {
    const it = SETS.loc === NAV.loc && SETS.list[0];
    if (!it || !it.S) return null;
    const F = it.S.frames || [];
    if (!F.length) {
      const s = this.station(off);
      return s && Object.assign(s, { fit: s.p.clone().addScaledVector(s.n, -off) });
    }
    const [x0, len] = F[Math.floor(Math.random() * F.length)],
      d = new V3(0, -it.p.y, -it.p.z);
    if (d.lengthSq() < 1) d.set(0, 1, 0);
    d.normalize().applyAxisAngle(_wX, (Math.random() - 0.5) * 2.4);
    const fit = new V3(x0 + len * (0.12 + 0.76 * Math.random()), 0, 0)
      .addScaledVector(d, ((it.S.plan && it.S.plan.r) || 9) * 1.15)
      .add(it.p);
    return { p: fit.clone().addScaledVector(d, off), n: d, fit };
  },
  /* off one of the rocks beside the claim (js/sets.js: the first field, a few hundred metres each); rock: which, to keep the hot spot on it */
  rocks() {
    const f = SETS.loc === NAV.loc && SETS.fields && SETS.fields[0];
    if (!(f && f.list.length)) return null;
    return this.defRock && !this.scene('deflect') ? f.list.filter(r => r !== this.defRock) : f.list; // (the rock turned aside is gone from the work: the review, 2026-12-16)
  },
  rock(it, off) {
    const L = this.rocks();
    if (!L) return null;
    it = it || L[Math.floor(Math.random() * L.length)];
    const d = it.p.clone().negate().normalize();
    return { p: it.p.clone().addScaledVector(d, Math.max(it.s.x, it.s.y, it.s.z) + (off || 22)), n: d, rock: it };
  },
  picket() {
    const z = Math.random() * 2 - 1,
      a = Math.random() * TAU,
      s = Math.sqrt(1 - z * z),
      d = new V3(s * Math.cos(a), z * 0.6, s * Math.sin(a)).normalize();
    return { p: d.clone().multiplyScalar(FLEET.R + 500 + Math.random() * 700), n: d.clone().negate() };
  },
  /* how near the group's middle the straight way from a to b comes */
  offPath(a, b) {
    const d = _wo.subVectors(b, a),
      L2 = d.lengthSq(),
      t = L2 > 0 ? clamp(-a.dot(d) / L2, 0, 1) : 0;
    return _wo.multiplyScalar(t).add(a).length();
  },
  prowl() {
    const p = this.picket(),
      pass = typeof BATTLE !== 'undefined' && BATTLE.on && Math.random() < 0.5;
    p.p.setLength(
      pass
        ? Math.random() < 0.25
          ? FLEET.R * 0.5 + 250 + Math.random() * 350
          : FLEET.R + 700 + Math.random() * 800
        : FLEET.R + 2600 + Math.random() * 2000
    );
    return p;
  }, // (the user, 2026-12-17: within a kilometre was too near for space) — 3.5–5.5 km off, a pass 1.6–2.4 km; one pass in four right through the formation (the user: now and then close in)   // in a fight: a pass close by, every other time   // where a raider hangs about: well off the group
  /* above the mining ship where she lies at her rock; beside the hull adrift */
  miner() {
    const sh = FLEET.ships.find(s => s.key === 'miner' && s.work && s.work.stage === 'hold');
    return sh ? { p: sh.slot.clone().add(_wa.set(0, 46, 0)), n: new V3(0, 1, 0) } : null;
  },
  insp() {
    return this.scene('board') ? 'board' : this.scene('lane') || this.scene('hvboard') ? 'lane' : null;
  }, // an inspection held here (the plot shows the haulers)
  called() {
    return this.guests.find(c => c.call && !c.gone) || null;
  }, // the command's tanker called (the plot shows her way in: the user, 2026-12-15)
  callSay(c = this.called()) {
    return !c ? null : !c.stops.length ? 'CASTING OFF' : c.leg ? 'ON HER WAY IN' : 'ALONGSIDE';
  },
  job(type) {
    if (!(SIM.on && SIM.S)) return null;
    const S = SIM.S;
    return (
      S.jobs.find(m => m.type === type && m.leg === 1) ||
      S.jobs.find(m => m.type === type && (m.to === NAV.loc || (S.dest && m.to === S.dest))) ||
      null
    );
  }, // (one on its second leg — its haulers, its tow, fly with the group wherever it is; else the one of this place or of where the group is bound — not another of its kind elsewhere: the review, 2026-12-16)
  // the escort's haulers: their places in the group's own frame, clear of the formation and of the plumes astern
  ESCORT: [new V3(150, 320, 980), new V3(-250, -300, -980), new V3(-700, 380, 120)],
  rogue() {
    return this.guests.find(c => c.rogue === 'fire' && !c.dead && !c.gone) || null;
  }, // a hauler that fired when boarded (stage 16)
  wreck() {
    const D = this.drifter;
    if (!D) return null;
    const n = D.p.clone().negate().normalize();
    return { p: D.p.clone().addScaledVector(n, D.R * 0.3 + 26), n };
  },
  /* what goes on here, for the eye (the game's `op`; a full hold or full tanks: nothing more to do) */
  opAt(loc) {
    let op = SIM.op(loc);
    const S = SIM.on && SIM.S,
      L = LOCATIONS[loc];
    if (S && op === 'mine' && (!(L.rich > 0) || S.ore >= SIM.HOLD || (L.raid && S.ammo <= 0))) op = 'idle';
    if (S && op === 'supply' && S.fuel > 99.5 && S.ammo > 99.5 && S.spares > 99.5) op = 'idle';
    return op;
  },
  /* a mission of this type is held at this place (or the scene is asked for: ?scene=) */
  scene(type) {
    return (
      this.force === type ||
      !!(SIM.on && SIM.S && !SIM.S.dest && SIM.S.jobs.some(m => m.type === type && m.to === NAV.loc))
    );
  },
  /* a boat's next sortie: its stops (the last is home), or null and how long to wait before asking again */
  sortie(c, op) {
    const k = c.key,
      st = (s, hold, o) => s && Object.assign(s, { hold }, o),
      R = (a, b) => a + Math.random() * (b - a);
    let stops = null;
    const bd =
      k === 'shuttle' &&
      this.guests.find(
        c =>
          c.role === 'insp' &&
          !c.leg &&
          c.hold > 1e8 &&
          !c.stops.length &&
          c.rogue !== 'run' &&
          c.rogue !== 'fire' &&
          !c.boarded &&
          !c.dead
      );
    if (bd) {
      bd.boarded = true;
      const n = bd.pos.clone().negate().normalize();
      stops = [st({ p: bd.pos.clone().addScaledVector(n, bd.S.R * 0.3 + 24), n }, R(40, 60), { board: bd })];
    } // alongside a hauler lying to: the boarding party (stage 16)
    else if (this.scene('recorder') && (k === 'shuttle' || (k === 'drone' && Math.random() < 0.5))) {
      /* **a flight recorder** (stage 26): a boat goes down towards the clouds, kilometres below the group, to the recorder's beacon, and
         lies there while it is taken; a drone with her now and then */
      if (!this.recP)
        this.recP = new V3((Math.random() - 0.5) * 1600, -(2800 + Math.random() * 800), (Math.random() - 0.5) * 1600);
      const p = this.recP.clone().add(new V3(k === 'drone' ? 60 : 0, 30, k === 'drone' ? 40 : 0));
      stops = [st({ p, n: new V3(0, 1, 0) }, k === 'drone' ? R(30, 50) : R(40, 60), { dive: k === 'shuttle' })];
    } else if (this.drifter && k === 'shuttle' && (this.drifter.distress || Math.random() < 0.8))
      stops = [st(this.wreck(), R(40, 70), { wreck: true })]; // across to the hull adrift (a distress call: every time — her crew is the mission)
    else if (k === 'drone' && this.defRock && this.scene('deflect')) {
      // thrusters on the rock to be turned aside: on its near face, spread over it, a long while
      const it = this.defRock,
        r = Math.max(it.s.x, it.s.y, it.s.z),
        d = it.p.clone().negate().normalize(),
        t = new V3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).cross(d).normalize();
      stops = [
        st(
          {
            p: it.p
              .clone()
              .addScaledVector(d, r * 0.85 + 6)
              .addScaledVector(t, r * 0.35),
            n: d,
            rock: it
          },
          R(200, 400),
          { push: true }
        )
      ];
    } else if (k === 'tug' && this.towed && this.towed.role === 'towed') {
      const c = this.towed,
        n = c.pos.clone().negate().normalize();
      stops = [st({ p: c.pos.clone().addScaledVector(n, c.S.R * 0.3 + 22), n }, R(60, 90))]; // the tugs at the hauler, taking her
    } else if (k === 'drone' && this.scene('survey')) {
      const s = this.picket();
      s.p.setLength(FLEET.R + 1400 + Math.random() * 1100);
      s.p.y = -Math.abs(s.p.y) - 300;
      s.n.copy(s.p).negate().normalize();
      stops = [st(s, R(60, 120), { survey: true })];
    } // a survey (the pass over the missions, 2026-12-17): the drones out far and below the group, looking at the ground, a long while
    else if (k === 'shuttle' && (this.scene('ferry') || this.scene('evac')))
      stops = [st(this.station(), R(25, 45))]; // passengers, or a station's crew, by the shuttles
    else if (op === 'build' || op === 'mend') {
      const fr = () => this.frameAt(k === 'tug' ? c.S.len / 2 + 13 : 26);
      stops =
        k === 'tug'
          ? [st(fr(), R(25, 45), { carry: true }), Math.random() < 0.5 && st(fr(), R(14, 26))]
          : k === 'drone' && Math.random() < 0.6
            ? [st(fr(), R(20, 40))]
            : k === 'shuttle' && Math.random() < 0.3
              ? [st(this.station(), R(25, 40))]
              : null;
    } // **an outpost going up, or mended** (the user, 2026-12-17: the tugs round it, as if they built it): a section on a tug's collar to a frame, held there while it is fitted; the drones looking it over
    else if (op === 'mine')
      stops =
        k === 'drone'
          ? [
              st(this.rock(Math.random() < 0.6 ? this.minerRock : null), R(40, 85), { cut: true }),
              Math.random() < 0.6 && (st(this.miner(), R(8, 14)) || st(this.rock(), R(30, 60), { cut: true }))
            ]
          : k === 'tug'
            ? [st(this.station(), R(12, 20), { load: true })]
            : Math.random() < 0.35
              ? [st(this.station(), R(25, 40))]
              : null;
    else if (op === 'supply')
      stops =
        k === 'tug'
          ? [
              st(this.station(), R(12, 20), { load: true }),
              (this.alt = (this.alt || 0) + 1) % 2 === 0 && st(this.anyShip(), R(10, 16), { load: false })
            ]
          : k === 'shuttle'
            ? [st(this.station(), R(20, 35)), (this.alt = (this.alt || 0) + 1) % 5 < 3 && st(this.anyShip(), R(12, 20))]
            : null; // every other tug and three shuttles in five on to an escort (in turn, not by chance: a round could send none)
    else if (op !== 'strike')
      stops =
        k === 'shuttle' && Math.random() < 0.5
          ? [st(this.anyShip(), R(12, 20)), st(this.anyShip(), R(12, 20))]
          : k === 'drone' && Math.random() < 0.5
            ? [st(this.picket(), R(10, 25))]
            : null;
    stops = stops && stops.filter(Boolean);
    if (!stops || !stops.length) {
      c.wait = R(25, 70);
      return null;
    }
    stops.push(this.home(c));
    return stops;
  },
  /* ---- a way from p0 to p3: a cubic that leaves along n0 and comes in along n3 (handles up to hmax long), pushed aside from a ship of the
     group in its middle (not: the one that flies it). a: m/s²; coast: s between the two burns (the turn end for end of something slow) ---- */
  path(p0, n0, p3, n3, a, coast, hmax, self, nopush) {
    const d = p0.distanceTo(p3),
      h = Math.min(d * 0.35, hmax == null ? 160 : hmax),
      p1 = p0.clone().addScaledVector(n0, h),
      p2 = p3.clone().addScaledVector(n3, h),
      L = { p0, p1, p2, p3, a, c: coast || 0, t: 0, tab: [0] };
    this.bez(L, 0.5, _wa);
    if (!nopush)
      for (const sh of FLEET.ships) {
        if (sh === self) continue;
        const need = sh.S.R * 0.55 + 40 + (self ? self.S.R * 0.5 : 0),
          dd = _wb.subVectors(_wa, sh.slot).length();
        if (dd < need) {
          if (dd < 1) _wb.set(0, 1, 0);
          _wb.normalize().multiplyScalar((need - dd) * 1.6);
          p1.add(_wb);
          p2.add(_wb);
        }
      }
    let len = 0;
    this.bez(L, 0, _wa);
    for (let i = 1; i <= 32; i++) {
      this.bez(L, i / 32, _wb);
      len += _wb.distanceTo(_wa);
      L.tab.push(len);
      _wa.copy(_wb);
    }
    L.len = Math.max(len, 0.5);
    L.tm = (-L.c + Math.sqrt(L.c * L.c + (4 * L.len) / a)) / 2;
    L.T = 2 * L.tm + L.c;
    return L;
  },
  fly(c, to, a, n0) {
    /* no two boats to one place (the user, 2026-12-17: two shuttles to the same spot by a hull adrift went through each other): a place
       another of them is bound for or lies at is moved aside, across the way in, and again the other way if that too is taken */
    if (!to.home && !c.guest) {
      const p0 = to.p;
      for (let k = 0; k < 4; k++) {
        const o = this.craft.find(o => o !== c && o.out && (o.leg ? o.leg.to.p : o.pos).distanceTo(to.p) < 45);
        if (!o) break;
        _wa.crossVectors(to.n, Math.abs(to.n.y) < 0.9 ? _wY : _wX).normalize();
        to.p = p0.clone().addScaledVector(_wa, (k % 2 ? -1 : 1) * 60 * (1 + (k >> 1)));
      }
    }
    const L = this.path(c.pos.clone(), n0, to.p, to.n, a, c.coast);
    L.to = to;
    c.leg = L;
    return L;
  },
  bez(L, u, out) {
    const v = 1 - u;
    return out
      .set(0, 0, 0)
      .addScaledVector(L.p0, v * v * v)
      .addScaledVector(L.p1, 3 * v * v * u)
      .addScaledVector(L.p2, 3 * v * u * u)
      .addScaledVector(L.p3, u * u * u);
  },
  /* **a heavy turns her deck to what she fights** (the review's test, 2026-12-16: a hulk with our ships under her keel fired twice in two
     minutes — her guns stand on her back): the attitude `q` she is to take rolled about her own length, her back towards her target; her
     course and her burn are as they were */
  deck(c, q) {
    if (!c.heavy || c.dead || !c.aimL) return q;
    _dkX.set(1, 0, 0).applyQuaternion(q);
    _dkT.subVectors(c.aimL, c.pos);
    _dkT.addScaledVector(_dkX, -_dkT.dot(_dkX));
    if (_dkT.lengthSq() < 1) return q;
    _dkT.normalize();
    return q.setFromRotationMatrix(_dkM.makeBasis(_dkX, _dkT, _dkZ.crossVectors(_dkX, _dkT)));
  },
  tan(L, u, out) {
    const v = 1 - u;
    out
      .set(0, 0, 0)
      .addScaledVector(L.p0, -3 * v * v)
      .addScaledVector(L.p1, 3 * v * v - 6 * v * u)
      .addScaledVector(L.p2, 6 * v * u - 3 * u * u)
      .addScaledVector(L.p3, 3 * u * u);
    return out.lengthSq() > 1e-9
      ? out.normalize()
      : out.subVectors(L.p3, L.p0).lengthSq() > 1e-9
        ? out.normalize()
        : out.set(1, 0, 0);
  },
  /* the share of the curve at s metres along it */
  uAt(L, s) {
    const t = L.tab;
    let i = 1;
    while (i < 32 && t[i] < s) i++;
    const a = t[i - 1],
      b = t[i];
    return (i - 1 + (b > a ? clamp((s - a) / (b - a), 0, 1) : 0)) / 32;
  },
  /* how far along its way, m: the burn, the coast, the burn's mirror */
  dist(L) {
    const t = clamp(L.t, 0, L.T),
      m = L.tm;
    return t < m
      ? (L.a * t * t) / 2
      : t < m + L.c
        ? (L.a * m * m) / 2 + L.a * m * (t - m)
        : L.len - (L.a * (L.T - t) * (L.T - t)) / 2;
  },
  /* a boat back where she lies aboard: the flagship's child again */
  aboard(c) {
    if (c.guest) {
      c.gone = true;
      if (this.keepShip(c)) return;
      if (c.S.group.parent) c.S.dispose();
      return;
    }
    c.out = false;
    c.leg = null;
    c.stops = [];
    c.rush = false;
    c.load = false;
    c.cut = null;
    c.fit = null;
    c.atD = false;
    c.drive = 0;
    c.w.set(0, 0, 0);
    c.jet.set(0, 0, 0);
    for (const z of c.jets) z.lvl = 0;
    if (c.pod) c.pod.visible = false;
    if (c.spark) c.spark.visible = c.beam.visible = false;
    c.wait =
      c.key === 'tug' && (this.op === 'build' || this.op === 'mend') ? 3 + Math.random() * 9 : 20 + Math.random() * 60; // (the tugs at an outpost going up: out again soon)
    const g = c.S.group;
    this.flag.S.group.add(g);
    g.quaternion.identity();
    g.position.copy(c.park.p).x -= c.S.cx;
    g.visible = c.key !== 'drone' && !c.towHid; // (a tug with a hauler in tow is with her, not aboard)
  },
  /* everything back at once: the boats aboard; with ships: those on errands in their slots too (the group was put somewhere else; the game, in the dark before it leaves) */
  recall(ships, boatsFly) {
    // boatsFly: the boats are left to run home themselves
    if (!boatsFly) for (const c of this.craft) if (c.out && !c.guest) this.aboard(c);
    if (ships)
      for (const sh of FLEET.ships)
        if (sh.work) {
          sh.work = null;
          sh.slot.copy(sh.slot0);
        }
  },
  /* **the heavier enemy of a tier** (plan item 19, part one; SIM.THREATS): beside the skiffs, ●● a hulk, ●●● a hulk and a captured frigate or
     destroyer, ●●●● a captured destroyer or cruiser and the raiders' flagship. Each [key or keys to pick from]; `HEAVY_K` her toughness on the
     screen, her pace and her turn. They hang farther off than the skiffs and come about slowly; their own guns train and fire (js/battle.js) */
  HEAVY: {
    1: [],
    2: [['hulk', 'hulk', 'minelayer']],
    3: [
      ['hulk', 'minelayer'],
      ['rfrigate', 'rdestroyer']
    ],
    4: [['rdestroyer', 'rcruiser'], ['rflag']]
  },
  /* whose the hauler with contraband must be: the sheets' ask (`contraWho`), the game's (`SIM.contraWho`, null — nobody's in particular), or
     none (the scene alone: whoever lies there) */
  contraWant() {
    if (this.contraWho) return this.contraWho;
    return SIM.on && SIM.contra ? SIM.contraWho || 'civil' : null;
  },

  /* (plan item 19, part three) the factions' own: a fight's skiffs and heavies by whose they are */
  FOE: {
    raiders: ['skiff', RAIDER_PAL, null],
    covenant: ['guardship', COVENANT_PAL, { A: 0.5, TURN: 0.25, coast: Math.PI / 0.25 + 2, tough: 170 }],
    consortium: ['cutter', CONSORTIUM_PAL, { A: 1.4, TURN: 0.5, coast: 0, tough: 80 }]
  },
  HEAVY_F: {
    covenant: { 1: [], 2: [], 3: [['monitor']], 4: [['monitor'], ['citadel']] },
    consortium: { 1: [], 2: [['warden']], 3: [['warden'], ['warden']], 4: [['warden'], ['warden'], ['warden']] }
  },
  HEAVY_K: {
    monitor: [420, 0.4, 0.15],
    citadel: [800, 0.35, 0.12],
    warden: [300, 0.9, 0.3],
    hulk: [150, 1.0, 0.3],
    minelayer: [160, 0.9, 0.3], // (stage 25: she lays mines, js/battle.js)
    rfrigate: [230, 0.9, 0.3],
    rdestroyer: [330, 0.8, 0.25],
    rcruiser: [480, 0.6, 0.2],
    rflag: [700, 0.5, 0.15]
  },
  heavy(key, p, role, local) {
    const K = this.HEAVY_K[key],
      s = this.guest(key, key === 'hulk' ? RAIDER_PAL : {}, p); // (the captured, the monitor, the warden carry their own palettes)
    if (local) LOCAL.add(s.S.group);
    Object.assign(s, {
      role,
      prowler: true,
      heavy: true,
      tough: K[0],
      A: K[1],
      TURN: K[2],
      coast: Math.PI / K[2] + 2,
      hold: 2 + Math.random() * 4
    });
    this.arm(s.S, key);
    this.guests.push(s);
    return s;
  },
  heavies(tier, role, local, r, fac) {
    const out = [],
      H = (fac && this.HEAVY_F[fac]) || this.HEAVY;
    (H[tier] || []).forEach((g, i) => {
      const p = this.prowl().p;
      p.setLength((r || FLEET.R + 5600) + i * 700);
      out.push(this.heavy(g.find(k => this.spares.has(k)) || g[Math.floor(Math.random() * g.length)], p, role, local));
    });
    // told to the radio: the greatest of them (the last)
    const big = out[out.length - 1];
    if (big && role === 'raid')
      BATTLE.note('heavy', {
        wait: 1.5,
        see: big,
        sub: ['rfrigate', 'rdestroyer', 'rcruiser'].includes(big.key)
          ? 'warship'
          : big.key === 'minelayer'
            ? 'hulk'
            : big.key
      });
    return out;
  },
  /* an ambush on a flight (js/battle.js): n skiffs that fly with the group — in its own frame — until they are beaten off or break away */
  ambush(n, tier) {
    this.heavies(tier || 1, 'ambush', true, FLEET.R + 6500);
    for (let i = 0; i < n; i++) {
      const p = this.prowl().p;
      p.setLength(FLEET.R + 5500 + i * 500);
      const s = this.guest('skiff', RAIDER_PAL, p);
      LOCAL.add(s.S.group);
      Object.assign(s, { role: 'ambush', prowler: true, A: 2.4, TURN: 0.8, coast: 0, hold: i * 2.5 });
      this.guests.push(s);
    }
  },
  // an interception (stage 16, part three): the raiders' ship — a hulk — and a skiff with her, met under the burn in the group's own frame
  intercept(tier) {
    const t = tier || 2,
      ship = t >= 4 ? 'rcruiser' : t === 3 ? (Math.random() < 0.5 ? 'rfrigate' : 'rdestroyer') : 'hulk',
      K = this.HEAVY_K[ship];
    [[ship, 0, K[1], K[2], K[0]]]
      .concat(t >= 2 ? [['skiff', 600, 2.4, 0.8, 0]] : [])
      .concat(t >= 4 ? [['rdestroyer', 900, 0.8, 0.25, 330]] : [])
      .forEach(([key, off, A, TURN, tough]) => {
        const p = new V3(1, (Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.8)
            .normalize()
            .multiplyScalar(FLEET.R + 4200 + off),
          s = this.guest(key, key[0] === 'r' ? {} : RAIDER_PAL, p);
        LOCAL.add(s.S.group);
        Object.assign(
          s,
          { role: 'icp', prowler: true, A, TURN, coast: key === 'skiff' ? 0 : Math.PI / TURN + 2, hold: off ? 3 : 0 },
          tough ? { tough, heavy: true } : null
        );
        this.guests.push(s);
      });
  },
  // its fight over: the ship, if she still stands, is disabled (the game has her caught); the skiff breaks away
  interceptOff() {
    for (const c of this.guests)
      if (c.role === 'icp' && !c.dead && !c.gone) {
        if (c.heavy) BATTLE.down(c);
        else {
          c.prowler = false;
          c.leg = null;
          c.hold = 0;
          c.stops = [{ p: c.pos.clone().setLength(FLEET.R + 9000), n: new V3(), hold: 0, home: true }];
        }
      }
  },
  ambushOff() {
    for (const c of this.guests)
      if (c.role === 'ambush' && !c.dead && !c.gone) {
        c.prowler = false;
        c.leg = null;
        c.hold = 0;
        c.stops = [{ p: c.pos.clone().setLength(FLEET.R + 9000), n: new V3(), hold: 0, home: true }];
      }
  },
  busy() {
    return FLEET.ships.some(sh => sh.work);
  },
  /* the group is to leave: every ship away finishes the leg she is on, does not lie where she was going, and flies back — briskly — to her place (only the way back is kept of her errand) */
  callIn() {
    for (const sh of FLEET.ships) {
      const W = sh.work;
      if (W && !W.called) {
        W.called = true;
        W.moves = W.moves.filter(m => m.ret);
      }
    }
  },
  /* ---- the group's own ships on errands ---- */
  send(sh, moves) {
    const w = sh.wMax,
      al = sh.aMax;
    sh.roll = 0;
    sh.work = {
      tgt: null,
      drive: 0,
      moves,
      m: null,
      stage: '',
      t: 0,
      coast: (Math.PI <= (w * w) / al ? 2 * Math.sqrt(Math.PI / al) : Math.PI / w + w / al) / 0.88 + 3
    };
    this.errands++;
  },
  /* **found at the berth** (the user, 2026-12-17: the page closed and opened again, and they were still docking): when the page starts, a pause
     ends or the group is put somewhere (`fresh`), the flagship and the tanker that would go alongside a station are put there at once, docked */
  snapTo(sh, k) {
    const W = sh.work;
    for (let i = 0; i < k; i++) W.moves.shift();
    const M = (W.m = W.moves.shift());
    sh.slot.copy(M.to);
    W.stage = 'hold';
    W.t = 0;
    W.tgt = M.face || null;
    if (M.dockAt) W.docked = true;
    sh.q.setFromAxisAngle(_wY, M.face && M.face.x < 0 ? Math.PI : 0);
    if (sh.w) sh.w.set(0, 0, 0);
  },
  errand(op, dt) {
    const free = sh => sh.i && !sh.work && sh.slot.distanceToSquared(sh.slot0) < 1,
      back = sh => ({ to: sh.slot0.clone(), a: 0.4, hold: 0, ret: true });
    const miner = FLEET.ships.find(sh => sh.key === 'miner'),
      L = this.rocks();
    if (op === 'mine' && miner && free(miner) && L) {
      const it =
          (this.scene('deflect') && this.defRock) ||
          L.reduce((b, r) => (r.p.distanceTo(miner.slot) < b.p.distanceTo(miner.slot) ? r : b)),
        at = this.rock(it, miner.S.len / 2 + 70);
      this.minerRock = it;
      this.send(miner, [
        { to: at.p, a: 0.4, face: at.n.clone().negate(), hold: 60, until: () => this.op === 'mine' },
        back(miner)
      ]);
    }
    const tanker = FLEET.ships.find(sh => sh.key === 'tanker'),
      sit = SETS.loc === NAV.loc && SETS.list[0],
      pr = sit && sit.S && sit.S.pier,
      st =
        op === 'supply' && this.station(90, pr && sit.box && pr.x < (sit.box.min.x + sit.box.max.x) / 2 ? 0.85 : 0.15); // at the end of the station the pier is not at
    if (st && tanker && free(tanker)) {
      const t0 = this.T;
      this.send(tanker, [
        {
          to: st.p,
          a: 0.4,
          dockAt: true,
          hold: 150 + Math.random() * 120,
          until: () => this.op === 'supply' && this.T - t0 < 900
        },
        back(tanker)
      ]);
      if (this.fresh) this.snapTo(tanker, 0);
    }
    // an evacuation (stage 16, part two): two escorts alongside the station, at its airlocks, for as long as it goes on
    if (this.scene('evac') && sit)
      for (const sh of FLEET.ships.filter(s => ['corvette', 'frigate'].includes(s.key) && free(s)).slice(0, 2)) {
        const at = this.station(70 + sh.S.R * 0.6, Math.random());
        if (at)
          this.send(sh, [
            { to: at.p, a: 0.4, dockAt: true, hold: 200 + Math.random() * 200, until: () => this.scene('evac') },
            back(sh)
          ]);
      }
    // a patrol (the pass over the missions, 2026-12-17): now and then an escort goes out on a sweep of the area — two points a couple of
    // kilometres off, a while at each — and comes back
    if (this.scene('patrol') && (this.patT = (this.patT == null ? 30 : this.patT) - dt) <= 0) {
      this.patT = 200 + Math.random() * 160;
      const sh = FLEET.ships.find(s => ['corvette', 'frigate', 'destroyer'].includes(s.key) && free(s));
      if (sh) {
        const far = () => this.picket().p.setLength(FLEET.R + 1800 + Math.random() * 800);
        this.send(sh, [
          { to: far(), a: 0.4, hold: 30 + Math.random() * 30, until: () => this.scene('patrol') },
          { to: far(), a: 0.4, hold: 30 + Math.random() * 30, until: () => this.scene('patrol') },
          back(sh)
        ]);
        this.show(sh, 30);
        BATTLE.note('patrol', { wait: 2, see: sh });
      }
    }
    /* **manoeuvre in a fight** (the user, 2026-12-17: in a fight the ships stood still — "a little odd"): now and then an escort leaves the
       formation and stands out 300–700 m towards the enemy, between him and the group, fights from there a while and comes back; a ship with a
       gun in her hull keeps her bow on her target, the rest lie broadside on so every turret bears. Two out at most; the flagship, the tanker,
       the mining ship and the repair ship keep their places */
    if (
      typeof BATTLE !== 'undefined' &&
      BATTLE.on &&
      BATTLE.real() &&
      ['strike', 'raid', 'defend'].includes(BATTLE.kind) &&
      (this.manT = (this.manT == null ? 15 + Math.random() * 20 : this.manT) - dt) <= 0
    ) {
      this.manT = 40 + Math.random() * 50;
      const out = FLEET.ships.filter(s => s.work && s.work.man).length,
        sh =
          out < 2 &&
          FLEET.ships
            .filter(s => ['corvette', 'frigate', 'destroyer', 'cruiser', 'ewar', 'scout'].includes(s.key) && free(s))
            .sort(() => Math.random() - 0.5)[0],
        foes = BATTLE.foes(),
        it = SETS.loc === NAV.loc && SETS.list[0],
        en = foes.length
          ? foes.reduce((b, c) => (c.pos.length() < b.pos.length() ? c : b)).pos
          : BATTLE.kind === 'strike' && it
            ? it.p
            : null;
      if (sh && en) {
        const d = en.clone().normalize(),
          side = new V3(0, 1, 0).cross(d).normalize(),
          to = d
            .clone()
            .multiplyScalar(FLEET.R + 300 + Math.random() * 400)
            .addScaledVector(side, (Math.random() - 0.5) * 900)
            .add(new V3(0, (Math.random() - 0.5) * 300, 0)),
          rail = sh.key === 'frigate' || sh.key === 'destroyer';
        this.send(sh, [
          { to, a: 0.7, face: rail ? null : side.clone(), hold: 30 + Math.random() * 30 },
          { to: sh.slot0.clone(), a: 0.7, hold: 0, ret: true }
        ]);
        sh.work.man = true;
        if (Math.random() < 0.3) this.show(sh, 18);
      }
    }
    /* **the flagship herself docks where the station has a pier for her** (js/stations.js `stPier`; the user, 2026-12-14): off the landing first, then sideways in on
       no drive until her two port gangways touch it — turned end for end if the landing is on her starboard hand; her boats go on from where she lies */
    const F = this.flag,
      it = SETS.loc === NAV.loc && SETS.list[0],
      pier = it && it.S && it.S.pier;
    const ferry = this.scene('ferry');
    if (
      (op === 'supply' || ferry) &&
      pier &&
      !F.work &&
      F.slot.distanceToSquared(F.slot0) < 1 &&
      !FLEET.ships.some(o => o.work && o.work.dock) &&
      ((this.fresh && sit) || (this.flagDock -= dt) <= 0)
    ) {
      this.flagDock = 300 + Math.random() * 300;
      const s = it.p.z > 0 ? -1 : 1,
        h = s,
        at = new V3(it.p.x + pier.x - h * (73 - F.S.cx), it.p.y, it.p.z + s * (pier.reach + this.gangZ + 0.5)),
        off = at.clone().add(_wa.set(0, 0, s * 170)),
        face = h < 0 ? new V3(-1, 0, 0) : null,
        t0 = this.T;
      this.send(F, [
        { to: off, a: 0.3, hold: 3, face },
        {
          to: at,
          a: 0.06,
          lateral: true,
          face,
          hold: 120,
          dockAt: true,
          until: () => (this.op === 'supply' || this.scene('ferry')) && this.T - t0 < 1200
        },
        { to: off.clone(), a: 0.06, lateral: true, face, hold: 2, ret: true },
        { to: F.slot0.clone(), a: 0.3, hold: 0, ret: true }
      ]);
      F.work.berth = true;
      if (this.fresh) this.snapTo(F, 1);
      else if (typeof CAM !== 'undefined' && CAM.shot && !CAM.hold && Math.random() < 0.6)
        CAM.cue({ ship: F, dur: 45 });
    } // the director shows her coming in, most times (the user, 2026-12-16)
    if (op && !F.work && (this.nextDock -= dt) <= 0) {
      this.nextDock = 240 + Math.random() * 300; // an escort alongside the flagship's port gangways: off her beam, sideways in, a while there, out and back
      const C = FLEET.ships.filter(
          sh =>
            free(sh) &&
            ['corvette', 'frigate', 'destroyer'].includes(sh.key) &&
            !FLEET.ships.some(o => o.work && o.work.dock)
        ),
        sh = C[Math.floor(Math.random() * C.length)];
      if (sh) {
        const len = sh.S.len,
          mx = 100 - 0.3 * len,
          wd = x => {
            const s = this.span(sh.S, sh.S.cx + x - 5, sh.S.cx + x + 5, 7);
            return Math.max(s.z1, -s.z0);
          },
          w = Math.max(wd(0.3 * len), wd(clamp(46 - mx, -len / 2, len / 2))),
          g = this.flag.S.group.position;
        const at = new V3(mx, 0, -(this.gangZ + w + 0.8)).add(g),
          off = at.clone().add(_wa.set(0, 0, -150));
        this.send(sh, [
          { to: off, a: 0.4, hold: 4 },
          { to: at, a: 0.07, lateral: true, hold: 100 + Math.random() * 120 },
          { to: off.clone(), a: 0.07, lateral: true, hold: 3, ret: true },
          back(sh)
        ]);
        sh.work.dock = true;
        BATTLE.note('escort', { wait: 6, see: sh });
      }
    }
    if (op !== 'supply' || sit) this.fresh = false; // (once the station stands: the first pass at it)
  },
  /* one ship's errand, dt on: turn to the way, burn, coast and turn end for end, burn, lie there, the next move; fleet.js points and lights her by sh.work */
  move(sh, dt) {
    const W = sh.work;
    let M = W.m;
    if (!M) {
      M = W.m = W.moves.shift();
      if (!M) {
        sh.work = null;
        if (sh.slot0 && sh.slot.distanceToSquared(sh.slot0) > 25 && NAV.phase === 'orbit')
          this.send(sh, [{ to: sh.slot0.clone(), a: 0.4, hold: 0, ret: true }]);
        else sh.slot.copy(sh.slot0);
        return;
      }
      if (W.called) M.a *= M.lateral ? 3 : 2.5;
      M.L = this.path(sh.slot.clone(), _w0, M.to, _w0, M.a, M.lateral ? 0 : W.coast, 0, sh, M.lateral);
      W.stage = M.lateral || M.L.len < 2 ? 'go' : 'turn';
      W.t = 0;
    }
    const L = M.L;
    W.t += dt;
    W.drive = 0;
    if (W.stage === 'turn') {
      W.tgt = this.tan(L, 0, W.tgt || new V3());
      if ((W.t > 1 && sh.err < 0.06 && sh.w.lengthSq() < 1e-4) || W.t > 90) {
        W.stage = 'go';
        W.t = 0;
      }
    } else if (W.stage === 'go') {
      L.t = W.t;
      const u = this.uAt(L, this.dist(L));
      this.bez(L, u, sh.slot);
      if (M.lateral) W.tgt = M.face || null;
      else {
        this.tan(L, u, W.tgt || (W.tgt = new V3()));
        if (W.t >= L.tm) W.tgt.negate();
        W.drive = (W.t < L.tm || W.t > L.tm + L.c) && W.t < L.T - 0.5 ? 1 : 0;
      }
      if (W.t >= L.T) {
        sh.slot.copy(M.to);
        W.stage = 'hold';
        W.t = 0;
        W.tgt = M.face || null;
        if (M.dockAt) W.docked = true;
      }
    } else if (W.called || (W.t > M.hold && !(M.until && M.until()))) W.m = null;
  },
  /* ---- who else is there: the convoy's haulers, the hull adrift. In the place's own frame: they stay behind ---- */
  /* **the next ships of a fight are made in the dark between two shots** (2026-12-16: one built in a frame took 20 ms, her first frame seen
     another 15–28, all of her parts made ready at once): while the picture is black, one at a time, made ready (UNSEEN, js/sets.js), then
     hidden till she comes out (`guest`); so are the pieces of those that fight (BATTLE.cutShip). Let go with the fight */
  spares: new Map(), // by class: { S, job: UNSEEN's }
  arm(S, key) {
    /* the raiders' heavies armed to fight (the review's test, 2026-12-16: a captured frigate came out with point defense on every mount and the
       hulk with one gun — the fire of the tier hung on it): guns on every group of mounts but the stern's, which keeps the point defense */
    if (S.armed || !['hulk', 'minelayer', 'rfrigate', 'rdestroyer', 'rcruiser', 'rflag'].includes(key)) return;
    S.armed = true;
    const G = S.groups || [];
    for (let g = 0; g < G.length; g++) S.fitGroup(g, g < G.length - 1 || G.length === 1 ? 'guns' : 'pd');
  },
  prepare(fight, fac) {
    const cine = typeof CAM !== 'undefined' && CFG.cam !== 'iso' && !!CAM.shot,
      dark = cine && CAM.fade < 0.03;
    if (dark) this.lightT = 0;
    this.wait = (this.wait || 0) - 1;
    if (!fight) {
      this.noFight = (this.noFight || 0) + 1;
      if (this.noFight > 600) this.dropSpares();
      return;
    }
    this.noFight = 0;
    /* no dark to be had — the isometric view, a ship the player holds, a long shot (the user, 2026-12-16: "you have not forgotten the isometric
       camera?"): one thing every three seconds, well before it is wanted */
    if ([...this.spares.values()].some(x => !x.job.done)) return;
    if (!dark) {
      if (cine && !CAM.hold && (this.lightT = (this.lightT || 0) + 1) < 1500) return;
      if (this.wait > 0) return;
    }
    const F = this.FOE[fac] || this.FOE.raiders,
      want = [[F[0], F[1]]];
    for (const g of (this.HEAVY_F[fac] || this.HEAVY)[BATTLE.tier] || [])
      if (!g.some(k => this.spares.has(k))) {
        const k = g[Math.floor(Math.random() * g.length)];
        want.push([k, k === 'hulk' ? RAIDER_PAL : {}]);
      }
    const w = want.find(([k]) => !this.spares.has(k));
    if (!w) {
      const c = this.guests.find(c => c.prowler && !c.ally && !c.dead && !c.rogue && !c.parts);
      if (c) {
        c.parts = BATTLE.cutShip(c);
        this.wait = 180;
      }
      return;
    }
    this.wait = 180;
    const S = buildShip(w[0], w[1]);
    this.arm(S, w[0]);
    this.root.add(S.group);
    this.spares.set(w[0], { S, job: UNSEEN.add(S.group, () => (S.group.visible = false)) });
  },
  dropSpares() {
    for (const x of this.spares.values()) {
      UNSEEN.end(x.job);
      this.root.remove(x.S.group);
      x.S.dispose();
    }
    this.spares.clear();
  },
  guest(key, pal, p, q, S0) {
    const x = S0 ? null : this.spares.get(key),
      S = S0 || (x ? x.S : buildShip(key, pal));
    if (x) {
      UNSEEN.end(x.job);
      this.spares.delete(key);
      S.group.visible = true;
    }
    this.root.add(S.group);
    return {
      key,
      pal,
      S,
      guest: true,
      pos: p,
      q: q || new THREE.Quaternion(),
      q1: new THREE.Quaternion(),
      out: true,
      leg: null,
      hold: 0,
      stops: [],
      rush: false,
      load: false,
      cut: null,
      drive: 0,
      role: 'convoy',
      A: 0.35,
      TURN: 0.12,
      coast: Math.PI / 0.12 + 3,
      jet: new V3(),
      w: new V3(),
      jets: [],
      from: new V3(-1, 0, 0)
    };
  },
  /* (those of an ambush fly with the group, not with a place: they stay unless all must go) */
  clearGuests(all) {
    const keep = [];
    for (const c of this.guests) {
      if (!all && ['ambush', 'escort', 'icp', 'towing', 'pass'].includes(c.role) && !c.gone) {
        keep.push(c);
        continue;
      }
      if (c.S.group.parent) c.S.dispose();
    }
    this.guests = keep;
    this.dropSpares();
    if (this.towed && !keep.includes(this.towed)) {
      for (const b of this.craft)
        if (b.towHid) {
          b.S.group.visible = true;
          b.wait = 5 + Math.random() * 20;
          b.towHid = false;
        }
      this.towed = null;
    } // (she was let go with the place: the tugs no longer bound for her — the review, 2026-12-16)
    if (this.drifter) {
      if (this.drifter.S.group.parent) this.drifter.S.dispose();
      this.drifter = null;
    }
    this.rootLoc = null;
    this.liftT = null;
    if (this.glows)
      for (const g of this.glows) {
        g.visible = false;
        g.user = null;
      }
    this.defRock = null;
    this.defShown = false;
    this.defS = 0;
    this.defT = null;
    this.foeN = 0;
    this.foeT = null;
  },
  others(dt, T, quiet) {
    const R = this.root,
      tr = NAV.trip,
      ph = NAV.phase;
    if (this.rootLoc && tr && (ph === 'burn1' || ph === 'flip' || ph === 'burn2')) {
      const E = this.rootLoc === tr.from ? tr.A : null;
      if (!E) {
        this.clearGuests();
        return;
      }
      const a = NAV.anchor(E, NAV.ms),
        p = NAV.at.pos;
      R.position.set((a[0] - p[0]) * 1000, (a[1] - p[1]) * 1000, (a[2] - p[2]) * 1000);
      R.quaternion.copy(E.q);
      if (R.position.length() > 2.5e5) this.clearGuests();
    } else {
      R.position.set(0, 0, 0);
      R.quaternion.copy(LOCAL.quaternion);
      if (this.rootLoc && this.rootLoc !== NAV.loc) this.clearGuests();
    }
    /* **the raiders left behind** (the user, 2026-12-16: at a rich claim they no longer vanished at the departure, but do not chase the
       group): when the burn begins those still out stay where they were, in the place's frame (`rp`, `rq`), carried into the group's own each
       frame so the guns on both sides see them, and fall astern as the group draws away; let go past 12 km (js/battle.js fights them while near) */
    if (this.rootLoc && tr && this.rootLoc === tr.from && (ph === 'burn1' || ph === 'flip' || ph === 'burn2'))
      for (const c of this.guests)
        if (c.role === 'raid' && c.prowler && !c.ally && !c.dead && !c.gone && !c.left) {
          Object.assign(c, {
            left: true,
            role: 'left',
            rp: c.pos.clone(),
            rq: c.q.clone(),
            leg: null,
            stops: [],
            hold: 1e9
          });
          LOCAL.add(c.S.group);
        }
    for (const c of this.guests)
      if (c.left && !c.gone) {
        LOCAL.worldToLocal(c.pos.copy(c.rp).applyQuaternion(R.quaternion).add(R.position));
        c.q.copy(LOCAL.quaternion).invert().multiply(R.quaternion).multiply(c.rq);
        if (c.pos.length() > 12000) {
          c.gone = true;
          if (c.S.group.parent) c.S.dispose();
        }
      }
    /* **those escorted fly with the group whatever happened** (the user, 2026-12-17: the escorted ship did not seem to fly with us): on the
       second leg, under way with none of them about — the page started anew on the flight, a pause played through — they are put in their
       places beside the group at once */
    {
      const ej1 = this.job('escort') || this.job('pilgrim');
      if (
        ej1 &&
        ej1.leg === 1 &&
        (ph === 'align' || ph === 'burn1' || ph === 'flip' || ph === 'burn2') &&
        !this.guests.some(c => c.role === 'escort' && !c.gone)
      )
        (ej1.type === 'pilgrim' ? ['freighter'] : ['freighter', 'lighter', 'freighter']).forEach((key, k) => {
          const c = this.guest(key, ej1.type === 'pilgrim' ? COVENANT_PAL : CIVIL_PAL, this.ESCORT[k].clone());
          Object.assign(c, { role: 'escort', hold: 2e9, TURN: 0.25, coast: Math.PI / 0.25 + 2, stops: [] });
          c.q.copy(FLEET.ships[0].q);
          LOCAL.add(c.S.group);
          this.guests.push(c);
        });
    }
    this.guests = this.guests.filter(c => !c.gone); // (under way too: a ship kept for the next is the next one's, and a record of her left here would let her go under her — the review, 2026-12-18)
    if (!quiet) return;
    // a border watch (the pass over the missions, 2026-12-17): one of the Covenant's guardships comes out and lies off the group, watching
    // it watch; it goes when the watch is over (a Covenant that fires sends its own: js/battle.js)
    const wat =
        ['watch', 'scout', 'cblock', 'talks'].some(t => this.scene(t)) && !(SIM.on && SIM.S && SIM.hostile(NAV.loc)),
      shad = this.guests.filter(c => !c.gone && c.role === 'shadow');
    if (wat && !this.guests.some(c => c.role === 'shadow')) {
      this.rootLoc = NAV.loc;
      const at = new V3(-250, 420, FLEET.R + 1300),
        c = this.guest('guardship', COVENANT_PAL, at.clone().add(_wa.set(-4200, 300, 2600)));
      Object.assign(c, { role: 'shadow', A: 0.5 });
      c.stops = [{ p: at, n: new V3(1, 0, 0), hold: 1e9, lane: true }];
      this.guests.push(c);
    }
    if (!wat)
      for (const c of shad)
        if (!c.leg && c.hold > 1e8) {
          c.hold = 2 + Math.random() * 10;
          c.stops = [{ p: c.pos.clone().add(_wa.set(-4200, 400, 2400)), n: new V3(-1, 0, 0), hold: 0, home: true }];
        }
    const conv = this.scene('convoy') && this.station(),
      live = this.guests.filter(c => !c.gone && c.role === 'convoy');
    if (conv && !live.length && !this.guests.some(c => c.role === 'convoy')) {
      this.rootLoc = NAV.loc;
      [
        ['freighter', 0.22, 0],
        ['lighter', 0.74, 14]
      ].forEach(([key, u, late]) => {
        const at = this.station(110, u, true),
          c = this.guest(
            key,
            CONSORTIUM_PAL,
            at.p.clone().add(_wa.set(2600 + late * 40, 240 - late * 20, 0)),
            new THREE.Quaternion().setFromAxisAngle(_wY, Math.PI)
          );
        c.hold = late;
        c.stops = [{ p: at.p, n: new V3(1, 0.08, 0).normalize(), hold: 1e9, lane: true }];
        this.guests.push(c);
      });
    }
    if (!conv)
      for (const c of live)
        if (!c.leg && c.hold > 1e8) {
          c.hold = 2 + Math.random() * 20;
          c.stops = [{ p: c.pos.clone().add(_wa.set(-3200, 200, 0)), n: new V3(1, 0, 0), hold: 0, home: true }];
        } // done: they leave
    // **escort traders** (stage 16, part two): at the meeting place the haulers come in and lie off the station; once the game says they
    // have formed up (the mission's second leg) they take places in the group's own frame — they fly with it, as an ambush's skiffs do —
    // and burn with it; at the far end, the mission done, they go in to the station and away
    const ej = this.job('escort') || this.job('pilgrim'),
      traders = this.guests.filter(c => (c.role === 'trader' || c.role === 'escort') && !c.gone);
    if (((ej && ej.leg !== 1 && ej.to === NAV.loc) || this.force === 'escort') && !traders.length && this.station()) {
      this.rootLoc = NAV.loc;
      this.escT = this.T + 60;
      (ej && ej.type === 'pilgrim'
        ? [['freighter', 0.5, 0]]
        : [
            ['freighter', 0.2, 0],
            ['lighter', 0.55, 10],
            ['freighter', 0.85, 20]
          ]
      ).forEach(([key, u, late]) => {
        const at = this.station(110, u, true),
          c = this.guest(
            key,
            ej && ej.type === 'pilgrim' ? COVENANT_PAL : Math.random() < 0.5 ? CIVIL_PAL : CONSORTIUM_PAL,
            at.p.clone().add(_wa.set(2400 + late * 40, 260 - late * 15, 0))
          );
        Object.assign(c, { role: 'trader', hold: late, A: 0.8 });
        c.stops = [{ p: at.p, n: new V3(1, 0.08, 0).normalize(), hold: 1e9, lane: true }];
        this.guests.push(c);
      });
    }
    if ((ej && ej.leg === 1) || (this.force === 'escort' && this.T > (this.escT || 1e9)))
      traders.forEach((c, k) => {
        if (c.role !== 'trader' || c.leg || !(c.hold > 1e8)) return;
        Object.assign(c, { role: 'escort', hold: 0, TURN: 0.25, coast: Math.PI / 0.25 + 2 });
        LOCAL.add(c.S.group);
        c.stops = [{ p: this.ESCORT[k % 3].clone(), n: new V3(1, 0, 0), hold: 1e9 }];
      });
    if (SIM.on && !ej)
      for (const c of traders)
        if (c.role === 'escort' && !c.leg && c.hold > 1e8) {
          const st = this.station(110, Math.random(), true);
          c.role = 'trader-done';
          c.hold = 2 + Math.random() * 12;
          c.stops = (st ? [{ p: st.p, n: new V3(1, 0, 0), hold: 30 }] : []).concat([
            { p: c.pos.clone().add(_wa.set(6000, 300, 0)), n: new V3(1, 0, 0), hold: 0, home: true }
          ]);
        }
    // **an asteroid turned aside** (stage 16, part three): the large rock nearest the group is the one; drones sit on its near face and
    // push, the mining ship cuts at it; it moves off slowly as the work goes on (the game's hours), and after keeps going
    const dj = this.scene('deflect'),
      RL = !this.defRock && this.rocks();
    if (dj && RL && !this.defRock) this.defRock = RL.reduce((b, r) => (r.p.length() < b.p.length() ? r : b));
    if (this.defRock) {
      const it = this.defRock,
        m = this.job('deflect'),
        k =
          m && m.to === NAV.loc
            ? m.got / m.need
            : this.force === 'deflect'
              ? Math.min(1, (this.T - (this.defT || (this.defT = this.T))) / 240)
              : 1;
      this.defS = Math.max(this.defS || 0, 6 * k);
      this.defV = (this.defV || new V3()).copy(it.p).normalize().multiplyScalar(this.defS);
      if (it.p.length() < 12000) it.p.addScaledVector(this.defV, dt); // (it keeps going — out of sight, and there it is left)
    }
    // **a hauler towed** (stage 16, part three): she lies dark at the place, the tugs go to her; taken (the mission's second leg) she
    // takes a place in the group's own frame with two tugs at her sides (the flagship's, hidden aboard meanwhile), and is brought in;
    // at the yard she is let go there
    const tj = this.job('tow');
    if (((tj && tj.leg !== 1 && tj.to === NAV.loc) || this.force === 'tow') && !this.towed) {
      this.rootLoc = NAV.loc;
      const c = this.guest('freighter', CIVIL_PAL, new V3(0.4, 0.25, 0.88).normalize().multiplyScalar(FLEET.R + 700));
      Object.assign(c, { role: 'towed', hold: 1e9, TURN: 0.25, coast: Math.PI / 0.25 + 2 });
      c.S.U.lights.value = 0.05;
      this.towed = c;
      this.towT = this.T + 90;
      this.guests.push(c);
    }
    const tc = this.towed;
    if (tc && tc.role === 'towed' && ((tj && tj.leg === 1) || (this.force === 'tow' && this.T > this.towT))) {
      tc.role = 'towing';
      tc.hold = 0;
      LOCAL.add(tc.S.group);
      tc.stops = [{ p: new V3(-150, -420, 820), n: new V3(1, 0, 0), hold: 1e9 }];
      const sp = this.span(tc.S, tc.S.cx - 20, tc.S.cx + 20, 1e9),
        w = Math.max(sp.z1, -sp.z0);
      tc.tugs = [-1, 1].map(s => {
        const t = buildShip('tug');
        t.group.position.set(tc.S.cx + 10, 0, s * (w + 9));
        tc.S.group.add(t.group);
        return t;
      });
      for (const b of this.craft)
        if (b.key === 'tug') {
          b.S.group.visible = false;
          b.wait = 1e9;
          b.towHid = true;
        }
    }
    if (tc && tc.role === 'towing' && SIM.on && !tj && NAV.phase === 'orbit') {
      const st = this.station(120, 0.5);
      tc.role = 'towed-in';
      tc.hold = 0;
      tc.stops = st ? [{ p: st.p, n: st.n, hold: 1e9 }] : [];
      for (const t of tc.tugs || []) {
        t.group.parent && t.group.parent.remove(t.group);
        t.dispose();
      }
      tc.tugs = null;
      for (const b of this.craft)
        if (b.towHid) {
          b.S.group.visible = true;
          b.wait = 5 + Math.random() * 20;
          b.towHid = false;
        }
      this.towed = null;
    }
    this.guests = this.guests.filter(c => !c.gone);
    /* a rich claim: the Consortium's mining ship lies at a rock of her own, and two of the raiders' skiffs prowl a couple of kilometres off (the fight is stage 6) */
    const L0 = LOCATIONS[NAV.loc],
      raid = ((L0 && L0.raid) || this.force === 'raid') && this.rocks();
    if (raid && !this.guests.some(c => c.role === 'raid')) {
      this.rootLoc = NAV.loc;
      const mine = FLEET.ships.find(sh => sh.key === 'miner'),
        from = mine ? mine.slot0 : _w0;
      /* the Consortium's mining ships — three, each at a rock of her own, the farthest from ours (the user, 2026-12-17: "are there any miners?"; green on the plot) */
      for (const it of raid
        .slice()
        .sort((a, b) => b.p.distanceTo(from) - a.p.distanceTo(from))
        .slice(0, 3)) {
        const at = this.rock(it, 190);
        const m = this.guest(
          'miner',
          CONSORTIUM_PAL,
          at.p,
          new THREE.Quaternion().setFromUnitVectors(_wX, at.n.clone().negate())
        );
        m.role = 'raid';
        m.miner = true;
        m.hold = 1e9;
        m.face = m.q.clone();
        this.guests.push(m);
      }
      for (let i = 0; i < 2; i++) {
        const s = this.guest('skiff', RAIDER_PAL, this.prowl().p);
        Object.assign(s, { role: 'raid', prowler: true, A: 2.0, TURN: 0.7, coast: 0, hold: i * 9 });
        this.guests.push(s);
      }
    }
    /* a fight (js/battle.js): the raiders' skiffs come out, two at a time; one knocked out is followed by another after a while */
    const fight =
        typeof BATTLE !== 'undefined' &&
        (NAV.phase === 'orbit' || NAV.phase === 'align') &&
        (BATTLE.kind === 'strike' || BATTLE.kind === 'raid' || BATTLE.kind === 'defend'), // (none put out once the burn has begun: those left behind are left)
      fac = fight ? BATTLE.faction() : 'raiders',
      cov = fac === 'covenant',
      def = fight && BATTLE.kind === 'defend',
      cap = def ? Math.min(3, BATTLE.left('defend')) : 2; // (plan item 19, part three) whose ships: the raiders' skiffs, the Covenant's guardships, the Consortium's cutters
    if (
      fight &&
      this.guests.filter(c => c.prowler && !c.rogue && !c.ally).length < cap &&
      (this.foeT = (this.foeT == null ? 6 : this.foeT) - dt) <= 0
    ) {
      this.foeN = (this.foeN || 0) + 1;
      const F0 = (this.FOE[fac] || this.FOE.raiders)[0];
      this.foeT = def
        ? 6 + Math.random() * 8
        : this.foeN < 2
          ? 9
          : F0 === 'skiff'
            ? 16 + Math.random() * 26
            : 45 + Math.random() * 70; // (a skiff goes quickly now — six to twelve strikes: the next sooner, the fight kept going)
      this.rootLoc = NAV.loc;
      const from = BATTLE.kind === 'strike' && this.station(60);
      const F = this.FOE[fac] || this.FOE.raiders,
        s = this.guest(F[0], F[1], from ? from.p : this.prowl().p);
      Object.assign(s, { role: 'raid', prowler: true, A: 2.0, TURN: 0.7, coast: 0, hold: 0 }, F[2]);
      if (from) s.from = from.n;
      if (def && BATTLE.job('defend')) s.tough = 1e9;
      this.guests.push(s);
      const n = BATTLE.foes().length;
      BATTLE.note('contact', {
        wait: 1,
        sub: F[0] !== 'skiff' ? F[0] : n === 2 ? 'two' : n === 3 ? 'three' : ''
      });
    } // (at a station the game says when each is knocked out)
    this.prepare(fight, fac);
    /* the heavier of a tier (plan item 19): put out once the fight is on, another after a while when they are beaten */
    if (
      fight &&
      (BATTLE.tier || 1) >= 2 &&
      !this.guests.some(c => c.heavy && c.role === 'raid' && !c.dead && !c.gone) &&
      (this.heavyT = (this.heavyT == null ? 5 : this.heavyT) - dt) <= 0
    ) {
      this.heavyT = 70 + Math.random() * 60;
      this.rootLoc = NAV.loc;
      this.heavies(BATTLE.tier, 'raid', false, null, fac);
    }
    if (!fight) this.heavyT = null;
    if (!fight && !raid)
      for (const c of this.guests)
        if (c.role === 'raid' && c.prowler && !c.ally && !c.dead) {
          c.prowler = false;
          c.leg = null;
          c.hold = 0;
          c.stops = [{ p: c.pos.clone().setLength(FLEET.R + 9000), n: new V3(), hold: 0, home: true }];
        } // the fight over: those left go
    /* **the exercise** (stage 26): the other task force — three or four of ours in our paint under another number — out at the range for a mock
       battle on simulated rounds (js/battle.js: ruled out for a while, never blown up); they go when it is over */
    const ex = typeof BATTLE !== 'undefined' && BATTLE.kind === 'exercise' && NAV.phase === 'orbit';
    if (ex && !this.guests.some(c => c.role === 'exercise' && !c.gone)) {
      this.rootLoc = NAV.loc;
      const J = SIM.on && SIM.S && SIM.S.jobs.find(m => m.type === 'exercise' && m.to === NAV.loc),
        tf = (J && J.tf) || 12,
        keys =
          Math.random() < 0.5 ? ['destroyer', 'frigate', 'corvette'] : ['frigate', 'frigate', 'corvette', 'corvette'];
      keys.forEach((key, i) => {
        const p = this.prowl().p;
        p.setLength(FLEET.R + 3000 + i * 450);
        const c = this.guest(key, {}, p);
        Object.assign(c, {
          role: 'exercise',
          prowler: true,
          heavy: true,
          sim: true,
          tf,
          tough: 120 + 30 * i,
          A: 1.2,
          TURN: 0.45,
          coast: Math.PI / 0.45 + 2,
          hold: 2 + Math.random() * 4
        });
        this.guests.push(c);
      });
      BATTLE.note('contact', { wait: 1 });
    }
    if (!ex)
      for (const c of this.guests)
        if (c.role === 'exercise' && !c.gone && c.prowler) {
          c.prowler = false;
          c.simOut = 0;
          c.leg = null;
          c.hold = 0;
          c.stops = [{ p: c.pos.clone().setLength(FLEET.R + 9000), n: new V3(), hold: 0, home: true }];
        } // (the exercise over: they leave)
    /* a friend: where the Consortium trusts the group (standing 15 and over) one of its cutters stands by it at a rich claim and fights beside it */
    const friend =
        fight &&
        fac !== 'consortium' &&
        BATTLE.kind === 'raid' &&
        (this.force === 'ally' || (SIM.on && SIM.S && SIM.S.standing.consortium >= 15)),
      cfriend =
        fight &&
        fac !== 'covenant' &&
        BATTLE.real() &&
        (this.force === 'covally' || (SIM.on && SIM.S && SIM.S.standing.covenant >= 15)),
      al = this.guests.filter(c => c.ally && !c.gone);
    if (cfriend && !al.some(c => c.key === 'guardship')) {
      this.rootLoc = NAV.loc;
      const s = this.guest('guardship', COVENANT_PAL, this.prowl().p);
      Object.assign(s, {
        role: 'ally',
        ally: true,
        prowler: true,
        A: 0.5,
        TURN: 0.25,
        coast: Math.PI / 0.25 + 2,
        hold: 0
      });
      this.guests.push(s);
      BATTLE.note('ally', { wait: 4, see: s, sub: 'guardship' });
    } // (plan item 19, part three: a Covenant that trusts the group sends a guardship to fight beside it)
    if (friend && !al.some(c => c.key === 'cutter')) {
      this.rootLoc = NAV.loc;
      const s = this.guest('cutter', CONSORTIUM_PAL, this.prowl().p);
      Object.assign(s, { role: 'ally', ally: true, prowler: true, A: 1.0, TURN: 0.6, coast: 0, hold: 0 });
      this.guests.push(s);
      BATTLE.note('ally', { wait: 4, see: s, sub: 'cutter' });
    }
    if (!fight || (!friend && !cfriend))
      for (const c of al)
        if (c.prowler && (!fight || (c.key === 'cutter' ? !friend : !cfriend))) {
          c.prowler = false;
          c.leg = null;
          c.hold = 0;
          c.stops = [{ p: c.pos.clone().setLength(FLEET.R + 4000), n: new V3(), hold: 0, home: true }];
        }
    const insp = this.scene('inspect'),
      resc = this.scene('rescue'); // the hull adrift; or a ship in distress (stage 16), her air going
    if ((insp || resc) && !this.drifter) {
      this.rootLoc = NAV.loc;
      const S = buildShip(resc ? 'freighter' : 'lighter', resc ? CIVIL_PAL : RAIDER_PAL),
        p = new V3(0.42, 0.2, -0.88).normalize().multiplyScalar(FLEET.R + (resc ? 900 : 620));
      S.U.lights.value = 0;
      this.root.add(S.group);
      this.drifter = {
        S,
        p,
        R: S.R,
        ax: new V3(0.3, 0.8, 0.5).normalize(),
        w: resc ? 0.02 : 0.035,
        dark: !resc,
        distress: !!resc
      };
    }
    if (!insp && !resc && this.drifter && !this.craft.some(c => c.out && !c.guest)) {
      this.drifter.S.dispose();
      this.drifter = null;
    }
    const D = this.drifter;
    if (D) {
      const g = D.S.group;
      g.quaternion.setFromAxisAngle(D.ax, D.w * T);
      g.position.set(-D.S.cx, 0, 0).applyQuaternion(g.quaternion).add(D.p);
      D.S.tick(dt, { drive: 0, alert: false, T });
      D.S.U.lights.value = D.distress ? (Math.sin(T * 23) * Math.sin(T * 3.1) > 0.2 ? 0.5 : 0.04) : 0;
      for (const l of D.S.lamps) l.s.visible = false;
    } // in distress her lights flicker
    /* the command's tanker called (js/sim.js `callTanker`): she comes in from afar, lies alongside the flagship's port side a minute and a half, and goes */
    if (SIM.on && SIM.tanker && NAV.phase === 'orbit' && SIM.tanker !== NAV.loc) SIM.tanker = false; // (called where the group is no longer)
    if (SIM.on && SIM.tanker && NAV.phase === 'orbit') {
      SIM.tanker = false;
      this.rootLoc = NAV.loc;
      const F = FLEET.ships[0],
        at = F.slot.clone().add(_wa.set(0, 30, -(F.S.R * 0.5 + 140))),
        c = this.guest('tanker', FLEET_PAL, at.clone().add(_wa.set(-7000, 300, -900)));
      Object.assign(c, { role: 'call', call: true, A: 1.0, along: at.clone() });
      c.stops = [
        { p: at, n: new V3(1, 0, 0), hold: 90 },
        { p: at.clone().add(_wa.set(8000, 400, -600)), n: new V3(1, 0, 0), hold: 0, home: true }
      ];
      this.guests.push(c);
    }
    if (SIM.on && SIM.S && SIM.S.tank && !SIM.tanker && !this.guests.some(c => c.call && !c.gone && c.stops.length))
      SIM.S.tank = 0; // she has cast off (her last stop is the way out): the group may go
    /* **inspections** (stage 16): haulers come one at a time — along the lane past the group, or in to the station — lie to, are boarded (a shuttle
       alongside, js/work.js `sortie`) and go on (to the station first). One with contraband (the game's `SIM.contra`; the scene alone: now and then)
       runs — a shot across her bow from a railgun ship (`BATTLE.warn`) and she stops — or fires, and is fought (`rogue`) until she is disabled */
    const bq = this.scene('board') ? 'board' : this.scene('lane') || this.scene('hvboard') ? 'lane' : null,
      ins = this.guests.filter(c => c.role === 'insp' && !c.gone && !c.dead && !c.done); // (done: let go — the next may come while she leaves)
    if (bq && !ins.length && (this.inspT = (this.inspT == null ? 3 : this.inspT) - dt) <= 0) {
      this.inspT = 25 + Math.random() * 25;
      this.rootLoc = NAV.loc;
      const st = bq === 'board' && this.station(110, 0.5, true),
        lie = st
          ? st.p
              .clone()
              .multiplyScalar(0.5)
              .add(_wa.set(0, 160, 0))
          : new V3(300, 140, -(FLEET.R + 900)),
        from = lie.clone().add(_wa.set(-6000, 300, 500));
      /* whose she is, from the start, in her owner's paint (the review, 2026-12-16: not repainted under the eye): a Halden-Vey convoy's; the
         one the game has found contraband on (`SIM.contraWho`: the next to come is hers); else as the game deals them */
      const u = Math.random(),
        own = this.scene('hvboard')
          ? 'consortium'
          : this.contraWant() || (u < 0.25 ? 'consortium' : u < 0.35 ? 'covenant' : 'civil'),
        c = this.guest(
          Math.random() < 0.5 ? 'freighter' : 'lighter',
          own === 'covenant' ? COVENANT_PAL : own === 'consortium' ? CONSORTIUM_PAL : CIVIL_PAL,
          from
        );
      Object.assign(c, { role: 'insp', who: own, st: st ? st.p.clone() : null, lyT: 0, A: 0.8 });
      c.stops = [{ p: lie, n: new V3(1, 0, 0), hold: 1e9, lane: true }];
      this.guests.push(c);
    }
    for (const c of ins) {
      if (c.rogue === 'run') {
        c.runT += dt;
        if (c.runT > 7 && !c.warned) {
          c.warned = true;
          BATTLE.warn(c);
        }
        if (c.runT > 9.5) {
          const ah = _wa.set(1, 0, 0).applyQuaternion(c.q);
          Object.assign(c, { rogue: 'caught', leg: null, hold: 0, lyT: 0, A: 0.6 });
          c.stops = [{ p: c.pos.clone().addScaledVector(ah, 90), n: ah.clone(), hold: 1e9 }];
          BATTLE.note('stopped', { wait: 3, see: c });
        }
        continue;
      } // stopped where she is
      if (c.leg || !(c.hold > 1e8) || c.stops.length || c.rogue === 'fire') continue;
      c.lyT += dt;
      const con =
        this.contraNext ||
        (SIM.on ? SIM.contra : this.force === bq && Math.random() < dt / 120 && (Math.random() < 0.5 ? 'run' : 'fire')); // (contraNext: the sheets ask for one)
      const want = this.contraWant();
      if (con && !c.rogue && c.lyT > 25 && (!want || c.who === want)) {
        // (she is the owner's the game named — else she goes on, and the next to come is hers)
        this.contraWho = null;
        if (SIM.on) SIM.contra = SIM.contraWho = null;
        this.contraNext = null;
        if (con === 'run') {
          Object.assign(c, { rogue: 'run', runT: 0, hold: 0, A: 1.4, TURN: 0.4, coast: 0 });
          c.stops = [{ p: c.pos.clone().add(_wa.set(9000, -300, 1500)), n: new V3(1, 0, 0), hold: 0, home: true }];
        } else
          Object.assign(c, {
            rogue: 'fire',
            prowler: true,
            tough: 45,
            hold: 0,
            A: 1.2,
            TURN: 0.4,
            coast: 0,
            stops: []
          });
        this.show(c, 16, true); // she runs, or fires: always shown
        BATTLE.note(con === 'run' ? 'runner' : 'rogue', { wait: 0.8 });
        continue;
      }
      if (c.lyT > 110 || !bq) {
        if (bq && (c.boarded || c.rogue === 'caught'))
          BATTLE.note(c.rogue === 'caught' ? 'found' : 'cleared', { wait: 1, see: c });
        c.hold = 0;
        c.done = true;
        c.stops = c.st
          ? [
              { p: c.st, n: new V3(1, 0, 0), hold: 40 },
              { p: c.st.clone().add(_wa.set(9000, 600, 0)), n: new V3(1, 0, 0), hold: 0, home: true }
            ]
          : [{ p: c.pos.clone().add(_wa.set(9000, 200, 0)), n: new V3(1, 0, 0), hold: 0, home: true }];
      }
    }
  },
  /* ---- **civilian traffic** (stage 23, the user, 2026-12-17: the stations stood empty with no mission there; a living system, X4's kind) ----
     At a station or an outpost: haulers come in from afar to its far side, lie there a while (unloading) and leave on their drives — as often as
     the place's kind has it (`TRAFFIC`: [seconds of the screen between two, at most at once]; a relay none), the fewer the less safe its region
     (× 0.4 + 0.6 × security / 100), more with an outpost's trade office; none where the group is fought or is boarding haulers. Whose they are
     by the station's owner: Earth's and the civil stations a civil freighter or lighter (now and then the Consortium's or the Covenant's), the
     Consortium's its ore carrier with a cutter beside her, its repair barge or its freighter, the Covenant's its own. **On a flight** a ship
     met now and then: a hauler on her own burn crossing the group's way a few kilometres off (`pass`, in the group's frame).
     **Made ready before it is wanted** (`tnext`, as a fight's next ships: built, then drawn unseen one part a frame — in the dark between two
     shots where there is one, else one thing every three seconds: the isometric view has no dark), so nothing sticks as she comes in. */
  TRAFFIC: {
    port: [70, 3],
    spaceport: [55, 3],
    cspaceport: [80, 2],
    anchorage: [100, 2],
    yard: [110, 2],
    ring: [110, 2],
    works: [130, 2],
    depot: [150, 2],
    watch: [170, 2],
    hold: [200, 1],
    outpost: [220, 1],
    post: [260, 1],
    vigil: [300, 1]
  },
  trafficAt() {
    const L = LOCATIONS[NAV.loc];
    if (!L || !L.set || !this.TRAFFIC[L.set]) return null;
    if (L.own && (L.prog < 1 || L.dmg || L.raided)) return null;
    if (SIM.on && SIM.S && SIM.hostile(NAV.loc)) return null;
    const v = SIM.on && SIM.S ? SIM.sec(SIM.regionOf(NAV.loc)) : 60,
      T = this.TRAFFIC[L.set],
      who = L.own ? 'Earth' : (STATIONS[L.set] && STATIONS[L.set].who) || 'Civil';
    return { per: (T[0] * (L.own && L.mods.trade ? 0.55 : 1)) / (0.4 + (0.6 * v) / 100), cap: T[1], who };
  },
  /* what comes next: [key, palette] — and an ore carrier's cutter */
  trafficPick(who) {
    const u = Math.random();
    if (who === 'Consortium')
      return u < 0.5
        ? [
            ['orecarrier', CONSORTIUM_PAL],
            ['cutter', CONSORTIUM_PAL]
          ]
        : u < 0.7
          ? [['barge', CONSORTIUM_PAL]]
          : [['freighter', CONSORTIUM_PAL]];
    if (who === 'Covenant') return [[u < 0.6 ? 'freighter' : 'lighter', COVENANT_PAL]];
    return [
      [
        u < 0.55 ? 'freighter' : 'lighter',
        u < 0.1 ? CONSORTIUM_PAL : u < 0.14 ? COVENANT_PAL : u > 0.92 ? CONSORTIUM_PAL : CIVIL_PAL
      ]
    ];
  },
  tnext: null,
  /* the next made ready unseen: in the dark between two shots, or without one (the isometric view, a ship held, a long shot) one thing every
     three seconds */
  trafficReady(who) {
    const cine = typeof CAM !== 'undefined' && CFG.cam !== 'iso' && !!CAM.shot,
      dark = cine && CAM.fade < 0.03;
    if (this.tnext && this.tnext.who !== who) {
      for (const x of this.tnext) {
        UNSEEN.end(x.job);
        if (x.S.group.parent) x.S.group.parent.remove(x.S.group);
        x.S.group.visible = false;
        if (x.job.done && this.pool.filter(y => y.key === x.key).length < 2)
          this.pool.push({ key: x.key, pal: x.pal || null, S: x.S });
        else x.S.dispose();
      }
      while (this.pool.length > this.POOL) this.pool.shift().S.dispose();
      this.tnext = null;
    } // (made ready for another owner's station — a Consortium ore carrier met under way, a civil freighter at the Covenant's: kept for later, the review, 2026-12-18)
    if (this.tnext) return this.tnext.every(x => x.job.done);
    if (this.pool.length) {
      const pick = this.trafficPick(who);
      if (pick.every(([key, pal]) => this.pool.some(x => x.key === key && x.pal === pal))) {
        this.tnext = pick.map(([key, pal]) => {
          const S = this.fromPool(key, pal);
          this.root.add(S.group);
          return { key, pal, S, job: { done: true } };
        });
        this.tnext.who = who;
        return true;
      }
    } // (all of them kept from before: ready at once, in the light too — nothing to build, nothing to wait for)
    this.twait = (this.twait || 0) - 1;
    if (!dark && (this.twait > 0 || (cine && !CAM.hold && (this.tlight = (this.tlight || 0) + 1) < 1500))) return false;
    this.tlight = 0;
    this.twait = 180;
    this.tnext = this.trafficPick(who).map(([key, pal]) => {
      const S = buildShip(key, pal);
      this.root.add(S.group);
      return { key, pal, S, job: UNSEEN.add(S.group, () => (S.group.visible = false)) };
    });
    this.tnext.who = who;
    return false;
  },
  /* **the traffic's ships kept for the next** (stage 29: a hauler or a lifter built anew each time was one step of 10–50 ms, and its first
     frame another 12–16 — the spaceport's hitches on the UHD 770): one that has gone her way is hidden and kept, two of a kind at most and
     `POOL` in all, and the next of her kind and paint is she — no hull built, nothing to make ready. Kept from place to place */
  POOL: 6,
  pool: [],
  keepShip(c) {
    if (!['trade', 'pass', 'lift'].includes(c.role) || c.dead || this.pool.filter(x => x.key === c.key).length >= 2)
      return false;
    if (c.S.group.parent) c.S.group.parent.remove(c.S.group);
    c.S.group.visible = false;
    this.pool.push({ key: c.key, pal: c.pal || null, S: c.S });
    while (this.pool.length > this.POOL) this.pool.shift().S.dispose();
    return true;
  },
  fromPool(key, pal) {
    const i = this.pool.findIndex(x => x.key === key && x.pal === (pal || null));
    return i < 0 ? null : this.pool.splice(i, 1)[0].S;
  },
  dropPool() {
    for (const x of this.pool) x.S.dispose();
    this.pool = [];
  },
  trafficDrop() {
    if (this.lnext) {
      UNSEEN.end(this.lnext.job);
      if (this.lnext.S.group.parent) this.lnext.S.group.parent.remove(this.lnext.S.group);
      this.lnext.S.dispose();
      this.lnext = null;
    }
    if (!this.tnext) return;
    for (const x of this.tnext) {
      UNSEEN.end(x.job);
      if (x.S.group.parent) x.S.group.parent.remove(x.S.group);
      x.S.dispose();
    }
    this.tnext = null;
  },
  traffic(dt, quiet, gone) {
    const at = quiet && SETS.loc === NAV.loc && SETS.list[0] && SETS.list[0].S ? this.trafficAt() : null,
      fight = typeof BATTLE !== 'undefined' && (BATTLE.real() || BATTLE.kind === 'rogue'),
      busy =
        this.scene('board') ||
        this.scene('lane') ||
        this.scene('hvboard') ||
        this.scene('evac') ||
        this.scene('convoy') ||
        this.scene('escort'), // (none beside a mission's own haulers either)
      pass = gone && !fight && !(SIM.on && (SIM.ambushT > 0 || SIM.interceptT > 0)),
      want = (at && !fight && !busy) || pass;
    if (!want) {
      this.trafT = null;
      if ((this.tnext || this.lnext) && (this.tidle = (this.tidle || 0) + dt) > 120) this.trafficDrop();
      return;
    }
    this.tidle = 0;
    if (at && !fight && !busy) {
      if (this.PORTS.includes(LOCATIONS[NAV.loc].set)) this.lifts(dt);
      const now = this.guests.filter(c => c.role === 'trade' && !c.gone && !c.esc).length;
      if (this.trafT == null) this.trafT = Math.min(20, at.per * 0.3) * Math.random();
      if ((this.trafT -= dt) > 0 || now >= at.cap || !this.trafficReady(at.who)) return;
      this.trafT = at.per * (0.5 + Math.random());
      const st = this.PORTS.includes(LOCATIONS[NAV.loc].set)
        ? this.station(90 + Math.random() * 120, Math.random(), false, _wY)
        : this.station(90 + Math.random() * 120, Math.random(), true);
      if (!st) return;
      this.rootLoc = NAV.loc;
      const lat = new V3(0, (Math.random() - 0.5) * 600, (Math.random() - 0.5) * 1800),
        far = st.p.clone().addScaledVector(st.n, 7500).add(lat),
        out = st.p.clone().addScaledVector(st.n, 9500).sub(lat),
        hold = 60 + Math.random() * 100;
      this.tnext.forEach((x, i) => {
        const off = new V3(0, i ? 160 : 0, i ? 260 : 0),
          c = this.guest(
            x.key,
            x.pal,
            far
              .clone()
              .add(off)
              .addScaledVector(st.n, i * 400),
            null,
            x.S
          );
        UNSEEN.end(x.job);
        c.S.group.visible = true;
        Object.assign(c, {
          role: 'trade',
          esc: !!i,
          A: i ? 1.0 : 0.8,
          TURN: i ? 0.3 : 0.12,
          coast: i ? 0 : Math.PI / 0.12 + 3
        });
        c.stops = [
          { p: st.p.clone().add(off), n: st.n.clone(), hold },
          { p: out.clone().add(off), n: st.n.clone(), hold: 0, home: true }
        ];
        this.guests.push(c);
      });
      this.tnext = null;
      const set = LOCATIONS[NAV.loc].set;
      BATTLE.note('trade', {
        wait: 4,
        sub: at.who === 'Covenant' ? 'cov' : set === 'post' || set === 'outpost' ? 'small' : 'big'
      }); // (stage 28: the talk on the station's net — its traffic control by its size, the Covenant's its own)
      return;
    }
    /* on a flight: a ship met, crossing the group's way on her own burn */
    if (this.guests.some(c => c.role === 'pass' && !c.gone)) return;
    if (this.trafT == null) this.trafT = 40 + Math.random() * 80;
    if ((this.trafT -= dt) > 0 || !this.trafficReady('Civil')) return;
    const v = SIM.on && SIM.S ? SIM.sec(SIM.regionOf(SIM.S.dest || NAV.loc)) : 60;
    this.trafT = (120 + Math.random() * 180) / (0.4 + (0.6 * v) / 100);
    const x = this.tnext[0],
      side = Math.random() < 0.5 ? -1 : 1,
      y = (Math.random() - 0.5) * 1200,
      z = side * (FLEET.R + 2500 + Math.random() * 2500),
      c = this.guest(x.key, x.pal, new V3(-9000, y, z), null, x.S);
    UNSEEN.end(x.job);
    c.S.group.visible = true;
    LOCAL.add(c.S.group);
    for (const r of this.tnext.slice(1)) {
      UNSEEN.end(r.job);
      if (r.S.group.parent) r.S.group.parent.remove(r.S.group);
      r.S.dispose();
    }
    this.tnext = null;
    Object.assign(c, { role: 'pass', A: 6, TURN: 0.3, coast: 0 });
    BATTLE.note('pass', { wait: 6, see: c });
    c.stops = [{ p: new V3(9000, y + (Math.random() - 0.5) * 800, z), n: new V3(1, 0, 0), hold: 0, home: true }];
    this.guests.push(c);
  },
  /* ---- **the rockets from the ground** (stage 24, the user: a port between the ground and space) ----
     At a spaceport, now and then (the fewer the less safe its region) a lifter comes up from the planet: far below and behind, her drive
     a light climbing out of the air (`glows[0]` while she is kilometres off), a burn to the orbit and one to stop 1.5 km under the station,
     then up on her jets into a free cradle (`S.cradles`, js/stations.js) to lie there a while; then she lets go, drops clear below the
     station, turns her nose aft and burns retrograde, and falls away towards the planet stern first, her shield glowing as she goes into the
     air (`glows[1]`). One coming up at a time; made ready unseen as the haulers are (`lnext`). Her own way: `liftStep` */
  LIFT_A: 11,
  PORTS: ['spaceport', 'cspaceport'],
  liftReady() {
    if (this.lnext) return this.lnext.job.done;
    const key = LOCATIONS[NAV.loc].set === 'cspaceport' ? 'clifter' : 'lifter'; // (her class, not her hull's key: the Covenant's is written as a 'lifter' too — the review, 2026-12-18: one came up in its bronze at Meridian)
    {
      const S = this.fromPool(key, null);
      if (S) {
        this.root.add(S.group);
        this.lnext = { S, key, job: { done: true } };
        return true;
      }
    } // (one kept from before)
    const cine = typeof CAM !== 'undefined' && CFG.cam !== 'iso' && !!CAM.shot,
      dark = cine && CAM.fade < 0.03;
    this.lwait = (this.lwait || 0) - 1;
    if (!dark && (this.lwait > 0 || (cine && !CAM.hold && (this.llight = (this.llight || 0) + 1) < 1500))) return false;
    this.llight = 0;
    this.lwait = 180;
    const S = buildShip(key); // (the Covenant's in its paint)
    this.root.add(S.group);
    this.lnext = { S, key, job: UNSEEN.add(S.group, () => (S.group.visible = false)) };
    return false;
  },
  lifts(dt) {
    const it = SETS.list[0],
      C = it && it.S && it.S.cradles;
    if (!C || !C.length || !this.glows) return;
    const mine = this.guests.filter(c => c.lift && !c.gone);
    if (mine.some(c => c.lift.ph === 'up' || c.lift.ph === 'close')) return;
    if (this.liftT == null) this.liftT = 8 + Math.random() * 25;
    if ((this.liftT -= dt) > 0) return;
    const free = C.map((x, i) => i).filter(i => !C[i][2] && !mine.some(c => c.lift.i === i));
    if (!free.length) {
      this.liftT = 20;
      return;
    }
    if (!this.liftReady()) return;
    this.station(0); // (its box measured: where below it is clear)
    const v = SIM.on && SIM.S ? SIM.sec(SIM.regionOf(NAV.loc)) : 60;
    this.liftT = (70 + Math.random() * 70) / (0.4 + (0.6 * v) / 100);
    const i = free[Math.floor(Math.random() * free.length)],
      D = new V3(C[i][0], C[i][1], 0).add(it.p),
      A = D.clone().add(new V3(0, -1500, 0)),
      P0 = D.clone().add(new V3(-26000 - Math.random() * 8000, -52000, (Math.random() - 0.5) * 8000)),
      n0 = new V3(0.45, 1, 0).normalize(),
      x = this.lnext;
    this.lnext = null;
    this.rootLoc = NAV.loc;
    const c = this.guest(x.key, null, P0, null, x.S);
    UNSEEN.end(x.job);
    c.S.group.visible = true;
    Object.assign(c, {
      role: 'lift',
      TURN: 0.35,
      lift: {
        ph: 'up',
        i,
        D,
        A,
        L: this.path(P0.clone(), n0, A, new V3(0, -1, 0), this.LIFT_A, 25, 22000, null, true),
        t: 0,
        v: new V3()
      }
    });
    c.q.setFromUnitVectors(_wX, n0);
    this.guests.push(c);
  },
  liftStep(c, dt) {
    const F = c.lift,
      it = SETS.list[0];
    F.t += dt;
    let lit = 0;
    const face = (d, k) => c.q.rotateTowards(_wq.setFromUnitVectors(_wX, d), c.TURN * (k || 1) * dt);
    if (F.ph === 'up') {
      const L = F.L;
      L.t += dt;
      const u = this.uAt(L, this.dist(L)),
        first = L.t < L.tm + L.c * 0.15;
      this.bez(L, u, c.pos);
      this.tan(L, u, _wa);
      if (!first) _wa.negate();
      face(_wa);
      lit = (L.t < L.tm || L.t > L.tm + L.c) && L.t < L.T - 0.3 && c.q.angleTo(_wq) < 0.4 ? 1 : 0;
      if (L.t >= L.T) {
        c.pos.copy(F.A);
        F.ph = 'close';
        F.t = 0;
        this.show(c, 26);
        BATTLE.note('liftup', { wait: 2, see: c });
      }
    } else if (F.ph === 'close') {
      c.pos.lerpVectors(F.A, F.D, smoothstep(0, 50, F.t));
      c.q.rotateTowards(_wq.identity(), 0.3 * dt); // (lying along the station, as in her cradle)
      if (F.t >= 50) {
        c.pos.copy(F.D);
        c.q.identity();
        F.ph = 'dock';
        F.t = 0;
        F.hold = 80 + Math.random() * 100;
      }
    } else if (F.ph === 'dock') {
      if (F.t >= F.hold) {
        F.ph = 'undock';
        F.t = 0;
        F.B = F.D.clone();
        F.B.y = (it && it.box ? it.p.y + it.box.min.y : F.D.y - 200) - 90;
      }
    } else if (F.ph === 'undock') {
      c.pos.lerpVectors(F.D, F.B, smoothstep(0, 30, F.t));
      if (F.t >= 30) {
        F.ph = 'turn';
        F.t = 0;
        F.v.set(0, -2, 0);
      }
    } else {
      c.pos.addScaledVector(F.v, dt);
      if (F.ph === 'turn') {
        face(_wa.set(-1, 0, 0), 0.8);
        if (c.q.angleTo(_wq) < 0.05) {
          F.ph = 'burn';
          F.t = 0;
          this.show(c, 20);
          BATTLE.note('liftburn', { wait: 2, see: c });
        }
      } else if (F.ph === 'burn') {
        face(_wa.set(-1, 0, 0), 0.8);
        lit = 1;
        F.v.x -= 7 * dt;
        F.v.y -= 1.2 * dt; // retrograde: her nose aft, her drive towards the way the station goes
        if (F.t > 24) {
          F.ph = 'fall';
          F.t = 0;
        }
      } else {
        F.v.y -= 2.4 * dt;
        face(_wa.copy(F.v).normalize().negate(), 0.4); // stern first: the shield to the air
        if (c.pos.distanceTo(F.D) > 60000 || F.t > 300) {
          for (const g of this.glows) if (g.user === c) g.visible = !!(g.user = null);
          this.aboard(c);
          return 0;
        }
      }
    }
    this.liftGlow(c, lit);
    return lit;
  },
  liftGlow(c, lit) {
    const F = c.lift,
      d = c.pos.distanceTo(F.D);
    let k = 0,
      g = null,
      col = null;
    if (F.ph === 'up' && lit) {
      k = smoothstep(2500, 9000, d);
      g = this.glows[0];
      col = [4.2, 3.5, 2.6];
    } else if (F.ph === 'fall') {
      k = smoothstep(5000, 16000, d);
      g = this.glows[1];
      col = [5.2, 1.9, 0.95];
    }
    for (const o of this.glows)
      if (o.user === c && o !== g) {
        o.visible = false;
        o.user = null;
      }
    if (!g) return;
    g.user = c;
    g.visible = k > 0.01;
    if (!g.visible) return;
    _wb.set(-1, 0, 0).applyQuaternion(c.q);
    g.position.copy(c.pos).addScaledVector(_wb, 31);
    g.scale.setScalar(Math.max(60, d * 0.02) * (0.6 + 0.4 * k) * (1 + 0.15 * Math.sin(this.T * 31 + d * 0.01)));
    g.material.color.setRGB(col[0] * k, col[1] * k, col[2] * k);
  },
  WARP: 180,
  update(dt, T) {
    if (!this.craft.length) return;
    this.T = T;
    if (NAV.seq !== this.seq) {
      this.seq = NAV.seq;
      if (NAV.phase !== 'align') {
        this.recall(true);
        this.clearGuests(true);
        this.fresh = !this.noSnap;
      }
    } /* (noSnap: the tests of the way in) */ // put somewhere, or a flight taken up again: nobody is left out on an errand
    const ph = NAV.phase,
      quiet = ph === 'orbit' && !(SIM.on && SIM.S && SIM.S.dest),
      gone = ph === 'burn1' || ph === 'flip' || ph === 'burn2',
      op = (this.op = quiet ? this.opAt(NAV.loc) : null);
    /* **taken up where it was** (the user, 2026-12-17: after a reload the asteroid's push began again from the hangar, as the docking did): the
       page started anew (a save, a pause played through) with the group at work at its place — what goes on there is played through for
       `WARP` s of the screen at once, unseen, so the boats are at their work, the guests come and lying to, the ships on their errands */
    if (
      this.fresh &&
      !this.warping &&
      quiet &&
      SETS.loc === NAV.loc &&
      (!SETS.kind || SETS.list.length || SETS.fields.length) &&
      SIM.on &&
      SIM.S &&
      !SIM.cine
    ) {
      this.warping = true;
      for (let t = 0; t < this.WARP; t += 0.25) {
        FLEET.update(0.25, T);
        this.update(0.25, T);
      }
      this.warping = false;
      this.fresh = false;
      return;
    }
    if (ph !== 'orbit' && this.busy()) this.recall(true, true); // the drives are about to light: every ship in her place
    if (quiet && !FLEET.ships.some(sh => sh.work && sh.work.called)) this.errand(op, dt);
    for (const sh of FLEET.ships) if (sh.work) this.move(sh, dt);
    this.others(dt, T, quiet);
    this.traffic(dt, quiet, gone);
    let nj = 0;
    const J = this.jets;
    for (const c of this.craft.concat(this.guests)) {
      if (c.gone) continue;
      if (c.dead) {
        c.deadT += dt;
        c.pos.addScaledVector(c.drift, dt);
        c.q.multiply(_wq.setFromAxisAngle(c.spin, 0.5 * dt)).normalize();
        const g = c.S.group;
        g.quaternion.copy(c.q);
        g.position.set(-c.S.cx, 0, 0).applyQuaternion(c.q).add(c.pos);
        c.S.tick(dt, { drive: 0, alert: false, T });
        c.S.U.lights.value = 0;
        for (const l of c.S.lamps) l.s.visible = false;
        if (c.deadT > 70) this.aboard(c);
        continue;
      } // knocked out (js/battle.js): dark, tumbling away
      if (!c.out) {
        c.S.tick(dt, { drive: 0, alert: false, T });
        if (op && (c.wait -= dt) <= 0) {
          const s = this.sortie(c, op);
          if (s) {
            const h = this.home(c),
              g = c.S.group;
            c.pos.copy(h.p);
            c.q.copy(this.flag.S.group.quaternion);
            LOCAL.add(g);
            g.visible = true;
            c.stops = s;
            c.out = true;
            c.load = !!s[0].carry; // (a section for the outpost: on her collar from the start)
            if (s[0].dive) {
              this.show(c, 30, true);
              BATTLE.note('dive', { wait: 2, see: c });
            } // (the dive for a flight recorder: the director on it)
            c.hold = c.key === 'drone' ? 0.5 : 4;
            c.from = h.n;
            this.launches++;
          }
        }
        if (!c.out) continue;
      }
      if (gone && !c.guest) {
        this.aboard(c);
        continue;
      }
      if (!quiet && !c.rush && !c.guest) {
        c.rush = true;
        c.cut = null;
        c.stops = [];
        const h = this.home(c),
          d = c.pos.distanceTo(h.p);
        this.fly(
          c,
          h,
          Math.max(c.A, (4 * d) / 144),
          c.leg ? this.tan(c.leg, this.uAt(c.leg, this.dist(c.leg)), new V3()) : c.from || h.n
        );
      } // home in twelve seconds, whatever it takes
      const L = c.leg;
      let lit = 0;
      c.q1.copy(c.q);
      if (c.lift) lit = this.liftStep(c, dt);
      else if (L) {
        if (L.to.home && !c.guest) {
          const h = this.home(c);
          L.p3.copy(h.p);
          L.p2.copy(h.p).addScaledVector(h.n, Math.min(L.len * 0.35, 160));
        } // the flagship may be turning: home is where she lies now
        L.t += dt;
        const u = this.uAt(L, this.dist(L)),
          first = L.t < L.tm + L.c * 0.15,
          fw = L.c ? 0 : Math.min(1.8, L.T * 0.14);
        this.bez(L, u, c.pos);
        /* coming down onto her pad (the user, 2026-12-17: she stood on her drive and fell over a quarter turn as she touched): over the
           last seconds she turns on her jets to lie as she is parked — the flagship's own way — and comes down on them, her drive out */
        const land = L.to.home && !c.guest && L.T - L.t < Math.PI / 2 / (c.TURN * 0.5) + 1.5;
        if (land) _wq.copy(this.flag.S.group.quaternion);
        else {
          this.tan(L, u, _wa);
          if (!first) _wa.negate();
          this.deck(c, _wq.setFromUnitVectors(_wX, _wa));
        }
        c.q.rotateTowards(_wq, c.TURN * (land ? 0.5 : c.rush ? 2.5 : 1) * dt);
        lit =
          !land &&
          (L.c ? L.t < L.tm || L.t > L.tm + L.c : Math.abs(L.t - L.T / 2) > fw) &&
          L.t < L.T - 0.3 &&
          c.q.angleTo(_wq) < 0.4
            ? 1
            : 0;
        if (L.t >= L.T) {
          c.pos.copy(L.p3);
          c.leg = null;
          c.from = L.to.n;
          if (L.to.home) {
            this.aboard(c);
            continue;
          }
          c.hold = L.to.hold;
          if (L.to.load != null) c.load = L.to.load;
          c.cut = L.to.cut ? L.to.rock : null;
          c.fit = L.to.fit || null;
          c.atD = !!L.to.dive;
          if (L.to.dive) this.show(c, 24, true); // (at the recorder: shown again)
          c.push = L.to.push ? L.to.rock : null;
          c.atW = !!L.to.wreck;
          c.atB = L.to.board || null;
          c.atS = !!L.to.survey;
          const says = c.atW
            ? 'wreck'
            : c.atB
              ? 'board'
              : c.push
                ? 'push'
                : c.atS
                  ? 'survey'
                  : c.role === 'shadow' && L.to.hold > 1e8
                    ? 'covenant'
                    : c.key === 'shuttle' &&
                      c.out &&
                      (this.scene('evac') ? 'evac' : this.scene('ferry') && 'passengers');
          if (says) BATTLE.note(says, { wait: 1, see: c });
          if (c.role === 'shadow' && L.to.hold > 1e8) this.show(c, 25, true); // the Covenant's guardship has come: shown
          if (c.push && !this.defShown && this.defRock) {
            this.defShown = true;
            this.show(this.defRock, 30, true);
          } // the first drone on the rock to be turned aside: shown
          if (c.atW || c.atB) this.show(c, 24, false, true); // alongside the hull adrift, or the hauler boarded: the director shows it, most times — over the boat at the hull
        }
      } else if (c.push) {
        // a drone pushing the rock: her nose on it, her drive lit, carried along as it begins to move
        _wq.setFromUnitVectors(_wX, _wa.subVectors(c.push.p, c.pos).normalize());
        const on = c.q.angleTo(_wq) < 0.12;
        if (on || c.S.drive < 0.05) c.q.rotateTowards(_wq, c.TURN * dt);
        lit = on ? 1 : 0; // (her braking burn put out before she turns, lit again once her nose is on the rock)
        if (this.defV) c.pos.addScaledVector(this.defV, dt);
        if ((c.hold -= dt) <= 0 || !this.scene('deflect')) c.push = null;
      } else if (c.fit) {
        _wq.setFromUnitVectors(_wX, _wa.subVectors(c.fit, c.pos).normalize());
        if (c.S.drive < 0.05) c.q.rotateTowards(_wq, c.TURN * 0.5 * dt); // her bow (and the section on it) turned to the frame
        if ((c.hold -= dt) <= 0) {
          c.fit = null;
          c.load = false;
        } // fitted: the section is the frame's
      } else if (c.cut) {
        _wq.setFromUnitVectors(_wX, _wa.subVectors(c.cut.p, c.pos).normalize());
        if (c.S.drive < 0.05) c.q.rotateTowards(_wq, c.TURN * dt); // her braking burn out first, then the turn to the rock
        c.aim = c.S.drive < 0.05 && c.q.angleTo(_wq) < 0.35; // (and her cutting beam only once she faces it)
        if ((c.hold -= dt) <= 0) c.cut = null;
      } else if (c.guest && c.hold > 1e8 && c.role === 'towing' && FLEET.ships[0]) {
        const F0 = FLEET.ships[0];
        _wq.copy(F0.q);
        c.q.rotateTowards(_wq, c.TURN * dt);
        const on = F0.S.drive > 0.5 && c.q.angleTo(_wq) < 0.3 ? 1 : 0;
        for (const t of c.tugs || []) t.tick(dt, { drive: on, alert: false, T });
      } // a hauler in tow: her drive dead, the tugs at her sides burning with the flagship
      else if (c.guest && c.hold > 1e8 && c.role === 'escort' && FLEET.ships[0]) {
        const F0 = FLEET.ships[0];
        _wq.copy(F0.q);
        c.q.rotateTowards(_wq, c.TURN * dt);
        lit = F0.S.drive > 0.5 && c.q.angleTo(_wq) < 0.3 ? 1 : 0;
      } // an escort's hauler in the formation: her bow as the flagship's, her drive lit with hers
      else if (c.guest && c.hold > 1e8) {
        if (c.face) _wq.copy(c.face);
        else _wq.identity();
        c.q.rotateTowards(_wq, c.TURN * dt);
      } // lying off the station, bows as the group's
      else if (c.heavy && !c.dead && c.aimL && c.hold > 0 && c.q.angleTo(this.deck(c, _wq.copy(c.q))) > 0.02)
        c.q.rotateTowards(_wq, c.TURN * 0.6 * dt); // lying between her passes: rolled, her back to her target
      else if (c.prowler && !c.stops.length && c.hold <= 0) {
        let p = null,
          best = -1;
        for (let k = 0; k < 8; k++) {
          const q = this.prowl();
          if (c.ally) q.p.setLength(FLEET.R + 250 + Math.random() * 450);
          const off = this.offPath(c.pos, q.p);
          if (off > best) {
            best = off;
            p = q;
          }
          if (off > FLEET.R + 300 || (typeof BATTLE !== 'undefined' && BATTLE.on)) break;
        } /* the next place to hang about on this side of the group: a way to the far side would cut through it (out of a fight; in one a pass close by is meant) */
        c.stops.push(Object.assign(p, { hold: 4 + Math.random() * 22 }));
      } else if ((c.hold -= dt) <= 0 && c.stops.length) {
        c.cut = null;
        this.fly(c, c.stops.shift(), c.A, c.from);
      }
      if (c.gone) continue; // (a lifter gone into the air)
      if (c.guest && dt > 0) {
        if (c.pp) (c.vel || (c.vel = new V3())).subVectors(c.pos, c.pp).multiplyScalar(1 / dt);
        (c.pp || (c.pp = new V3())).copy(c.pos);
      } // her way now (js/battle.js aims ahead of her)
      const g = c.S.group;
      g.quaternion.copy(c.q);
      g.position.set(-c.S.cx, 0, 0).applyQuaternion(c.q).add(c.pos);
      c.drive = lit;
      c.S.U.cut.value = !c.guest && (lit || c.S.drive > 0.003) ? this.plumeCut(c) : 1e6;
      const inG = (P, o) => (P ? o.copy(P).sub(g.position).applyQuaternion(_wgQ.copy(c.q).invert()) : null); // (a heavy's guns train on our ships: js/battle.js)
      c.S.tick(dt, {
        drive: lit,
        alert: !!c.prowler && typeof BATTLE !== 'undefined' && BATTLE.on,
        T,
        aimS: c.heavy && !c.dead ? inG(c.aimS, _wgA) : null,
        aimL: c.heavy && !c.dead ? inG(c.aimL, _wgB) : null
      });
      if (c.pod) c.pod.visible = c.load;
      if (c.spark) {
        const r = c.cut && c.aim ? c.cut : null;
        c.spark.visible = c.beam.visible = !!r;
        if (r) {
          // the hot spot where it cuts: on the rock's skin under the drone, as the rock turns
          _wq.setFromAxisAngle(r.ax, r.w * T).multiply(r.q0);
          _wa.subVectors(c.pos, r.p).normalize();
          _wb.copy(_wa).applyQuaternion(_wq.invert());
          const rr =
            1 /
            Math.sqrt(
              (_wb.x * _wb.x) / (r.s.x * r.s.x) + (_wb.y * _wb.y) / (r.s.y * r.s.y) + (_wb.z * _wb.z) / (r.s.z * r.s.z)
            );
          c.spark.position.copy(r.p).addScaledVector(_wa, rr * 1.01);
          c.spark.scale.setScalar(3 + 2 * Math.abs(Math.sin(T * 23 + c.i)) + 2 * Math.random());
          _wb.subVectors(c.spark.position, c.pos);
          const bl = _wb.length();
          c.beam.position.copy(c.pos);
          c.beam.quaternion.setFromUnitVectors(_wX, _wb.multiplyScalar(1 / bl));
          c.beam.scale.set(bl, 1, 1);
          c.beam.visible = Math.sin(T * 1.7 + c.i * 2) > -0.6;
        }
      }
      /* her jets: they fire as her turn starts and as it stops (the change of her turning, in her own frame) */
      if (c.jets.length && J && dt > 0) {
        _wq.copy(c.q1).invert().multiply(c.q);
        const s = Math.hypot(_wq.x, _wq.y, _wq.z),
          ang = 2 * Math.atan2(s, Math.abs(_wq.w)) * (_wq.w < 0 ? -1 : 1);
        if (s > 1e-9) _wa.set(_wq.x, _wq.y, _wq.z).multiplyScalar(ang / s / dt);
        else _wa.set(0, 0, 0);
        _wb.subVectors(_wa, c.w).multiplyScalar(1 / (c.TURN * 4));
        c.w.copy(_wa);
        if (_wb.lengthSq() > 1) _wb.normalize();
        c.jet.lerp(_wb, 0.5).multiplyScalar(Math.exp(-dt / 0.35));
        if (_wb.lengthSq() > 0.05) c.jet.copy(_wb);
        const hard = c.jet.length();
        for (const z of c.jets) {
          const want = hard > 0.2 && z.tq.dot(c.jet) > 0.32 * hard ? 1 : 0;
          z.lvl += (want - z.lvl) * Math.min(1, dt / (want ? 0.04 : 0.25));
          if (z.lvl <= 0.03 || nj >= this.cap) continue;
          const len = 15 * z.k * (0.5 + 0.5 * z.lvl) * (0.86 + 0.28 * Math.random());
          _wa.copy(z.d).applyQuaternion(c.q);
          _wq.setFromUnitVectors(_wX, _wa);
          _wb.copy(z.p).applyQuaternion(c.q).add(c.pos);
          J.setMatrixAt(nj++, _wm.compose(_wb, _wq, _wa.set(len, len * Math.sqrt(z.lvl), len * Math.sqrt(z.lvl))));
        }
      }
    }
    /* the recorder's beacon, blinking far below (stage 26) */
    if (this.recP && !this.scene('recorder')) this.recP = null;
    if (this.recP && typeof BATTLE !== 'undefined' && (this.recT = (this.recT || 0) - dt) <= 0) {
      this.recT = 1.2;
      BATTLE.flash(this.recP, 9, [3.2, 0.5, 0.25], 0.35);
    }
    if (J) {
      J.count = nj;
      if (nj) J.instanceMatrix.needsUpdate = true;
    }
  },
  /* **no plume through a hull or a rock** (plan item 17, the user: the drones' plumes, coming in to land, shot straight through the flagship;
     and one braking at a rock bent round it): how far a boat's plume may reach before it meets one of the group's ships (her hull's box, her own
     frame) or a rock of the claim (its own shape); 0 from inside a box. */
  plumeCut(c) {
    const P = c.S.plumes && c.S.plumes[0];
    if (!P || !c.out) return 1e6;
    const g = c.S.group,
      o = _wray.origin.copy(P.position).applyQuaternion(g.quaternion).add(g.position),
      d = _wray.direction.set(-1, 0, 0).applyQuaternion(g.quaternion),
      L = c.plL;
    let best = 1e6;
    for (const sh of FLEET.ships) {
      const F = sh.S;
      if (!F || F.group.position.distanceTo(o) > F.R + L) continue;
      if (!F.hbox) {
        const h = F.group.children.find(q => q.name === 'hull');
        if (!h) continue;
        h.geometry.computeBoundingBox();
        F.hbox = h.geometry.boundingBox.clone();
      }
      const fq = _wq.copy(F.group.quaternion).invert();
      _wr2.origin.copy(o).sub(F.group.position).applyQuaternion(fq);
      _wr2.direction.copy(d).applyQuaternion(fq);
      if (F.hbox.containsPoint(_wr2.origin)) return 0;
      if (!_wr2.intersectBox(F.hbox, _wo)) continue;
      const t = _wo.distanceTo(_wr2.origin);
      best = Math.min(best, t);
    }
    const R = this.rocks();
    if (R)
      for (const it of R) {
        const t = this.rockHit(o, d, it, Math.min(best, L));
        if (t == null) continue;
        best = t;
      }
    return best;
  },
  /* how far along a ray from o (dir d) a rock's surface is, if nearer than max: marched in its own frame (it turns), then halved down */
  rockHit(o, d, it, max) {
    if (!it.f) return null;
    const Rb = Math.max(it.s.x, it.s.y, it.s.z) * 1.5,
      tc = _wa.subVectors(it.p, o).dot(d);
    if (tc + Rb < 0 || tc - Rb > max || _wa.addScaledVector(d, -tc).lengthSq() > Rb * Rb) return null;
    _wqr
      .setFromAxisAngle(it.ax, it.w * this.T)
      .multiply(it.q0)
      .invert();
    const inside = t => {
      _wb.copy(d).multiplyScalar(t).add(o).sub(it.p).applyQuaternion(_wqr).divide(it.s);
      return _wb.lengthSq() <= rockAt(it.f, _wb.x, _wb.y, _wb.z, _wn).lengthSq();
    };
    const t0 = Math.max(0, tc - Rb),
      t1 = Math.min(max, tc + Rb),
      st = Math.max(1, Math.min(it.s.x, it.s.y, it.s.z) / 8);
    if (inside(t0)) return t0 === 0 ? 0 : null;
    for (let a = t0, b = t0 + st; a < t1; a = b, b += st) {
      b = Math.min(b, t1);
      if (!inside(b)) continue;
      for (let k = 0; k < 7; k++) {
        const m = (a + b) / 2;
        if (inside(m)) b = m;
        else a = m;
      }
      return (a + b) / 2;
    }
    return null;
  },
  /* a mission's moment for the director (the pass over the missions, the user, 2026-12-17: the shuttles at a wreck were seldom seen): the shot
     cut to it — most times, and not more than once a minute and a half; `must`: always, as a runner breaks away. Never over a ship the player
     chose, a shot cued already or one fixed by the tests */
  show(x, dur, must, over) {
    if (typeof CAM === 'undefined' || !CAM.shot || CAM.hold || CAM.want || CAM.force || CAM.forceSub) return;
    if (!must && (this.T - (this.showT || -1e9) < 90 || Math.random() > 0.65)) return;
    this.showT = this.T;
    CAM.cue(over ? { ship: x, dur, kind: 'foe', over: true } : { ship: x, dur });
  }, // over: from behind her, at what she is at (the camera's `foe` shot, the subject's `at`)
  /* what is seen of a mission now, for the status line (js/ui.js `task`): a few words, or '' */
  say(type) {
    const out = this.craft.filter(c => c.out && !c.rush);
    if (type === 'board' || type === 'lane') {
      const c = this.guests.find(c => c.role === 'insp' && !c.gone && !c.dead && !c.done);
      return !c
        ? 'waiting for the next hauler'
        : c.rogue === 'run'
          ? 'a hauler runs'
          : c.rogue === 'fire'
            ? 'a hauler opened fire'
            : c.rogue === 'caught'
              ? 'the runner stopped'
              : c.boarded
                ? 'boarding a hauler'
                : c.hold > 1e8 && !c.leg
                  ? 'a hauler lying to'
                  : 'a hauler coming in';
    }
    if ((type === 'rescue' || type === 'inspect') && this.drifter)
      return out.some(c => !c.leg && c.atW)
        ? type === 'rescue'
          ? 'a shuttle at the wreck'
          : 'a party aboard her'
        : out.some(c => c.leg && c.leg.to.wreck)
          ? 'a shuttle on its way to her'
          : '';
    if (type === 'deflect') {
      const n = out.filter(c => c.push).length;
      return this.defV && this.defV.length() > 0.5
        ? 'the rock moving off'
        : n
          ? `${n} drone${n > 1 ? 's' : ''} pushing`
          : '';
    }
    if (type === 'survey') {
      const n = out.filter(c => c.key === 'drone').length;
      return n ? `${n} drone${n > 1 ? 's' : ''} out surveying` : '';
    }
    if (type === 'patrol') {
      const sh = FLEET.ships.find(s => s.work && ['corvette', 'frigate', 'destroyer'].includes(s.key));
      return sh ? `the ${sh.key} on a sweep` : '';
    }
    if (type === 'watch')
      return this.guests.some(c => c.role === 'shadow' && !c.gone && !c.leg) ? 'a Covenant guardship watching' : '';
    if (type === 'evac') {
      const n = out.filter(c => c.key === 'shuttle').length;
      return n ? `${n} shuttle${n > 1 ? 's' : ''} at work` : '';
    }
    return '';
  },
  /* what the cameras may look at: a tug or a shuttle with a good way still to go; the haulers lying off the station; the hull adrift */
  subjects(way) {
    const out = [];
    /* under way: the haulers flown with, a hauler in tow (they are in the group's own frame) */
    if (way) {
      for (const c of this.guests)
        if (!c.gone && (c.role === 'escort' || c.role === 'towing'))
          out.push({ p: c.pos, R: c.S.R, w: c.role === 'towing' ? 2 : 1.2, ship: c, guest: true });
      return out;
    }
    for (const c of this.craft) {
      const msn =
          c.out &&
          !c.rush &&
          (c.leg ? c.leg.to.wreck || c.leg.to.board || c.leg.to.dive : (c.atW || c.atB || c.atD) && c.hold > 4),
        at = c.leg
          ? c.leg.to.board || (c.leg.to.wreck && this.drifter) || (c.leg.to.dive && this.recP && { p: this.recP })
          : c.atB || (c.atW && this.drifter) || (c.atD && this.recP && { p: this.recP });
      if (msn) out.push({ p: c.pos, R: 45, w: 2.5, ship: c, boat: true, at: at && (at.pos || at.p) });
      // a shuttle across to a hull adrift or alongside a hauler boarded: what the mission is (the camera stands back for both)
      else if (c.out && !c.rush && c.key !== 'drone' && c.leg && c.leg.T - c.leg.t > 24)
        out.push({ p: c.pos, R: Math.max(16, c.S.R * 1.4), w: c.load ? 1.3 : 0.5, ship: c, boat: true });
    }
    for (const c of this.craft)
      if (c.out && !c.rush && !c.leg && c.atS && c.hold > 10)
        out.push({ p: c.pos, R: 30, w: 1.2, ship: c, boat: true }); // a survey drone at her station, the ground below
    if (this.defRock && this.scene('deflect')) {
      const it = this.defRock;
      out.push({ p: it.p, R: Math.max(it.s.x, it.s.y, it.s.z) * 1.8, w: 2.2, ship: it });
    } // the rock being turned aside, its drones on it
    for (const c of this.craft)
      if (c.fit && !c.leg && c.hold > 8) out.push({ p: c.pos, R: 40, w: 2, ship: c, boat: true, at: c.fit }); // a tug at a frame of the outpost
    for (const c of this.craft) if (c.cut && c.hold > 20) out.push({ p: c.pos, R: 60, w: 2.2, ship: c, boat: true }); // a drone at its cutting
    for (const c of this.guests)
      if (!c.gone && !c.dead && (c.rogue === 'run' || c.rogue === 'fire'))
        out.push({ p: c.pos, R: c.S.R, w: 2.5, ship: c, guest: true });
      else if (!c.gone && (c.hold > 1e8 || c.call || (c.prowler && c.leg && c.leg.T - c.leg.t > 20)))
        out.push({ p: c.pos, R: c.S.R, w: c.boarded || c.role === 'shadow' ? 1.5 : 0.8, ship: c, guest: true });
    if (this.drifter) out.push({ p: this.drifter.p, R: this.drifter.R, w: 1.5, ship: { key: 'drifter' }, guest: true });
    for (const c of this.guests)
      if (c.lift && !c.gone && ['close', 'undock', 'turn', 'burn'].includes(c.lift.ph))
        out.push({ p: c.pos, R: 45, w: 1.6, ship: c, guest: true }); // a lifter coming in, or leaving (stage 24)
    return out;
  }
};
const CIVIL_PAL = { hull: 0xb8b1a4, hull2: 0x7d776b, plate: 0xa49d90, accent: 0xb0662a, warn: 0xd8a13a }; // a hauler of nobody's in particular (stage 16)
const _wa = new V3(),
  _wb = new V3(),
  _wo = new V3(),
  _wq = new THREE.Quaternion(),
  _wray = new THREE.Ray(),
  _wr2 = new THREE.Ray(),
  _wn = new V3(),
  _wqr = new THREE.Quaternion(),
  _wX = new V3(1, 0, 0),
  _wY = new V3(0, 1, 0),
  _w0 = new V3(),
  _wm = new THREE.Matrix4(),
  _wgA = new V3(),
  _wgB = new V3(),
  _wgQ = new THREE.Quaternion(), // (a guest's guns: what they train on, in her own frame)
  _dkM = new THREE.Matrix4(),
  _dkX = new V3(),
  _dkT = new V3(),
  _dkZ = new V3();
