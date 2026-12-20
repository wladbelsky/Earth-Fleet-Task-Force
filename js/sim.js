'use strict';
/* ===== The game: the task force's books, places to go, missions, the executive officer, the save =====
   No drawing here and nothing of the screen: `SIM` is rules over a plain state (`SIM.S`, what `SAVE` writes), so the
   time away can be played through in a blink and the tests can run it without a frame.
   **Places and missions are two things** (the user, 2026-12-14):
   - **A place** is somewhere to go — for any reason or none. Some are always there (the stations: the yards and
     supply stations, the factions' own); some are found and lost again (`spawn`: a field of rocks with so much ore in
     it, a raiders' den, an orbit round some moon, a Covenant vigil), so the group is never sent to the same den twice.
   - **What happens at a place goes on for as long as the group stays** (`work`, by the place's kind — `op`): at rocks
     the holds fill, the longer the more, up to what they carry; at a supply station the tanks, magazines and spares
     fill, paid from the budget as they do, up to full; at a raiders' rock the base is worn down until it is gone;
     elsewhere the group keeps its station. Time on station is the game's hours (`RATE`: two a minute), so a day's
     work beside a day's flight is a day.
   - **A mission** points at a place and asks something there: destroy the base; bring so many tons of ore to this
     station (mined anywhere); hold this station so many hours. Offers stand a while and go — **an accepted mission
     stays until it is done** (`accept`, up to `JOBS` at once). Its grant is a part for the work and a part for the
     distance (`far`); **skipping a flight** (`skip`: hidden in the menu) forfeits the distance part of every mission at
     where the flight was bound.
   **The budget is allotted, never earned** (a part of a fleet has no money of its own): so much an hour from the
   command, and the missions' grants. It is spent on resupply (from stage 7: ships, refits).
   **The XO** (off by default — the user's word) flies the group when he is on: resupplies when low, accepts the
   best offers, goes where the accepted missions want it, mines for a delivery. **Away**: the time since the wallpaper
   was last seen, up to a cap by TIME (`awayCap`), is played through — a flight under way ends, the work on station goes on, the XO
   (if on) carries on — and told once.
   Board: most offers are local (a flight under `LOCAL_DAYS`), `DISTANT` of them far.
   State: { v, seed, n, budget, fuel, ammo, spares, ore, rating, done, standing, xo, loc, dest, ms, extra, seen, places
   (the found ones: their LOCATIONS entries with `hp` / `rich`), offers, jobs, log, tally }. */
