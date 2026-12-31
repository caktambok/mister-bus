import test from 'node:test';
import assert from 'node:assert/strict';
import { KONFIG as K } from '../src/config.js';
import { buatDunia, langkahDunia } from '../src/logic/dunia.js';
import { buatSupir } from './supir.js';
import { DATA, DT, DIAM, susun, sisiKiri, ditabrak } from './orangKanan.js';

test('bus datang dan berhenti: orang di kanan menyeberang dulu ke kiri, lalu naik', () => {
  let coba = 0, naik = 0, diKiri = 0, kena = 0, lama = [];
  for (let benih = 1; benih <= 12; benih++) {
    const d = buatDunia(DATA, K, benih), c = susun(d, benih, 58);
    if (!c) continue;
    coba++;
    const supir = buatSupir(c.titik, 7);
    let kiri = false, i = 0;
    for (; i < 32 / DT && c.p.keadaan !== 'naik'; i++) {
      const b = d.bus, maju = (c.p.x - b.x) * Math.sin(b.arah) + (c.p.z - b.z) * Math.cos(b.arah);
      const berhenti = c.berhenti ||= maju < 9;
      langkahDunia(d, berhenti ? { ...DIAM, rem: b.u > 0.3, remTangan: true } : supir(d), DT);
      if (c.p.keadaan !== 'naik' && ditabrak(d, c.p)) kena++;
      if (c.p.keadaan !== 'naik' && sisiKiri(d, c) && d.blok.jarakJalan(c.p.x, c.p.z) > 0) kiri = true;
    }
    if (c.p.keadaan === 'naik') { naik++; lama.push(i * DT); }
    if (kiri) diKiri++;
  }
  assert.ok(coba >= 8);
  assert.equal(kena, 0, 'menembus kendaraan');
  assert.ok(naik >= coba - 1, `naik ${naik} dari ${coba}`);
  assert.ok(Math.max(...lama) < 24, `terlama ${Math.max(...lama)}`);
  assert.ok(diKiri >= coba * 0.6, `sampai trotoar kiri ${diKiri} dari ${coba}`);
});
