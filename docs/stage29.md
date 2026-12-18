# Stage 29 — optimisation and a code review (notes to start from)

## Measured on the UHD 770 PC (2026-12-18, the user's other session)
Commit 16b4192 (v=215); the Browser pane shown on the screen (a hidden page draws no frames), 1920 × 1080 (`resize_window`), WebGPU, the low
preset chosen by `auto`, the 30 limit, no game (`?loc=<place>&sim=0&tour=0`), 30–40 s to warm up, then `perfReport(30)`; no Docker tests running.

| place | fps | the card a frame (mean / p95) | draw calls | triangles |
|---|---|---|---|---|
| the anchorage at Mars, the heaviest station | 30.0, no hitches | 8.8 / 10.3 ms | 194 | 0.52 M |
| a low Earth orbit, 520 km | 30.0, no hitches | 22.3 / 23.1 ms | 107 | 0.39 M |
| the spaceport: a lifter and one or two haulers | 29.8, 14 hitches in 40 s | 20–33 ms by the shot | 225–240 | 0.62–0.76 M |

By the director's shots at the spaceport (`perfReport(5)` again and again, `CAM.shot.kind` and its subject written down):
- **a ship in the frame: 6–9 ms** of the card — the traffic and the lifter add next to nothing;
- **the Earth filling the frame: 18–21 ms** (one run 33 ms and 111 hitches — with `perfFlags({ gputime: true })`, which costs by itself).

