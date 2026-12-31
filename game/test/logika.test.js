import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { KONFIG as K } from '../src/config.js';
import { buatDunia, langkahDunia } from '../src/logic/dunia.js';
import { buatBus, majukanBus } from '../src/logic/bus.js';
import { selesaikanTabrakan, sudutBus, titikDiBus } from '../src/logic/tabrakan.js';
import { buatBenda, majukanBenda } from '../src/logic/benda.js';

const DATA = JSON.parse(readFileSync(new URL('../src/data/blok.json', import.meta.url)));
const DT = K.langkah;
const DIAM = { gas: false, rem: false, kiri: false, kanan: false, remTangan: false };
const maju = (bus, input, detik) => { for (let i = 0; i < detik / DT; i++) majukanBus(bus, { ...DIAM, ...input }, K, DT); return bus; };
const kosong = (...padat) => ({ sekitar: (x, z, r, h = new Set()) => { h.clear(); padat.forEach((p) => h.add(p)); return h; } });
const tembok = (z) => ({ poli: [[-50, z], [50, z], [50, z + 5], [-50, z + 5]] });

test('gas maju, rem berhenti, lalu tombol rem yang sama memundurkan', () => {
  const b = maju(buatBus(0, 0, 0), { gas: true }, 5);
  assert.ok(b.u > 8 && b.z > 15 && Math.abs(b.x) < 0.01);
  maju(b, { rem: true }, 1.6);
  assert.ok(Math.abs(b.u) < 0.2, `laju ${b.u}`);
  maju(b, {}, 0.5);
  maju(b, { rem: true }, 2);
  assert.ok(b.u < -1);
  maju(b, { gas: true }, 3);
  assert.ok(b.u > 1);
});

test('kiri membelok ke kiri, kanan ke kanan, dan balik arah saat mundur', () => {
  // Menghadap +z, kiri = +x
  assert.ok(maju(buatBus(0, 0, 0), { gas: true, kiri: true }, 3).x > 1);
  assert.ok(maju(buatBus(0, 0, 0), { gas: true, kanan: true }, 3).x < -1);
  assert.ok(maju(buatBus(0, 0, 0), { rem: true, kiri: true }, 3).arah < -0.1);
});

test('bus muat berputar di persimpangan: radius putar pelan di bawah 7 m', () => {
  const b = buatBus(0, 0, 0);
  let x0 = 1e9, x1 = -1e9;
  for (let i = 0; i < 25 / DT; i++) {
    majukanBus(b, { ...DIAM, gas: b.u < 2, kiri: true }, K, DT);
    if (i > 5 / DT) { x0 = Math.min(x0, b.x); x1 = Math.max(x1, b.x); }
  }
  assert.ok((x1 - x0) / 2 < 7, `radius ${(x1 - x0) / 2}`);
});

test('setir penuh di laju tinggi tidak membuat bus berputar liar; rem tangan membuang ekor', () => {
  const b = maju(buatBus(0, 0, 0), { gas: true }, 9);
  maju(b, { gas: true, kiri: true }, 1.5);
  assert.ok(Math.abs(b.w) < 2, `samping ${b.w}`);
  const c = maju(buatBus(0, 0, 0), { gas: true }, 6);
  maju(c, { kiri: true, remTangan: true }, 1.3);
  assert.ok(Math.abs(c.w) > 0.8, `samping ${c.w}`);
});

test('bus lepas tangan akhirnya diam total', () => {
  const b = maju(buatBus(0, 0, 0), { gas: true, kiri: true }, 4);
  maju(b, {}, 40);
  assert.ok(Math.hypot(b.u, b.w, b.r) < 1e-3);
});

test('menabrak tembok: tidak tembus dan energi tidak bertambah, dari berbagai sudut', () => {
  for (const arah of [0, 0.3, 0.8, 1.2, 1.5]) {
    const b = Object.assign(buatBus(0, 0, arah), { u: 14 });
    const blok = kosong(tembok(9));
    const energi = () => b.u * b.u + b.w * b.w + K.bus.inersia * b.r * b.r;
    for (let i = 0; i < 3 / DT; i++) {
      majukanBus(b, { ...DIAM, gas: true }, K, DT);
      const e = energi();
      selesaikanTabrakan(b, blok, K);
      assert.ok(energi() <= e + 1e-6, `arah ${arah}`);
      for (const [, z] of sudutBus(b, K)) assert.ok(z < 9.02, `arah ${arah} tembus ${z}`);
    }
  }
});

test('menabrak tiang menghentikan bus tanpa menembus', () => {
  const b = Object.assign(buatBus(0, 0, 0), { u: 10 });
  const tiang = { x: 0.6, z: 8, r: 0.15 };
  for (let i = 0; i < 2 / DT; i++) {
    majukanBus(b, DIAM, K, DT);
    selesaikanTabrakan(b, kosong(tiang), K);
    assert.equal(titikDiBus(tiang.x, tiang.z, b, K, 0.1), false);
  }
});

test('benda ringan terpental, lalu diam di atas tanah', () => {
  const b = Object.assign(buatBus(0, 0, 0), { u: 9 });
  const kursi = buatBenda('kursi', 0.2, 6, 0);
  const kejadian = [];
  for (let i = 0; i < 8 / DT; i++) {
    majukanBus(b, { ...DIAM, rem: i > 0.6 / DT && b.u > 0.3 }, K, DT);
    majukanBenda([kursi], b, kosong(), K, DT, kejadian);
  }
  assert.ok(kejadian.some((e) => e.jenis === 'senggol'));
  assert.ok(kursi.z > 8);
  assert.equal(kursi.y, 0);
  assert.equal(kursi.tidur, true);
});

test('tidak ada benda padat atau orang di badan jalan saat mulai', () => {
  const d = buatDunia(DATA, K);
  for (const o of d.orang) assert.ok(d.blok.jarakJalan(o.x, o.z) > 0.1, `orang ${o.id}`);
  for (const t of [...d.tiang, ...d.pohon]) assert.ok(d.blok.jarakJalan(t.x, t.z) > 0);
  assert.equal(selesaikanTabrakan(d.bus, d.blok, K), null);
  for (const b of d.benda) assert.equal(titikDiBus(b.x, b.z, d.bus, K, 1), false);
});

test('input acak 60 detik: bus tidak keluar blok atau rusak', () => {
  const d = buatDunia(DATA, K);
  let n = 7;
  const acak = () => (n = (n * 16807) % 2147483647) / 2147483647;
  let input = DIAM;
  for (let i = 0; i < 60 / DT; i++) {
    if (i % 90 === 0) input = { gas: acak() < 0.7, rem: acak() < 0.25, kiri: acak() < 0.4, kanan: acak() < 0.4, remTangan: acak() < 0.1 };
    langkahDunia(d, input, DT);
    assert.ok(Math.abs(d.bus.x) < 420 && Math.abs(d.bus.z) < 330);
  }
});
