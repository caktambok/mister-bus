import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { KONFIG as K } from '../src/config.js';
import { buatDunia, langkahDunia } from '../src/logic/dunia.js';
import { buatBus } from '../src/logic/bus.js';
import { buatSupir, putaran } from './supir.js';

const DATA = JSON.parse(readFileSync(new URL('../src/data/blok.json', import.meta.url)));
const DT = K.langkah;
const DIAM = { gas: false, rem: false, kiri: false, kanan: false, remTangan: false };

// Supir yang bekerja: berhenti untuk yang melambai dan yang minta turun
function supirAngkot(d, rute, laju) {
  const s = buatSupir(putaran(d.blok, rute), laju);
  const pergi0 = {};
  return () => {
    const { bus, angkutan: a } = d;
    const i = s(d);
    const muka = a.tunggu.some((p) => {
      const [dx, dz] = [p.x - bus.x, p.z - bus.z];
      const m = dx * Math.sin(bus.arah) + dz * Math.cos(bus.arah), k = dx * Math.cos(bus.arah) - dz * Math.sin(bus.arah);
      return k > 0.5 && k < 6.2 && m > 1.6 && m < 3 + bus.u * bus.u / 9;
    });
    const pergi = a.diam > 18 || (pergi0.t && d.waktu < pergi0.t);
    if (a.diam > 18) pergi0.t = d.waktu + 6;
    if (pergi && !a.naik.some((p) => p.kiri)) return { ...i, gas: true, rem: false };
    const sibuk = a.naik.some((p) => p.kiri) || a.tunggu.some((p) => p.keadaan === 'menuju') || muka;
    return sibuk ? { ...DIAM, kiri: i.kiri, kanan: i.kanan, rem: bus.u > 0.2 } : i;
  };
}
test('satu putaran kerja: orang naik, turun di tujuannya, dan uangnya cocok', () => {
  const d = buatDunia(DATA, K);
  const r = ['Jl. Pasar Lama', 'Jl. Kenari', 'Jl. Tepi Rel', 'Jl. Sawo', 'Jl. Pasar Lama'];
  const t = putaran(d.blok, r);
  Object.assign(d.bus, buatBus(t[0][0], t[0][1], Math.atan2(t[2][0] - t[0][0], t[2][1] - t[0][1])));
  const s = supirAngkot(d, r, 8);
  let naik = 0, uang = 0, turun = 0;
  for (let i = 0; i < 150 / DT; i++) {
    langkahDunia(d, s(), DT);
    for (const e of d.kejadian.splice(0)) {
      if (e.jenis === 'naik') naik++;
      if (e.jenis === 'turun') { turun++; uang += e.bayar; }
    }
  }
  const a = d.angkutan;
  assert.ok(naik >= 4, `naik ${naik}`);
  assert.ok(a.diantar >= 2, `diantar ${a.diantar}`);
  assert.equal(naik, turun + a.naik.length);
  assert.equal(uang, a.uang);
  assert.equal(turun, a.diantar + a.kecewa + a.kebablasan);
  console.log(`# putaran: naik ${naik}, diantar ${a.diantar}, kebablasan ${a.kebablasan}, kecewa ${a.kecewa}, uang ${a.uang}`);
});
