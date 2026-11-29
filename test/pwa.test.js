// Telefon sürümü: service worker'ın sakladığı dosya listesi eksiksiz ve dosyalar var mı.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import path from 'node:path';

const kok = path.join(import.meta.dirname, '..');
const tumu = k => readdirSync(path.join(kok, k), { recursive: true, withFileTypes: true })
  .filter(d => d.isFile()).map(d => path.relative(kok, path.join(d.parentPath, d.name)).split(path.sep).join('/'));

test('sw.js tüm uygulama dosyalarını listeler, listedekiler var', () => {
  const sw = readFileSync(path.join(kok, 'sw.js'), 'utf8');
  const liste = [...sw.match(/const DOSYALAR = \[([\s\S]*?)\];/)[1].matchAll(/'([^']+)'/g)].map(m => m[1]);
  for (const d of [...tumu('js'), ...tumu('css')]) assert.ok(liste.includes(d), `sw.js listesinde yok: ${d}`);
  for (const d of liste.filter(d => d !== './')) assert.ok(existsSync(path.join(kok, d)), `dosya yok: ${d}`);
  const m = JSON.parse(readFileSync(path.join(kok, 'manifest.webmanifest'), 'utf8'));
  for (const s of m.icons) assert.ok(liste.includes(s.src), `simge listede yok: ${s.src}`);
});
