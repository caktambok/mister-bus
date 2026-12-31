import test from 'node:test';
import assert from 'node:assert/strict';
import { KONFIG as K } from '../src/config.js';
import { buatDunia, langkahDunia } from '../src/logic/dunia.js';
import { kapasitas } from '../src/logic/angkutan.js';
import { buatSupir } from './supir.js';
import { DATA, DT, DIAM, susun, ditabrak } from './orangKanan.js';

test('bus sudah berhenti di jalan besar: orang di kanan tetap datang, dari depan atau belakang bus', () => {
  let coba = 0, naik = 0, kena = 0;
  for (const mundur of [-6, 0, 7, 19]) for (let benih = 1; benih <= 6; benih++) {
    const d = buatDunia(DATA, K, benih), c = susun(d, benih, mundur);
    if (!c) continue;
    coba++;
    for (let i = 0; i < 30 / DT && c.p.keadaan !== 'naik'; i++) {
      langkahDunia(d, { ...DIAM, remTangan: true }, DT);
      if (c.p.keadaan !== 'naik' && ditabrak(d, c.p)) kena++;
    }
    if (c.p.keadaan === 'naik') naik++;
  }
  assert.ok(coba >= 16);
  assert.equal(kena, 0);
  assert.ok(naik >= coba - 1, `naik ${naik} dari ${coba}`);
});

test('tidak menyeberang bila busnya penuh atau sudah terlalu dekat dan kencang', () => {
  for (const penuh of [true, false]) for (let benih = 1; benih <= 4; benih++) {
    const d = buatDunia(DATA, K, benih), c = susun(d, benih, penuh ? 50 : 24);
    if (!c) continue;
    if (penuh) for (let i = 0; i < kapasitas(K); i++) d.angkutan.tambahPenumpang({ ke: (c.p.ke + 1) % d.angkutan.tempat.length, asal: [d.bus.x, d.bus.z], sabar: 1, nyaman: 1, tempatDuduk: i, jarakNaik: 0 });
    d.bus.u = penuh ? 6 : 9;
    const supir = buatSupir(c.titik, 9);
    for (let i = 0; i < 2 / DT; i++) { langkahDunia(d, supir(d), DT); assert.equal(c.p.keadaan, 'tunggu', `penuh ${penuh} benih ${benih}`); }
  }
});

test('bus lewat tanpa berhenti: yang telanjur menyeberang sampai di trotoar, tidak tertinggal di jalan', () => {
  let mulai = 0;
  for (let benih = 1; benih <= 8; benih++) {
    const d = buatDunia(DATA, K, benih), c = susun(d, benih, 58);
    if (!c) continue;
    const supir = buatSupir(c.titik, 7);
    for (let i = 0; i < 16 / DT; i++) {
      const jauh = Math.hypot(c.titik.at(-1)[0] - d.bus.x, c.titik.at(-1)[1] - d.bus.z);
      langkahDunia(d, jauh < 14 ? { ...DIAM, rem: d.bus.u > 0.3 } : supir(d), DT);
      if (c.p.tahap === 'jalan') c.mulai = true;
      assert.ok(c.p.keadaan === 'naik' || !ditabrak(d, c.p), `benih ${benih}`);
    }
    if (c.mulai) mulai++;
    if (c.p.keadaan !== 'naik') assert.ok(d.blok.jarakJalan(c.p.x, c.p.z) > 0, `benih ${benih} masih di jalan: ${c.p.keadaan}`);
  }
  assert.ok(mulai >= 4, `mulai ${mulai}`);
});