const SIM = {
  S: null,
  on: true,
  wait: 0,
  xoT: 0,
  summary: null,
  dirty: 0,
  promoted: null,
  clock: null,
  leaving: null,
  V: 2,
  GRANT: 60,
  RATE: 120,
  HOLD: 200,
  JOBS: 5,
  OFFERS: 6,
  DISTANT: 2,
  LOCAL_DAYS: 2,
  XO_WAIT: 14,
  AWAY_CAP: 7 * 86400, // (the time-lapse's, and any TIME not in AWAY_CAPS)
  /* **the time away played through, by TIME** (the user, 2026-12-18: at Realistic a week was not enough to reach the far planets; at Very fast,
     the group waiting with the XO off, every region fell to its floor): some three to four weeks of the game's work at any TIME — a month at
     Realistic, a week at Brisk, two days at Fast, a day at Very fast */
  AWAY_CAPS: { 1: 30 * 86400, 10: 7 * 86400, 100: 2 * 86400, 1000: 86400 },
  awayCap() {
    return this.cine ? this.AWAY_CAP : this.AWAY_CAPS[this.S.rate] || this.AWAY_CAP;
  },
  TELL: 600,
  GRANT_CAP: 24 * 3600,
  RATE0: 10, // TIME a new game begins with: Brisk (the user, 2026-12-17)
  OPS: {
    rocks: 'mine',
    yard: 'supply',
    anchorage: 'supply',
    ring: 'supply',
    port: 'supply',
    spaceport: 'supply',
    depot: 'supply',
    outpost: 'supply',
    den: 'strike',
    lair: 'strike',
    fort: 'strike',
    hideout: 'strike',
    raft: 'strike',
    hold: 'watch',
    vigil: 'watch',
    watch: 'watch',
    cspaceport: 'watch',
    poi: 'observe'
  },
  OPNAME: {
    mine: 'MINING',
    supply: 'RESUPPLY',
    strike: 'RAIDERS',
    watch: 'COVENANT TERRITORY · KEEP OUT',
    idle: 'ORBIT',
    observe: 'POINT OF INTEREST',
    build: 'OUTPOST · BUILDING',
    mend: 'OUTPOST · DAMAGED'
  },
  /* **Shipyards are only where the fleet holds the ground** (the user, 2026-12-14): the Earth's and Mars's. Supply is commoner — the
     yards, the port, the depots and outposts, and now and then a depot found at some moon — but whole regions have none
     (Venus, Mercury, Neptune, the Trojans). The list of places always names the nearest of each (`nearestOf`). */
  YARDS: ['yard', 'ring', 'anchorage'],
  DEPOT_AT: ['phobos', 'deimos', 'ceres', 'vesta', 'io', 'ganymede', 'callisto', 'rhea', 'titan', 'enceladus'],
  isYard(loc) {
    const L = LOCATIONS[loc];
    return !!L && this.YARDS.includes(L.set);
  },
  tag(loc) {
    const P = LOCATIONS[loc] && LOCATIONS[loc].poi;
    if (P) {
      const L = LOCATIONS[loc],
        h = L.until ? (L.until - NAV.ms) / 36e5 : 0;
      return (
        (this.POI[P].cat === 'event' ? 'EVENT' : 'POINT OF INTEREST') +
        (L.seen ? ' · SEEN' : h > 0 && h < 72 ? ` · ${h < 1 ? 'ending' : 'ends in ' + Math.ceil(h) + ' h'}` : '')
      );
    } // (the user, 2026-12-17: places with nothing to do but look)
    {
      const L = LOCATIONS[loc];
      if (L && L.own)
        return L.prog < 1
          ? `OUTPOST · BUILDING ${Math.floor(L.prog * 100)}%`
          : L.dmg
            ? 'OUTPOST · DAMAGED'
            : L.raided
              ? 'OUTPOST · UNDER ATTACK'
              : this.S && this.S.unpaid
                ? 'OUTPOST · UNPAID'
                : 'OUTPOST · RESUPPLY'; // (its upkeep unpaid: it serves nobody — the review, 2026-12-18)
    } // (stage 21)
    if (this.evacAt(loc)) return 'EVACUATION';
    return this.isYard(loc)
      ? 'SHIPYARD'
      : this.hostile(loc)
        ? this.owner(loc) === 'covenant'
          ? 'COVENANT · AT WAR'
          : 'HALDEN-VEY · AT WAR'
        : LOCATIONS[loc].raid
          ? 'MINING · RAIDERS'
          : LOCATIONS[loc].hv
            ? 'HALDEN-VEY CLAIM'
            : this.supplies(loc) && this.op(loc) === 'watch'
              ? 'COVENANT · RESUPPLY'
              : this.op(loc) === 'idle' && LOCATIONS[loc].set
                ? LOCATIONS[loc].set === 'relay'
                  ? 'RELAY STATION'
                  : 'STATION'
                : this.OPNAME[this.op(loc)];
  }, // (a built thing with nothing for the group to do there is no bare orbit: the user, 2026-12-17, of the Proteus Relay)
  nearestOf(what) {
    return (
      this.nearest(k =>
        what === 'yard' ? this.isYard(k) && this.supplies(k) : this.supplies(k) && !this.isYard(k)
      )[0] || null
    );
  },
  /* what a mission may ask. kind: destroy (the base there) · deliver (tons of ore to the station there) · stay (hours on station there). at: the sort of place */
  TYPES: {
    destroy: {
      kind: 'destroy',
      name: 'Destroy the base',
      at: 'raider',
      base: [240, 320],
      w: 1.2,
      text: 'Raiders work from this rock. Wear the base down until nothing answers.'
    },
    deliver: {
      kind: 'deliver',
      name: 'Ore delivery',
      at: 'station',
      tons: [40, 160],
      per: 1.7,
      w: 1.6,
      text: 'Mine it anywhere. Hand it over here.'
    },
    patrol: {
      kind: 'stay',
      name: 'Patrol',
      at: 'orbit',
      hours: [3, 8],
      per: 26,
      w: 1.3,
      text: 'Show the flag and watch the lanes.'
    },
    survey: {
      kind: 'stay',
      name: 'Survey',
      at: 'orbit',
      hours: [2, 6],
      per: 24,
      w: 1,
      text: 'Chart the ground below for the command.'
    },
    drill: {
      kind: 'stay',
      name: 'Gunnery drill',
      at: 'orbit',
      hours: [1, 3],
      per: 32,
      w: 0.8,
      text: 'Targets out, simulated rounds. The crews need the practice.'
    }, // (stage 26, the user: a drill costs nothing — simulated rounds, said so)
    /* **stage 26** (the user, 2026-12-17): a war game with another task force — two groups fight a mock battle, nothing spent, nothing hurt,
       the crews learn (`m.tf` the other group's number) */
    exercise: {
      kind: 'stay',
      name: 'Exercise',
      at: 'orbit',
      hours: [2, 4],
      per: 30,
      w: 0.5,
      text: 'Another task force waits for a war game. Simulated rounds: nothing spent, the crews learn.'
    },
    /* a sealed case to another station by a set hour (`m.cdl`, from the acceptance): paid more the sooner (`m.bonus`), lost if late */
    courier: {
      kind: 'two',
      name: 'Courier run',
      at: 'station',
      base: [110, 180],
      join: 0.2,
      drop: 0.2,
      w: 0.5,
      courier: true,
      under: 'The case is aboard',
      text: 'A sealed case for another station, wanted there by a set hour. Paid for the speed.'
    },
    /* a ship lost in a giant's clouds, her recorder still calling: a boat goes down for it — a little risk to the hulls */
    recorder: {
      kind: 'stay',
      name: 'Recover a flight recorder',
      at: 'giant',
      hours: [1, 2],
      per: 70,
      w: 0.35,
      risk: 0.4,
      text: 'A ship went down into the clouds and her recorder still calls. Send a boat down for it.'
    },
    inspect: {
      kind: 'stay',
      name: 'Inspection',
      at: 'orbit',
      hours: [1, 3],
      per: 34,
      w: 1,
      text: 'A contact that does not answer. Go and look.'
    },
    convoy: {
      kind: 'stay',
      name: 'Convoy escort',
      at: 'station',
      hours: [3, 8],
      per: 30,
      w: 1,
      who: 'consortium',
      text: 'Hold the lane while the haulers load.'
    },
    watch: {
      kind: 'stay',
      name: 'Border watch',
      at: 'covenant',
      hours: [5, 12],
      per: 26,
      w: 0.8,
      against: 'covenant',
      text: "Stand off the Covenant's territory and be seen."
    },
    /* a rich claim (the user, 2026-12-14: "guarding the mining ships from raiders — the same as a mining place, but with enemies and a higher yield:
       valuable asteroids draw pirates"): `raid` on a place of rocks — twice the ore an hour, munitions spent for as long as the group lies there, and no mining without them */
    guard: {
      kind: 'stay',
      name: 'Guard the miners',
      at: 'contested',
      hours: [3, 8],
      per: 34,
      ammo: 1.5,
      w: 1.2,
      who: 'consortium',
      text: 'A rich claim, and the raiders know it. Keep them off the mining ships.'
    },
    blockade: {
      kind: 'stay',
      name: 'Blockade',
      at: 'raider',
      hours: [6, 12],
      per: 28,
      w: 0.7,
      text: 'Nothing goes in or out while the group stands here.'
    },
    /* **stage 16, part one** (the user, 2026-12-17). kind `clear`: so many of something put out of the way (`count`, `rate` an hour by the
       group's firepower, `ammo` and `wear` an hour while at it) — done when the last is; `contra`: the chance an hour that a hauler boarded
       carries contraband (`contraband`: a grant more; she runs or fires); `air`: a hard deadline to be there (`lapse`), offered near only */
    defend: {
      kind: 'clear',
      name: 'Defend the station',
      at: 'station',
      count: [3, 6],
      per: 48,
      rate: 2.5,
      ammo: 4,
      wear: 0.5,
      unit: 'raiders',
      empty: true, // (a station with nobody aboard may have it: the relay)
      w: 0.9,
      text: 'Raiders on the approaches. Drive them off, every one.'
    },
    sweep: {
      kind: 'clear',
      name: 'Clear the approaches',
      at: 'station',
      count: [16, 36],
      per: 7,
      rate: 14,
      ammo: 1.2,
      unit: 'mines',
      empty: true,
      w: 0.8,
      text: 'Mines and wreckage round the station. The point defense takes them one by one.'
    },
    board: {
      kind: 'stay',
      name: 'Station inspection',
      at: 'station',
      hours: [2, 5],
      per: 30,
      contra: 0.35,
      w: 0.9,
      text: 'Board the haulers coming in before they dock.'
    },
    lane: {
      kind: 'stay',
      name: 'Lane inspection',
      at: 'orbit',
      hours: [2, 5],
      per: 30,
      contra: 0.35,
      w: 0.9,
      text: 'Stop the haulers on the lane and board them.'
    },
    rescue: {
      kind: 'stay',
      name: 'Distress call',
      at: 'orbit',
      hours: [1, 2],
      per: 44,
      air: true,
      w: 0.7,
      text: 'A ship adrift, her air running out. Get there in time and take her crew off.'
    },
    // **stage 16, part two** (the user, 2026-12-17). kind `two`: met at a station (`to`), then on to another (`dest`) — `join` hours at the
    // first (the haulers form up; the passengers board), the flight, `drop` hours at the second (ashore); `to` becomes `dest` once joined
    escort: {
      kind: 'two',
      name: 'Escort traders',
      at: 'station',
      base: [140, 220],
      join: 0.5,
      w: 1.0,
      who: 'consortium',
      peace: true,
      under: 'The haulers have formed up',
      text: 'Haulers bound elsewhere, and raiders on the lanes. Meet them and fly them there.'
    },
    ferry: {
      kind: 'two',
      name: 'Carry passengers',
      at: 'station',
      base: [110, 180],
      join: 1,
      drop: 1,
      w: 0.9,
      under: 'The passengers are aboard',
      /* who, and how many (the user, 2026-12-17: for the feel of it — nothing aboard is set apart for them) */
      pax: [
        ['a survey team of {n}', 6, 14],
        ['{n} marines', 24, 60],
        ['a Consortium delegation of {n}', 4, 9],
        ['{n} relief crew', 40, 120],
        ['{n} engineers', 12, 30],
        ['a medical team of {n}', 8, 20]
      ],
      text: 'Take them aboard at one station and ashore at another.'
    },
    evac: {
      kind: 'stay',
      name: 'Evacuate the station',
      at: 'habitat', // (a small station found for it, never a great one: the user, 2026-12-18)
      hours: [2, 3],
      per: 50,
      air: true,
      w: 0.6,
      text: 'An accident aboard. Take the crew off before it is too late.'
    },
    // **stage 16, part three** (the user, 2026-12-17)
    // a tow: a hauler adrift with her drive dead, taken by the tugs (`join`) and brought in to the nearest shipyard on a slow burn (`tow`)
    tow: {
      kind: 'two',
      name: 'Tow a disabled hauler',
      at: 'orbit',
      base: [160, 240],
      join: 1,
      tow: true,
      w: 0.6,
      under: 'The tugs have her',
      text: 'A hauler adrift, her drive dead. The tugs take her; the group brings her in to a yard, slowly.'
    },
    // an interception: a raider ship caught on the way to the place named, halfway, under the burn (`icp`); done there once she is
    intercept: {
      kind: 'stay',
      name: 'Interception',
      at: 'orbit',
      hours: [1, 1],
      base: [200, 300],
      w: 0.7,
      text: 'A raider ship running between two places. Catch her on the way and stop her.'
    },
    /* **the factions both ways** (plan item 19, part three; the user, 2026-12-15). `who`: a faction's own mission — done, its standing +3
       (+10 when it is at war with the group: `peace`, the only ones it offers then). `against`: the command's mission against a faction —
       paid well, its standing `cost` when done (and the hours in the Covenant's zone count as ever). `war`: offered only while that faction
       is at war with the group (−25; `deep`: −50). `tier`: a fight's least and most tier */
    talks: {
      kind: 'stay',
      name: 'Talks under guard',
      at: 'covenant',
      hours: [3, 6],
      per: 30,
      w: 0.6,
      who: 'covenant',
      peace: true,
      text: 'Envoys meet aboard the settlement. Stand guard while they talk.'
    },
    pilgrim: {
      kind: 'two',
      name: 'Escort a Covenant ship',
      at: 'covenant',
      destAt: 'covenant',
      destNear: true,
      base: [150, 230],
      join: 0.5,
      w: 0.5,
      who: 'covenant',
      peace: true,
      under: 'The Covenant ship is with us',
      text: 'One of the Covenant’s ships, bound for another settlement. See her there.'
    },
    scout: {
      kind: 'stay',
      name: 'Scout the border',
      at: 'covenant',
      hours: [2, 5],
      per: 36,
      w: 0.5,
      against: 'covenant',
      cost: 4,
      text: 'Close in on the settlement and chart its defenses. It will not be welcome.'
    },
    cblock: {
      kind: 'stay',
      name: 'Blockade a settlement',
      at: 'covenant',
      hours: [6, 10],
      per: 34,
      w: 0.4,
      against: 'covenant',
      cost: 6,
      text: 'Nothing in or out of the settlement while the group stands here.'
    },
    breach: {
      kind: 'clear',
      name: 'Break the blockade',
      at: 'covenant',
      count: [2, 4],
      per: 120,
      rate: 0.8,
      ammo: 5,
      wear: 0.8,
      unit: 'guardships',
      w: 1.2,
      war: 'covenant',
      tier: [3, 4],
      text: 'The Covenant has closed the lanes. Drive its guardships off.'
    },
    cstrike: {
      kind: 'clear',
      name: 'Strike a settlement',
      at: 'covenant',
      count: [2, 4],
      per: 180,
      rate: 0.5,
      ammo: 6,
      wear: 1,
      unit: 'defenses',
      w: 1,
      war: 'covenant',
      deep: true,
      tier: [4, 4],
      text: "Take out the settlement's gun platforms and guardships until it stops firing."
    },
    claim: {
      kind: 'stay',
      name: 'Hold a disputed claim',
      at: 'hvclaim',
      hours: [4, 8],
      per: 40,
      ammo: 2,
      w: 0.6,
      against: 'consortium',
      cost: 4,
      tier: [2, 3],
      text: 'The command wants this rock. The Consortium’s guards will not give it up.'
    },
    hvboard: {
      kind: 'stay',
      name: 'Board a Halden-Vey convoy',
      at: 'orbit',
      hours: [2, 4],
      per: 36,
      contra: 0.5,
      w: 0.5,
      against: 'consortium',
      cost: 3,
      text: 'The command suspects the Consortium’s cargo. Stop its haulers and look.'
    },
    hvwar: {
      kind: 'clear',
      name: 'Drive off Halden-Vey security',
      at: 'hvstation',
      count: [3, 5],
      per: 90,
      rate: 1.2,
      ammo: 4,
      wear: 0.6,
      unit: 'wardens',
      w: 1.2,
      war: 'consortium',
      tier: [2, 3],
      text: 'The Consortium’s security fleet holds its station against us. Drive it off.'
    },
    // turn an asteroid aside: a rock on its way to a station; drones fit it with thrusters, the mining ship cuts; it leaves its course
    deflect: {
      kind: 'stay',
      name: 'Turn an asteroid aside',
      at: 'rocks',
      hours: [3, 6],
      per: 30,
      w: 0.7,
      text: 'A rock on its way to a station. Fit it with thrusters and push it off its course.'
    }
  },
  /* **threat tiers** (plan item 19, part one; the user, 2026-12-15: the raiders' base was "a target that spits out smaller targets", their skiffs no
     threat to the group as it starts). A fighting mission (`FIGHT`) has a tier: its enemy's firepower `E` in the fleet's own units (`CLASS[].fp`: the
     group the game begins with is 10). The fight goes by the ratio of the two (`ratio`: 1 is the group as it began against the first tier): how fast the
     group gets on (`gain`), how hard it is hit (`hit`: the hours' hull wear × ratio^−1.3), how much it fires (`ammoK`). A tier is offered from a
     rating up (`rating`: a use for the ranks and the great ships); its grant × `pay`. Under `BREAK` % of the hulls the group cannot fight: it stands
     off, nothing done, nothing spent — it must go and be mended. On the screen (js/work.js, js/battle.js): ● skiffs; ●● skiffs and a hulk; ●●● a
     flotilla with captured warships; ●●●● the raiders' flagship (a captured battleship) and her escort */
  THREATS: [
    null,
    { E: 5, pay: 1, rating: 0, name: 'Light' },
    { E: 7, pay: 1.6, rating: 4, name: 'Moderate' },
    { E: 14, pay: 2.5, rating: 20, name: 'Heavy' },
    { E: 24, pay: 3.8, rating: 35, name: 'Extreme' }
  ],
  FIGHT: { destroy: 1, blockade: 1, guard: 1, defend: 1, intercept: 1, breach: 1, cstrike: 1, claim: 1, hvwar: 1 },
  BREAK: 15,
  /* **whose a place is** (plan item 19, part three): the Covenant's settlements; the Consortium's depots, works and claims (`L.hv`) */
  owner(loc) {
    const L = LOCATIONS[loc];
    if (!L) return null;
    if (this.op(loc) === 'watch') return 'covenant';
    if (L.hv || L.set === 'depot' || L.set === 'works') return 'consortium';
    return null;
  },
  WAR: -25,
  atWar(f, deep) {
    return !!this.S && this.S.standing[f] <= (deep ? 2 * this.WAR : this.WAR);
  },
  /* where the group may resupply: a supply station not at war with it, and a Covenant settlement where it is trusted (+30) */
  supplies(loc) {
    if (LOCATIONS[loc] && LOCATIONS[loc].own && this.S && this.S.unpaid) return false; // (its upkeep unpaid: stage 21)
    const o = this.op(loc);
    if (o === 'supply') return !this.hostile(loc);
    return o === 'watch' && !!this.S && this.S.standing.covenant >= 30;
  },
  /* standing moved (the radio speaks of it as it crosses a line: `grow`) */
  stand(f, d, quiet) {
    const S = this.S;
    S.standing[f] = clamp(S.standing[f] + d, -100, 100);
    if (!quiet) this.dirty = 1; // (quiet: the hours' drift, every frame — saved with the rest every half minute: the review, 2026-12-16)
  },
  /* **a stronghold is fought in steps** (plan item 19, part two): its platforms take the first `FORT.plats` of its 100, its batteries the next
     `FORT.bat`, the station the rest. While they stand they add to what the group suffers (`hit` × `fortK`); the screen follows (js/battle.js) */
  FORT: { plats: 40, bat: 30 },
  fort(loc) {
    const L = LOCATIONS[loc];
    if (!L || L.set !== 'fort') return null;
    const n = L.plats || 0,
      hp = L.hp == null ? 100 : L.hp,
      cut = 100 - this.FORT.plats;
    return {
      n,
      plats: n ? clamp(Math.ceil(((hp - cut) * n) / this.FORT.plats - 1e-9), 0, n) : 0,
      bat: hp > cut - this.FORT.bat,
      hp
    };
  },
  fortK(loc) {
    const f = this.fort(loc);
    return f ? 1 + 0.2 * f.plats + (f.bat ? 0.4 : 0) : 1;
  },
  maxTier() {
    let t = 1;
    for (let i = 2; i < this.THREATS.length; i++) if (this.S.rating >= this.THREATS[i].rating) t = i;
    return t;
  },
  /* a tier for something new: any the rank allows, the highest of them a little likelier; `lo` the least it may be */
  pickTier(lo) {
    const mt = this.maxTier();
    if ((lo || 1) > mt) return 0;
    const ts = [];
    for (let t = lo || 1; t <= mt; t++) ts.push(t);
    let w = this.rnd() * ts.reduce((a, t) => a + (t === mt ? 1.5 : 1), 0);
    return ts.find(t => (w -= t === mt ? 1.5 : 1) < 0) || mt;
  },
  /* the tier of a mission (a base's and a rich claim's are their place's), of what is fought at a place */
  tierOf(m) {
    if (!m) return 0;
    if (!this.FIGHT[m.type]) return 0;
    return m.tier || (LOCATIONS[m.to] && LOCATIONS[m.to].tier) || 1;
  },
  tierAt(loc) {
    const S = this.S,
      L = LOCATIONS[loc];
    if (!S || !L) return 0;
    let t = (L.hp > 0 || L.raid) && this.op(loc) !== 'watch' ? L.tier || 1 : 0;
    if (this.hostile(loc)) t = Math.max(t, this.owner(loc) === 'covenant' ? 3 : 2); // a faction at war at its own place
    for (const m of S.jobs)
      if (m.to === loc && this.FIGHT[m.type] && m.type !== 'intercept') t = Math.max(t, this.tierOf(m)); // (an interception is fought on the way)
    return t;
  },
  /* the group's firepower against the enemy's: measured from the group the game began with (`power`: 1 for the default seven ships, firepower 10)
     against the first tier's — so a game begun with another group is weighed the same way */
  ratio(t) {
    return (this.power() * this.THREATS[1].E) / this.THREATS[t || 1].E;
  },
  odds(t) {
    const r = this.ratio(t);
    return r >= 1 ? 'superior' : r >= 0.65 ? 'even' : 'outmatched';
  },
  gain(t) {
    return clamp(this.ratio(t), 0.15, 4);
  },
  hit(t) {
    return clamp(Math.pow(1 / Math.max(0.05, this.ratio(t)), 1.3), 0.25, 8) * (1 - this.ew());
  },
  /* **the electronic-warfare ships** (stage 25): each in action takes 15 % off the enemy's hits (+5 a step of her gear), 35 % at most — their
     missiles lured off by decoys, their fire control jammed (js/battle.js shows the decoys) */
  EW_CAP: 0.35,
  ew() {
    const S = this.S;
    if (!S || !S.ships) return 0;
    let k = 0;
    S.ships.forEach((s, i) => {
      if (s.key === 'ewar' && this.dmgOf(i) <= 70) k += 0.15 + 0.05 * ((s.up && s.up.gear) || 0);
    });
    return Math.min(this.EW_CAP, k);
  },
  ammoK(t) {
    return Math.sqrt(this.THREATS[t || 1].E / 5);
  },
  broken() {
    return this.S.hull < this.BREAK;
  },
  fresh(seed) {
    return {
      v: this.V,
      seed: seed || Date.now() >>> 0,
      n: 0,
      budget: 400,
      fuel: 100,
      ammo: 100,
      spares: 100,
      ore: 0,
      rating: 0,
      done: 0,
      standing: { consortium: 0, covenant: 0 },
      sec: null,
      xo: false,
      loc: null,
      dest: null,
      ms: 0,
      extra: 0,
      rate: 1,
      trip: null,
      next: null,
      hull: 100,
      seen: Date.now(),
      places: {},
      offers: [],
      jobs: [],
      log: [],
      tally: {}
    };
  },
  rnd() {
    const S = this.S;
    S.n = (S.n + 1) >>> 0;
    let s = (S.seed + Math.imul(S.n, 0x9e3779b1)) >>> 0;
    s = Math.imul(s ^ (s >>> 15), 1 | s);
    s = (s + Math.imul(s ^ (s >>> 7), 61 | s)) ^ s;
    return ((s ^ (s >>> 14)) >>> 0) / 4294967296;
  }, // the game's own stream: a save carries it on
  ri(a, b) {
    return a + Math.floor(this.rnd() * (b - a + 1));
  },
  /* one of a list by weights (`w(x)`) */
  wpk(a, w) {
    let x = this.rnd() * a.reduce((s, k) => s + w(k), 0);
    return a.find(k => (x -= w(k)) < 0) || a[a.length - 1];
  },
  pk(a) {
    return a[Math.floor(this.rnd() * a.length)];
  },
  /* **The game's time is real time** (the user, 2026-12-14: "one to one"), and **TIME shortens, it does not speed** (the user, 2026-12-16: words, not
     multipliers; what happens on the screen keeps its pace): `S.rate` is how many times shorter a flight and the work at a place are — the date
     runs with the clock always; a flight is shorter as if her drive pushed `rate²` times harder (`drive`: fixed for a flight once begun — a change
     counts from the next), the hours at a place go quicker, but less so (`WORKR`: 3, 10, 30). The map still tells her real drive (js/chart.js). `cine` (?pace=: the
     tests, the sheets): the first design's time-lapse — a flight in minutes, `RATE` on station. */
  RATES: [1, 10, 100, 1000],
  TIMES: { 1: 'Realistic', 10: 'Brisk', 100: 'Fast', 1000: 'Very fast' },
  cine: false,
  WORKR: { 1: 1, 10: 3, 100: 10, 1000: 30 }, // the work at a place is shortened less than a flight (the user, 2026-12-17)
  /* **a mission's grant for the work by TIME** (stage 27, the user, 2026-12-18: at Brisk the XO did three times as many missions a day and the
     budget piled up — some 3300 a day): set when it is offered, so the card says what is paid */
  PAYR: { 1: 1, 10: 0.6, 100: 0.5, 1000: 0.5 },
  payK() {
    return this.cine ? 1 : this.PAYR[this.S.rate] || 1;
  },
  rate() {
    return this.cine ? this.RATE : this.WORKR[this.S.rate] || 1;
  }, // how much quicker the hours at a place go (a flight's: `drive`)
  setRate(r) {
    const S = this.S;
    if (!this.RATES.includes(r)) return false;
    S.rate = r;
    this.drive();
    this.dirty = 1;
    return true;
  },
  /* the group's drive as the navigator flies it: her own (the drives' upgrades), and TIME's shortening — that of the flight under way while there is one */
  drive() {
    const S = this.S,
      b = this.cine ? 1 : (S.dest && S.trip && S.trip.b) || S.rate || 1;
    NAV.boost = b;
    NAV.accel =
      this.ACC * this.thrust() * b * b * (S.jobs && S.jobs.some(m => m.type === 'tow' && m.leg === 1) ? 0.25 : 1); // a hauler in tow: a quarter of the thrust
  },
  date() {
    return NAV.ms + (this.S ? this.S.extra : 0);
  }, // the game's date: the sky's, and the hours worked on station since the group came
  /* how far a place is from where the group is, AU, and the days the flight takes */
  far(to, from) {
    const ms = NAV.ms,
      d = vlen(vsub(SOL.orbit(to, ms).pos, SOL.orbit(from || this.S.loc || NAV.loc, ms).pos));
    return { au: d / AU, days: (2 * Math.sqrt((d * 1000) / NAV.accel)) / 86400 };
  },
  /* the hours a flight there takes now, with the TIME chosen now (under way the drive keeps the flight's own: js/sim.js `drive`) */
  flightH(to, from) {
    const f = this.far(to, from);
    return f.days * 24 * (this.cine ? 1 : (NAV.boost || 1) / (this.S.rate || 1));
  },
  /* **where the board is reckoned from** (the user, 2026-12-16: halfway to Neptune the local offers were still the Earth's): the place the
     group lies at, and once it is under way the place it is bound for — what is near, what is offered near, what a mission pays for the
     distance; forming up it is still where it lies */
  here() {
    const S = this.S;
    return S.dest && S.trip && !(this.leaving && !this.leaving.gone)
      ? S.next && LOCATIONS[S.next]
        ? S.next
        : S.dest
      : S.loc;
  },
  isLocal(to, from) {
    const h = from || this.here();
    return to === h || this.far(to, h).days * (NAV.boost || 1) < this.LOCAL_DAYS;
  }, // by the flight as the physics has it, whatever TIME shortens it to (local offers, an ambush's odds)
  /* ---- **security of the regions** (stage 20, the user, 2026-12-17: a living system, X4's kind) ----
     The system in seven regions, each with a security 0–100 (`S.sec`). It falls by itself towards its floor (the raiders grow where nobody
     looks: `drift`, by the date — TIME quickens it as it does the work) and never stays at the top; the group's work raises it (`secAdd`):
     lying there, the missions against the raiders done there (`SEC`), a base destroyed most of all. It weighs the ambushes, the board's mix,
     where the raiders' places are found, and the XO's redeployments (`roam`). Away it is counted the same. */
  REGIONS: {
    earth: { name: 'Earth and the Moon', short: 'Earth', start: 80, floor: 55 },
    inner: { name: 'Venus and Mercury', short: 'Venus', start: 55, floor: 30 },
    mars: { name: 'Mars', short: 'Mars', start: 70, floor: 45 },
    belt: { name: 'The belt', short: 'Belt', start: 40, floor: 15 },
    jupiter: { name: 'Jupiter', short: 'Jupiter', start: 45, floor: 20 },
    saturn: { name: 'Saturn', short: 'Saturn', start: 45, floor: 20 },
    outer: { name: 'The far planets', short: 'Far planets', start: 30, floor: 10 }
  },
  SEC_TAU: 120, // the fall: (security − floor) × e^(−h / SEC_TAU) over h of the world's hours — some five days to lose two thirds of what was won
  SEC_HERE: 0.2, // the group lying in a region: so much an hour (showing the flag)
  /* what a mission done raises its region's security by (a base destroyed: `SEC_BASE`, whoever asked for it) */
  SEC: {
    blockade: 8,
    defend: 8,
    patrol: 6,
    intercept: 6,
    guard: 5,
    lane: 5,
    board: 4,
    sweep: 4,
    convoy: 4,
    escort: 3,
    rescue: 2,
    inspect: 2,
    tow: 1
  },
  SEC_BASE: 15,
  SEC_FORT: 22,
  /* the board's mix by it: the work against the raiders likelier where they are many, trade and the quiet work where it is safe */
  CIVIL: ['deliver', 'survey', 'ferry', 'convoy', 'escort', 'drill', 'deflect', 'exercise', 'courier'],
  regionOf(loc) {
    const L = LOCATIONS[loc] || (BODIES[loc] ? { body: loc } : null); // (a place, or a body by its key: `spawn`'s hosts)
    if (!L) return null;
    if (L.body) {
      const b = (BODIES[L.body] && BODIES[L.body].parent) || L.body;
      return b === 'earth'
        ? 'earth'
        : b === 'mercury' || b === 'venus' || b === 'sun'
          ? 'inner'
          : b === 'mars'
            ? 'mars'
            : b === 'ceres' || b === 'vesta'
              ? 'belt'
              : b === 'jupiter'
                ? 'jupiter'
                : b === 'saturn'
                  ? 'saturn'
                  : 'outer';
    }
    if (L.lead) return L.lead === 'jupiter' ? 'jupiter' : 'mars';
    if (L.sun) {
      const a = L.sun.a;
      return a < 0.85
        ? 'inner'
        : a < 1.25
          ? 'earth'
          : a < 1.9
            ? 'mars'
            : a < 4
              ? 'belt'
              : a < 7
                ? 'jupiter'
                : a < 14
                  ? 'saturn'
                  : 'outer';
    }
    const S = this.S;
    return L.way && S && S.trip && S.trip.from !== loc ? this.regionOf(S.trip.from) : null; // (a stop in deep space: the region it set out from)
  },
  /* a region's security, and how dangerous it is (1 − security / 100); a place's by its region */
  sec(r) {
    const S = this.S;
    return r && S.sec && S.sec[r] != null ? S.sec[r] : 50;
  },
  danger(r) {
    return clamp(1 - this.sec(r) / 100, 0, 1);
  },
  /* the fall by itself, from the last time it was reckoned to the date now */
  drift() {
    const S = this.S;
    if (!S || !S.sec) return;
    const now = this.date(),
      h = Math.min(24 * 60, (now - (S.secT || now)) / 3.6e6); // (by the clock, not quickened by TIME: stage 27, the user — at Brisk every region the group was not in lay at its floor)
    S.secT = now;
    if (!(h > 0)) return;
    const guard = {};
    for (const k of this.posts()) {
      const L = LOCATIONS[k];
      if (L.mods.def && L.prog >= 1 && !L.dmg) guard[this.regionOf(k)] = (guard[this.regionOf(k)] || 0) + 1;
    } // (an outpost's defense: the fall half as quick again for each — slower, never stopped: the user)
    for (const r in this.REGIONS) {
      const f = this.REGIONS[r].floor;
      S.sec[r] = f + (S.sec[r] - f) * Math.exp(-h / (this.SEC_TAU * (1 + 0.5 * (guard[r] || 0))));
      this.secTell(r);
    }
    this.postTick(h);
  },
  secAdd(r, d, quiet) {
    const S = this.S;
    if (!r || !S.sec || !(r in S.sec) || !d) return;
    S.sec[r] = clamp(S.sec[r] + d, 0, 100);
    this.secTell(r);
    if (!quiet) this.dirty = 1;
  }, // (quiet: by the hour — no save a frame)
  /* told on the radio as a region crosses a line, once each way (`S.secTold`) */
  secTell(r) {
    const S = this.S,
      v = S.sec[r],
      t = (S.secTold = S.secTold || {}),
      R = this.REGIONS[r];
    if (v < 25 && !t[r + '-'] && S.done > 0) {
      t[r + '-'] = 1;
      this.radio(
        'EARTH COMMAND',
        `Raider activity is rising around ${R.name === 'The belt' ? 'the belt' : R.name === 'The far planets' ? 'the far planets' : R.name}. Ships there are asking for escorts.`
      );
      this.ev('secdown');
    } else if (v > 35) t[r + '-'] = 0;
    if (v > 80 && !t[r + '+'] && S.done > 0) {
      t[r + '+'] = 1;
      this.radio('EARTH COMMAND', `${R.name} quiet: the lanes are safe. Well done, Task Force 7.`);
      this.ev('secup');
    } else if (v < 70) t[r + '+'] = 0;
  },
  /* **the XO redeploys now and then** (the user, 2026-12-17: he took only near missions, so the group stayed at the Earth for ever): a chance of 1–5 %
     at each mission he takes — the longer the group has kept to one region, the likelier — that he takes the best distant one instead,
     the most dangerous region's first */
  roam() {
    const S = this.S;
    return 0.01 + 0.04 * Math.min(1, (S.regH || 0) / 240);
  },
  burn(au) {
    const S = this.S,
      k =
        S && S.mods
          ? (S.mods.tanks >= 1 ? 0.75 : 1) *
            (1 - 0.1 * Math.max(0, this.count('tanker') - 1)) *
            (1 - 0.03 * this.sum('gear', 'tanker'))
          : 1;
    return au <= 0 ? 0 : Math.round((3 + 5.5 * Math.log10(1 + au * 12)) * k);
  }, // reaction mass a transfer takes, % of the tanks
  can(to) {
    return this.S.fuel >= this.burn(this.far(to).au);
  },
  /* raw: what the place is for, whatever goes on there now (`sort`: which missions it takes) */
  op(loc, raw) {
    const L = LOCATIONS[loc];
    if (L && L.own) return L.prog < 1 ? 'build' : L.dmg ? 'mend' : 'supply'; // an outpost of the group's (stage 21)
    const o = (L && this.OPS[L.set]) || 'idle';
    return o === 'supply' && !raw && this.evacAt(loc) ? 'idle' : o;
  },
  /* a station being evacuated serves nobody (the user, 2026-12-18: the group resupplied from it meanwhile) */
  evacAt(loc) {
    return !!this.S && this.S.jobs.some(m => m.type === 'evac' && m.to === loc);
  },
  sort(loc) {
    const o = this.op(loc, true);
    if (LOCATIONS[loc] && LOCATIONS[loc].own) return 'post'; // (no mission goes to an outpost but its own defense: stage 21)
    return o === 'observe'
      ? 'poi'
      : o === 'strike'
        ? 'raider'
        : o === 'watch'
          ? 'covenant'
          : LOCATIONS[loc].set === 'habitat' && LOCATIONS[loc].gen
            ? 'habitat'
            : o === 'supply' || ['works', 'relay', 'habitat'].includes(LOCATIONS[loc].set) // (Kasei, Asgard: a station — the review, 2026-12-18)
              ? 'station'
              : o === 'mine'
                ? LOCATIONS[loc].raid
                  ? 'contested'
                  : LOCATIONS[loc].hv
                    ? 'hvclaim'
                    : 'rocks'
                : 'orbit';
  }, // the sort of place a mission asks for
  alive(loc) {
    const L = LOCATIONS[loc];
    return !!L && !(L.hp <= 0) && !(L.rich <= 0) && !(L.until && NAV.ms > L.until);
  }, // (a point of interest's event over: gone)
  /* ---- **points of interest** (the user, 2026-12-17): places with nothing to do but go and look — found and lost again as the rest,
     an event gone in a day or two. The group lying there watches for `obs` minutes of the game (10–30, by TIME as the work), then it is
     logged (`S.atlas`, the kinds seen `S.poiK`), said on the radio, and a citation for every kind of a sort (`cat`) ---- */
  POI: {
    comet: { cat: 'nature', at: ['inner'], life: [20, 40] },
    binary: { cat: 'nature', at: ['belt', 'trojans'], name: 'Binary asteroid' },
    pole: { cat: 'nature', at: ['saturn'], name: 'Saturn, above the pole' },
    derelict: { cat: 'traces', at: ['moon', 'mars', 'venus', 'mercury', 'jupiter', 'saturn', 'titan', 'uranus'] },
    debris: { cat: 'traces', at: ['mars', 'jupiter', 'saturn', 'belt', 'trojans'], name: 'Old battlefield' },
    graveyard: { cat: 'traces', at: ['earth', 'mars', 'jupiter'], name: 'Graveyard orbit' },
    memorial: {
      cat: 'traces',
      at: ['moon', 'mars', 'venus', 'mercury', 'jupiter', 'europa', 'saturn', 'titan', 'uranus', 'neptune'],
      name: 'Memorial beacon'
    },
    build: { cat: 'traces', at: ['earth', 'moon', 'mars', 'ganymede', 'titan'], name: 'Construction site' },
    city: { cat: 'traces', at: ['earth', 'moon', 'mars', 'ganymede', 'saturn'], name: 'City under construction' }, // (the user, 2026-12-18)
    shrine: { cat: 'traces', at: ['venus', 'mercury', 'titan', 'uranus', 'neptune'], name: 'Covenant shrine' },
    hvworks: { cat: 'traces', at: ['belt', 'trojans'], name: 'Abandoned Halden-Vey works' },
    hulks: { cat: 'traces', at: ['belt', 'trojans'], name: 'Raider ship graveyard' },
    meet: { cat: 'event', at: ['earth', 'moon', 'mars', 'jupiter', 'saturn'], life: [1, 2] },
    scuttle: { cat: 'event', at: ['jupiter', 'saturn', 'uranus', 'neptune'], name: 'Scuttled station', life: [1, 2] },
    drive: { cat: 'event', at: ['earth', 'moon', 'mars'], name: 'Drive trials', life: [1, 2] }
  },
  POICAT: { nature: 'Natural', traces: 'Traces of people', event: 'Events' },
  POILABEL: {
    comet: 'Comet',
    binary: 'Binary asteroid',
    pole: "Saturn's pole",
    derelict: 'Derelict',
    debris: 'Old battlefield',
    graveyard: 'Graveyard orbit',
    memorial: 'Memorial beacon',
    build: 'Construction site',
    city: 'City going up',
    shrine: 'Covenant shrine',
    hvworks: 'Halden-Vey works',
    hulks: 'Raider graveyard',
    meet: 'Another task force',
    scuttle: 'Station scuttled',
    drive: 'Drive trials'
  },
  FIRST: [
    'Amara',
    'Lev',
    'Mei',
    'Tomas',
    'Ingrid',
    'Ravi',
    'Elena',
    'Kofi',
    'Hana',
    'Mateo',
    'Sofia',
    'Yusuf',
    'Nadia',
    'Oskar',
    'Leila',
    'Jonas',
    'Aiko',
    'Diego',
    'Freya',
    'Idris'
  ],
  LAST: [
    'Okafor',
    'Brandt',
    'Sun',
    'Novak',
    'Lindqvist',
    'Mehta',
    'Rossi',
    'Mensah',
    'Sato',
    'Alvarez',
    'Kowalski',
    'Haddad',
    'Petrova',
    'Berg',
    'Farah',
    'Weiss',
    'Tanaka',
    'Morales',
    'Nilsen',
    'Karimi'
  ],
  OLD_SHIPS: ['Long Reach', 'First Light', 'Harbinger', 'Wayfarer', 'Kestrel Nine', 'Saltmarsh', 'Corvid', 'Lodestar'],
  /* what is said when one is logged (the place's own words: `L.say`, made when it is found) */
  POISAY: {
    comet: 'The comet logged: a nucleus of a few kilometers, the tail past the edge of the sensors.',
    binary: "Two rocks in each other's grip, round and round. Logged.",
    pole: "Saturn's pole below us, the rings whole round it. Logged and sent home.",
    debris: 'What is left of an old fight. No names on the plates. Logged.',
    graveyard: 'Hulls laid up in rows for the breakers. Logged.',
    build: 'A frame the size of a town, the welders at it day and night. Logged.',
    city: 'A city going up: one drum sealed and lit inside, the next still bare ribs in the scaffold. Logged.',
    shrine: 'A Covenant shrine: its lamps lit, nobody in sight. We kept our distance.',
    hvworks: 'Halden-Vey left here in a hurry: the furnaces cold, the pods still in their racks.',
    hulks: 'Where the raiders leave what they cannot fly. Nothing worth taking.',
    scuttle: 'She is gone into the clouds: a long streak of light, then nothing.',
    drive: 'The trial ship has run her burn. A record, they say.'
  },
  /* a place for a point of interest: a token of `POI.at` — a body, the belt, the Trojans, the inner system (a comet's own circle) */
  poiPlace(tok, kind, h) {
    const r = () => this.rnd();
    if (tok === 'inner') return { sun: { a: +(0.8 + r() * 1.6).toFixed(2), L0: r() * 360, inc: 8 + r() * 30 } };
    /* a near one in the belt or among the Trojans: beside the point the group is bound for or lies at, as `spawn` puts its near ones (the review, 2026-12-17: one at a
       longitude by chance was days off, so none came out near and one was made every five seconds) */
    if (tok === 'belt')
      return h && h.sun
        ? { sun: { a: h.sun.a, L0: h.sun.L0 + (r() - 0.5) * 0.8, inc: h.sun.inc } }
        : { sun: { a: 2.2 + r() * 1.1, L0: r() * 360, inc: r() * 8 } };
    if (tok === 'trojans')
      return h && h.lead === 'jupiter'
        ? { lead: 'jupiter', deg: h.deg + (r() - 0.5) * 0.5 }
        : { lead: 'jupiter', deg: (r() < 0.5 ? -60 : 60) + (r() - 0.5) * 12 };
    if (kind === 'pole') return { body: tok, r: 9, pole: true };
    if (kind === 'scuttle') return { body: tok, alt: 350 + Math.round(r() * 250), inc: Math.round(r() * 40) }; // (low over the clouds: she is seen to go in)
    const big = BODIES[tok].R > 20000,
      L = { body: tok, inc: Math.round(r() * 60) };
    if (big) Object.assign(L, { r: +((kind === 'scuttle' ? 1.6 : 2.4) + r() * 4).toFixed(1), dawn: 25 });
    else L.alt = Math.round(BODIES[tok].R * (0.12 + r() * 0.9) + 120);
    return L;
  },
  /* a point of interest found: of the kind asked (or one by chance — the kinds not yet seen likelier), near or far; its key, or null */
  poiSpawn(local, kind) {
    const S = this.S,
      h = LOCATIONS[this.here()],
      root = h && h.body ? BODIES[h.body].parent || h.body : null,
      near = t =>
        t === 'belt'
          ? !!(h && h.sun && h.sun.a > 2)
          : t === 'trojans'
            ? !!(h && h.lead === 'jupiter')
            : t !== 'inner' && !!BODIES[t] && (BODIES[t].parent || t) === root,
      toks = k =>
        this.POI[k].at.filter(t => (BODIES[t] || ['inner', 'belt', 'trojans'].includes(t)) && near(t) === local),
      taken = new Set(
        Object.values(S.places)
          .filter(p => p.poi && !p.seen)
          .map(p => p.poi)
      );
    if (!kind) {
      const ks = Object.keys(this.POI).filter(k => toks(k).length && !taken.has(k)),
        w = k => ((S.poiK || {})[k] ? 1 : 3) * (this.POI[k].cat === 'event' ? 0.6 : 1);
      let x = this.rnd() * ks.reduce((a, k) => a + w(k), 0);
      kind = ks.find(k => (x -= w(k)) < 0);
    }
    if (!kind || !toks(kind).length) return null;
    const P = this.POI[kind],
      tok = this.pk(toks(kind)),
      L = this.poiPlace(tok, kind, local ? h : null),
      where =
        tok === 'inner'
          ? 'the inner system'
          : tok === 'belt'
            ? 'the belt'
            : tok === 'trojans'
              ? "Jupiter's Trojans"
              : BODIES[tok].name,
      id = 'g' + ++S.n;
    let name = P.name ? `${P.name}, ${where}` : '';
    if (kind === 'pole') name = P.name;
    if (kind === 'comet')
      name = `Comet C/${new Date(NAV.ms).getUTCFullYear()} ${'ABCDEFGHJKLMNOPQRSTUVWXY'[this.ri(0, 23)]}${this.ri(1, 9)}, ${where}`;
    if (kind === 'derelict') {
      L.ship = this.pk(this.OLD_SHIPS);
      name = `Derelict ${L.ship}, ${where}`;
    }
    if (kind === 'meet') {
      L.tf = this.pk([2, 3, 4, 5, 6, 8, 9]);
      name = `Task Force ${L.tf}, ${where}`;
    }
    Object.assign(L, {
      name,
      gen: true,
      born: S.ms,
      seed: this.ri(1, 9),
      set: 'poi',
      poi: kind,
      obs: this.ri(10, 30),
      watched: 0
    });
    if (kind === 'memorial') {
      /* whom it keeps the memory of: its record answers a hail (the user, 2026-12-17: names on the radio) */
      const n = this.ri(1, 3),
        who = [];
      while (who.length < n) {
        const w = `${this.pk(this.FIRST)} ${this.pk(this.LAST)}`;
        if (!who.includes(w)) who.push(w);
      }
      L.names = who;
      L.hail = `This beacon keeps the memory of ${who.length > 1 ? who.slice(0, -1).join(', ') + ' and ' + who[who.length - 1] : who[0]}, the first ${n > 1 ? 'crew' : 'pilot'} to reach ${where}. Pass in peace.`;
      L.say = "The beacon's record taken down and sent home. Logged.";
    }
    if (kind === 'derelict') L.say = `The ${L.ship}, lost in the first wave. Nobody aboard; her place sent home.`;
    if (kind === 'meet') L.say = `Task Force 7, good to see you out here. Fair burns.`;
    S.places[id] = L;
    LOCATIONS[id] = L;
    if (local && !this.isLocal(id)) {
      delete S.places[id];
      delete LOCATIONS[id];
      return null;
    } // (asked for near and not: none, rather than another far one)
    if (P.life)
      L.until =
        NAV.ms + (P.life[0] + this.rnd() * (P.life[1] - P.life[0]) + this.far(id, this.here()).days * 1.3) * 864e5;
    return id;
  },
  /* the group has watched long enough: logged, said, and the citations looked at */
  observe(loc) {
    const S = this.S,
      L = LOCATIONS[loc];
    if (!L || !L.poi || L.seen) return;
    L.seen = true;
    S.poiK = S.poiK || {};
    S.poiK[L.poi] = (S.poiK[L.poi] || 0) + 1;
    (S.atlas = S.atlas || []).unshift({ k: L.poi, name: L.name, t: Date.now() });
    if (S.atlas.length > 60) S.atlas.length = 60;
    this.radio(L.poi === 'meet' ? `TASK FORCE ${L.tf}` : 'SURVEY', L.say || this.POISAY[L.poi] || 'Logged.');
    this.cite();
    this.dirty = 1;
  },
  /* the kinds of a sort, and how many of them are seen */
  poiOf(cat) {
    return Object.keys(this.POI).filter(k => this.POI[k].cat === cat);
  },
  /* ---- **outposts** (stage 21, the user, 2026-12-17: not a home port — many of them, a coverage of the system, the group tied to none) ----
     One at a body at most (a planet, each of its moons, Ceres, Vesta), as many as the budget bears (no cap: the user — the upkeep is the
     limit), built by the group in the body's orbit: the budget and ore from the holds
     at the start, then `POST.hours` of the group lying there (TIME shortens them as any work; the repair ship quickens them). Built, it supplies —
     at half a station's pace, repairs slowly — until its modules are added (`POSTMODS`, the same way: tanks, a repair bay, a pier, a defense).
     An upkeep a day from the budget (`drift`); where its region's security is under 30 the raiders come for it (`postRaid`): a defense mission
     offered there, and left alone a day it is damaged — no supply until the group mends it. Never lost for good: a wallpaper runs unwatched */
  POST: { cost: 1200, ore: 120, hours: 12, upkeep: 100 },
  POSTMODS: {
    tanks: { name: 'Tanks', text: 'Resupply at a full station’s pace', cost: 400, ore: 40, hours: 4, upkeep: 25 },
    bay: { name: 'Repair bay', text: 'Repairs at twice the pace', cost: 500, ore: 50, hours: 5, upkeep: 25 },
    pier: { name: 'Pier', text: 'The flagship docks', cost: 300, ore: 30, hours: 3, upkeep: 10 },
    trade: {
      name: 'Trade office',
      text: 'Berths leased to passing traders: the upkeep down by 40 a day plus the region’s security',
      cost: 600,
      ore: 30,
      hours: 5,
      upkeep: 0
    }, // (the user, 2026-12-17: a module that brings the upkeep down)
    def: {
      name: 'Defense',
      text: 'Batteries and two gun platforms: raids driven off, the region’s security falls slower',
      cost: 700,
      ore: 60,
      hours: 6,
      upkeep: 40
    }
  },
  POST_NAMES: [
    'Cairn',
    'Lantern',
    'Waypoint',
    'Foothold',
    'Landfall',
    'Meridian',
    'Signal',
    'Watchfire',
    'Anvil',
    'Compass',
    'Outlook',
    'Haven',
    'Bulwark',
    'Lodestone',
    'Farpoint',
    'Tether',
    'Keel',
    'Starward',
    'Ember',
    'Harbor'
  ],
  posts() {
    return Object.keys(this.S.places).filter(k => this.S.places[k].own);
  },
  /* what one costs a day: the base and each module's, less what its trade office earns (40 + its region's security, while it is not raided
     nor damaged) — under nothing, it earns */
  upkeepOf(k) {
    const L = LOCATIONS[k];
    if (!L || !L.own || L.prog < 1) return 0;
    let u = this.POST.upkeep + Object.keys(L.mods).reduce((a, m) => a + this.POSTMODS[m].upkeep, 0);
    if (L.mods.trade && !L.dmg && !L.raided) u -= Math.round(40 + this.sec(this.regionOf(k)));
    return L.dmg ? Math.round(u / 2) : u; // (damaged, it supplies nobody: half the upkeep — stage 27, the user)
  },
  upkeep() {
    return this.posts().reduce((a, k) => a + this.upkeepOf(k), 0);
  },
  /* **handed over to the command** (the user, 2026-12-17: can one be sold?): half of what it and its modules cost back to the budget; the
     place is a bare orbit again */
  backOfPost(k) {
    const L = LOCATIONS[k];
    if (!L || !L.own) return 0;
    return Math.round(
      (this.POST.cost * Math.min(1, L.prog) +
        Object.keys(L.mods).reduce((a, m) => a + this.POSTMODS[m].cost, 0) +
        (L.mk ? this.POSTMODS[L.mk.k].cost : 0)) /
        2
    ); // (a module being built is paid for too: the review, 2026-12-18)
  },
  sellPost(k) {
    const S = this.S,
      L = LOCATIONS[k];
    if (!L || !L.own) return false;
    const back = this.backOfPost(k),
      name = L.name;
    S.budget += back;
    for (const f of ['own', 'set', 'word', 'prog', 'mods', 'mk', 'dmg', 'raided', 'raidH', 'held', 'fix']) delete L[f];
    L.name = `${BODIES[L.body].name} orbit, ` + (L.r ? `${L.r} radii` : `${Math.round(L.alt / 10) * 10} km`);
    S.offers = S.offers.filter(m => !(m.type === 'defend' && m.to === k));
    S.jobs = S.jobs.filter(m => !(m.type === 'defend' && m.to === k)); // (its defense accepted goes with it: no raiders at a bare orbit — the review, 2026-12-18)
    this.radio('EARTH COMMAND', `${name} handed over to the command. ${back} returned to your budget.`);
    this.dirty = 1;
    return true;
  },
  postAt(body) {
    return this.posts().find(k => LOCATIONS[k].body === body) || null;
  },
  /* may one be built at the body the group lies at? null, or why not */
  postWhy(loc) {
    const S = this.S,
      L = LOCATIONS[loc || S.loc],
      P = this.POST;
    if (!L || !L.body || L.body === 'sun' || L.own) return 'here';
    if (S.dest) return 'under way';
    if (this.postAt(L.body)) return 'one is here';
    if (this.hostile(S.loc)) return 'under fire';
    if (S.budget < P.cost) return 'the budget';
    if (S.ore < P.ore) return 'the ore';
    return this.postHop(L.body, 'reaction mass');
  },
  /* the hop to the site must be flown (the review, 2026-12-18: a flight that could not be had put the group there by a jump — no reaction
     mass, or a called tanker on her way): none while a tanker is called, and enough reaction mass for it */
  postHop(b, short) {
    if (this.tanking()) return 'the tanker';
    LOCATIONS.__post = { body: b, alt: Math.round(BODIES[b].R * 0.4 + 150), inc: 10 };
    const ok = this.can('__post');
    delete LOCATIONS.__post;
    return ok ? null : short;
  },
  /* a bare orbit at a body (the system map, 2026-12-17: a body with no place of its own could not be gone to): the one there is, or one
     laid out as `spawn` lays out a found orbit */
  orbitAt(b) {
    const S = this.S;
    if (!b || !BODIES[b] || b === 'sun') return null;
    const had = Object.keys(LOCATIONS).find(
      k => LOCATIONS[k].body === b && !LOCATIONS[k].set && !LOCATIONS[k].way && this.alive(k)
    );
    if (had) return had;
    const big = BODIES[b].R > 20000,
      L = { body: b, inc: Math.round(this.rnd() * 60) };
    if (big) Object.assign(L, { r: +(2.4 + this.rnd() * 5).toFixed(1), dawn: 25 });
    else L.alt = Math.round(BODIES[b].R * (0.12 + this.rnd() * 0.9) + 120);
    const id = 'g' + ++S.n;
    Object.assign(L, {
      name: `${BODIES[b].name} orbit, ` + (L.r ? `${L.r} radii` : `${Math.round(L.alt / 10) * 10} km`),
      gen: true,
      born: S.ms,
      seed: this.ri(1, 9)
    });
    S.places[id] = L;
    LOCATIONS[id] = L;
    this.dirty = 1;
    return id;
  },
  /* **from afar** (stage 22, the system map): at any body — why not there (the same, and too far for the reaction mass) */
  postWhyAt(b) {
    const S = this.S,
      P = this.POST;
    if (!b || !BODIES[b] || b === 'sun') return 'here';
    if (S.dest) return 'under way';
    if (this.postAt(b)) return 'one is here';
    if (S.budget < P.cost) return 'the budget';
    if (S.ore < P.ore) return 'the ore';
    return this.postHop(b, LOCATIONS[S.loc] && LOCATIONS[S.loc].body === b ? 'reaction mass' : 'too far');
  },
  /* the site laid out: a place of its own in the body's orbit (the one the group lies at, or `at` from the map), paid for, and the group sent to it */
  buildPost(at) {
    const S = this.S,
      H = LOCATIONS[S.loc],
      b = at || (H && H.body);
    if (b && H && H.body === b && !at ? this.postWhy() : this.postWhyAt(b)) return null;
    const big = BODIES[b].R > 20000,
      used = new Set(this.posts().map(k => LOCATIONS[k].word)),
      word = this.POST_NAMES.find(w => !used.has(w)) || 'Outpost ' + (this.posts().length + 1),
      id = 'g' + ++S.n,
      L = { body: b, inc: Math.round(5 + this.rnd() * 40) };
    if (big) Object.assign(L, { r: +(2.6 + this.rnd() * 2.5).toFixed(1), dawn: 25 });
    else L.alt = Math.round(BODIES[b].R * (0.2 + this.rnd() * 0.5) + 150);
    Object.assign(L, {
      name: `${word} Outpost, ${BODIES[b].name}`,
      word,
      set: 'post',
      own: true,
      gen: true,
      born: S.ms,
      seed: this.ri(1, 9),
      prog: 0,
      mods: {}
    });
    LOCATIONS[id] = L;
    if (!this.can(id)) {
      delete LOCATIONS[id];
      return null;
    } // (the hop not to be flown after all: nothing laid out, nothing paid)
    S.places[id] = L;
    S.budget -= this.POST.cost;
    S.ore -= this.POST.ore;
    this.radio('EARTH COMMAND', `Site approved: ${L.name}. Begin construction.`);
    this.ev('postsite');
    this.dirty = 1;
    this.go(id); // (flown there, never put there by a jump: the review, 2026-12-18)
    return id;
  },
  /* a module of it: at the outpost, built, nothing else being built there */
  modWhy(k) {
    const S = this.S,
      L = LOCATIONS[S.loc],
      M = this.POSTMODS[k];
    if (!L || !L.own || !M) return 'here';
    if (L.mods[k]) return 'built';
    if (L.prog < 1 || L.mk) return 'building';
    if (L.dmg) return 'damaged';
    if (S.budget < M.cost) return 'the budget';
    if (S.ore < M.ore) return 'the ore';
    return null;
  },
  buildMod(k) {
    const S = this.S,
      L = LOCATIONS[S.loc],
      M = this.POSTMODS[k];
    if (this.modWhy(k)) return false;
    S.budget -= M.cost;
    S.ore -= M.ore;
    L.mk = { k, p: 0 };
    this.note(`${L.name}: building the ${M.name.toLowerCase()}`);
    this.dirty = 1;
    return true;
  },
  /* the work at one, by the hour: building, a module, mending, a raid fought off by the group lying there */
  postWork(L, h) {
    const S = this.S,
      quick = 1 + 0.33 * this.count('tender');
    if (L.prog < 1) {
      L.prog = Math.min(1, L.prog + (h * quick) / this.POST.hours);
      if (L.prog >= 1) {
        S.tally.posts = (S.tally.posts || 0) + 1;
        this.radio('EARTH COMMAND', `${L.name} is up and running. It will supply any of our ships that call.`);
        this.ev('postup');
        this.dirty = 1;
      }
      return;
    }
    if (L.dmg) {
      const k = Math.min(h, S.budget / 60);
      L.fix = (L.fix || 0) + k;
      S.budget -= 60 * k;
      if (L.fix >= 4) {
        L.dmg = false;
        L.fix = 0;
        this.radio(L.word.toUpperCase() + ' OUTPOST', 'Repairs done. We are back in service.');
        this.ev('postfixed');
        this.dirty = 1;
      }
      return;
    }
    if (L.raided && !S.jobs.some(m => m.type === 'defend' && m.to === S.loc) && S.ammo > 0 && !this.broken()) {
      L.held = (L.held || 0) + h;
      S.ammo = Math.max(0, S.ammo - 2 * h);
      S.hull = Math.max(0, S.hull - 0.3 * this.wear() * h);
      if (L.held >= 1.5) this.postSafe(L);
    } // (the group there and no mission taken: the raiders driven off all the same)
    if (L.mk) {
      const M = this.POSTMODS[L.mk.k];
      L.mk.p = Math.min(1, L.mk.p + (h * quick) / M.hours);
      if (L.mk.p >= 1) {
        L.mods[L.mk.k] = 1;
        this.note(`${L.name}: the ${M.name.toLowerCase()} is built`);
        this.ev('postmod', L.mk.k);
        L.mk = null;
        this.dirty = 1;
      }
    }
  },
  postSafe(L) {
    L.raided = 0;
    L.held = 0;
    L.raidH = 0;
    this.radio(L.word.toUpperCase() + ' OUTPOST', 'The raiders are gone. Thank you, Task Force 7.');
    this.ev('postsafe');
    this.dirty = 1;
  },
  /* by the hours of the world (`drift`): the raids where it is not safe; **the upkeep by the clock** — as the command's grant is paid (TIME
     quickens the world, not the budget), and away for the first day only, as the grant (`GRANT_CAP`). **Unpaid** (the budget gone):
     the outposts supply nobody until a day's upkeep is there again */
  postTick(h) {
    const S = this.S;
    {
      let c = h; // (the hours of the clock: `drift`)
      if (this.awayUp != null) {
        c = Math.min(c, Math.max(0, this.GRANT_CAP / 3600 - this.awayUp));
        this.awayUp += c;
      }
      const day = this.upkeep(),
        owe = (day * c) / 24;
      if (owe > S.budget + 1e-9 && day > 0) {
        S.budget = 0;
        if (!S.unpaid) {
          S.unpaid = true;
          this.radio(
            'EARTH COMMAND',
            'The budget will not cover the outposts’ upkeep. They supply nobody until it does.'
          );
          this.ev('unpaid');
          this.dirty = 1;
        }
      } else {
        S.budget -= owe;
        if (S.unpaid && S.budget >= Math.max(0, day)) {
          S.unpaid = false;
          this.radio('EARTH COMMAND', 'The outposts’ upkeep is paid. They are back in service.');
          this.ev('paid');
          this.dirty = 1;
        }
      }
    }
    for (const k of this.posts()) {
      const L = LOCATIONS[k];
      if (L.prog < 1) continue;
      if (L.dmg) continue;
      if (L.raided) {
        if ((L.raidH = (L.raidH || 0) + h) > 24 && S.loc !== k) {
          L.raided = 0;
          L.raidH = 0;
          L.dmg = true;
          L.fix = 0;
          this.radio('EARTH COMMAND', `${L.name} has been hit by raiders. It supplies nobody until it is repaired.`);
          this.ev('postdmg');
          this.dirty = 1;
        }
        continue;
      }
      const v = this.sec(this.regionOf(k));
      if (v >= 30 || !(this.rnd() < 1 - Math.exp((-h * (30 - v)) / 30 / 72))) continue;
      if (L.mods.def && this.rnd() < 0.7) {
        this.radio(L.word.toUpperCase() + ' OUTPOST', 'Raiders tried our defenses and were driven off.');
        this.ev('postheld');
        continue;
      }
      L.raided = 1;
      L.raidH = 0;
      this.radio(L.word.toUpperCase() + ' OUTPOST', 'Raiders attacking! Requesting assistance.');
      this.ev('postraid');
      const m = this.offer(this.isLocal(k), Date.now(), 'defend', k);
      if (m) {
        m.until = Date.now() + 24 * 3600e3;
        S.offers = S.offers.filter(o => !(o.type === 'defend' && o.to === k));
        S.offers.unshift(m);
      }
      this.dirty = 1;
    }
  },
  /* ---- places found: a new one of a set ('orbit': a bare orbit), near (under LOCAL_DAYS from here) or far. Returns its key, or null where none can be ---- */
  spawn(set, local, raid, hv, from) {
    const S = this.S,
      here = LOCATIONS[from || this.here()],
      rocky = ['rocks', 'den', 'lair', 'fort', 'hideout', 'raft'].includes(set),
      root = here && here.body ? BODIES[here.body].parent || here.body : null,
      fam = b => (BODIES[b].parent || b) === root;
    const hosts = BODY_KEYS.filter(
      b =>
        b !== 'sun' &&
        (local ? fam(b) : !fam(b)) &&
        (set !== 'depot' || this.DEPOT_AT.includes(b)) &&
        (!rocky || ['mars', 'jupiter', 'saturn', 'uranus', 'neptune'].includes(b) || (b === 'moon' && set === 'rocks'))
    );
    const id = 'g' + ++S.n,
      who =
        set === 'depot'
          ? 'Supply depot'
          : set === 'vigil'
            ? 'Covenant vigil'
            : set === 'habitat'
              ? `${this.pk(['Mining habitat', 'Research station', 'Survey station', 'Works habitat'])} ${this.ri(11, 98)}`
              : set === 'den'
                ? 'Raider den'
                : set === 'fort'
                  ? 'Raider stronghold'
                  : set === 'hideout'
                    ? 'Raider hideout'
                    : set === 'raft'
                      ? 'Raider raft'
                      : set === 'lair'
                        ? 'Raider lair'
                        : set === 'rocks'
                          ? (raid ? 'Rich claim ' : hv ? 'Halden-Vey claim ' : 'Claim ') + this.ri(101, 899)
                          : null;
    /* the raiders' places found where it is least safe (stage 20): out in the belt, among the Trojans or at a giant, each as likely as before
       but by its region's danger — `open` the one chosen */
    const base = ['den', 'lair', 'fort', 'hideout', 'raft'].includes(set),
      raider = base || (set === 'rocks' && raid);
    let open = null;
    if (raider && rocky && !local) {
      const opts = [
        ['belt', 0.33, 'belt'],
        ['jt', 0.18, 'jupiter'],
        ['mt', 0.09, 'mars'],
        ...hosts.map(b => [b, 0.4 / hosts.length, this.regionOf(b)])
      ];
      open = this.wpk(opts, o => o[1] * (0.05 + this.danger(o[2])))[0];
    }
    let L;
    if (local && here && !here.body && !here.fix && set !== 'depot')
      L = here.lead
        ? { lead: here.lead, deg: here.deg + (this.rnd() - 0.5) * 0.5 }
        : { sun: { a: here.sun.a, L0: here.sun.L0 + (this.rnd() - 0.5) * 0.8, inc: here.sun.inc } }; // out between the planets: another point of the same swarm
    else if (rocky && (!hosts.length || (!local && (open ? ['belt', 'jt', 'mt'].includes(open) : this.rnd() < 0.6)))) {
      if (local) return null;
      const t = open ? { belt: 0, jt: 0.6, mt: 0.9 }[open] : this.rnd();
      L =
        t < 0.55
          ? { sun: { a: 2.1 + this.rnd() * 1.2, L0: this.rnd() * 360, inc: this.rnd() * 8 } }
          : { lead: t < 0.85 ? 'jupiter' : 'mars', deg: (this.rnd() < 0.5 ? -60 : 60) + (this.rnd() - 0.5) * 12 };
    } else if (hosts.length) {
      const b = open && hosts.includes(open) ? open : this.pk(hosts),
        big = BODIES[b].R > 20000;
      L = { body: b, inc: Math.round(this.rnd() * 60) };
      if (rocky) L.r = +(5 + this.rnd() * 6).toFixed(1);
      else if (big) L.r = +(2.4 + this.rnd() * 5).toFixed(1);
      else L.alt = Math.round(BODIES[b].R * (0.12 + this.rnd() * 0.9) + 120);
      if (big || rocky) L.dawn = 25;
    } else return null;
    const where = L.body
      ? BODIES[L.body].name
      : L.lead
        ? L.lead === 'jupiter'
          ? "Jupiter's Trojans"
          : "Mars's Trojans"
        : 'the belt';
    Object.assign(L, {
      name: who
        ? `${who}, ${where}`
        : L.body
          ? `${where} orbit, ` + (L.r ? `${L.r} radii` : `${Math.round(L.alt / 10) * 10} km`)
          : this.open(where),
      gen: true,
      born: S.ms,
      seed: this.ri(1, 9)
    });
    if (set !== 'orbit') L.set = set;
    if (base) L.hp = 100;
    if ((base && set !== 'fort') || (set === 'rocks' && raid)) L.tier = this.pickTier() || 1;
    if (set === 'fort') {
      L.tier = this.pickTier(2) || 2;
      L.plats = L.tier; // its gun platforms: as many as its tier (js/sets.js)
    }
    if (set === 'rocks') L.rich = raid ? this.ri(700, 1600) : this.ri(300, 900);
    if (set === 'rocks' && raid) L.raid = true;
    if (set === 'rocks' && hv) L.hv = true; // the Consortium's: mining there is held against the group
    S.places[id] = L;
    LOCATIONS[id] = L;
    return id;
  },
  /* the raiders' bases below a stronghold, by how often each is found (stage 30, the user: "so we do not only fire at asteroids") */
  BASES: [
    ['den', 0.32],
    ['lair', 0.2],
    ['hideout', 0.26],
    ['raft', 0.22]
  ],
  /* a place for a mission: of a sort (TYPES[].at), near or far; a known one, or — for what comes and goes — a newly found one */
  /* the stations with nobody aboard (the user, 2026-12-17: marines carried to the relay): only a mission marked `empty` goes there */
  UNCREWED: ['relay'],
  SMALL: ['habitat', 'outpost', 'depot', 'works'], // the stations an evacuation goes to: a yard's or a spaceport's would be too great an event (the user, 2026-12-18)
  find(at, local, T, from) {
    const S = this.S,
      ok = k =>
        LOCATIONS[k] &&
        !LOCATIONS[k].way &&
        k !== from &&
        this.alive(k) &&
        this.sort(k) === at &&
        this.isLocal(k, from) === local &&
        !(at === 'orbit' && k === this.here()),
      known = Object.keys(LOCATIONS).filter(ok);
    if (at === 'station') {
      const ok2 = known.filter(k => !this.hostile(k) && (!T || T.empty || !this.UNCREWED.includes(LOCATIONS[k].set))); // (no mission at a station at war with the group, but its own and the command's fights; none for people or cargo where nobody is aboard)
      return ok2.length ? this.pk(ok2) : null;
    }
    if (at === 'raider') {
      const old = known.filter(k => LOCATIONS[k].gen);
      return old.length && this.rnd() < 0.5
        ? this.pk(old)
        : this.spawn(
            this.maxTier() >= 2 && this.rnd() < 0.4 ? 'fort' : this.wpk(this.BASES, b => b[1])[0], // (stage 30: not only rocks — a hideout in a derelict station, a raft of hulks)
            local,
            false,
            false,
            from
          ) || (old.length ? this.pk(old) : null); // a stronghold once the rank allows its tier (plan item 19, part two)
    }
    if (at === 'habitat') {
      // (or a small one that is there already: an outpost, a depot, the works — not the group's own, not at war with it)
      const small = Object.keys(LOCATIONS).filter(
        k =>
          LOCATIONS[k] &&
          !LOCATIONS[k].way &&
          !LOCATIONS[k].own &&
          k !== from &&
          this.alive(k) &&
          this.SMALL.includes(LOCATIONS[k].set) &&
          !this.hostile(k) &&
          this.isLocal(k, from) === local
      );
      return small.length && this.rnd() < 0.4
        ? this.pk(small)
        : this.spawn('habitat', local, false, false, from) ||
            (small.length ? this.pk(small) : known.length ? this.pk(known) : null);
    }
    if (at === 'rocks')
      return known.length && this.rnd() < 0.5
        ? this.pk(known)
        : this.spawn('rocks', local, false, false, from) || (known.length ? this.pk(known) : null);
    if (at === 'hvclaim')
      return known.length && this.rnd() < 0.5
        ? this.pk(known)
        : this.spawn('rocks', local, false, true, from) || (known.length ? this.pk(known) : null);
    if (at === 'hvstation') {
      const hs = Object.keys(LOCATIONS).filter(
        k =>
          k !== from &&
          this.alive(k) &&
          this.owner(k) === 'consortium' &&
          !LOCATIONS[k].hv &&
          this.isLocal(k, from) === local
      );
      return hs.length ? this.pk(hs) : null;
    }
    if (at === 'contested')
      return known.length && this.rnd() < 0.5
        ? this.pk(known)
        : this.spawn('rocks', local, true, false, from) || (known.length ? this.pk(known) : null);
    if (at === 'giant') {
      /* a low orbit over a giant's clouds (stage 26: a flight recorder) — near or far as asked, else none */
      const G = ['jupiter', 'saturn', 'uranus', 'neptune'].filter(b => this.isLocal(b, from) === local);
      if (!G.length) return null;
      const b = this.pk(G),
        id = 'g' + ++S.n,
        L = {
          body: b,
          alt: Math.round(BODIES[b].R * (0.05 + this.rnd() * 0.05)),
          inc: Math.round(this.rnd() * 30),
          name: `${BODIES[b].name}, low over the clouds`,
          gen: true,
          born: S.ms,
          seed: this.ri(1, 9),
          low: true
        };
      S.places[id] = L;
      LOCATIONS[id] = L;
      return id;
    }
    if (at === 'covenant')
      return known.length && this.rnd() < 0.5
        ? this.pk(known)
        : this.spawn('vigil', local, false, false, from) || (known.length ? this.pk(known) : null);
    return known.length && this.rnd() < 0.35
      ? this.pk(known)
      : this.spawn('orbit', local, false, false, from) || (known.length ? this.pk(known) : null);
  },
  /* one offer, near or far (null: nothing of the sort to be had there) */
  offer(local, now, type, at) {
    /* standing shows in what is offered: the Consortium asks more of a group it trusts (and grants more), the Covenant asks nothing of one it shoots at */
    const S = this.S,
      keys = Object.keys(this.TYPES),
      wt = k => {
        const T = this.TYPES[k];
        if (T.war) return this.atWar(T.war, T.deep) ? T.w : 0;
        if (T.who && this.atWar(T.who)) return T.peace ? T.w * 2 : 0; // at war: only the missions that make peace
        const d = this.danger(this.regionOf(this.here()));
        return (
          T.w *
          (T.who || T.against
            ? 1
            : this.SEC[k] && !this.CIVIL.includes(k)
              ? 0.4 + 1.2 * d
              : this.CIVIL.includes(k)
                ? 1.6 - 1.2 * d
                : 1) * // (stage 20: by the region's danger — as before at a security of 50)
          (T.who === 'consortium'
            ? clamp(1 + S.standing.consortium / 40, 0.3, 2.2)
            : T.who === 'covenant'
              ? clamp(1 + S.standing.covenant / 40, 0.5, 2)
              : T.against && this.atWar(T.against)
                ? 0
                : 1)
        );
      };
    let w = this.rnd() * keys.reduce((a, k) => a + wt(k), 0);
    type = type || keys.find(k => (w -= wt(k)) < 0) || 'patrol';
    const T = this.TYPES[type];
    if (T.air && (!local || this.here() !== S.loc)) return null; // (a deadline by her air: not while under way — weeks off, the board's place or not)
    const to = at || this.find(T.at, local, T);
    if (!to) return null;
    const f = this.far(to, this.here()),
      need = T.count
        ? this.ri(T.count[0], T.count[1])
        : T.tons
          ? Math.round(this.ri(T.tons[0], T.tons[1]) / 10) * 10
          : T.hours
            ? this.ri(T.hours[0], T.hours[1])
            : 100;
    let tier = 0;
    if (this.FIGHT[type]) {
      tier =
        T.at === 'raider' || T.at === 'contested'
          ? LOCATIONS[to].tier || 1
          : T.tier
            ? Math.min(this.pickTier(T.tier[0]), T.tier[1])
            : this.pickTier();
      if (!tier || tier > this.maxTier()) return null;
    } // (a base or a claim beyond the rank: not offered)
    const base =
        Math.round(
          ((T.base ? this.ri(T.base[0], T.base[1]) : need * T.per) *
            (T.who === 'consortium' ? 1 + clamp(S.standing.consortium, 0, 60) / 200 : 1) *
            (tier ? this.THREATS[tier].pay : 1) *
            (LOCATIONS[to].set === 'fort' && T.kind === 'destroy' ? 1.3 : 1) *
            this.payK()) /
            5
        ) * 5,
      far = this.farPay(f.au);
    const m = {
      id: ++S.n,
      type,
      to,
      need,
      got: 0,
      base,
      far,
      skip: false,
      until: (now == null ? Date.now() : now) + Math.max(5, (this.ri(8, 24) * this.RATE) / 5 / this.rate()) * 60000
    };
    if (tier) m.tier = tier; // an offer stands 3–10 hours of the game (the user, 2026-12-17: a fifth of what it was; five minutes at least) — accepted, it no longer lapses
    if (T.kind === 'two') {
      // on to another station, near or far; the grant for the distance is for both legs
      let d = null;
      if (T.tow) d = this.nearest(k => this.isYard(k))[0] || null;
      else
        for (let i = 0; i < 6 && (!d || d === to); i++)
          d = T.destNear
            ? this.find(T.destAt || 'station', true, T, to)
            : this.find(T.destAt || 'station', this.rnd() < 0.55, T); // (a Covenant ship: to a settlement near the first — reckoned from the first, not from here: the review, 2026-12-17)
      if (!d || d === to) return null;
      Object.assign(m, {
        dest: d,
        leg: 0,
        need: 1,
        far: m.far + this.farPay(this.far(d, to).au)
      });
      if (T.pax) {
        const [who, lo, hi] = this.pk(T.pax);
        m.paxN = this.ri(lo, hi);
        m.pax = who.replace('{n}', m.paxN);
      }
    }
    if (type === 'exercise') m.tf = this.pk([3, 4, 5, 9, 11, 12, 14, 16, 21, 23, 28, 31]);
    if (T.courier)
      m.cdlH = Math.ceil((this.flightH(m.to, this.here()) + this.flightH(m.dest, m.to)) * 1.35 + this.ri(2, 5)); // (the hours from acceptance it is wanted by)
    if (T.air) {
      m.air = Math.ceil(f.days * 24 * 1.5 + this.ri(2, 4));
      m.until = Math.min(m.until, (now == null ? Date.now() : now) + Math.max(5, m.air * 20) * 60000);
    } // her air: half as long again as the flight there, and a few hours; the call stands a short while
    return m;
  },
  /* a mission's grant: for the work, and for the distance — **the part for the distance is divided by how much the clock was sped up on the way**
     (the user, 2026-12-14): `m.k` = the real seconds the flight there took over the game's (1 flown at ×1, 0.01 at ×100; mixed rates in between) */
  /* the grant for the distance: by the logarithm of the way, to the nearest 5 (the user, 2026-12-15: half as much again — FAR_K was 55) */
  FAR_K: 82.5,
  farPay(au) {
    return Math.round((this.FAR_K * Math.log10(1 + au * 12)) / 5) * 5;
  },
  pay(m) {
    return m.base + m.far - this.cut(m);
  },
  /* what was taken off the grant for the distance (a skipped flight, a shortened one); nothing to show when it is nothing — a near mission has none for the distance */
  cut(m) {
    return m.skip ? m.far : m.far - Math.round(m.far * (m.k == null ? 1 : m.k));
  },
  /* keep the world and the board stocked: expired offers go; there is rock to mine, near if it can be; DISTANT offers far, the rest local; what was found and is spent or forgotten goes */
  fill(now) {
    const S = this.S;
    now = now == null ? Date.now() : now;
    this.drift();
    S.offers = S.offers.filter(m => m.until > now && this.alive(m.to));
    /* under way the board is the place's it is bound for: what was near the place left is now as far as anything else — more than
       `DISTANT` of those go, the latest offered kept */
    if (this.here() !== S.loc) S.offers = S.offers.filter(m => !m.air); // (a call by her air from the place left: not to be met from the way)
    const away = S.offers.filter(m => !this.isLocal(m.to));
    if (away.length > this.DISTANT) {
      const drop = new Set(away.sort((a, b) => b.until - a.until).slice(this.DISTANT));
      S.offers = S.offers.filter(m => !drop.has(m));
    }
    const rocks = () =>
      Object.keys(S.places).filter(
        k => S.places[k].set === 'rocks' && S.places[k].rich > 0 && !S.places[k].raid && !S.places[k].hv
      );
    if (!Object.values(S.places).some(p => p.raid && p.rich > 0))
      this.spawn('rocks', this.rnd() < 0.5, true) || this.spawn('rocks', false, true); // a rich claim is always to be had somewhere, mission or none
    if (!rocks().some(k => this.isLocal(k))) this.spawn('rocks', true);
    if (!Object.values(S.places).some(p => p.hv && p.rich > 0)) this.spawn('rocks', this.rnd() < 0.5, false, true); // a Consortium claim somewhere
    for (let i = 0; i < 2 && rocks().filter(k => !this.isLocal(k)).length < 2; i++) this.spawn('rocks', false);
    if (!Object.values(S.places).some(p => p.set === 'depot'))
      this.spawn('depot', this.rnd() < 0.4) || this.spawn('depot', false); // a depot found at some moon: it is there a while, then another elsewhere
    /* points of interest: one near where the family has any, two far (js/sim.js `poiSpawn`) */
    const pois = l =>
      Object.keys(S.places).filter(k => S.places[k].poi && !S.places[k].seen && this.alive(k) && this.isLocal(k) === l);
    if (!pois(true).length) this.poiSpawn(true);
    for (let i = 0; i < 3 && pois(false).length < 2; i++) this.poiSpawn(false);
    for (let i = 0; S.offers.length < this.OFFERS && i < 40; i++) {
      const far = S.offers.filter(m => !this.isLocal(m.to)).length,
        m = this.offer(far >= this.DISTANT || i > 30, now);
      if (m && !S.offers.concat(S.jobs).some(o => o.type === m.type && o.to === m.to)) S.offers.push(m);
    }
    const used = new Set([
        S.loc,
        S.dest,
        S.next,
        NAV.loc,
        NAV.trip && NAV.trip.to,
        NAV.trip && NAV.trip.from,
        ...S.offers.map(m => m.to),
        ...S.jobs.map(m => m.to),
        ...S.offers.map(m => m.dest),
        ...S.jobs.map(m => m.dest)
      ]), // (a two-leg mission's second place too: the review, 2026-12-16; and a course given past the midpoint, `S.next`: the review, 2026-12-17)
      gone = Object.keys(S.places).filter(k => !used.has(k));
    gone.sort((a, b) => S.places[a].born - S.places[b].born);
    let n = Object.keys(S.places).filter(k => !S.places[k].own).length; // (outposts are never let go, so they take none of the 15: the review, 2026-12-18 — with many the rest went as soon as they were found)
    for (const k of gone)
      if (S.places[k].own)
        continue; // (an outpost is never forgotten: stage 21)
      else if (
        !this.alive(k) ||
        !S.places[k].set ||
        S.places[k].seen ||
        n > 15 ||
        (S.places[k].set === 'depot' && S.ms - S.places[k].born > 40 * 864e5)
      ) {
        delete S.places[k];
        delete LOCATIONS[k];
        n--;
      } // spent, a bare orbit nobody asks for, or one too many
    if (S.stay && S.loc !== S.stay) S.stay = null; // (the group gone from where it did the faction's mission)
    delete S.truce; // (an old save's hours of truce: none now — the user, 2026-12-18)
  },
  accept(id) {
    const S = this.S,
      m = S.offers.find(o => o.id === id);
    if (!m || S.jobs.length >= this.JOBS) return false;
    S.offers = S.offers.filter(o => o !== m);
    delete m.until;
    if (m.air) m.dl = NAV.ms + m.air * 3600e3;
    if (m.cdlH) {
      m.cdlH = Math.max(m.cdlH, Math.ceil((this.flightH(m.to, S.loc) + this.flightH(m.dest, m.to)) * 1.35 + 2)); // (reckoned again from where it is taken, with the TIME now: an offer taken far from where it was made could not be met — the review, 2026-12-18)
      m.t0 = NAV.ms;
      m.cdl = NAV.ms + m.cdlH * 3600e3;
    }
    S.jobs.push(m);
    if (m.type === 'intercept' && S.dest === m.to && S.trip && !S.trip.ret && !S.trip.icp) {
      const done = S.trip.T > 0 ? (NAV.ms - S.trip.t0) / 1000 / S.trip.T : 1;
      if (done < 0.4) S.trip.icp = 0.42 + 0.12 * this.rnd();
    } // (accepted on the flight there: caught on it, if it is not past the middle — else as the group arrives: `arrive`)
    this.note(`Accepted: ${this.TYPES[m.type].name}, ${LOCATIONS[m.to].name}`);
    this.fill();
    this.dirty = 1;
    return true;
  },
  /* **an accepted mission given up** (the user, 2026-12-17): asked twice in the interface; a point of the rating (two for a base), never below none */
  drop(id) {
    const S = this.S,
      m = S.jobs.find(o => o.id === id);
    if (!m) return false;
    S.jobs = S.jobs.filter(o => o !== m);
    const T = this.TYPES[m.type],
      p = Math.min(S.rating, T.kind === 'destroy' ? 2 : 1);
    S.rating -= p;
    if (T.who) this.stand(T.who, -5); // a faction's own mission given up is held against the group
    if (m.type === 'tow') this.drive(); // (a tow given up: the whole thrust again — the review, 2026-12-16)
    this.note(
      `Given up: ${T.name}, ${LOCATIONS[m.to] ? LOCATIONS[m.to].name : 'its place'}${p ? ` (rating −${p})` : ''}`
    );
    this.fill();
    this.dirty = 1;
    return true;
  },
  /* set out for a place (any place: no mission is needed) */
  go(to) {
    const S = this.S;
    if (S.dest || this.tanking() || !LOCATIONS[to] || to === S.loc || !this.can(to)) return false;
    const near = this.isLocal(to); // (from where it lies: once it is under way the board is reckoned from `to`)
    S.fuel = Math.max(0, S.fuel - this.burn(this.far(to).au));
    S.dest = to;
    S.trip = {
      b: S.rate,
      from: S.loc,
      to,
      t0: NAV.ms + S.extra,
      T: this.far(to).days * 86400,
      w: 0,
      amb:
        this.rnd() <
        ((near ? 0.1 : 0.35) +
          (S.jobs.some(m => (m.type === 'escort' || m.type === 'pilgrim') && m.leg === 1 && m.to === to) ? 0.2 : 0)) * // (an escort's flight: the raiders know of it — the Covenant's ship too)
          (0.4 + 0.6 * (this.danger(this.regionOf(S.loc)) + this.danger(this.regionOf(to)))) // (stage 20: by the two regions' danger — as before at a security of 50)
          ? 0.15 + 0.7 * this.rnd()
          : 0,
      icp: S.jobs.some(m => m.type === 'intercept' && m.to === to && m.got < m.need) ? 0.42 + 0.12 * this.rnd() : 0
    };
    if (this.rnd() < this.MINE_P * (0.4 + 0.6 * (this.danger(this.regionOf(S.loc)) + this.danger(this.regionOf(to)))))
      S.trip.mf = 0.2 + 0.6 * this.rnd(); // (stage 25: a minefield on the lane, by the two regions' danger)
    if (S.trip.amb) S.trip.at = Math.min(this.pickTier() || 1, near ? 2 : 3, this.sec(this.regionOf(to)) > 70 ? 1 : 4); // the ambush's tier: a long way, a heavier one; none heavy where it is safe
    this.leaving = { to, t: 0 };
    this.note(`Under way for ${LOCATIONS[to].name}`);
    this.dirty = 1;
    if (typeof CAM !== 'undefined' && CAM.shot) CAM.cue(null);
    return true;
  },
  arrive() {
    const S = this.S,
      tr = S.trip;
    for (const m of S.jobs)
      if (m.type === 'intercept' && m.to === S.dest && m.got < m.need && !(tr && tr.ret)) this.intercept(false, m); // (missed on the flight — a skip, an acceptance late on it: caught as the group arrives; the review, 2026-12-16)
    if (tr && !this.cine && !tr.ret) {
      const f = tr.T > 0 ? clamp((tr.w || 0) / tr.T, 0, 1) : 1, // (a flight of no time — 0 / 0 made the grant NaN and the budget with it: stage 27)
        k = (f > 0.97 ? 1 : f) / (tr.b || 1);
      for (const m of S.jobs) if (m.to === S.dest) m.k = Math.min(m.k == null ? 1 : m.k, k);
    }
    S.loc = S.dest;
    S.dest = null;
    S.trip = null;
    this.leaving = null;
    this.note(`On station: ${LOCATIONS[S.loc].name}`);
    this.lapse();
    this.fill();
    this.dirty = 1;
    if (S.next) {
      const n = S.next;
      S.next = null;
      if (n !== S.loc && LOCATIONS[n]) this.go(n);
    }
  }, // a new course was given on the way: on from here
  /* skip the flight: the group is there — and every mission at that place loses the part of its grant that was for the distance */
  /* **a new course while under way** (js/nav.js `halt`; the user: the places' own buttons, with an 'are you sure'). Not yet under way: the order is withdrawn, the reaction mass
     given back, and the new one given. Before the midpoint: the group brakes to a stop — the point becomes the place `way` — and sets out from there (`S.next`). Past the
     midpoint: it goes on to where it is bound and on from there. */
  canReroute(to) {
    const S = this.S;
    return !!S.dest && !this.cine && to !== S.dest && !!LOCATIONS[to] && !LOCATIONS[to].way && !(S.trip && S.trip.ret);
  },
  reroute(to) {
    const S = this.S;
    if (!S.dest) return this.go(to);
    if (!this.canReroute(to)) return false;
    const g = this.leaving,
      under = !!(g && g.gone),
      name = LOCATIONS[to].name;
    if (!under || NAV.phase === 'align') {
      if (under) NAV.halt();
      S.fuel = Math.min(100, S.fuel + this.burn(this.far(S.dest).au));
      S.dest = null;
      S.trip = null;
      S.next = null;
      this.leaving = null;
      this.note('The order to leave was withdrawn');
      this.dirty = 1;
      return to === S.loc ? true : this.go(to);
    }
    if (NAV.phase !== 'burn1') {
      S.next = to;
      this.note(`Past the midpoint: on to ${name} from there`);
      this.dirty = 1;
      return true;
    }
    const r = NAV.halt();
    if (!r) return false;
    LOCATIONS.way = S.places.way = { fix: r.stop, name: 'Deep space', gen: true, way: true, born: S.ms, seed: 1 };
    S.trip = { from: S.loc, to: 'way', t0: NAV.ms, T: r.T, w: 0, ret: true };
    S.dest = 'way';
    S.next = to;
    this.leaving = { to: 'way', t: 1, gone: true };
    this.note(`A new course: ${name}. The group brakes first`);
    this.dirty = 1;
    return true;
  },
  /* **an ambush on the way** (stage 6): a flight may have one laid for it (one in ten of the short, one in three of the long: `S.trip.amb`, the share of the flight at which it comes).
     Raiders match the group's burn and try it: munitions and hulls are spent — far more of the hulls with no munitions. Live, the fight is seen for a while (`ambushT`, js/battle.js) */
  ambush(live) {
    const S = this.S,
      dry = S.ammo <= 0,
      t = (S.trip && S.trip.at) || 1;
    S.ammo = Math.max(0, S.ammo - this.ri(5, 11) * this.ammoK(t));
    {
      const lost = (dry ? this.ri(6, 12) : this.ri(1, 4)) * this.hit(t);
      S.hull = Math.max(0, S.hull - lost * this.wear());
      if (S.ships) {
        this.casualties(lost);
        for (const x of S.ships) x.xp = Math.min(100, x.xp + 2);
      }
    }
    S.spares = Math.max(0, S.spares - 2);
    S.tally.ambush = (S.tally.ambush || 0) + 1;
    if (S.trip) this.secAdd(this.regionOf(S.trip.to), dry ? -3 : 2); // (stage 20: driven off, the raiders there fewer; not, bolder)
    this.note(
      dry
        ? 'Ambushed on the way: no munitions, and the raiders had their way'
        : 'Ambushed on the way: the raiders were driven off'
    );
    if (live) this.ambushT = 110;
    this.dirty = 1;
  },
  /* **mines on a lane** (stage 25, the raiders' minelayers): a flight may meet a field (`MINE_P` at a security of 50, `S.trip.mf` the share of the
     way). The point defense clears a lane through it — munitions spent, now and then a hit; with no munitions the hulls take the field. Live, it
     is seen for a while (`mineT`, js/battle.js 'field': mines streaming past under the burn) */
  MINE_P: 0.12,
  minefield(live) {
    const S = this.S,
      dry = S.ammo <= 0;
    S.ammo = Math.max(0, S.ammo - this.ri(2, 5));
    const lost = (dry ? this.ri(3, 7) : this.ri(0, 2)) * this.wear();
    S.hull = Math.max(0, S.hull - lost);
    if (lost && S.ships) this.casualties(lost * 0.5);
    S.tally.mines = (S.tally.mines || 0) + 1;
    this.note(
      dry
        ? 'A minefield on the way: no munitions to clear it, and the hulls took hits'
        : 'A minefield on the way: the point defense cleared a lane'
    );
    if (live) this.mineT = 90;
    this.dirty = 1;
  },
  /* **a contact on patrol** (the user, 2026-12-17: can raiders not come at a patrol?): by the hour of a patrol at its place, a chance by its
     region's danger (`PATROL_P` at a security of 50); raiders driven off — munitions and a little of the hulls (more with none), the crews'
     experience, +20 to the mission's grant and the region safer; with no munitions they have their way and it is less safe. Live, the fight
     is seen for a while (`contactT`, js/battle.js: a raid at the place, the tier by the region) */
  PATROL_P: 0.12,
  contact(m) {
    const S = this.S,
      r = this.regionOf(S.loc),
      v = this.sec(r),
      t = Math.min(this.pickTier() || 1, v > 70 ? 1 : v > 40 ? 2 : 3),
      dry = S.ammo <= 0;
    S.ammo = Math.max(0, S.ammo - this.ri(4, 8) * this.ammoK(t));
    const lost = (dry ? this.ri(4, 8) : this.ri(1, 3)) * this.hit(t);
    S.hull = Math.max(0, S.hull - lost * this.wear());
    this.casualties(lost);
    for (const x of S.ships || []) x.xp = Math.min(100, x.xp + 2);
    if (!dry) m.base += 20;
    this.secAdd(r, dry ? -2 : 2);
    S.tally.contact = (S.tally.contact || 0) + 1;
    this.note(
      dry
        ? 'Contact on patrol: no munitions, and the raiders had their way'
        : 'Contact on patrol: the raiders were driven off (+20)'
    );
    if (this.awayUp == null) {
      this.contactT = 150;
      this.contactTier = t;
    } // (live: seen)
    this.dirty = 1;
  },
  // the raider ship of an interception caught: munitions and a little of the hulls spent, the mission's work done (paid on arrival);
  // live, the fight is seen (`interceptT`, js/battle.js)
  intercept(live, mm) {
    const S = this.S,
      m = mm || S.jobs.find(o => o.type === 'intercept' && o.to === S.dest && o.got < o.need);
    if (!m) return;
    const t = this.tierOf(m);
    S.ammo = Math.max(0, S.ammo - this.ri(6, 12) * this.ammoK(t));
    S.hull = Math.max(0, S.hull - this.ri(1, 3) * this.wear() * this.hit(t));
    this.casualties(this.ri(1, 3) * this.hit(t));
    m.got = m.need; // (counted in the tally when it is done: `finish`)
    this.note('The raider ship was caught on the way and disabled');
    if (live) this.interceptT = 120;
    this.dirty = 1;
  },
  /* the Covenant shoots when its zone is breached once too often (standing at −25 or under) */
  hostile(loc) {
    const o = this.owner(loc);
    return !!o && !!this.S && this.S.standing[o] <= this.WAR && !this.truce(loc);
  },
  /* on its own business at its own place (talks, its ship escorted, its haulers): no fire either way, nothing held against the group (the
     review, 2026-12-16: a peace-making mission at war was a fight) */
  /* **on a faction's own business at its place, its territory is not held against the group** (the user, 2026-12-17: escorting a Covenant
     ship, the standing fell in its territory): a mission of its own that goes to this place or on to it (a two-leg one's both ends), and
     for as long as the group lies where it did one or a leg of one (`S.stay`, let go once it is elsewhere — the user, 2026-12-18: no hours
     after it; left there, or the PC off, it lost its standing) */
  truce(loc) {
    const o = this.owner(loc),
      S = this.S;
    if (!o || !S) return false;
    if (S.jobs.some(m => (m.to === loc || m.dest === loc) && this.TYPES[m.type].who === o)) return true;
    return S.stay === loc && S.loc === loc;
  },
  /* ===== stage 7: the group grows =====
     `S.ships`: who is in the group — class, crew aboard (numbers only), experience 0–100, what each of her three groups of mounts is for (`fit`: guns, missiles, pd; null — as built), her improvements (`up`). `S.fp0`: the firepower the game began with:
     what the group can do in a fight is measured against it (`power`). A new ship is **asked of the command at a shipyard** (`order`: the budget, a rating, hours to build) and
     joins there when she is ready. At a yard a ship's mounts are refitted by the group (missiles strike harder and cost munitions and hulls; point defence spares the hulls) and she is improved (`UPS`). The flagship's
     modules (`MODS`) are built anywhere, over hours. Crews fall with the hulls and are made up where the group resupplies; they learn in fights and drills. */
  CLASS: {
    flagship: { fp: 2, crew: 420 },
    battleship: { fp: 8, crew: 380, cost: 12000, rating: 60, hours: 24 },
    cruiser: { fp: 5, crew: 260, cost: 7000, rating: 35, hours: 12 },
    destroyer: { fp: 3, crew: 140, cost: 4200, rating: 20, hours: 6 },
    frigate: { fp: 2, crew: 90, cost: 2600, rating: 10, hours: 3 },
    corvette: { fp: 1, crew: 45, cost: 1500, rating: 4, hours: 1 },
    scout: { fp: 0.4, crew: 12, cost: 900, rating: 0, hours: 1 },
    tanker: { fp: 0, crew: 30, cost: 1800, rating: 4, hours: 2 },
    miner: { fp: 0, crew: 60, cost: 2200, rating: 4, hours: 3 },
    tender: { fp: 0, crew: 80, cost: 2400, rating: 10, hours: 4 },
    ewar: { fp: 0.5, crew: 110, cost: 3400, rating: 10, hours: 4 } // (stage 25: `ew`; no line of what she does on REQUEST — no other class has one: the user, 2026-12-18)
  },
  MODS: {
    tanks: { name: 'Reaction-mass bunker', text: '−25% reaction mass', cost: 1800, hours: 4 },
    works: { name: 'Ore works', text: '+25% ore', cost: 1600, hours: 3 },
    quarters: { name: 'Crew quarters', text: '2× replacements · +25% crew learning', cost: 1400, hours: 3 }
  },
  MAXSHIPS: 10,
  /* **ranks** (the user, 2026-12-16: the rating stays a number underneath, the interface shows a rank, each with its insignia — from an
     officer's: a junior rating does not command a task force). The thresholds are the rating the classes ask for, so a class asks for a rank.
     The insignia are sleeve lace of our own: stripes, a broad one for flag rank, an orbit above them (js/ui.js `badge`) */
  RANKS: [
    { at: 0, name: 'Lieutenant', lace: 'nn' },
    { at: 4, name: 'Lieutenant Commander', lace: 'ntn' },
    { at: 10, name: 'Commander', lace: 'nnn' },
    { at: 20, name: 'Captain', lace: 'nnnn' },
    { at: 35, name: 'Commodore', lace: 'b' },
    { at: 60, name: 'Rear Admiral', lace: 'bn' },
    { at: 100, name: 'Vice Admiral', lace: 'bnn' },
    { at: 160, name: 'Admiral', lace: 'bnnn' },
    { at: 250, name: 'Fleet Admiral', lace: 'bnnnn' }
  ],
  /* the command's grant an hour: a tenth more for each rank above lieutenant (the user, 2026-12-17: pay for a rank — 60 to 108) */
  grant() {
    return Math.round(this.GRANT * (1 + 0.1 * this.rank()));
  },
  rank(r) {
    r = r == null ? this.S.rating : r;
    let k = 0;
    for (let i = 0; i < this.RANKS.length; i++) if (r >= this.RANKS[i].at) k = i;
    return k;
  },
  rankFor(r) {
    return this.RANKS.find(x => x.at >= r) || this.RANKS[this.RANKS.length - 1];
  },
  /* promoted: Earth says so on the radio (checked where the rating grows, as the citations are) */
  promote() {
    const S = this.S,
      k = this.rank();
    if (S.rk == null) S.rk = k;
    if (k > S.rk) {
      S.rk = k;
      this.radio(
        'EARTH COMMAND',
        `By order of the command: Task Force 7 is now commanded by a ${this.RANKS[k].name.toLowerCase()}. Congratulations.`
      );
      if (!S.xo) this.promoted = k; // the interface shows it for a few seconds (the user, 2026-12-15: not with the XO at the helm)
      this.dirty = 1;
    }
  },
  /* **what one ship is given at a yard** (the user, 2026-12-15: no marks — "the general improvement goes to modules of its own"): three steps each. The drive's step is for the
     whole group (a little: the user — felt at once, not only when every ship has it); so is the armour's, the hulls being one number. */
  UPS: {
    battery: { name: 'Main battery', text: 'her railgun and cells', step: 10, unit: '% dmg' },
    drive: { name: 'Drive', step: 1, unit: '% thrust, whole group' },
    armour: { name: 'Armor', step: -1, unit: '% hull wear, whole group' },
    gear: { name: 'Working gear', text: '' }
  },
  GEAR: {
    miner: [10, '% ore'],
    tanker: [-3, '% reaction mass'],
    tender: [33, '% repairs'],
    ewar: [-5, '% enemy hits']
  },
  FITCOST: 150,
  /* the role each group of a class's mounts was built with — bow, midships, stern; what the model's `roleOf` says, held to it by
     tests/group.spec.js (the user, 2026-12-20: a new ship's BOW read "point defense, as built" with no button lit, counted for nothing,
     and DEFENSE cost 150 for nothing seen). A new ship has them; a save's "as built" (null) is read as them */
  BUILT: {
    flagship: ['pd', 'pd', 'pd'],
    battleship: ['guns', 'pd', 'pd'],
    cruiser: ['pd', 'pd', 'pd'],
    destroyer: ['pd', 'guns', 'guns'],
    frigate: ['pd', 'pd', 'pd'],
    corvette: ['pd', 'pd', 'pd'],
    scout: ['pd', null, null],
    ewar: ['pd', 'pd', 'pd']
  },
  ship(key) {
    const C = this.CLASS[key] || { crew: 20 };
    return { key, crew: C.crew, xp: 0, fit: (this.BUILT[key] || [null, null, null]).slice(), up: {} };
  },
  /* what her roles add to a ship's firepower (`fp`) */
  roleK(fit) {
    return 1 + fit.reduce((a, r) => a + (r === 'missiles' ? 0.05 : r === 'guns' ? 0.02 : r === 'pd' ? -0.03 : 0), 0);
  },
  /* a ship handed back to the command (the user, 2026-12-16: with no way to part with one, a full group could never take a new ship): at a
     shipyard, never the flagship; half her class's cost comes back to the budget, her crew goes with her */
  backOf(i) {
    const s = this.S.ships[i],
      C = s && this.CLASS[s.key];
    return C && C.cost ? Math.round((C.cost * 0.5) / 5) * 5 : 0;
  },
  canRetire(i) {
    const s = this.S.ships[i];
    return !!s && i > 0 && s.key !== 'flagship' && this.atYard();
  },
  retire(i) {
    const S = this.S,
      s = S.ships[i];
    if (!this.canRetire(i)) return false;
    const back = this.backOf(i);
    S.ships.splice(i, 1);
    S.budget += back;
    this.drive();
    this.radio(
      'FLEET YARD',
      `The ${SHIPS[s.key].name.toLowerCase()} ${s.name || ''} is handed back to the command, her crew with her. ${back} returned to your budget.`.replace(
        '  ',
        ' '
      )
    );
    this.dirty = 1;
    return back;
  },
  ups(i) {
    const s = this.S.ships[i],
      C = s && this.CLASS[s.key];
    return !s
      ? []
      : [C && C.fp ? 'battery' : null, 'drive', 'armour', this.GEAR[s.key] ? 'gear' : null].filter(Boolean);
  },
  /* the steps of an improvement over the whole group (or over the ships of one class) */
  sum(k, key) {
    let n = 0;
    for (const s of this.S.ships) if ((!key || s.key === key) && s.up) n += s.up[k] || 0;
    return n;
  },
  /* how much of the group's armament has a role (by firepower; a group of mounts left as built counts for none) */
  share(role) {
    let n = 0,
      w = 0;
    for (const s of this.S.ships) {
      const C = this.CLASS[s.key];
      if (!C || !C.fp) continue;
      for (const f of s.fit) {
        w += C.fp;
        if (f === role) n += C.fp;
      }
    }
    return w ? n / w : 0;
  },
  count(key) {
    const S = this.S;
    return S && S.ships ? S.ships.filter(s => s.key === key).length : 0;
  },
  /* **what each ship has of the hulls' damage** (stage 6, moved here from js/battle.js for plan item 19): the game keeps one number; the same
     ships always take the most (the save's seed), the flagship the least. i: her place in the group of n. The screen shows it (over 35 lights
     failing and a vent, over 70 out of action), and a ship damaged so fights worse (`fp`: half over 35, nothing over 70) */
  dmgOf(i, n) {
    const S = this.S;
    if (!S || !(S.hull < 100)) return 0;
    n = n || S.ships.length;
    if (!this._dr || this._dr.n !== n || this._dr.seed !== S.seed) {
      const r = seeded(S.seed || 1),
        o = Array.from({ length: n }, (_, k) => [k ? r() : 9, k])
          .sort((a, b) => a[0] - b[0])
          .map(a => a[1]),
        W = o.map((_, k) => [2.2, 1.3, 1.1, 0.9, 0.7, 0.5, 0.3][k] || 0.3),
        m = W.reduce((a, b) => a + b, 0) / n,
        rank = [];
      o.forEach((k, j) => {
        rank[k] = W[j] / m;
      });
      this._dr = { n, seed: S.seed, rank };
    }
    return clamp((100 - S.hull) * (this._dr.rank[i] || 0), 0, 100);
  },
  fp() {
    let f = 0;
    this.S.ships.forEach((s, i) => {
      const C = this.CLASS[s.key],
        d = this.dmgOf(i);
      if (C)
        f +=
          (d > 70 ? 0 : d > 35 ? 0.5 : 1) *
          C.fp *
          (1 + 0.1 * (s.up.battery || 0)) *
          this.roleK(s.fit) *
          (1 + (0.5 * s.xp) / 100) *
          clamp(s.crew / C.crew, 0.4, 1);
    });
    return f;
  },
  power() {
    const S = this.S;
    return S.fp0 > 0 ? clamp(this.fp() / S.fp0, 0.3, 4) : 1;
  },
  /* how fast the hulls wear in a fight: missiles cost them more, point defence spares them, armour too */
  wear() {
    return (1 + 0.2 * this.share('missiles') - 0.3 * this.share('pd')) * (1 - 0.01 * this.sum('armour'));
  },
  thrust() {
    return 1 + 0.01 * this.sum('drive');
  },
  atYard() {
    return !this.S.dest && this.isYard(this.S.loc) && !this.evacAt(this.S.loc); // (a yard being evacuated builds and refits nothing: the review, 2026-12-18)
  },
  /* a line on the radio, stamped with the clock's time (in the time away: when it was said, `clock`) — the RADIO LOG shows them (js/ui.js) */
  radio(from, s) {
    const L = this.S.log;
    L.unshift({ t: this.clock || Date.now(), s, from });
    if (L.length > 30) L.length = 30;
    this.dirty = 1;
  },
  /* **what the page's radio may speak of** (stage 28): an event of the game's, live only — nothing is heard of the time away (`awayUp`). SIM
     knows nothing of the screen: js/radio.js takes them (`events`), and one older than half a minute is let go unsaid */
  evq: [],
  ev(kind, sub = '') {
    if (this.awayUp != null) return;
    this.evq.push([kind, sub, performance.now()]);
    if (this.evq.length > 8) this.evq.shift();
  },
  events() {
    const now = performance.now(),
      q = this.evq.filter(e => now - e[2] < 30000);
    this.evq = [];
    return q.map(e => [e[0], e[1]]);
  },
  /* a group of her mounts (0 bow, 1 midships, 2 stern) to a role: guns, missiles, pd */
  refit(i, g, role) {
    const S = this.S,
      s = S.ships[i];
    if (
      !s ||
      !this.atYard() ||
      S.budget < this.FITCOST ||
      !(this.CLASS[s.key] || {}).fp ||
      !['guns', 'missiles', 'pd'].includes(role) ||
      !(g >= 0 && g < 3) ||
      s.fit[g] === role
    )
      return false;
    S.budget -= this.FITCOST;
    s.fit[g] = role;
    this.dirty = 1;
    return true;
  },
  upCost(i, k) {
    const s = this.S.ships[i],
      C = this.CLASS[s.key] || {};
    return Math.round(((300 + 250 * (s.up[k] || 0)) * (1 + (C.fp || 1) * 0.5)) / 50) * 50;
  },
  upgrade(i, k) {
    const S = this.S,
      s = S.ships[i];
    if (!s || !this.atYard() || !this.ups(i).includes(k) || (s.up[k] || 0) >= 3 || S.budget < this.upCost(i, k))
      return false;
    S.budget -= this.upCost(i, k);
    s.up[k] = (s.up[k] || 0) + 1;
    this.drive();
    this.dirty = 1;
    return true;
  },
  /* why a class cannot be asked for now ('': it can) */
  cannot(key) {
    const S = this.S,
      C = this.CLASS[key];
    return !C || !C.cost
      ? 'not to be had'
      : !this.atYard()
        ? 'at a shipyard only'
        : S.ships.length + S.orders.length >= this.MAXSHIPS
          ? 'the group is full'
          : S.rating < C.rating
            ? `${this.rankFor(C.rating).name.toLowerCase()} and up`
            : S.budget < C.cost
              ? 'the budget'
              : '';
  },
  order(key) {
    const S = this.S,
      C = this.CLASS[key];
    if (this.cannot(key)) return false;
    S.budget -= C.cost;
    const h = C.hours / (this.cine ? 1 : this.rate()); // (TIME shortens the building as it does the work at a place — and the radio says so: the review, 2026-12-17)
    S.orders.push({ key, ready: this.date() + h * 3.6e6 });
    this.radio(
      'EARTH COMMAND',
      `Your request is granted: a ${SHIPS[key].name.toLowerCase()}, ready in ${h < 1 ? Math.max(1, Math.round(h * 60)) + ' minutes' : (v => v + (v === 1 ? ' hour' : ' hours'))(+h.toFixed(h < 10 ? 1 : 0))}. She joins you at a shipyard.`
    );
    return true;
  },
  build(k) {
    const S = this.S,
      M = this.MODS[k];
    if (!M || S.mods[k] > 0 || S.budget < M.cost || this.count('flagship') < 1) return false;
    S.budget -= M.cost;
    S.mods[k] = 1e-4;
    this.note(`The flagship: work begins on the ${M.name.toLowerCase()}`);
    this.dirty = 1;
    return true;
  },
  /* crews lost with d points of the hulls: the ships hit are taken by chance */
  casualties(d) {
    const S = this.S,
      n = d * 2;
    for (let k = Math.floor(n) + (this.rnd() < n % 1 ? 1 : 0); k > 0; k--) {
      const s = this.pk(S.ships),
        C = this.CLASS[s.key];
      if (C) s.crew = Math.max(Math.round(C.crew * 0.3), s.crew - Math.max(1, Math.round(C.crew * 0.004)));
    }
  },
  /* h hours on, wherever the group lies: what is being built, who joins, the crews made up and what they learned; what is said on the radio */
  grow(h, op, hull0) {
    const S = this.S,
      q = S.mods.quarters >= 1;
    this.cite();
    if (hull0 - S.hull > 1e-9) this.casualties(hull0 - S.hull);
    for (const k in S.mods)
      if (S.mods[k] > 0 && S.mods[k] < 1) {
        S.mods[k] = Math.min(1, S.mods[k] + h / this.MODS[k].hours);
        if (S.mods[k] >= 1) this.note(`The flagship: the ${this.MODS[k].name.toLowerCase()} is finished`);
      }
    if (this.isYard(S.loc))
      for (const o of S.orders.slice())
        if (o.ready <= this.date() && S.ships.length < this.MAXSHIPS) {
          S.orders = S.orders.filter(x => x !== o);
          const s = this.ship(o.key);
          S.ships.push(s);
          this.christen(s);
          this.radio(
            'FLEET YARD',
            `The ${SHIPS[o.key].name.toLowerCase()} ${s.name} is yours. She takes her place in the group.`
          );
        }
    if (op === 'supply')
      for (const s of S.ships) {
        const C = this.CLASS[s.key];
        if (!C || s.crew >= C.crew) continue;
        const add = Math.min(C.crew - s.crew, Math.ceil(C.crew * 0.03 * (q ? 2 : 1) * h), Math.floor(S.budget / 0.5));
        if (add > 0) {
          s.crew += add;
          S.budget -= add * 0.5;
        }
      }
    const L = LOCATIONS[S.loc],
      learn =
        (op === 'strike' && L.hp > 0 && S.ammo > 0 ? 0.6 : op === 'mine' && L.raid && S.ammo > 0 ? 0.3 : 0) +
        (S.jobs.some(m => (m.type === 'drill' || m.type === 'exercise') && m.to === S.loc) ? 1 : 0); // (simulated rounds: no munitions needed — stage 26)
    if (learn) for (const s of S.ships) s.xp = Math.min(100, s.xp + learn * h * (q ? 1.25 : 1));
    if (this.count('tender') && op !== 'supply' && S.hull < 100)
      S.hull = Math.min(100, S.hull + (1 + this.sum('gear', 'tender') / 3) * h * (S.hull < hull0 - 1e-9 ? 0.25 : 1)); // (under fire — hulls lost this hour — a quarter: the user, 2026-12-17, outmatched and still at 100 %)
    const T = S.told || (S.told = {}),
      cov = S.standing.covenant <= this.WAR,
      con = S.standing.consortium >= 15,
      hvw = S.standing.consortium <= this.WAR,
      ctr = S.standing.covenant >= 15,
      csup = S.standing.covenant >= 30;
    if (cov !== !!T.cov) {
      T.cov = cov;
      this.radio(
        'THE COVENANT',
        cov
          ? 'You were warned. Our territories are closed to you, and our guns will answer yours.'
          : 'The Watch has let it rest. Keep your distance and we keep ours.'
      );
    }
    if (con !== !!T.con) {
      T.con = con;
      if (con)
        this.radio('HALDEN-VEY', 'You have been good for business. Our cutters will stand by you at the claims.');
    }
    if (hvw !== !!T.hvw) {
      T.hvw = hvw;
      this.radio(
        'HALDEN-VEY',
        hvw
          ? 'Our stations are closed to you, and our security has its orders.'
          : 'Business is business. Our stations will serve you again.'
      );
    }
    if (ctr !== !!T.ctr) {
      T.ctr = ctr;
      if (ctr)
        this.radio('THE COVENANT', 'You may pass where we keep watch. A guardship will stand by you when it can.');
    }
    if (csup !== !!T.csup) {
      T.csup = csup;
      if (csup) this.radio('THE COVENANT', 'Our settlements will fill your tanks, if you ask it of them.');
    }
  },
  /* ===== stage 8: looks =====
     Paint is the group's (`S.paint`: scheme, camo, stripe) unless a ship has her own (`s.paint`). Every ship has a hull number and a name (`s.no`, `s.name`; ships have
     names — crews do not). **Citations** (`AWARDS`; `S.awards`: when each was earned) are given for what the group has done, told on the radio, worn on the hulls as
     ribbons, and each opens a scheme, a camouflage or a stripe. Paint costs nothing and is done anywhere. */
  SCHEMES: {
    grey: { name: 'Fleet gray', c: [0xc3c8ce, 0x9199a2, 0xaab0b7], camo: [0x6f7780, 0x3f454c] },
    white: { name: 'Survey white', c: [0xe4e6e8, 0xb9bfc6, 0xd2d6da], camo: [0x9aa3ad, 0x5d6670], need: 'ten' },
    navy: { name: 'Deep navy', c: [0x4a5a70, 0x34404f, 0x55657a], camo: [0x26303c, 0x7d8894], dark: 1, need: 'rating' },
    rust: { name: 'Mars ocher', c: [0xa8795a, 0x7a5642, 0x96684c], camo: [0x5c3d30, 0xc9a583], need: 'ore' },
    olive: { name: 'Belt drab', c: [0x7b8068, 0x5a5f4c, 0x6c715b], camo: [0x3e4234, 0xa3a78c], need: 'guard' },
    black: { name: 'Night', c: [0x3a3d42, 0x2a2c30, 0x44474c], camo: [0x1b1c1f, 0x63676d], dark: 1, need: 'bases' },
    deep: {
      name: 'Deep space',
      c: [0x2c3442, 0x1f2530, 0x364050],
      camo: [0x151a22, 0x56708a],
      dark: 1,
      need: 'explorer'
    }
  },
  CAMOS: {
    none: { name: 'None' },
    splinter: { name: 'Splinter', need: 'base' },
    dazzle: { name: 'Dazzle', need: 'ambush' },
    blotch: { name: 'Blotch', need: 'fifty' }
  },
  STRIPES: {
    blue: { name: 'Blue', c: 0x1d4a8c },
    white: { name: 'White', c: 0xe8e8e8 },
    red: { name: 'Red', c: 0x9c2a22, need: 'first' },
    green: { name: 'Green', c: 0x2f7d4a, need: 'convoy' },
    yellow: { name: 'Yellow', c: 0xd6a21e, need: 'full' },
    black: { name: 'Black', c: 0x1a1c1f, need: 'bases' },
    teal: { name: 'Teal', c: 0x2a8a8a, need: 'nature' },
    bronze: { name: 'Bronze', c: 0x9a6a30, need: 'traces' },
    orange: { name: 'Orange', c: 0xc8642a, need: 'events' }
  },
  AWARDS: {
    first: { name: 'First mission', text: 'One mission done.', col: ['#9c2a22', '#e8e8e8'], test: S => S.done >= 1 },
    ten: { name: 'Ten missions', text: 'Ten missions done.', col: ['#e8e8e8', '#1d4a8c'], test: S => S.done >= 10 },
    fifty: {
      name: 'Fifty missions',
      text: 'Fifty missions done.',
      col: ['#d6a21e', '#1d4a8c'],
      test: S => S.done >= 50
    },
    base: {
      name: 'Base breaker',
      text: "A raiders' base destroyed.",
      col: ['#1a1c1f', '#9c2a22'],
      test: S => (S.tally.destroy || 0) >= 1
    },
    bases: {
      name: 'Scourge of the raiders',
      text: 'Five bases destroyed.',
      col: ['#1a1c1f', '#d6a21e'],
      test: S => (S.tally.destroy || 0) >= 5
    },
    ambush: {
      name: 'Came through',
      text: 'Ambushed on a flight, and came through.',
      col: ['#9c2a22', '#d6a21e'],
      test: S => (S.tally.ambush || 0) >= 1
    },
    rating: {
      name: 'In good standing',
      text: 'Promoted to captain.',
      col: ['#1d4a8c', '#d6a21e'],
      test: S => S.rating >= 20
    },
    ore: {
      name: 'Ore run',
      text: 'Five ore deliveries.',
      col: ['#a8795a', '#e8e8e8'],
      test: S => (S.tally.deliver || 0) >= 5
    },
    guard: {
      name: 'Claim guard',
      text: 'Three claims guarded.',
      col: ['#7b8068', '#d6a21e'],
      test: S => (S.tally.guard || 0) >= 3
    },
    convoy: {
      name: 'Lane keeper',
      text: 'Three convoys escorted.',
      col: ['#2f7d4a', '#e8e8e8'],
      test: S => (S.tally.convoy || 0) >= 3
    },
    full: {
      name: 'Full strength',
      text: 'Ten ships in the group.',
      col: ['#d6a21e', '#1a1c1f'],
      test: S => S.ships.length >= 10
    },
    /* the points of interest (the user, 2026-12-17: a citation for every kind of a sort seen) */
    nature: {
      name: 'Sky watcher',
      text: 'Every natural wonder seen.',
      col: ['#1d4a8c', '#7ac8d8'],
      test: S => SIM.poiOf('nature').every(k => (S.poiK || {})[k])
    },
    traces: {
      name: 'Keeper of the record',
      text: 'Every trace of people seen.',
      col: ['#6b5a44', '#e8e8e8'],
      test: S => SIM.poiOf('traces').every(k => (S.poiK || {})[k])
    },
    events: {
      name: 'Witness',
      text: 'Every kind of event seen.',
      col: ['#e8e8e8', '#c8642a'],
      test: S => SIM.poiOf('event').every(k => (S.poiK || {})[k])
    },
    explorer: {
      name: 'Explorer',
      text: 'Every point of interest of every kind.',
      col: ['#1a1c1f', '#7ac8d8'],
      test: S => Object.keys(SIM.POI).every(k => (S.poiK || {})[k])
    }
  },
  NAMES: {
    flag: ['Meridian', 'Equinox', 'Solstice', 'Zenith', 'Horizon', 'Perihelion'],
    war: [
      'Resolute',
      'Steadfast',
      'Vigilant',
      'Dauntless',
      'Intrepid',
      'Valiant',
      'Tenacious',
      'Undaunted',
      'Relentless',
      'Stalwart',
      'Defiant',
      'Constant',
      'Ardent',
      'Fearless',
      'Unbroken',
      'Watchful',
      'Forthright',
      'Enduring'
    ],
    /* the auxiliaries: rivers, winds, lakes, mountains and seas, in turn (the user, 2026-12-17: not only rivers; no Limpopo) */
    aux: [
      'Yukon',
      'Mistral',
      'Baikal',
      'Danube',
      'Andes',
      'Caspian',
      'Mekong',
      'Sirocco',
      'Elbrus',
      'Zambezi',
      'Ladoga',
      'Atlas',
      'Orinoco',
      'Chinook',
      'Coral',
      'Volga',
      'Denali',
      'Superior',
      'Murray',
      'Harmattan',
      'Pamir',
      'Tagus',
      'Adriatic',
      'Indus',
      'Bora',
      'Caucasus',
      'Parana',
      'Yenisei'
    ]
  },
  has(K, k) {
    const o = this[K][k];
    return !!o && (!o.need || !!this.S.awards[o.need]);
  },
  /* what a citation opens, in words */
  gives(k) {
    const out = [];
    for (const [K, w] of [
      ['SCHEMES', 'scheme'],
      ['CAMOS', 'camouflage'],
      ['STRIPES', 'stripe']
    ])
      for (const o in this[K]) if (this[K][o].need === k) out.push(`the ${this[K][o].name.toLowerCase()} ${w}`);
    return out.join(', ');
  },
  paintOf(i) {
    const S = this.S,
      s = S.ships[i];
    return (s && s.paint) || S.paint;
  },
  /* i: a ship's index, or null — the whole group */
  setPaint(i, f, v) {
    const S = this.S,
      K = { scheme: 'SCHEMES', camo: 'CAMOS', stripe: 'STRIPES' }[f];
    if (!K || !this.has(K, v)) return false;
    if (i == null) S.paint[f] = v;
    else {
      const s = S.ships[i];
      if (!s) return false;
      if (!s.paint) s.paint = Object.assign({}, S.paint);
      s.paint[f] = v;
    }
    this.dirty = 1;
    return true;
  },
  unpaint(i) {
    const s = this.S.ships[i];
    if (!s || !s.paint) return false;
    s.paint = null;
    this.dirty = 1;
    return true;
  },
  names(s) {
    return this.NAMES[s.key === 'flagship' ? 'flag' : (this.CLASS[s.key] || {}).fp ? 'war' : 'aux'];
  },
  /* a hull number and a name for a ship that has none */
  christen(s) {
    const S = this.S,
      used = new Set(S.ships.map(x => x.name));
    if (!s.no) s.no = S.nextNo = (S.nextNo || 100) + 1;
    if (!s.name) s.name = this.names(s).find(n => !used.has(n)) || 'Hull ' + s.no;
    return s;
  },
  /* no keys in Wallpaper Engine: the next name of her kind not taken */
  rename(i) {
    const S = this.S,
      s = S.ships[i];
    if (!s) return false;
    const L = this.names(s),
      used = new Set(S.ships.map(x => x.name)),
      at = L.indexOf(s.name);
    for (let k = 1; k <= L.length; k++) {
      const nm = L[(at + k) % L.length];
      if (!used.has(nm)) {
        s.name = nm;
        this.dirty = 1;
        return true;
      }
    }
    return false;
  },
  cite() {
    const S = this.S;
    this.promote();
    for (const k in this.AWARDS)
      if (!S.awards[k] && this.AWARDS[k].test(S)) {
        S.awards[k] = Date.now();
        const g = this.gives(k);
        this.radio(
          'EARTH COMMAND',
          `Task Force 7 is cited: ${this.AWARDS[k].name}.${g ? ' Unlocked: ' + g + '.' : ''}`
        );
      }
  },
  skip() {
    const S = this.S,
      tr = NAV.trip,
      to = S.dest;
    if (!to) return false;
    for (const m of S.jobs) if (m.to === to) m.skip = true;
    if (tr && tr.to === to) NAV.ms = tr.t1;
    else NAV.ms += this.far(to).days * 864e5 + S.extra;
    S.extra = 0;
    jumpTo(to);
    this.arrive();
    this.note('The flight was skipped: no grant for the distance');
    return true;
  },
  /* h hours on station: what the place gives, what the missions here count */
  work(h) {
    const S = this.S,
      L = LOCATIONS[S.loc],
      op = this.op(S.loc);
    if (!L || !(h > 0)) return;
    this.drift();
    {
      const r = this.regionOf(S.loc);
      if (r !== S.regK) {
        S.regK = r;
        S.regH = 0;
      }
      S.regH = (S.regH || 0) + h;
      if (!this.hostile(S.loc)) this.secAdd(r, this.SEC_HERE * h, true);
    } // (stage 20: the group lying in a region shows the flag; how long it has kept to one — the XO's `roam`)
    if (L.own) this.postWork(L, h); // (stage 21)
    if (op === 'observe' && !L.seen) {
      if (!L.watched && L.hail) this.radio('MEMORIAL BEACON', L.hail); // (hailed as the group comes: its record answers)
      if ((L.watched = (L.watched || 0) + h * 60) >= L.obs) this.observe(S.loc); // a point of interest watched
    }
    const hull0 = S.hull;
    const tl = L.tier || 1,
      fight = !this.broken(); // (under BREAK % of the hulls the group stands off: nothing fought, nothing spent)
    if (op === 'mine' && L.raid && S.ammo > 0 && fight) {
      S.ammo = Math.max(0, S.ammo - 1.5 * this.ammoK(tl) * h);
      S.spares = Math.max(0, S.spares - 0.3 * h);
    } // the raiders try the claim for as long as the group lies there
    if (op === 'mine' && L.rich > 0 && S.ore < this.HOLD && !(L.raid && (S.ammo <= 0 || !fight))) {
      const t = Math.min(
        (L.raid ? 40 : 20) *
          (1 + 0.5 * Math.max(0, this.count('miner') - 1)) *
          (S.mods.works >= 1 ? 1.25 : 1) *
          (1 + 0.1 * this.sum('gear', 'miner')) *
          h,
        this.HOLD - S.ore,
        L.rich
      );
      S.ore += t;
      L.rich -= t;
      S.spares = Math.max(0, S.spares - 0.2 * h);
      if (L.rich <= 0) this.note(`${L.name} is worked out`);
    }
    /* **the hulls** (stage 6): a fight wears them — a strike on a base, the raiders at a rich claim; under 25 % the group strikes at half strength. Mended wherever it resupplies (a shipyard three times as fast), paid from the budget */
    const sup = this.supplies(S.loc);
    if (sup && S.hull < 100) {
      const add = Math.min(
        (this.isYard(S.loc) ? 18 : L.own ? (L.mods.bay ? 12 : 3) : 6) * h,
        100 - S.hull,
        S.budget / 1.5
      ); // (an outpost slowly, with a repair bay twice as fast as a station)
      if (add > 0) {
        S.hull += add;
        S.budget = Math.max(0, S.budget - add * 1.5); // (bought up to what is left: never a hair under nothing — "−0" on the screen, the user, 2026-12-18)
      }
    }
    /* standing: every hour inside the Covenant's zone is held against the group; elsewhere it is slowly forgotten. Once hostile, lying there is a fight */
    /* (plan item 19, part three) the zone is held against the group unless it is trusted (+15) and on no business of the command's against
       the Covenant; a Consortium claim mined is held against it; a faction at war fires at its own places; standing above war is forgotten
       slowly elsewhere — at war, only missions make peace */
    const spy = S.jobs.some(m => m.to === S.loc && this.TYPES[m.type].against === 'covenant');
    if (op === 'watch' && (S.standing.covenant < 15 || spy) && !this.truce(S.loc))
      this.stand('covenant', -0.8 * h, true);
    else if (op !== 'watch' && S.standing.covenant < 0 && S.standing.covenant > this.WAR)
      S.standing.covenant = Math.min(0, S.standing.covenant + 0.3 * h);
    if (S.standing.consortium < 0 && S.standing.consortium > this.WAR && this.owner(S.loc) !== 'consortium')
      S.standing.consortium = Math.min(0, S.standing.consortium + 0.2 * h);
    if (L.hv && op === 'mine') this.stand('consortium', -0.5 * h, true);
    if (this.hostile(S.loc) && S.ammo > 0 && fight) {
      const tw = this.owner(S.loc) === 'covenant' ? 3 : 2;
      S.ammo = Math.max(0, S.ammo - 3 * this.ammoK(tw) * h);
      S.hull = Math.max(0, S.hull - 0.8 * this.wear() * this.hit(tw) * h);
    }
    if (op === 'mine' && L.raid && S.ammo > 0 && fight)
      S.hull = Math.max(0, S.hull - 0.25 * this.wear() * this.hit(tl) * h);
    if (sup)
      for (const [k, cost] of [
        ['fuel', 1.6],
        ['ammo', 1.2],
        ['spares', 1.0]
      ]) {
        const add = Math.min((L.own && !L.mods.tanks ? 12 : 25) * h, 100 - S[k], S.budget / cost); // (an outpost without its tanks: half the pace)
        if (add > 0) {
          S[k] += add;
          S.budget = Math.max(0, S.budget - add * cost);
        }
      }
    else if (op === 'strike' && L.hp > 0 && S.ammo > 0 && fight) {
      const a = 5 * this.ammoK(tl) * (1 + 0.3 * this.share('missiles')),
        k = Math.min(h, S.ammo / a);
      S.hull = Math.max(0, S.hull - 0.8 * this.wear() * this.hit(tl) * this.fortK(S.loc) * k);
      L.hp -= 12 * k * this.gain(tl);
      S.ammo = Math.max(0, S.ammo - a * k);
      S.spares = Math.max(0, S.spares - 1.2 * k);
      if (L.hp <= 0) {
        L.hp = 0;
        S.rating += 3;
        this.secAdd(this.regionOf(S.loc), L.set === 'fort' ? this.SEC_FORT : this.SEC_BASE); // (stage 20: most of all)
        this.note(`${L.name}: the base is destroyed`);
        this.dirty = 1;
      }
    }
    for (const m of S.jobs.slice()) {
      if (m.to !== S.loc) continue;
      const T = this.TYPES[m.type];
      if (T.kind === 'destroy') m.got = 100 - (L.hp || 0);
      else if (T.kind === 'deliver') {
        const t = Math.min(100 * h, S.ore, m.need - m.got);
        S.ore -= t;
        m.got += t;
      } else if (T.kind === 'clear') {
        const t = this.tierOf(m);
        if (S.ammo > 0 && (!t || fight)) {
          m.got = Math.min(m.need, m.got + T.rate * (t ? this.gain(t) : this.power()) * h);
          S.ammo = Math.max(0, S.ammo - T.ammo * (t ? this.ammoK(t) : 1) * h);
          if (T.wear) S.hull = Math.max(0, S.hull - T.wear * this.wear() * (t ? this.hit(t) : 1) * h);
        }
      } else if (T.kind === 'two') {
        m.got += h;
        if (m.leg !== 1) {
          if (m.got >= T.join) {
            m.leg = 1;
            m.got = 0;
            if (T.who && T.who === this.owner(S.loc)) S.stay = S.loc; // (a leg of its own done here: nothing held until the group leaves — the user, 2026-12-18)
            m.to = m.dest;
            if (T.tow) this.drive();
            this.note(`${T.under}: on to ${LOCATIONS[m.to] ? LOCATIONS[m.to].name : 'their station'}`);
            if (T.courier) this.ev('courier', 'aboard');
            this.dirty = 1;
          }
        } else if (m.got >= (T.drop || 0)) this.finish(m);
        continue;
      } else if (m.type === 'intercept') {
        if (m.got >= m.need) this.finish(m); // caught on the way: done on arrival
        continue;
      } else if (m.dl && !m.met) continue;
      else if (this.FIGHT[m.type] && !fight) continue;
      else if (!T.ammo || S.ammo > 0) {
        m.got = Math.min(m.need, m.got + h);
        if (T.ammo) S.ammo = Math.max(0, S.ammo - T.ammo * h);
        if (T.risk) S.hull = Math.max(0, S.hull - T.risk * this.wear() * h); // (a boat down into a giant's clouds: a little risk — stage 26)
        if (T.contra && this.rnd() < T.contra * h) this.contraband(m);
      }
      if (m.got >= m.need - 1e-6) this.finish(m);
    }
    {
      const pat = S.jobs.find(m => m.type === 'patrol' && m.to === S.loc && m.got < m.need);
      if (
        pat &&
        fight &&
        !this.hostile(S.loc) &&
        !(this.contactT > 0) &&
        this.rnd() < 1 - Math.exp(-h * this.PATROL_P * (0.4 + 1.2 * this.danger(this.regionOf(S.loc))))
      )
        this.contact(pat);
    } // (a patrol may meet raiders: the user, 2026-12-17)
    this.grow(h, op, hull0);
  },
  finish(m) {
    const S = this.S,
      T = this.TYPES[m.type],
      p = this.pay(m);
    S.jobs = S.jobs.filter(o => o !== m);
    if (T.who && T.who === this.owner(S.loc)) S.stay = S.loc; // (its own done here: its territory not held against the group until it leaves)
    if (m.type === 'tow') this.drive(); // the tow let go: the whole thrust again
    S.budget += p;
    if (m.cdl) {
      const e = clamp((m.cdl - NAV.ms) / Math.max(1, m.cdl - m.t0), 0, 1);
      m.bonus = Math.round((m.base * 0.6 * e) / 5) * 5;
      S.budget += m.bonus;
      if (m.bonus) this.note(`Courier run: there early, +${m.bonus} for the speed`);
    } // (paid for the speed: the sooner, the more)
    S.done++;
    S.rating += (T.kind === 'destroy' ? 3 : 1) + Math.max(0, this.tierOf(m) - 1); // a heavier fight counts for more
    S.tally[m.type] = (S.tally[m.type] || 0) + 1;
    this.cite();
    if (T.who) this.stand(T.who, this.atWar(T.who) && T.peace ? 10 : 3); // its own: trusted more — at war, peace by missions only
    if (T.against) this.stand(T.against, -(T.cost || 1)); // the command's, against it
    if (LOCATIONS[m.to] && LOCATIONS[m.to].own && LOCATIONS[m.to].raided) this.postSafe(LOCATIONS[m.to]); // (stage 21)
    if (this.SEC[m.type] && !(T.against || (T.who && T.who !== 'consortium')))
      this.secAdd(this.regionOf(m.to), this.SEC[m.type]); // (stage 20: its region safer)
    this.note(`${T.name} done: +${p} to the budget` + (m.skip ? ' (no grant for the distance)' : ''));
    if (m.type === 'inspect') this.silent(m);
    if (m.type === 'courier') this.ev('courier', 'delivered');
    if (m.type === 'recorder') this.ev('recorder');
    if (m.type === 'recorder')
      this.radio(
        'SHUTTLE',
        this.pk([
          'Recorder aboard. She went down fighting the storm all the way. Coming up.',
          'Got it. Hull crushed, the recorder whole. Climbing out.',
          'Recorder recovered. Her last minutes are on it. Heading home.',
          'We have the recorder. The clouds nearly had us too. Coming up.'
        ])
      ); // (stage 26)
    if (m.type === 'exercise')
      this.radio(
        `TF ${m.tf || 12}`,
        this.pk([
          'Good exercise, Seven. We owe you a round when we are both in port.',
          'Exercise complete. Your point defense was the better on the day. Next time.',
          'That is the exercise. Our gunners have notes. So do yours, we expect.',
          'Simulated rounds or not, you made us sweat. Exercise ends.'
        ])
      );
    this.dirty = 1;
  },
  /* **what the boarding party found** (the user, 2026-12-17: a silent contact inspected — "survivors, nobody, something strange"): one of these,
     by its weight, said on the radio by the party; a few leave something (`add`: spares, munitions, the rating). {n}: how many */
  SILENT: [
    [
      3,
      'Survivors, {n} of them, sealed in the shelter compartment. Their air had hours left. Bringing them aboard.',
      { rating: 1 }
    ],
    [2, 'Crew of {n} in cold sleep, every pod green. We are waking them for the trip home.', { rating: 1 }],
    [2, 'All hands lost. Decompression, weeks ago. We have their names for the families.'],
    [2, 'Her reactor scrammed and the radio went with it. Crew of {n}, all fine, mostly bored. Her owners are told.'],
    [2, 'An automated freighter, never had a crew. Her transponder was simply off. We switched it on.'],
    [2, 'Salvage: her spares racks are intact and nobody to claim them. Taking what she will not need.', { spares: 6 }],
    [1, 'Abandoned in good order: her magazine still full. The command says it is ours now.', { ammo: 5 }],
    [1, 'A smuggler: a false bulkhead, a hold behind it, nobody aboard. Flagged for the command.'],
    [1, 'Nobody aboard. The coffee in the galley is still warm. We are logging it and leaving.'],
    [1, 'No crew, no bodies. Every airlock open from the inside. Nothing else wrong with her.'],
    [1, 'Her log stops mid-sentence. The last line reads: "It is answering now." Bringing the recorder home.'],
    [1, 'Every clock aboard shows the same minute. All of them. We did not stay to find out why.'],
    [1, 'A memorial ship: her crew is aboard, as they wished. We closed the hatch behind us.'],
    [1, 'The only soul aboard was the ship’s cat. She is ours now.']
  ],
  /* the sort of each, for the voice on the page's radio (stage 28: the log keeps its own words, the voice says the sort) */
  SILENT_S: [
    'crew',
    'crew',
    'lost',
    'crew',
    'empty',
    'supplies',
    'supplies',
    'smuggler',
    'odd',
    'odd',
    'odd',
    'odd',
    'lost',
    'odd'
  ],
  silent(m) {
    const S = this.S,
      L = this.SILENT,
      w = L.reduce((a, x) => a + x[0], 0);
    let r = this.rnd() * w,
      o = L.find(x => (r -= x[0]) < 0) || L[0];
    const line = o[1].replace('{n}', String(this.ri(2, 14))),
      add = o[2] || {};
    if (add.rating) S.rating += add.rating;
    if (add.spares) S.spares = Math.min(100, S.spares + add.spares);
    if (add.ammo) S.ammo = Math.min(100, S.ammo + add.ammo);
    this.radio('BOARDING PARTY', line);
    this.ev('silent', this.SILENT_S[L.indexOf(o)]);
    m.found = line;
  },
  /* a hauler boarded carries what she should not: a grant more for it; she runs (and is stopped) or fires (and is disabled), and the screen is told (`contra`, js/work.js) */
  contraband(m) {
    const S = this.S,
      fire = this.rnd() < 0.45,
      T = this.TYPES[m.type],
      u = this.rnd(),
      whose = T.against === 'consortium' ? 'consortium' : u < 0.25 ? 'consortium' : u < 0.35 ? 'covenant' : null;
    m.base += 25;
    if (whose && !T.against) this.stand(whose, -3); // (stopping a faction's hauler is held against the group — unless the command sent it)
    this.contraWho = whose;
    S.tally.contra = (S.tally.contra || 0) + 1;
    if (fire) {
      S.ammo = Math.max(0, S.ammo - 2);
      S.hull = Math.max(0, S.hull - 0.6 * this.wear());
    }
    const who = whose === 'consortium' ? 'A Halden-Vey hauler' : whose === 'covenant' ? 'A Covenant ship' : 'A hauler';
    this.note(
      fire
        ? `${who} opened fire when boarded: disabled, contraband aboard (+25)`
        : `${who} ran from the boarding party: stopped, contraband aboard (+25)`
    );
    this.contra = fire ? 'fire' : 'run';
    this.dirty = 1;
  },
  /* a distress call: there by her deadline (`met`), or too late — the mission is lost, and a point of the rating with it */
  lapse() {
    const S = this.S;
    for (const m of S.jobs.slice())
      if (m.cdl && NAV.ms > m.cdl) {
        S.jobs = S.jobs.filter(o => o !== m);
        S.rating = Math.max(0, S.rating - 1);
        this.note('Too late: the courier case missed its hour');
        this.radio('EARTH COMMAND', 'The case was wanted hours ago. It is no use to them now.');
        this.dirty = 1;
      } // (a courier run past its hour: lost)
    for (const m of S.jobs.slice()) {
      if (!m.dl || m.met) continue;
      if (S.loc === m.to && !S.dest && NAV.ms <= m.dl) m.met = true;
      else if (NAV.ms > m.dl) {
        S.jobs = S.jobs.filter(o => o !== m);
        S.rating = Math.max(0, S.rating - 1);
        this.note(`Too late: the ship at ${LOCATIONS[m.to] ? LOCATIONS[m.to].name : 'her place'} was lost`);
        this.dirty = 1;
      }
    }
  },
  /* **out of reaction mass where there is none** (the user, 2026-12-17): not enough to reach any supply station from here (and none here).
     A tanker of the command brings enough for the nearest one and a little over — two points of the rating, never below none; the screen
     shows her come alongside the flagship (`SIM.tanker`, js/work.js) */
  supplyNear() {
    return this.nearest(k => this.supplies(k))[0] || null;
  },
  stranded() {
    const S = this.S;
    if (!S || S.dest || this.supplies(S.loc)) return false;
    if (this.evacAt(S.loc) && this.op(S.loc, true) === 'supply' && !this.hostile(S.loc)) return false; // (it serves again once the crew is off: no tanker for that — the review, 2026-12-18)
    const sp = this.supplyNear();
    return !!sp && !this.can(sp);
  },
  /* the group waits for her (the user, 2026-12-15): no setting out until she has cast off (js/work.js clears it), `TANK_S` s at most */
  TANK_S: 420, // (in from 7 km, 90 s alongside: some 4½ minutes)
  tanking() {
    const S = this.S;
    return !!(S && S.tank && NAV.ms < S.tank);
  },
  callTanker() {
    const S = this.S;
    if (!this.stranded()) return false;
    const sp = this.supplyNear(),
      p = Math.min(S.rating, 2);
    S.fuel = Math.min(100, Math.max(S.fuel, this.burn(this.far(sp).au) + 3));
    S.rating -= p;
    S.tally.tanker = (S.tally.tanker || 0) + 1;
    this.radio(
      'EARTH COMMAND',
      `A tanker is with you: enough reaction mass for ${LOCATIONS[sp].name} and no more.${p ? ` Rating −${p}.` : ''}`
    );
    S.tank = NAV.ms + this.TANK_S * 1000;
    this.tanker = S.loc; // where she was called: she comes there, never to wherever the group lies next (js/work.js)
    this.dirty = 1;
    return true;
  },
  note(s) {
    const L = this.S.log;
    L.unshift({ t: this.clock || Date.now(), s });
    if (L.length > 30) L.length = 30;
  },
  /* ---- the XO: one decision. Returns what he did ('go', 'stay', 'accept', null) ---- */
  nearest(test) {
    return Object.keys(LOCATIONS)
      .filter(k => this.alive(k) && test(k))
      .map(k => [k, this.far(k).au])
      .sort((a, b) => a[1] - b[1])
      .map(a => a[0]);
  },
  /* the hours a mission takes from here, by way of `to`, as the board counts them: the flight there, the work at the
     place (quicker by the TIME's work factor), a second flight for one of two places. The XO weighs a mission's pay by
     these (the user, 2026-12-17: by the time it takes, a long flight included, not by a lower pay for the far ones) */
  effort(m, to) {
    const T = this.TYPES[m.type],
      left = Math.max(0, m.need - (m.got || 0));
    let work = 8 /* a fight, a delivery: some hours */,
      fly = this.far(to).days * 24;
    if (T.kind === 'stay') work = m.type === 'intercept' ? 1 : left;
    else if (T.kind === 'clear')
      work = left / Math.max(0.1, T.rate * (this.tierOf(m) ? this.gain(this.tierOf(m)) : this.power()));
    else if (T.kind === 'two') {
      work = (m.leg === 1 ? 0 : T.join || 0) + (T.drop || 0);
      if (m.dest && m.leg !== 1)
        fly += this.far(m.dest, m.to).days * 24 * (T.tow ? 2 : 1); /* in tow: a quarter of the thrust, twice the time */
    }
    return fly + work / this.rate();
  },
  act() {
    if (this.stranded()) {
      this.callTanker();
      return 'stay';
    } // the XO calls the tanker himself
    if (this.tanking()) return 'stay'; // and waits for her
    const S = this.S,
      op = this.op(S.loc),
      low = S.fuel < 35 || S.ammo < 25 || S.spares < 25 || S.hull < 45,
      full = S.fuel > 98 && S.ammo > 98 && S.spares > 98 && S.hull > 98;
    if (this.supplies(S.loc) && !full && S.budget > 5) return 'stay';
    if (low && S.budget > 20) {
      const s = this.nearest(k => this.supplies(k)).find(k => this.can(k));
      if (s && s !== S.loc) return this.go(s) ? 'go' : null;
    }
    {
      const H = LOCATIONS[S.loc];
      if (H && H.own && H.prog >= 1 && (H.raided || (H.dmg && S.budget > 60)) && !S.jobs.some(m => m.dl || m.cdl))
        return 'stay';
    } // (at our outpost while the raiders are there or it is being mended)
    if (!S.jobs.some(m => m.dl || m.cdl)) {
      const k = this.posts().find(k => {
        const L = LOCATIONS[k];
        return k !== S.loc && L.prog >= 1 && (L.raided || (L.dmg && S.budget > 400)) && this.isLocal(k) && this.can(k);
      });
      if (k) {
        const L = LOCATIONS[k],
          d = L.raided && S.jobs.length < this.JOBS && S.offers.find(m => m.type === 'defend' && m.to === k);
        if (d) this.accept(d.id);
        if (this.go(k)) {
          this.note(`The XO takes the group to ${L.name}: ${L.raided ? 'raiders there' : 'to repair it'}`);
          return 'go';
        }
      }
    } // **our outposts looked after** (stage 27, the user): one raided or damaged near at hand, nothing with a deadline held
    if (S.jobs.length < 3) {
      const list = S.offers
        .filter(
          m =>
            (this.can(m.to) || m.to === S.loc) &&
            !(this.tierOf(m) && this.odds(this.tierOf(m)) === 'outmatched') &&
            !(
              this.TYPES[m.type].against &&
              S.standing[this.TYPES[m.type].against] - (this.TYPES[m.type].cost || 1) < -15
            )
        ) // (and no mission of the command's against a faction that would bring the group near a war with it)
        .map(m => [m, this.pay(m) / (2 + this.effort(m, m.to))])
        .sort((a, b) => b[1] - a[1]);
      let best = list[0];
      const far = list.filter(([m]) => !this.isLocal(m.to) && m.to !== S.loc);
      if (best && far.length && this.isLocal(best[0].to) && this.rnd() < this.roam()) {
        best = far.map(([m, v]) => [m, v * (0.5 + this.danger(this.regionOf(m.to)))]).sort((a, b) => b[1] - a[1])[0]; // (the most dangerous region's first)
        this.note(`The XO takes the group further afield: ${LOCATIONS[best[0].to].name}`);
      } // **a redeployment** (stage 20)
      if (best && this.accept(best[0].id)) return 'accept';
    }
    const want = S.jobs
      .map(m => {
        const T = this.TYPES[m.type];
        let to = m.to;
        if (T.kind === 'deliver' && S.ore < Math.min(m.need - m.got, this.HOLD) - 0.5)
          to = this.nearest(k => this.op(k) === 'mine')[0] || m.to;
        return [to, this.pay(m) / (2 + this.effort(m, to))];
      })
      .sort((a, b) => b[1] - a[1]);
    if (want.some(w => w[0] === S.loc)) return 'stay';
    for (const w of want) if (this.can(w[0]) && this.go(w[0])) return 'go';
    if (want.length) {
      const s = this.nearest(k => this.supplies(k)).find(k => this.can(k));
      if (s && s !== S.loc && this.go(s)) return 'go';
    }
    return op === 'mine' && S.ore < this.HOLD ? 'stay' : null;
  },
  /* a point in open space among the Trojans or in the belt: no body, no orbit's height (the user's screenshot: "Jupiter's Trojans orbit, NaN km") */
  open(where) {
    return where[0].toUpperCase() + where.slice(1) + ', open space';
  },
  /* a new game, or the saved one; the time away played through */
  init(saved) {
    const again = !!saved && saved === this.S; // the same game after a pause of the page: a card not yet read stays
    this.born = !(saved && saved.v === this.V);
    this.S = this.born ? this.fresh() : saved;
    const S = this.S;
    for (const k in S.places) {
      const L = S.places[k];
      if (/NaN/.test(L.name) && !L.body)
        L.name = this.open(L.lead ? (L.lead === 'jupiter' ? "Jupiter's Trojans" : "Mars's Trojans") : 'the belt'); // named so before the fix
      LOCATIONS[k] = L;
    }
    if (!S.ships) S.ships = (typeof GROUP !== 'undefined' ? GROUP : []).map(k => this.ship(k));
    if (!S.orders) S.orders = [];
    if (!S.mods) S.mods = {};
    /* a save of the first design of stage 7 (guns or missiles for the whole ship, marks): read as the new one */
    for (const s of S.ships) {
      if (!s.fit) s.fit = s.arm === 'missiles' ? ['missiles', 'missiles', 'missiles'] : [null, null, null];
      if (!s.up) s.up = s.lvl ? { battery: s.lvl } : {};
      delete s.arm;
      delete s.lvl;
    }
    if (S.rk == null) S.rk = this.rank(S.rating); // the rank held: a promotion is what goes past it
    if (!S.paint) S.paint = { scheme: 'grey', camo: 'none', stripe: 'blue' };
    if (!S.sec) S.sec = {};
    for (const r in this.REGIONS) if (!(S.sec[r] >= 0)) S.sec[r] = this.REGIONS[r].start; // (a new game, or a save from before stage 20)
    if (!S.awards) S.awards = {};
    for (const s of S.ships) if (s.name === 'Limpopo') s.name = null;
    for (const s of S.ships) this.christen(s); /* (a name taken off the list: she is named anew) */
    /* a save's groups left as built get the roles they were built with; the firepower it began with is scaled by as much, so the group's
       power stays as it was (2026-12-20) */
    {
      let a = 0,
        b = 0;
      for (const s of S.ships) {
        const C = this.CLASS[s.key],
          B = this.BUILT[s.key];
        if (!C || !B) continue;
        a += C.fp * this.roleK(s.fit);
        s.fit = s.fit.map((f, g) => f || B[g] || null);
        b += C.fp * this.roleK(s.fit);
      }
      if (S.fp0 > 0 && a > 0 && b !== a) S.fp0 *= b / a;
    }
    if (!(S.fp0 > 0)) S.fp0 = this.fp() || 1;
    if (!this.ACC) this.ACC = NAV.accel;
    if (!(S.hull >= 0)) S.hull = 100;
    if (!Number.isFinite(S.budget)) S.budget = 0; // (a save the NaN grant spoiled: stage 27)
    for (const m of S.jobs || []) if (m.k != null && !(m.k >= 0)) m.k = 1;
    S.rate = this.RATES.includes(S.rate) ? S.rate : 1;
    if (S.trip === undefined) S.trip = null;
    NAV.rate = this.cine ? 0 : 1;
    this.drive();
    if (!LOCATIONS[S.loc]) S.loc = NAV.loc;
    if (S.ms > 0) NAV.ms = S.ms + S.extra;
    else S.ms = NAV.ms;
    S.extra = 0;
    const fly = !this.cine && S.dest && S.trip && LOCATIONS[S.dest] && LOCATIONS[S.trip.from]; // saved on the way: the flight goes on (the time-lapse: found at the place)
    if (fly) S.loc = S.trip.from;
    else {
      if (S.dest && LOCATIONS[S.dest]) S.loc = S.dest;
      S.dest = null;
      S.trip = null;
    }
    if (S.loc !== NAV.loc || NAV.phase !== 'orbit') jumpTo(S.loc);
    this.leaving = null;
    this.fill();
    /* the user: after a long break Earth says so */
    if (saved && Date.now() - S.seen >= 24 * 3600e3)
      this.radio(
        'EARTH COMMAND',
        `Task Force 7, this is Earth. Nothing has been heard from you for ${Math.max(1, Math.round((Date.now() - S.seen) / 864e5))} day${Date.now() - S.seen >= 1.5 * 864e5 ? 's' : ''}. Report your status.`
      );
    {
      const sec = saved ? (Date.now() - S.seen) / 1000 : 0,
        a = saved ? this.away(sec) : null;
      this.summary = sec >= this.TELL ? a : again ? this.summary : null;
    } // played through whatever its length; told only after ten minutes away (the user)
    S.seen = this.wall = Date.now();
    NAV.tour = false;
    this.wait = this.xoT = 0;
    if (S.dest && S.trip) {
      if (!S.trip.ret && NAV.resume(S.trip.from, S.dest, S.trip.t0, NAV.ms))
        this.leaving = { to: S.dest, t: 1, gone: true };
      else {
        NAV.ms = Math.max(NAV.ms, S.trip.t0 + S.trip.T * 1000);
        jumpTo(S.dest);
        this.arrive();
      }
    }
  },
  /* sec of absence played through: the work on station goes on, the XO (if on) carries on, the grant accrues. Returns what to tell (null: too short to tell) */
  away(sec) {
    const S = this.S;
    if (!(sec > 90)) return null;
    const R = this.rate(),
      cap = this.awayCap(),
      t = Math.min(sec, cap),
      b0 = S.budget,
      d0 = S.done,
      o0 = S.ore,
      now = Date.now();
    let left = t,
      trips = 0;
    S.budget += (this.grant() * Math.min(t, this.GRANT_CAP)) / 3600; // the command's grant for the first day away and no more (the user)
    this.awayUp = 0; // (and the outposts' upkeep the same: stage 21)
    for (let i = 0; i < 20000 && left > 0; i++) {
      this.clock = now - (sec - (t - left)) * 1000; // the radio's stamp: the hour it was said in the time away
      this.lapse();
      if (S.dest) {
        const tr = S.trip;
        if (this.cine || !tr) {
          left -= Math.min(left, 200);
          NAV.ms += this.far(S.dest).days * 864e5;
          /* (the flight of the screen's pace, played through at once: the raider ship of an interception is met on it all the same, or the mission is never done) */
          if (tr && !tr.ret && tr.icp) {
            tr.icp = 0;
            this.intercept(false);
          }
        } else {
          const rem = Math.max(0, tr.t0 + tr.T * 1000 - NAV.ms) / 1000,
            hit = () => {
              if (tr.amb && !tr.ret && (NAV.ms - tr.t0) / 1000 >= tr.amb * tr.T) {
                tr.amb = 0;
                this.ambush(false);
              }
              if (tr.mf && !tr.ret && (NAV.ms - tr.t0) / 1000 >= tr.mf * tr.T) {
                tr.mf = 0;
                this.minefield(false);
              }
              if (tr.icp && !tr.ret && (NAV.ms - tr.t0) / 1000 >= tr.icp * tr.T) {
                tr.icp = 0;
                this.intercept(false);
              }
            };
          if (rem > left) {
            NAV.ms += left * 1000;
            tr.w += left;
            left = 0;
            hit();
            break;
          }
          left -= rem;
          tr.w += rem;
          NAV.ms = Math.max(NAV.ms, tr.t0 + tr.T * 1000);
          hit();
        } // still on the way when the player is back: the flight goes on
        this.arrive();
        trips++;
        continue;
      }
      if (S.xo) {
        const a = this.act();
        if (a === 'go' || a === 'accept') continue;
        if (!a) this.fill(now);
      }
      const c = Math.min(left, S.xo ? 600 : 3600); // (an hour at most without the XO too: the security's fall and the group's showing the flag reckoned hour by hour, not all of it at once — the review, 2026-12-18)
      this.work((c * R) / 3600);
      NAV.ms += c * (this.cine ? R : 1) * 1000;
      left -= c;
    }
    this.clock = null;
    this.drift();
    this.awayUp = null;
    S.ms = NAV.ms;
    this.lapse();
    this.contra = this.contraWho = null;
    this.tanker = false;
    if (S.tank && NAV.ms >= S.tank) S.tank = 0; // (one called in the time away came and went in it)
    if (S.loc !== NAV.loc || NAV.phase !== 'orbit') jumpTo(S.loc);
    this.fill();
    return {
      hours: sec / 3600,
      capped: sec > cap ? cap / 86400 : 0, // (the days that count)
      missions: S.done - d0,
      trips,
      budget: S.budget - b0,
      ore: S.ore - o0,
      at: S.loc
    };
  },
  update(dt) {
    const S = this.S;
    if (!S || !this.on) return;
    S.ms = NAV.ms;
    this.lapse();
    {
      const now = Date.now();
      if (!this.cine && this.wall && now - this.wall > 30000) {
        S.seen = this.wall;
        this.init(S);
        if (typeof WORK !== 'undefined') WORK.fresh = true;
        return;
      }
      this.wall = now;
    } // the wallpaper was paused (a game on the screen, the PC asleep): that time is played through as time away
    S.budget += (this.grant() * dt) / 3600;
    /* leaving: first every ship that is away on an errand flies back to her place (js/work.js `callIn` — the user: not at once, not by magic; seven minutes at most); then, in the dark between two shots, the hours worked go onto the sky's date and the burn is planned */
    if (
      this.leaving &&
      !this.leaving.gone &&
      typeof WORK !== 'undefined' &&
      WORK.busy() &&
      (this.leaving.t += dt) < 420
    ) {
      WORK.callIn();
      this.leaving.form = true;
    } else if (this.leaving) {
      const g = this.leaving;
      if (g.form) {
        g.form = false;
        if (typeof CAM !== 'undefined' && CAM.shot) CAM.cue(null);
      }
      g.w = (g.w || 0) + dt;
      if (!g.gone && (g.w > 1.6 || (typeof CAM !== 'undefined' && CAM.fade < 0.1))) {
        g.gone = true;
        this.wait = 5; // (the board for where it is bound, at once)
        NAV.ms += S.extra;
        S.extra = 0;
        if (typeof WORK !== 'undefined') WORK.recall(true, true);
        if (NAV.go(g.to))
          S.trip = {
            from: S.loc,
            to: g.to,
            t0: NAV.trip.t0,
            T: (NAV.trip.t1 - NAV.trip.t0) / 1000,
            w: S.trip ? S.trip.w || 0 : 0,
            amb: S.trip ? S.trip.amb || 0 : 0,
            mf: S.trip ? S.trip.mf || 0 : 0,
            at: S.trip ? S.trip.at : undefined,
            b: S.trip ? S.trip.b : undefined,
            icp: S.trip ? S.trip.icp || 0 : 0
          }; // (the ambush's tier and the TIME it was planned at kept: the review, 2026-12-16)
        else jumpTo(g.to);
      }
    } // the hours worked go onto the sky's date in the dark between two shots
    if (!S.dest && !this.cine && NAV.boost !== (S.rate || 1)) this.drive(); // arrived: the TIME chosen meanwhile is the drive's now
    if (S.dest && S.trip && S.trip.b == null) S.trip.b = NAV.boost || 1; // (the trip as the burn was planned keeps the TIME it was planned at)
    if ((this.wait += dt) > 5) {
      this.wait = 0;
      this.fill();
    } // (under way too: the board is the place's it is bound for — the user, 2026-12-16)
    if (S.dest) {
      if (S.trip && NAV.trip) S.trip.w = (S.trip.w || 0) + dt;
      if (this.leaving && this.leaving.gone && NAV.loc === S.dest && NAV.phase === 'orbit') this.arrive();
    } else {
      const R = this.rate();
      this.work((dt * R) / 3600);
      if (this.cine) S.extra += dt * (R - 1) * 1000;
      if (S.xo && (this.xoT += dt) > this.XO_WAIT) {
        this.xoT = 0;
        this.act();
      }
    }
    if (this.ambushT > 0) this.ambushT -= dt;
    if (this.mineT > 0) this.mineT -= dt;
    if (this.contactT > 0) this.contactT -= dt;
    if (this.interceptT > 0) this.interceptT -= dt;
    {
      const tr = S.trip;
      if (
        S.dest &&
        tr &&
        tr.amb &&
        !tr.ret &&
        NAV.trip &&
        (NAV.phase === 'burn1' || NAV.phase === 'burn2') &&
        (NAV.ms - tr.t0) / 1000 >= tr.amb * tr.T
      ) {
        tr.amb = 0;
        this.ambush(true);
      }
      if (
        S.dest &&
        tr &&
        tr.mf &&
        !tr.ret &&
        NAV.trip &&
        (NAV.phase === 'burn1' || NAV.phase === 'burn2') &&
        (NAV.ms - tr.t0) / 1000 >= tr.mf * tr.T &&
        !(this.ambushT > 0)
      ) {
        tr.mf = 0;
        this.minefield(true);
      }
      if (
        S.dest &&
        tr &&
        tr.icp &&
        !tr.ret &&
        NAV.trip &&
        (NAV.phase === 'burn1' || NAV.phase === 'burn2') &&
        (NAV.ms - tr.t0) / 1000 >= tr.icp * tr.T
      ) {
        tr.icp = 0;
        this.intercept(true);
      }
    }
    SAVE.tick(dt);
  }
};
/* ===== The save: one slot in the browser's storage, written every half minute and on every event; a code to carry it elsewhere ===== */
const SAVE = {
  KEY: 'eftf.save',
  t: 0,
  off: false,
  read() {
    try {
      const s = JSON.parse(localStorage.getItem(this.KEY) || 'null');
      return s && typeof s === 'object' && s.v === SIM.V && Number.isFinite(s.budget) ? s : null;
    } catch (e) {
      return null;
    }
  },
  write() {
    if (this.off || !SIM.S) return false;
    SIM.S.seen = Date.now();
    SIM.S.ms = NAV.ms;
    try {
      localStorage.setItem(this.KEY, JSON.stringify(SIM.S));
      return true;
    } catch (e) {
      return false;
    }
  },
  tick(dt) {
    if ((this.t += dt) > 30 || SIM.dirty) {
      this.t = 0;
      SIM.dirty = 0;
      this.write();
    }
  },
  /* **the save as a code** (js/transfer.js `SAVEIO`): EF1.<base64>.<checksum — FNV-1a of the JSON, 8 hex> */
  sum(s) {
    let h = 0x811c9dc5;
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193);
    return (h >>> 0).toString(16).padStart(8, '0');
  },
  exportCode(S = SIM.S) {
    const data = JSON.stringify(S);
    return 'EF1.' + btoa(unescape(encodeURIComponent(data))) + '.' + this.sum(data);
  },
  /* { state } or { error: 'format' | 'checksum' | 'state' }; whitespace a paste may bring is ignored */
  importCode(code) {
    const m = /^EF1\.([A-Za-z0-9+/=]+)\.([0-9a-f]{8})$/.exec(String(code || '').replace(/\s+/g, ''));
    if (!m) return { error: 'format' };
    let data, s;
    try {
      data = decodeURIComponent(escape(atob(m[1])));
    } catch (e) {
      return { error: 'format' };
    }
    if (this.sum(data) !== m[2]) return { error: 'checksum' };
    try {
      s = this.clean(JSON.parse(data));
    } catch (e) {
      return { error: 'state' };
    }
    return s &&
      typeof s === 'object' &&
      s.v === SIM.V &&
      Number.isFinite(s.budget) &&
      Array.isArray(s.ships) &&
      s.ships.length &&
      typeof s.loc === 'string'
      ? { state: s }
      : { error: 'state' };
  },
  /* a code may come from anybody: what the page writes from it (names of ships and places) must not be markup — < > " ` taken out
     wherever they stand (an apostrophe stays: "Jupiter's Trojans") */
  clean(o) {
    if (typeof o === 'string') return o.replace(/[<>"`]/g, '');
    if (!o || typeof o !== 'object') return o;
    for (const k of Object.keys(o)) o[k] = this.clean(o[k]);
    return o;
  },
  wipe() {
    try {
      localStorage.removeItem(this.KEY);
    } catch (e) {
      /* no storage */
    }
  }
};