**What is heavy is the Earth from a low orbit filling the screen**: its surface shader — the maps, the fine noise laid over the map (`U.detail`),
the city lights (stage 26's density near by), the clouds. Turning the detail off on the fly made no difference: the shader computes it without a
branch. 30 holds, with some 10 ms to spare.

The old "7.7 ms over the Earth" (stage 3) was at 1024 × 768 — 2.6 times fewer pixels than 1080p; 20–22 ms is likely the screen's size, not a
loss. To check by a measure at 1024 × 768.

## Proposed (the user's session)
1. **A lighter surface material for the Earth on low**, built at the start (a preset builds the scene, so that is allowed): no second noise over
   the map, simpler city lights. Measure the low orbit again.
2. **Where 35 ms comes from when the traffic's ships appear** at the spaceport: steps of the logic up to 35 ms — likely the making ready
   (`trafficReady`, `UNSEEN`, the hull built in one step). Not checked.
3. **The measure on the RTX 5080** (the high preset), with the outposts, the traffic and the spaceports.

## Measured on the RTX 5080 (2026-12-18, headless Chrome, WebGPU, `perfReport(5)` six times a place, gpu = `gputime`)
| place | preset, size | fps | the card a frame | the processor: steps / drawing | draw calls | triangles | video memory (all of Chrome) |
|---|---|---|---|---|---|---|---|
| the spaceport (a low Earth orbit) | high 1440p | 53–60 (the 164 Hz screen's whole frames) | 0.7–1.1 ms | 0.3 / 2.8–3.4 ms | 224–313 | 0.86–1.05 M | 1556 MB |
| the spaceport | high 1080p | 60 | 0.15–1.0 ms | 0.3 / 2.3 ms | 142–291 | 0.23–1.05 M | 1474 MB |
| the spaceport | low 1080p | 30 | 2.4–4.6 ms * | 0.35 / 2.1–2.6 ms | 142–196 | 0.33–0.55 M | 648 MB |
| the Earth's orbit | low 1080p | 30 | 2.8–4.4 ms * | 0.25 / 1.8–2.4 ms | 104–198 | 0.40–0.65 M | 588 MB |
| the anchorage | low 1080p | 30 | 4.0–4.2 ms * | 0.4 / 2.5–3.0 ms | 174–209 | 0.54–0.58 M | 681 MB |
| Tharsis spaceport | high 1440p | 60 | 0.5 ms | 0.3 / 2.4–3.4 ms | 176–327 | 0.6–1.0 M | 1554 MB |
| the Moon's port | high 1440p | 60 | 0.4–0.6 ms | 0.25 / 1.6–2.5 ms | 86–218 | 0.43–0.74 M | 1513 MB |
| a fight ●●●● | high 1440p | 60 | 0.3–0.5 ms | 0.45 / 2.6–3.2 ms | 189–295 | 0.42–0.86 M | 1313 MB |

\* on low the card runs at 30 frames with little to do and lowers its clocks: its milliseconds are not comparable with high's. To compare a
change, measure unlimited (`?fps=0`, Chrome's `--disable-frame-rate-limit --disable-gpu-vsync`): the card at full clocks.

## Measured on the user's telephone (2026-12-18, the pushed version 936754e, `?perf=120&gputime=1` on the hosted page)
Adreno 750, Chrome 159 for Android, WebGPU, low by `auto`, 360 × 702 css at a device pixel ratio of 3.5, **drawn at 2** (720 × 1404, the
resolution whole), the 30 limit; at Cairn Outpost, Neptune, a drill on simulated rounds: **30.1 fps**, frame 33.3 ms, p95 33.3, max 116;
**3 hitches of 3497**; the processor 1.5 ms of steps (max **86**) and 10.4 of drawing (p95 14.2); **the card 9.8 ms** (p95 13.7); 142 draw calls,
0.35 M triangles. Against 2026-12-16 (drawn at 1.25: the card 4.5 ms): 2.6 times the pixels, twice the card's time — 30 held with room.
The one step of 86 ms: not caught (likely a ship built — a drill's hulk or target drone, or the traffic at the outpost).

## The telephone again (2026-12-18, c2afb21 with the lighter Earth and the kept ships)
Meridian Spaceport, a low Earth orbit (the Earth's heavy frame), a drill on simulated rounds: **30.0 fps**, p95 33.3, max 149; **3 hitches of
3482**; the processor 1.6 ms of steps (max **80**) and 12.0 of drawing (p95 15.8); **the card 9.1 ms** (p95 14.6); 177 draw calls, 0.35 M
triangles. The card's time over the Earth from a low orbit no more than at Neptune's outpost before (9.8). The one step of 80 ms: likely a
ship built the first time in this page (the kept ones are kept from then on) — in the dark between two shots, where it is not seen.

## The UHD 770 again (2026-12-18, c2afb21; the user's other session)
As before (the Browser pane on the screen, 1920 × 1080, WebGPU, low by `auto`, the 30 limit, `?sim=0&tour=0`, ~35 s to warm up), the card's
time asked for at once (`&gputime=1`, which costs by itself); day against night by `&date=2026-12-18T08:01:00Z`.
- **A low Earth orbit** (`loc=earth`, 520 km): day — 30.0 fps, no hitches, **the card 10.2 / p95 13.6 ms (was 22.3 / 23.1)**, 129 draw calls,
  0.47 M triangles; night — 30.0, no hitches, 11.4 / 12.1 ms, 234 calls, 0.74 M. The director's `planet` shot: 10.1–10.6 ms by day, 12–17 by
  night (was 18–21). **The Earth one and a half to two times lighter**, as the RTX 5080 had it.
- **Meridian Spaceport**: shots of a ship or a body 4.8–7.5 ms (150–160 calls); `planet` at night with the station in the frame 18 ms (325–332
  calls, 1.02 M); `perfReport(30)` 29.5 fps, 1 hitch, the card 14.1 / p95 25.4 ms. **Hitches: 2 in some 90 s (were 14 in 40 s)**, one with a
  step of 24.6 ms (was up to 35): the kept ships work.
- **The anchorage at Mars** (night): 29.9 fps, 1 hitch (one step of 36.3 ms), the card 12.4 / p95 14.5 ms, 431 calls, 1.42 M; `planet` with Mars
  and the whole station 10.3–14.7 ms. Not comparable with the 8.8 before (194 calls, 0.52 M then: a lighter frame).
- **30 held everywhere with room** (the card 5–18 ms of 33); the Earth from a low orbit no longer the heaviest frame. Left: single steps of
  25–36 ms, about one in half a minute at the spaceport and the anchorage.
- **Steps of 25–36 ms on the UHD 770** (2026-12-18, caught by wrapping the step's parts): the first of each kind of the traffic's ships built
  in a page's life — a freighter at the anchorage 35 ms, a lighter 21.5 + a lifter 8.9 in one step at the spaceport 31 ms; both in the dark
  between two shots (`CAM.fade` 0.03), as made: not seen. No other step over 10 ms in 3.5 minutes but the start.

## Done in stage 29 (pushed with stages 30 and 31, 2026-12-18)
- **A lighter Earth on low** (js/planets.js, `CFG.low` at the material's making): one layer of detail noise over the day map (not two);
  the night map read askew by one noise, not two; the city lights near by `cheapDots` — one point a cell, anywhere inside it (no grid), lit
  by the cell's own chance: two cell noises for the worley's 27 cells and two noises (`fineDots` on high, as before). **Measured** on one
  pinned view (the camera 300 m over the group looking down towards the terminator, the same in both; `?fps=0`, the low preset): the card
  **0.94 → 0.44 ms at 1080p, 3.6 → 1.5 ms at 4K** — half. Not seen to differ by day; by night the lights a little dimmer, no grid. To be
  measured on the UHD 770 again.
- **The traffic's ships kept for the next** (js/work.js `keepShip` / `fromPool` / `dropPool`, `WORK.pool`, `POOL` 6, two of a kind):
  the spaceport's hitches were a hauler or a lifter built in one step (**10–42 ms** of the processor here) and its first frame (12–16 ms).
  One that has gone her way is hidden and kept; the next of her kind and paint is she — nothing built, nothing to make ready, no waiting
  for the dark. Seen over seven minutes at the spaceport: a freighter built once. `tests/traffic.spec.js`; the soak drops the pool before
  it counts (`WORK.dropPool`).

- **The drill's hulk made ready before** (js/battle.js `hulkMake` / `hulkPrep`, `hulkGo(keep)`): the telephone's one step of 86 ms at a drill
  was likely her — an old freighter built in the frame she came out, every minute or so, never drawn unseen. Now made in the dark between
  two shots (or after a while where there is none: the isometric view, a ship held), drawn unseen, and the one broken up kept for the next
  (her hull is whole at her end); let go when the drill ends. `tests/battle.spec.js` "a drill puts out a hulk …" as before.

## Already done (the second round, 2026-12-16; CLAUDE.md "Optimisation")
Video memory at the Earth 1841 → 1619 MB, the limiter's lost frames, the isometric view's 3 s freeze, the next ships of a fight and the far
station made ready unseen. Left from it: a great station's hull is one frame of up to 270 ms once a flight; 144 / 75 Hz screens an uneven cadence.

## Left (the user, 2026-12-18: measured first on the telephone and the UHD 770, then the code review)
The UHD 770 again with the lighter Earth; the light of flashes against Code 3's clustered lights; the fireballs' fill rate near the camera.

## Also on the plan (CLAUDE.md, item 29)
Memory (RAM and video) with the outposts, the traffic and the spaceports; the light of flashes against Code 3's clustered lights (keep only if the
UHD 770 holds 30 on low); the fireballs' fill rate close to the camera; a code review of the whole second plan.
