'use strict';
/* Real maps for the bodies (equirectangular, 2:1, longitude 0 in the middle, north up). A body not listed here, or a
   map left out, is drawn procedurally (js/planets.js `surface`). Only files named here are ever asked for.
   **Each map is kept as a script, `<name>.js`, not as a picture** (tools/pack_maps.ps1; `--unpack` gives the pictures
   back): a page opened from a file may load scripts but may not put image files into textures (js/space.js `image`).
   MAP_V: raise it when a map's file changes (its cache-buster).
   Per body and kind — day (the colour), night (city lights), clouds (white on black), ring (a strip across the rings,
   inner edge on the left, alpha = how dense), stars (the sky in galactic coordinates):
     a string            one file, always loaded;
     { low, high }       one file by the quality preset, always loaded;
     { far, low, high }  `far` always loaded (the body seen from afar); the preset's file is loaded while the task force
                         is at that body and let go when it leaves (js/space.js `near`).
   Source: Solar System Scope, https://www.solarsystemscope.com/textures/ — CC BY 4.0 (credited in README.md); the 4k_
   files of the Earth, the Moon, Mars, Mercury and the sky are our own smaller copies (tools/resize_maps.ps1), and
   8k_moon, 8k_mercury, 8k_mars and 8k_earth_clouds were saved again at a lower JPEG quality (0.72: half the size).
   The two files named 8k_jupiter / 8k_saturn are 4096 wide as published. */
const MAP_V = 1;
const MAP_FILES = {
  earth: { day: { far: '2k_earth_daymap.jpg', low: '4k_earth_daymap.jpg', high: '8k_earth_daymap.jpg' },
    night: { far: '2k_earth_nightmap.jpg', low: '4k_earth_nightmap.jpg', high: '8k_earth_nightmap.jpg' },
    clouds: { far: '2k_earth_clouds.jpg', low: '4k_earth_clouds.jpg', high: '8k_earth_clouds.jpg' } },
  moon: { day: { far: '2k_moon.jpg', low: '4k_moon.jpg', high: '8k_moon.jpg' } },
  mars: { day: { far: '2k_mars.jpg', low: '4k_mars.jpg', high: '8k_mars.jpg' } },
  mercury: { day: { far: '2k_mercury.jpg', low: '4k_mercury.jpg', high: '8k_mercury.jpg' } },
  venus: { day: { far: '2k_venus_atmosphere.jpg', low: '2k_venus_atmosphere.jpg', high: '4k_venus_atmosphere.jpg' } },
  jupiter: { day: { far: '2k_jupiter.jpg', low: '2k_jupiter.jpg', high: '8k_jupiter.jpg' } },
  saturn: { day: { far: '2k_saturn.jpg', low: '2k_saturn.jpg', high: '8k_saturn.jpg' }, ring: { low: '2k_saturn_ring_alpha.png', high: '8k_saturn_ring_alpha.png' } },
  uranus: { day: '2k_uranus.jpg' },
  neptune: { day: '2k_neptune.jpg' },
  sky: { stars: { low: '4k_stars_milky_way.jpg', high: '8k_stars_milky_way.jpg' } }
};
