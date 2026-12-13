# Earth Fleet Task Force

A live wallpaper for Wallpaper Engine (in development): a task force of Earth's fleet in the Solar System of the near
future — real planets and moons where they really are today, no artificial gravity, no sound in space.

So far: the sky and the planets on today's date; twenty-one classes of ship; **the group flying from place to place** —
a burn all the way, a flip at the midpoint, a braking burn, each ship turning on her own reaction jets — between
twenty-five places from Mercury to Neptune, with a route map in the corner; and at those places a field of rocks, a
raiders' den and eleven stations from a 160 m relay to an anchorage 3.5 km long. The game itself (the budget, the
missions) comes next.

Open `project.json` in Wallpaper Engine ("Open from File"), or serve this folder and open it in a browser
(`python -m http.server 8773`, then `http://localhost:8773/`).

## Credits
- **Planet, ring and sky maps** (`assets/planets/`): [Solar System Scope](https://www.solarsystemscope.com/textures/),
  licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); based on NASA elevation and imagery data.
  Changes made: the files named `4k_earth_*`, `4k_moon`, `4k_mars`, `4k_mercury` and `4k_stars_milky_way` are smaller
  copies of the 8k originals; `8k_moon`, `8k_mercury`, `8k_mars` and `8k_earth_clouds` were saved again at a lower JPEG
  quality; and every map is stored as a script file (`<name>.js`, the picture's bytes in base64) so that the wallpaper
  can read it when opened from the disk — `tools/pack_maps.ps1 --unpack` gives the pictures back.
- [three.js](https://threejs.org) r187, MIT License.
- Orbits: JPL's approximate Keplerian elements for the planets; the Moon after the Astronomical Almanac's
  low-precision series; poles and rotation after the IAU's working group reports.

## Licence
[PolyForm Noncommercial 1.0.0](https://polyformproject.org/licenses/noncommercial/1.0.0) (`LICENSE.md`): free to use, change and share
for any noncommercial purpose — playing it, personal projects, study, hobby, nonprofits; any commercial use needs the author's permission.
The parts by others keep their own licences: the planet, ring and sky maps in `assets/planets/` (Solar System Scope,
CC BY 4.0, above) and three.js (MIT, above).
