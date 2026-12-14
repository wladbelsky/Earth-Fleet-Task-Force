// (The maps are kept packed as scripts: unpack them first — tools/pack_maps.ps1 --unpack — and pack again after.)
// Makes smaller copies of the planet maps in assets/planets (no image tool on the PC: the tests' own Chromium draws them
// on a canvas). Run in Docker:  powershell -ExecutionPolicy Bypass -File tools/resize_maps.ps1
//   node tools/resize_maps.js <in> <out> <width> [quality 0..1]   — one file; with no arguments: the list below
const fs = require('fs'),
  path = require('path'),
  { chromium } = require('@playwright/test');
const DIR = path.join(__dirname, '..', 'assets', 'planets');
const JOBS = [
  ['8k_earth_daymap.jpg', '4k_earth_daymap.jpg', 4096],
  ['8k_earth_nightmap.jpg', '4k_earth_nightmap.jpg', 4096],
  ['8k_earth_clouds.jpg', '4k_earth_clouds.jpg', 4096],
  ['8k_stars_milky_way.jpg', '4k_stars_milky_way.jpg', 4096],
  ['8k_moon.jpg', '4k_moon.jpg', 4096],
  ['8k_mars.jpg', '4k_mars.jpg', 4096],
  ['8k_mercury.jpg', '4k_mercury.jpg', 4096]
];
(async () => {
  const a = process.argv.slice(2),
    jobs = a.length >= 3 ? [[a[0], a[1], +a[2], +a[3] || 0.9]] : JOBS;
  const b = await chromium.launch(),
    page = await b.newPage();
  for (const [src, dst, w, q = 0.9] of jobs) {
    const data = fs.readFileSync(path.join(DIR, src)).toString('base64'),
      type = /png$/i.test(dst) ? 'image/png' : 'image/jpeg';
    const out = await page.evaluate(
      async ({ data, w, q, type }) => {
        const bin = atob(data),
          u8 = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
        const bmp = await createImageBitmap(new Blob([u8])),
          h = Math.round((bmp.height * w) / bmp.width),
          c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const g = c.getContext('2d');
        g.imageSmoothingQuality = 'high';
        g.drawImage(bmp, 0, 0, w, h);
        const blob = await new Promise(r => c.toBlob(r, type, q)),
          buf = new Uint8Array(await blob.arrayBuffer());
        let s = '';
        for (let i = 0; i < buf.length; i += 8192) s += String.fromCharCode.apply(null, buf.subarray(i, i + 8192));
        return { b64: btoa(s), from: [bmp.width, bmp.height], to: [w, h] };
      },
      { data, w, q, type }
    );
    fs.writeFileSync(path.join(DIR, dst), Buffer.from(out.b64, 'base64'));
    console.log(
      `${src} ${out.from.join('x')} -> ${dst} ${out.to.join('x')}, ${fs.statSync(path.join(DIR, dst)).size} bytes`
    );
  }
  await b.close();
})();
