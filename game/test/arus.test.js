import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { KONFIG as K } from '../src/config.js';
import { buatDunia, langkahDunia } from '../src/logic/dunia.js';
import { buatBus } from '../src/logic/bus.js';

const DATA = JSON.parse(readFileSync(new URL('../src/data/blok.json', import.meta.url)));
const DT = K.langkah;
const DIAM = { gas: false, rem: false, kiri: false, kanan: false, remTangan: false };
const parkir = (d, n, tambah = 0) => {
  const t = d.angkutan.tempat[n];
  const g = t.jalan.jenis === 'aspal' ? t.jalan.lebar / 2 - 1.4 : t.jalan.lebar / 2 - 1.3;
  Object.assign(d.bus, buatBus(t.x + Math.cos(t.arah) * (g - tambah), t.z - Math.sin(t.arah) * (g - tambah), t.arah));
  // Singkirkan kendaraan yang kebetulan tertimpa
  d.lalulintas.semua = d.lalulintas.semua.filter((v) => v.jenis === 'bus' || Math.hypot(v.x - d.bus.x, v.z - d.bus.z) > 14);
};

for (const benih of [1, 3]) test(`lalu lintas mengalir 2 menit tanpa macet total atau menembus (benih ${benih})`, () => {
  const d = buatDunia(DATA, K, benih);
  parkir(d, benih + 2); // bus pemain menepi di jalan kampung atau jalan besar
  const l = d.lalulintas, diam = new Map(), awal = new Map(l.semua.map((v) => [v, v.s]));
  let tumpuk = 0, padat = 0, n = 0;
  for (let i = 0; i < 120 / DT; i++) {
    langkahDunia(d, DIAM, DT);
    if (i % 60) continue;
    n++;
    for (const v of l.semua) {
      assert.ok(Number.isFinite(v.x + v.z + v.arah + v.v));
      diam.set(v, v.v < 0.2 ? (diam.get(v) ?? 0) + 0.5 : 0);
      assert.ok(diam.get(v) < 40, `${v.jenis} diam 40 dtk di ${v.x.toFixed(0)},${v.z.toFixed(0)}`);
      if (d.blok.padatDi(v.x, v.z)) padat++;
      for (const w of l.semua) if (w.id > v.id && Math.hypot(w.x - v.x, w.z - v.z) < (w.sifat.lebar + v.sifat.lebar) / 2) tumpuk++;
    }
  }
  assert.equal(padat, 0);
  assert.ok(tumpuk / n < 0.15, `bertumpuk ${(tumpuk / n).toFixed(2)} per saat`);
  for (const v of l.semua) assert.ok(v.s - awal.get(v) > 60, `${v.jenis} hanya maju ${(v.s - awal.get(v)).toFixed(0)} m`);
});
