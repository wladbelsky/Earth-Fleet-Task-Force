// Repository consistency: the cache-buster, the script order documented in CLAUDE.md, the vendored three.js
const fs = require('fs'),
  path = require('path');
const { test, expect } = require('@playwright/test');
const root = path.resolve(__dirname, '..'),
  read = f => fs.readFileSync(path.join(root, f), 'utf8');

test('every script and stylesheet carries the same cache-buster, the one CLAUDE.md names', () => {
  const vs = [...read('index.html').matchAll(/(?:src|href)="[^"]+\?v=(\d+)"/g)].map(m => m[1]);
  expect(vs.length).toBeGreaterThan(5);
  expect(new Set(vs).size, 'one version on all tags').toBe(1);
  expect(read('CLAUDE.md')).toContain('Current: `v=' + vs[0] + '`');
});

test('CLAUDE.md lists the scripts in the order index.html loads them', () => {
  const order = [...read('index.html').matchAll(/src="(?:js|assets\/planets)\/([\w-]+)\.js/g)]
    .map(m => m[1])
    .filter(n => n !== 'three.min');
  expect(read('CLAUDE.md')).toContain('`' + order.join(' → ') + '`');
  const show = [...read('showroom.html').matchAll(/src="(?:js|assets\/planets)\/([\w-]+)\.js/g)]
    .map(m => m[1])
    .filter(n => n !== 'three.min');
  expect(read('CLAUDE.md')).toContain('`' + show.join(' → ') + '`');
  const v = s => [...new Set([...read(s).matchAll(/\?v=(\d+)"/g)].map(m => m[1]))];
  expect(v('showroom.html'), 'the showroom carries the same cache-buster').toEqual(v('index.html'));
});

test('the vendored three.js is the version in package.json', () => {
  const v = JSON.parse(read('package.json')).devDependencies.three;
  expect(read('js/three.min.js').slice(0, 200)).toContain('(' + v + ')');
});

test('every dropdown option of a property fits the Wallpaper Engine list: 18 characters at most', () => {
  const P = JSON.parse(read('project.json')).general.properties,
    long = [];
  for (const k in P) for (const o of P[k].options || []) if (o.label.length > 18) long.push(k + ': ' + o.label);
  expect(long).toEqual([]);
});

/* a line comment swallows the code after it on its line — it happened five times (SKY.expo, FLEET.force, a UI branch, PERFUI, CAM.salvo).
   A `//` comment after code must not be followed by more code: what follows it reads as words, not statements */
const hidden = l => {
  const s = l.replace(/'[^']*'|"[^"]*"|`[^`]*`/g, '""'),
    k = s.indexOf('//');
  if (k < 0) return false;
  const c = s.slice(k + 2);
  return (
    /\b(const|let)\s+[\w$]+\s*=/.test(c) ||
    /;\s*(if|for)\s*\(/.test(c) ||
    /;\s*return\b[^;]*;/.test(c) ||
    /\bthis\.\w+\s*(=[^=]|\()/.test(c) ||
    /\}\s*else\b/.test(c) ||
    /(^|[\s;)])[A-Za-z_$][\w$.]*\([^()]*(\([^()]*\)[^()]*)*\);/.test(c) ||
    /\bif\s*\([^()]*(\([^()]*\)[^()]*)*\)\s*[\w$.]+\s*=[^=>]/.test(c)
  );
}; // and a bare call; a guarded assignment (the review, 2026-12-17: both slipped past)
test('no code hides behind a line comment', () => {
  expect(
    [
      'return;   // (never over a salvo) const H = sh.S, c = new V3();',
      '{ this.tab = 1; }   // put away else if (d.sub) { this.sub = d.sub; }',
      'if (!(s > 0)) return;   // TO COME OUT const el = this.el = 1;',
      'a(1);   // words secPorts(B, H, [2, 4], 204, 9, 2); secHatches(B, H, 1);',
      "b = 1;   // keep up if (QS0.has('aa')) CFG.samples = +QS0.get('aa') || 0;"
    ].map(hidden),
    'the guard sees the cases it was made for'
  ).toEqual([true, true, true, true, true]);
  expect(['x = 1;   // plain words; for the rest', "y = 'http://a.b/c'; z = 2;"].map(hidden)).toEqual([false, false]);
  const bad = [];
  for (const f of fs.readdirSync(path.join(root, 'js')).filter(f => f.endsWith('.js') && f !== 'three.min.js'))
    read('js/' + f)
      .split('\n')
      .forEach((l, i) => {
        if (hidden(l)) bad.push(`${f}:${i + 1}: ${l.trim().slice(0, 120)}`);
      });
  expect(bad).toEqual([]);
});
