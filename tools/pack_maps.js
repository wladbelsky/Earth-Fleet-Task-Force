// The planet maps as script files. A page opened from a file (file://, as Wallpaper Engine opens a wallpaper: it has no
// web server) may not put an image file into a texture — a browser calls that a cross-origin read and refuses — but it may
// load a script. So every map is kept as  assets/planets/<name>.js  =  MAPDATA('<name>', '<mime>', '<base64>');
// and js/space.js makes the picture from it inside the page.
//   node tools/pack_maps.js [folder]            every .jpg / .png in the folder (default assets/planets) → <name>.js, the picture removed
//   node tools/pack_maps.js --unpack [folder]   every <name>.jpg.js / .png.js → the picture again (to look at one, to resize: tools/resize_maps)
// No dependencies: any Node (in Docker: tools/pack_maps.ps1).
const fs = require('fs'),
  path = require('path');
const a = process.argv.slice(2),
  unpack = a[0] === '--unpack',
  dir = path.resolve((unpack ? a[1] : a[0]) || path.join(__dirname, '..', 'assets', 'planets'));
const MIME = { '.jpg': 'image/jpeg', '.png': 'image/png' };
for (const f of fs.readdirSync(dir).sort()) {
  const p = path.join(dir, f);
  if (!unpack && MIME[path.extname(f)]) {
    const b64 = fs.readFileSync(p).toString('base64');
    fs.writeFileSync(p + '.js', `MAPDATA('${f}','${MIME[path.extname(f)]}','${b64}');\n`);
    fs.unlinkSync(p);
    console.log(`${f} -> ${f}.js, ${b64.length + 40} bytes`);
  } else if (unpack && /\.(jpg|png)\.js$/.test(f)) {
    const m = /^MAPDATA\('([^']+)','([^']+)','([A-Za-z0-9+/=]+)'\);\s*$/.exec(fs.readFileSync(p, 'latin1'));
    if (!m) {
      console.error('not a packed map: ' + f);
      process.exitCode = 1;
      continue;
    }
    fs.writeFileSync(path.join(dir, m[1]), Buffer.from(m[3], 'base64'));
    console.log(`${f} -> ${m[1]}`);
  }
}
