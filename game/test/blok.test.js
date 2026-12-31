import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { KONFIG as K } from '../src/config.js';
import { buatDunia, langkahDunia, kembaliKeJalan } from '../src/logic/dunia.js';
import { buatBus, majukanBus } from '../src/logic/bus.js';
import { selesaikanTabrakan } from '../src/logic/tabrakan.js';
import { diDalam, jarakGaris } from '../src/logic/bidang.js';

const DATA = JSON.parse(readFileSync(new URL('../src/data/blok.json', import.meta.url)));
const DT = K.langkah;
const DIAM = { gas: false, rem: false, kiri: false, kanan: false, remTangan: false };
const maju = (bus, input, detik) => { for (let i = 0; i < detik / DT; i++) majukanBus(bus, { ...DIAM, ...input }, K, DT); return bus; };

test('tombol kembali: selalu bebas dan di dalam blok, dari seluruh jalan dan dari luar', () => {
  const d = buatDunia(DATA, K);
  const titik = [[-40, -80], [-60, 10], [-150, 100], [20, -100], [-209, 28], [-250, 45], [-60, -300], [180, -270], [-118, 285], [-68, -201]];
  for (const j of d.blok.jalan) for (let s = 0; s < d.blok.panjangJalan(j); s += 3) { const p = d.blok.diJalan(j, s); titik.push([p.x, p.z]); }
  for (const [x, z] of titik) for (const arah of [0, 2, 4]) {
    Object.assign(d.bus, { x, z, arah });
    kembaliKeJalan(d);
    const uji = { ...d.bus };
    assert.equal(selesaikanTabrakan(uji, d.blok, K), null, `${x},${z}`);
    assert.ok(uji.x === d.bus.x && uji.z === d.bus.z, `bertumpuk di ${x},${z}`);
    assert.ok(d.blok.jalanTerdekat(d.bus.x, d.bus.z, d.blok.jalanDalam).d < -1, `di luar jalan dari ${x},${z}`);
  }
});

test('blok tertutup rapat: benda selebar bus tidak bisa keluar atau naik ke rel', () => {
  const { blok, bus } = buatDunia(DATA, K);
  const R = 1.05, SEL = 0.5; // sedikit lebih kecil dari setengah lebar bus
  const kena = (x, z) => {
    for (const b of blok.sekitar(x, z, R)) {
      if (!b.poli) { if (Math.hypot(b.x - x, b.z - z) < b.r + R) return true; continue; }
      if (diDalam(x, z, b.poli) || jarakGaris(x, z, [...b.poli, b.poli[0]]).jarak < R) return true;
    }
    return false;
  };
  const sudah = new Set();
  const antre = [[Math.round(bus.x / SEL), Math.round(bus.z / SEL)]];
  let jauh = [-1e9];
  while (antre.length) {
    const [i, j] = antre.pop();
    const q = i * 16384 + j;
    if (sudah.has(q)) continue;
    sudah.add(q);
    const x = i * SEL, z = j * SEL;
    if (kena(x, z)) continue;
    // Lahan pom bensin boleh dimasuki, tetapi tidak boleh ada jalan keluar dari belakangnya
    const r = blok.data.terbuka.some((t) => t.nama === 'pom' && Math.hypot(x - t.x, z - t.z) < 11) ? 0 : blok.ruang(x, z);
    if (r > jauh[0]) jauh = [r, x, z];
    assert.ok(r < 10, `lolos di ${x},${z}`);
    // Rel hanya boleh diinjak di dalam perlintasan
    if (!blok.diLintas(x, z, 0)) assert.ok(jarakGaris(x, z, DATA.rel[0]).jarak > 2, `naik ke rel di ${x},${z}`);
    antre.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]);
  }
  assert.ok(sudah.size > 60000);
});

test('setir ditahan saat bus diam tidak memutar bus', () => {
  const b = maju(buatBus(0, 0, 0), { kiri: true }, 10);
  assert.ok(Math.abs(b.arah) < 0.01 && Math.hypot(b.x, b.z) < 0.02, `arah ${b.arah}`);
});

test('orang tidak masuk bangunan dan tidak panik terus di dekat bus yang diam', () => {
  const d = buatDunia(DATA, K);
  const p = d.orang.find((o) => o.jejak.length > 1 && d.blok.ruang(o.x, o.z) < 0);
  Object.assign(d.bus, { x: p.jejak[1][0], z: p.jejak[1][1] });
  let kaget = 0;
  for (let i = 0; i < 40 / DT; i++) {
    langkahDunia(d, DIAM, DT);
    kaget += d.kejadian.splice(0).filter((e) => e.jenis === 'kaget').length;
  }
  assert.ok(kaget < 3, `kaget ${kaget}x`);
  for (const o of d.orang) assert.equal(d.blok.bangunan.some((b) => diDalam(o.x, o.z, b.titik)), false, `orang ${o.id}`);
});
