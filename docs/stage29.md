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

## Already done (the second round, 2026-12-16; CLAUDE.md "Optimisation")
Video memory at the Earth 1841 → 1619 MB, the limiter's lost frames, the isometric view's 3 s freeze, the next ships of a fight and the far
station made ready unseen. Left from it: a great station's hull is one frame of up to 270 ms once a flight; 144 / 75 Hz screens an uneven cadence.

## Also on the plan (CLAUDE.md, item 29)
Memory (RAM and video) with the outposts, the traffic and the spaceports; the light of flashes against Code 3's clustered lights (keep only if the
UHD 770 holds 30 on low); the fireballs' fill rate close to the camera; a code review of the whole second plan.
