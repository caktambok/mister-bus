// Alat uji: calon penumpang di kanan jalan besar dan bus yang datang di lajur kiri
import { readFileSync } from 'node:fs';
import { KONFIG as K } from '../src/config.js';
import { buatBus } from '../src/logic/bus.js';
import { titikDiBus } from '../src/logic/tabrakan.js';

export const DATA = JSON.parse(readFileSync(new URL('../src/data/blok.json', import.meta.url)));
export const DT = K.langkah;
export const DIAM = { gas: false, rem: false, kiri: false, kanan: false, remTangan: false };

// Calon penumpang di jalan besar, jauh dari ujung, beserta bus yang datang dengan ia di sebelah KANAN
export function susun(d, nomor, mundur) {
  const { blok } = d;
  const cocok = [];
  for (const p of d.angkutan.tunggu) {
    const j = blok.jalanTerdekat(p.x, p.z, blok.jalanDalam);
    if (j.jalan.jenis !== 'aspal') continue;
    const L = blok.panjangJalan(j.jalan);
    let s = 0;
    for (let q = 0, m = 1e9; q <= L; q += 0.5) { const t = blok.diJalan(j.jalan, q), e = Math.hypot(t.x - p.x, t.z - p.z); if (e < m) [m, s] = [e, q]; }
    const kanan = -Math.cos(j.arah) * (p.x - j.x) + Math.sin(j.arah) * (p.z - j.z) > 0;
    // Kanan arah gambar = bus searah gambar
    const n = kanan ? 1 : -1, awal = s - n * mundur;
    if (awal < 6 || awal > L - 6 || s < 12 || s > L - 12) continue;
    cocok.push({ p, jalan: j.jalan, s, n, awal, L });
  }
  if (!cocok.length) return null;
  const c = cocok[nomor % cocok.length];
  const lajur = (q) => blok.diJalan(c.jalan, q, -c.n * 0.9); // agak ke tengah, menjauhi mobil parkir
  const a = lajur(c.awal);
  Object.assign(d.bus, buatBus(a.x, a.z, a.arah + (c.n > 0 ? 0 : Math.PI)));
  d.angkutan.tunggu = d.angkutan.tunggu.filter((q) => q === c.p || Math.hypot(q.x - c.p.x, q.z - c.p.z) > 30);
  d.lalulintas.semua = d.lalulintas.semua.filter((v) => v !== d.lalulintas.saingan && Math.hypot(v.x - a.x, v.z - a.z) > 12);
  c.titik = [];
  for (let q = c.awal + c.n * 4; q > 4 && q < c.L - 4; q += c.n * 4) { const t = lajur(q); c.titik.push([t.x, t.z]); }
  return c;
}
export const sisiKiri = (d, c) => { const j = d.blok.jalanTerdekat(c.p.x, c.p.z, d.blok.jalanDalam); return (-Math.cos(j.arah) * (c.p.x - j.x) + Math.sin(j.arah) * (c.p.z - j.z)) * c.n < 0; };
export const ditabrak = (d, p) => titikDiBus(p.x, p.z, d.bus, K, 0) || d.lalulintas.semua.some((v) => {
  const s = Math.sin(v.arah), k = Math.cos(v.arah), dx = p.x - v.x, dz = p.z - v.z;
  return Math.abs(dx * s + dz * k) < v.sifat.panjang / 2 && Math.abs(dx * k - dz * s) < v.sifat.lebar / 2;
});
